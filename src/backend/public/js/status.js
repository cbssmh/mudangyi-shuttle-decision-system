// 막차·날씨 안내. 지도 라이브러리 없이 동작한다.
(function () {
  const $ = (id) => document.getElementById(id);
  let schedule = null;

  async function getJson(url) {
    // AbortSignal.timeout은 오래된 WebView에 없어서 직접 만든다.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }
  window.getJson = getJson;

  function renderSchedule() {
    const texts = {
      UNCONFIRMED: '오늘은 운행 여부를 확인해야 합니다',
      AFTER_LAST: '오늘 운행이 끝났습니다'
    };
    let headline = '시간표를 불러오지 못했습니다';

    if (schedule) {
      headline = texts[schedule.status]
        || `다음 출발 ${schedule.nextBusTime} (${schedule.minutesToNext}분 뒤)`;
    }

    $('next-bus').textContent = headline;
    $('last-bus-banner').hidden = !(schedule && schedule.isLastBus);

    const walk = Number($('walk-minutes').value);
    $('compare').textContent = walk > 0 && schedule && schedule.minutesToNext !== null
      ? `버스 출발까지 ${schedule.minutesToNext}분 · 걸어서 ${walk}분`
      : '';
  }

  async function refreshSchedule() {
    try {
      schedule = await getJson('/api/bus/last');
    } catch (error) {
      schedule = null;
    }
    renderSchedule();
  }

  async function refreshWeather() {
    try {
      const data = await getJson('/api/weather/bus-status');
      $('weather').textContent = `날씨 ${data.level} ${data.temp}°C`;
    } catch (error) {
      $('weather').textContent = '날씨 모름';
    }
  }

  // 저장소를 못 쓰는 환경에서도 화면은 동작해야 한다.
  try {
    $('walk-minutes').value = localStorage.getItem('walkMinutes') || '';
  } catch (error) { /* 무시 */ }

  $('walk-minutes').addEventListener('input', () => {
    try {
      localStorage.setItem('walkMinutes', $('walk-minutes').value);
    } catch (error) { /* 무시 */ }
    renderSchedule();
  });

  refreshSchedule();
  refreshWeather();
  setInterval(refreshSchedule, 15000);
  setInterval(refreshWeather, 300000);
})();
