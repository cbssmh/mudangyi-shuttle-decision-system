require('dotenv').config(); // [추가] FCM, 날씨 API 키 로딩을 위해 최상단에 추가

const app = require('./app');
const { getPool } = require('./config/db'); // [팀 코드 유지] DB 연결 확인용
const {
    startNotificationScheduler,
    stopNotificationScheduler
} = require('./services/autoNotificationService'); // [추가] 알림 서비스
const logger = require('./utils/logger');


// [팀 코드 유지] 포트 번호 65025 (팀 규칙 준수)
const PORT = process.env.PORT || 65025;

function closeHttpServer(server) {
    return new Promise((resolve, reject) => {
        server.close((error) => {
            if (error) {
                reject(error);
                return;
            }
            resolve();
        });
    });
}

function createShutdownHandler(server, pool = getPool()) {
    let shutdownInProgress = false;

    return async (signal = 'UNKNOWN') => {
        if (shutdownInProgress) {
            return false;
        }

        shutdownInProgress = true;
        logger.info('graceful_shutdown.started', 'Graceful shutdown started.', { signal });

        try {
            const schedulerResult = stopNotificationScheduler();
            if (schedulerResult.stopped === false) {
                logger.info('notification.disabled', 'Notification scheduler already disabled or not running.');
            }
            await closeHttpServer(server);
            logger.info('http_server.closed', 'HTTP server closed.');
            await pool.end();
            logger.info('database_pool.closed', 'Database pool closed.');
            logger.info('graceful_shutdown.completed', 'Graceful shutdown completed.');
            return true;
        } catch (error) {
            logger.error('graceful_shutdown.failed', 'Graceful shutdown failed.', {
                reason: error.code || error.message
            });
            return false;
        }
    };
}

const startServer = async () => {
    try {
        // 1. DB 연결 테스트 (팀 코드 유지)
        // 서버 켜기 전에 DB가 살아있는지 먼저 확인하는 안전장치입니다.
        const conn = await getPool().getConnection();
        logger.info('database.ready', 'Database connection checked.');
        conn.release();

        // 2. 서버 실행 (팀 코드 유지)
        // '0.0.0.0'은 외부에서 접속 가능하게 하는 설정이므로 필수입니다.
        const server = app.listen(PORT, '0.0.0.0', () => {
            logger.info('server.started', 'Server started.', {
                port: Number(PORT),
                host: '0.0.0.0'
            });
            startNotificationScheduler();
        });

        const shutdown = createShutdownHandler(server);
        process.on('SIGINT', () => {
            shutdown('SIGINT').then(() => process.exit(0));
        });
        process.on('SIGTERM', () => {
            shutdown('SIGTERM').then(() => process.exit(0));
        });

        return server;

    } catch (err) {
        logger.error('server.start_failed', 'Server start failed.', {
            reason: err.code || err.message
        });
        return null;
    }
};

if (require.main === module) {
    startServer();
}

module.exports = {
    startServer,
    createShutdownHandler,
    closeHttpServer
};
