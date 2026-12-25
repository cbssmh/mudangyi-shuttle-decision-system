// 셔틀 시간표 기반 막차 판단.
// 서버 시간대와 무관하게 항상 한국 시간(Asia/Seoul)으로 계산한다.

const KST_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});

function toKst(date) {
  const parts = Object.fromEntries(
    KST_FORMAT.formatToParts(date).map(({ type, value }) => [type, value])
  );

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: parts.weekday,
    minutes: Number(parts.hour) * 60 + Number(parts.minute)
  };
}

function minutesToHHMM(min) {
  const h = String(Math.floor(min / 60)).padStart(2, '0');
  const m = String(min % 60).padStart(2, '0');
  return `${h}:${m}`;
}

// 08:30~17:30, 10분 간격, 12:00~13:00 운휴. 공식 시간표와 대조하지 못한 값이다.
function generateTimetable() {
  const timetable = [];

  for (let t = 8 * 60 + 30; t <= 17 * 60 + 30; t += 10) {
    if (t >= 12 * 60 && t < 13 * 60) continue;
    timetable.push(minutesToHHMM(t));
  }

  return timetable;
}

const TIMETABLE = generateTimetable();
const TIMETABLE_MINUTES = TIMETABLE.map((time) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
});

// 운행 여부를 알 수 없는 날: 주말, 그리고 SHUTTLE_UNCONFIRMED_DATES(공휴일·방학 등)
function getUnconfirmedReason({ date, weekday }) {
  if (weekday === 'Sat' || weekday === 'Sun') return 'WEEKEND';

  const listed = (process.env.SHUTTLE_UNCONFIRMED_DATES || '')
    .split(',')
    .map((value) => value.trim());

  return listed.includes(date) ? 'LISTED_DATE' : null;
}

function getLastBusInfo(now = new Date()) {
  const kst = toKst(now);
  const base = {
    isLastBus: false,
    minutesToNext: null,
    nextBusTime: null,
    lastBusTime: TIMETABLE[TIMETABLE.length - 1],
    scheduleVerified: false,
    evaluatedAt: now.toISOString()
  };

  const unconfirmedReason = getUnconfirmedReason(kst);
  if (unconfirmedReason) {
    return { ...base, status: 'UNCONFIRMED', reasonCode: unconfirmedReason, lastBusTime: null };
  }

  const next = TIMETABLE_MINUTES.find((time) => time >= kst.minutes);

  if (next === undefined) {
    return { ...base, status: 'AFTER_LAST', reasonCode: 'SERVICE_ENDED' };
  }

  const upcoming = {
    ...base,
    minutesToNext: next - kst.minutes,
    nextBusTime: minutesToHHMM(next)
  };

  if (kst.minutes < TIMETABLE_MINUTES[0]) {
    return { ...upcoming, status: 'BEFORE_FIRST', reasonCode: 'BEFORE_FIRST_BUS' };
  }

  const isLastBus = next === TIMETABLE_MINUTES[TIMETABLE_MINUTES.length - 1];

  return {
    ...upcoming,
    isLastBus,
    status: isLastBus ? 'LAST_BUS' : 'NORMAL',
    reasonCode: isLastBus ? 'FINAL_BUS' : 'REGULAR_SERVICE'
  };
}

module.exports = { getLastBusInfo, generateTimetable, TIMETABLE };
