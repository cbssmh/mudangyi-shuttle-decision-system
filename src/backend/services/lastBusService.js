// services/lastBusService.js

// 시간 → 분 변환
function timeToMinutes(h, m) {
  return h * 60 + m;
}

// 분 → "HH:MM"
function minutesToHHMM(min) {
  const h = String(Math.floor(min / 60)).padStart(2, "0");
  const m = String(min % 60).padStart(2, "0");
  return `${h}:${m}`;
}

/**
 * 실제 셔틀 시간표 자동 생성
 * 규정 기반:
 *  - 운영시간 08:30 ~ 17:30
 *  - 10분 간격
 *  - 12:00 ~ 13:00 운휴
 */
function generateTimetable() {
  const start = timeToMinutes(8, 30);
  const end = timeToMinutes(17, 30);
  const interval = 10; // 10분 간격

  const lunchStart = timeToMinutes(12, 0);
  const lunchEnd = timeToMinutes(13, 0);

  let timetable = [];

  for (let t = start; t <= end; t += interval) {
    // 12:00~13:00 운휴
    if (t >= lunchStart && t < lunchEnd) continue;

    timetable.push(minutesToHHMM(t));
  }

  return timetable;
}

// 실제 시간표
const TIMETABLE = generateTimetable();

/**
 * 현재 시간 기준 막차 정보 계산
 */
function getLastBusInfo() {
  const now = new Date();
  const evaluatedAt = now.toISOString();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const timetableMinutes = TIMETABLE.map((t) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  });

  const first = timetableMinutes[0];
  const last = timetableMinutes[timetableMinutes.length - 1];

  // 1) 첫차 이전
  if (currentMinutes < first) {
    return {
      status: "BEFORE_FIRST",
      reasonCode: "BEFORE_FIRST_BUS",
      isLastBus: false,
      minutesToNext: first - currentMinutes,
      nextBusTime: minutesToHHMM(first),
      lastBusTime: minutesToHHMM(last),
      serverTime: evaluatedAt,
      evaluatedAt,
    };
  }

  // 2) 막차 이후
  if (currentMinutes > last) {
    return {
      status: "AFTER_LAST",
      reasonCode: "SERVICE_ENDED",
      isLastBus: false,
      minutesToNext: null,
      nextBusTime: null,
      lastBusTime: minutesToHHMM(last),
      serverTime: evaluatedAt,
      evaluatedAt,
    };
  }

  // 3) 운영 중 — 다음 버스 찾기
  let nextBus = null;
  for (let t of timetableMinutes) {
    if (t >= currentMinutes) {
      nextBus = t;
      break;
    }
  }

  const isLastBus = nextBus === last;

  return {
    status: isLastBus ? "LAST_BUS" : "NORMAL",
    reasonCode: isLastBus ? "FINAL_BUS" : "REGULAR_SERVICE",
    isLastBus,
    minutesToNext: nextBus - currentMinutes,
    nextBusTime: minutesToHHMM(nextBus),
    lastBusTime: minutesToHHMM(last),
    serverTime: evaluatedAt,
    evaluatedAt,
  };
}

module.exports = {
  getLastBusInfo,
  TIMETABLE,
  generateTimetable,
};
