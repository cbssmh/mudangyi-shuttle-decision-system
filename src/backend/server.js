require('dotenv').config(); // [추가] FCM, 날씨 API 키 로딩을 위해 최상단에 추가

const app = require('./app');
const { getPool } = require('./config/db'); // [팀 코드 유지] DB 연결 확인용
const { checkAndSendAutoNotification } = require('./services/autoNotificationService'); // [추가] 알림 서비스


// [팀 코드 유지] 포트 번호 65025 (팀 규칙 준수)
const PORT = process.env.PORT || 65025;

const startServer = async () => {
    try {
        // 1. DB 연결 테스트 (팀 코드 유지)
        // 서버 켜기 전에 DB가 살아있는지 먼저 확인하는 안전장치입니다.
        const conn = await getPool().getConnection();
        console.log(" DB Connection Checked");
        conn.release();

        // 2. 서버 실행 (팀 코드 유지)
        // '0.0.0.0'은 외부에서 접속 가능하게 하는 설정이므로 필수입니다.
        app.listen(PORT, '0.0.0.0', () => { 
            console.log(` 서버 실행 중: http://localhost:${PORT}`);

            // ------------------------------
            // 🔔 [추가] 자동 알림 스케줄러
            // ------------------------------
            console.log(" 자동 알림 스케줄러 시작됨 (1분 간격)");
            
            // (선택사항) 서버 켜자마자 한번 실행해보고 싶으면 주석 해제
            // checkAndSendAutoNotification();

            // 60초(1분)마다 자동 체크
            setInterval(() => {
                checkAndSendAutoNotification();
            }, 60 * 1000);
        });

    } catch (err) {
        console.error(" 서버 시작 실패 (DB 연결 오류 등):", err);
    }
};

startServer();
