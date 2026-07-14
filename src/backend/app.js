const express = require('express');
const path = require('path');
const cors = require('cors');

// [기존 팀원 라우트]
const busRoute = require('./routes/busRoute');
const stationRoute = require('./routes/stationRoute');
const lunchRoute = require('./routes/lunchRoutes');
const weatherRoute = require('./routes/weatherRoutes');
const waitingRoute = require('./routes/waitingRoute');
const { getLastBusInfo } = require('./services/lastBusService');
const notificationRoutes = require('./routes/notificationRoutes');
const healthRoute = require('./routes/healthRoute');
const notFoundHandler = require('./middlewares/notFoundHandler');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// [기존 뷰 엔진 설정 유지]
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// [미들웨어 설정]
app.use(cors());
app.use(express.json());

// [✅ 중요: public 폴더 정적 경로 추가] 
// (이 줄이 있어야 fcm.html과 서비스워커가 작동합니다!)
app.use(express.static(path.join(__dirname, 'public')));

// [기존 메인 페이지]
app.get('/', (req, res) => {
    // 1. 서비스에게 "지금 막차 상태 어때?" 물어보고 데이터 받기
    const busInfo = getLastBusInfo();

    // 2. index.ejs를 그릴 때 busInfo 짐꾸러미를 같이 보냄
    res.render('index', { 
        busInfo: busInfo 
    });
});

app.get('/app', (req, res) => {
    // 1. 서비스에게 "지금 막차 상태 어때?" 물어보고 데이터 받기
    const busInfo = getLastBusInfo();

    // 2. index.ejs를 그릴 때 busInfo 짐꾸러미를 같이 보냄
    res.render('indexApp', { 
        busInfo: busInfo 
    });
});

// [라우트 연결]
app.use('/api/bus', busRoute);
app.use('/api/station', stationRoute);
app.use('/api/lunch', lunchRoute);
app.use('/api/weather', weatherRoute);
app.use('/api', waitingRoute);
app.use('/health', healthRoute);

// [✅ 알림 라우트 연결]
// 팀 코드에는 '/api/notification'으로 되어 있었으나, 
// fcm.html 코드를 수정하지 않고 바로 쓰기 위해 로컬처럼 '/api'로 통일했습니다.
// (호출 주소: /api/register-token)
app.use('/api', notificationRoutes); 

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
