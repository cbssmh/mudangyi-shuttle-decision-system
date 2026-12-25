// services/weatherService.js 
const axios = require('axios');
const logger = require('../utils/logger');

// 기본 좌표 (가천대)
const DEFAULT_LAT = 37.4505;
const DEFAULT_LON = 127.1299;

// [보조 함수] 날씨 데이터를 분석해서 상태(Level)를 결정
function decideBusStatus(weatherData) {
    // 데이터가 없을 경우 0으로 처리 (안전장치)
    const rain1h = weatherData.rain?.['1h'] ?? 0;
    const snow1h = weatherData.snow?.['1h'] ?? 0;
    const wind = weatherData.wind?.speed ?? 0;
    const visibility = weatherData.visibility ?? 10000;

    let level = '정상';
    let reason = '기상 상태 양호, 정상 운행 중입니다.';
    let reasonCode = 'WEATHER_NORMAL';

    // 1. 지연 기준 (폭우, 폭설, 강풍, 안개)
    if (rain1h >= 10) {
        level = '지연';
        reason = '⛈️ 폭우/폭설/강풍으로 인해 운행이 지연될 수 있습니다.';
        reasonCode = 'HEAVY_RAIN';
    }
    else if (snow1h >= 5) {
        level = '지연';
        reason = '⛈️ 폭우/폭설/강풍으로 인해 운행이 지연될 수 있습니다.';
        reasonCode = 'HEAVY_SNOW';
    }
    else if (wind >= 15) {
        level = '지연';
        reason = '⛈️ 폭우/폭설/강풍으로 인해 운행이 지연될 수 있습니다.';
        reasonCode = 'STRONG_WIND';
    }
    else if (visibility < 200) {
        level = '지연';
        reason = '⛈️ 폭우/폭설/강풍으로 인해 운행이 지연될 수 있습니다.';
        reasonCode = 'LOW_VISIBILITY';
    }
    // 2. 주의 기준
    else if (rain1h >= 1) {
        level = '주의';
        reason = '☂️ 눈/비 또는 안개로 인해 서행 운전 중입니다.';
        reasonCode = 'RAIN';
    }
    else if (snow1h >= 1) {
        level = '주의';
        reason = '☂️ 눈/비 또는 안개로 인해 서행 운전 중입니다.';
        reasonCode = 'SNOW';
    }
    else if (wind >= 10) {
        level = '주의';
        reason = '☂️ 눈/비 또는 안개로 인해 서행 운전 중입니다.';
        reasonCode = 'WIND';
    }
    else if (visibility < 1000) {
        level = '주의';
        reason = '☂️ 눈/비 또는 안개로 인해 서행 운전 중입니다.';
        reasonCode = 'LOW_VISIBILITY';
    }

    return { level, reason, reasonCode, detail: { rain1h, snow1h, wind, visibility } };
}

function getSourceUpdatedAt(weatherData) {
    if (!Number.isFinite(weatherData.dt)) {
        return undefined;
    }

    const sourceDate = new Date(weatherData.dt * 1000);
    if (Number.isNaN(sourceDate.getTime())) {
        return undefined;
    }

    return sourceDate.toISOString();
}

// [메인 함수] 실제 API 호출
const getBusWeatherStatus = async (lat, lon) => {
    // 1. API 키 가져오기
    const apiKey = process.env.OPENWEATHER_API_KEY;
    if (!apiKey) throw new Error("API Key가 .env 파일에 없습니다.");

    // 2. 좌표 설정
    const targetLat = lat ?? DEFAULT_LAT;
    const targetLon = lon ?? DEFAULT_LON;

    // 3. URL 생성
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${targetLat}&lon=${targetLon}&appid=${apiKey}&units=metric&lang=kr`;

    try {
        // 4. 진짜 API 요청 보내기
        const response = await axios.get(url, { timeout: 5000 });
        const data = response.data;

        // 5. 상태 판별 로직 수행
        const status = decideBusStatus(data);
        const sourceUpdatedAt = getSourceUpdatedAt(data);
        const evaluatedAt = new Date().toISOString();

        // 6. 결과 반환
        const result = {
            level: status.level,       // '정상', '주의', '지연'
            reasonCode: status.reasonCode,
            reason: status.reason,
            temp: data.main.temp,
            weatherDesc: data.weather[0].description, // '맑음', '비' 등
            detail: status.detail,
            updatedAt: evaluatedAt,
            evaluatedAt
        };

        if (sourceUpdatedAt) {
            result.sourceUpdatedAt = sourceUpdatedAt;
        }

        return result;

    } catch (error) {
        logger.warn('weather.request_failed', 'OpenWeather request failed.', {
            reason: error.response ? error.response.status : error.code || error.message
        });
        throw error;
    }
};

module.exports = { getBusWeatherStatus, decideBusStatus, getSourceUpdatedAt };
