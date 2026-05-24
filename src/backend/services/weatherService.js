// services/weatherService.js 
// index.ejs연동 완료
const axios = require('axios'); // 필수: 실제 통신용

// 기본 좌표 (가천대)
const DEFAULT_LAT = 37.4505;
const DEFAULT_LON = 127.1299;

// [보조 함수] 날씨 데이터를 분석해서 상태(Level)를 결정
function decideBusStatus(weatherData) {
    // 데이터가 없을 경우 0으로 처리 (안전장치)
    const rain1h = (weatherData.rain && weatherData.rain['1h']) || 0;
    const snow1h = (weatherData.snow && weatherData.snow['1h']) || 0;
    const wind = weatherData.wind.speed || 0;
    const visibility = weatherData.visibility || 10000;

    let level = '정상';
    let reason = '기상 상태 양호, 정상 운행 중입니다.';

    // 1. 지연 기준 (폭우, 폭설, 강풍, 안개)
    if (rain1h >= 10 || snow1h >= 5 || wind >= 15 || visibility < 200) {
        level = '지연';
        reason = '⛈️ 폭우/폭설/강풍으로 인해 운행이 지연될 수 있습니다.';
    }
    // 2. 주의 기준
    else if (rain1h >= 1 || snow1h >= 1 || wind >= 10 || visibility < 1000) {
        level = '주의';
        reason = '☂️ 눈/비 또는 안개로 인해 서행 운전 중입니다.';
    }

    return { level, reason, detail: { rain1h, snow1h, wind, visibility } };
}

// [메인 함수] 실제 API 호출
const getBusWeatherStatus = async (lat, lon) => {
    // 1. API 키 가져오기
    const apiKey = process.env.OPENWEATHER_API_KEY;
    if (!apiKey) throw new Error("API Key가 .env 파일에 없습니다.");

    // 2. 좌표 설정
    const targetLat = lat || DEFAULT_LAT;
    const targetLon = lon || DEFAULT_LON;

    // 3. URL 생성
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${targetLat}&lon=${targetLon}&appid=${apiKey}&units=metric&lang=kr`;

    try {
        // 4. 진짜 API 요청 보내기
        const response = await axios.get(url);
        const data = response.data;

        // 5. 상태 판별 로직 수행
        const status = decideBusStatus(data);

        // 6. 결과 반환
        return {
            level: status.level,       // '정상', '주의', '지연'
            reason: status.reason,
            temp: data.main.temp,
            weatherDesc: data.weather[0].description, // '맑음', '비' 등
            detail: status.detail,
            updatedAt: new Date().toISOString()
        };

    } catch (error) {
        // 401 에러 등이 나면 여기서 잡힘
        console.error("💥 [Real Mode] API 호출 실패:", error.response ? error.response.status : error.message);
        throw error; // 컨트롤러에게 에러를 던짐
    }
};

module.exports = { getBusWeatherStatus };