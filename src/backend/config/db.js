// config/db.js (최종 통합 버전)
const mysql = require('mysql2/promise'); // MySQL2 Promise 드라이버 사용
require('dotenv').config();

// MySQL2 Connection Pool 생성
const pool = mysql.createPool({
    // .env 파일의 변수를 우선 사용합니다. 공개 저장소에는 실제 DB 계정을 남기지 않습니다.
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_DATABASE || 'mudangyi',
    port: process.env.DB_PORT || 3306,
    
    // 연결 설정
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    
    // [중요] 날짜/시간 데이터베이스 타입을 JavaScript Date 객체 대신 문자열로 변환하여 
    // 시간대(Timezone) 문제나 데이터 변형을 방지합니다.
    dateStrings: true 
});

// 기존 팀 코드의 호환성을 위한 함수
const getPool = () => {
    return pool;
};

module.exports = {
    pool,     // 새롭게 pool 객체를 직접 내보냄 (권장 방식)
    getPool,  // 기존 코드에서 getPool()로 사용하던 방식 유지
};
