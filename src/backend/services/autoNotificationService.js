// services/autoNotificationService.js
const { getLastBusInfo } = require('./lastBusService');
const { getBusWeatherStatus } = require('./weatherService');
const { getCongestionStatus } = require('./congestionService'); 
const { getAllTokens } = require('../models/tokenModel');
const { sendNotificationToToken } = require('./fcmService');
const { getFcmState } = require('./fcmService');
const logger = require('../utils/logger');

const SCHEDULER_INTERVAL_MS = 60 * 1000;
let schedulerHandle = null;

// 🛑 상태 기억 변수 (알림 중복 발송 방지용)
let lastNotificationState = {
    lastBusSent: false,      // 막차 알림 보냈는지
    weatherLevel: '정상',    // 이전 날씨 상태
    lastSentTime: 0          // 마지막 발송 시간 (쿨타임)
};

async function checkAndSendAutoNotification() {
  try {
    console.log("[AUTO] 상태 체크 중...");

    const now = Date.now();
    const COOLDOWN = 60 * 60 * 1000; // 1시간 쿨타임

    // 1) 막차 상태
    const lastBus = getLastBusInfo();
    const minutesToNext = lastBus.minutesToNext;
// 🔴 [수정 전 문제 코드]
    // const isLastBusSoon = (minutesToNext !== null && minutesToNext <= 10 && !lastNotificationState.lastBusSent);
    
    // 🟢 [수정 후 정답 코드] 
    // 조건 추가: lastBus.isLastBus(진짜 막차인가?)가 true여야 함
    const isLastBusSoon = (
        lastBus.isLastBus === true &&      // ✨ 핵심 수정: 진짜 막차일 때만!
        minutesToNext !== null && 
        minutesToNext <= 10 && 
        !lastNotificationState.lastBusSent
    );

    // 2) 기상 상태
    const weather = await getBusWeatherStatus();
    const isBadWeather = (weather.level === "지연");
    // 날씨가 안 좋고 + (처음 발생했거나 OR 1시간 지났으면)
    const shouldSendWeather = isBadWeather && 
        (lastNotificationState.weatherLevel !== '지연' || (now - lastNotificationState.lastSentTime > COOLDOWN));

    // 3) 혼잡도 (임시)
    const congestion = await getCongestionStatus();
    const isCrowded = (congestion.level === "혼잡");
    // 혼잡하고 + 1시간 지났으면
    const shouldSendCrowded = isCrowded && (now - lastNotificationState.lastSentTime > COOLDOWN);


    // --- 보낼 필요 없으면 종료 ---
    if (!isLastBusSoon && !shouldSendWeather && !shouldSendCrowded) {
        // 날씨가 좋아졌으면 상태 리셋
        if (!isBadWeather) lastNotificationState.weatherLevel = '정상';
        // 막차 시간이 지나거나 첫차 이전이면 상태 리셋
        if (lastBus.status === 'BEFORE_FIRST' || lastBus.status === 'AFTER_LAST') {
            lastNotificationState.lastBusSent = false;
        }
        return;
    }

    // --- 토큰 가져오기 (DB 비동기 주의!) ---
    // 🚨 중요: tokenModel이 DB를 쓰므로 await가 필수입니다!
    const tokens = await getAllTokens(); 
    
    if (tokens.length === 0) {
      console.log("[AUTO] 등록된 토큰이 없습니다.");
      return;
    }

    // --- 메시지 만들기 ---
    let title = "무당이 알림 🚌";
    let body = "";

    if (isLastBusSoon) {
        body += `막차가 ${minutesToNext}분 후 출발합니다! `;
        lastNotificationState.lastBusSent = true; // 발송 처리
    }
    if (shouldSendWeather) {
        body += `기상 악화로 운행 지연 가능성이 있습니다. `;
        lastNotificationState.weatherLevel = '지연';
    }
    if (shouldSendCrowded) {
        body += `정류장이 혼잡합니다. `;
    }

    lastNotificationState.lastSentTime = now; // 시간 기록

    console.log(`[AUTO] 알림 발송 시작 (${tokens.length}명): ${body}`);

    // --- 전체 발송 (병렬 처리) ---
    const promises = tokens.map(token => 
        sendNotificationToToken(token, title, body.trim())
    );
    const results = await Promise.allSettled(promises);
    const failed = results.filter((result) => result.status === 'rejected').length;

    if (failed > 0) {
      logger.warn('notification.send_failed', 'One or more notification sends failed.', {
        failed,
        total: tokens.length
      });
    }
    
    console.log("[AUTO] 발송 완료.");

  } catch (err) {
    console.error("[AUTO ERROR]", err.message);
  }
}

function startNotificationScheduler() {
  if (schedulerHandle) {
    return {
      started: false,
      reason: 'already_started'
    };
  }

  const fcmState = getFcmState();
  if (fcmState.status !== 'enabled') {
    if (fcmState.status === 'disabled') {
      logger.info('notification.disabled', 'Notification scheduler is disabled.', {
        status: fcmState.status,
        code: fcmState.code
      });
    } else {
      logger.warn('notification.unavailable', 'Notification scheduler is unavailable.', {
        status: fcmState.status,
        code: fcmState.code
      });
    }

    return {
      started: false,
      reason: fcmState.status
    };
  }

  schedulerHandle = setInterval(() => {
    checkAndSendAutoNotification();
  }, SCHEDULER_INTERVAL_MS);

  logger.info('scheduler.started', 'Notification scheduler started.', {
    intervalMs: SCHEDULER_INTERVAL_MS
  });

  return {
    started: true
  };
}

function stopNotificationScheduler() {
  if (!schedulerHandle) {
    return {
      stopped: false,
      reason: 'not_started'
    };
  }

  clearInterval(schedulerHandle);
  schedulerHandle = null;
  logger.info('scheduler.stopped', 'Notification scheduler stopped.');

  return {
    stopped: true
  };
}

function isNotificationSchedulerRunning() {
  return Boolean(schedulerHandle);
}

module.exports = {
  checkAndSendAutoNotification,
  startNotificationScheduler,
  stopNotificationScheduler,
  isNotificationSchedulerRunning
};
