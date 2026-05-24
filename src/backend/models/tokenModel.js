// models/tokenModel.js

// 🔴 수정 전: const pool = require('../config/db'); 
// 🟢 수정 후: 중괄호 {}를 사용해 pool 속성만 쏙 꺼내와야 합니다.
const { pool } = require('../config/db'); 

// 토큰 저장 (있으면 업데이트, 없으면 추가)
async function addToken(token, deviceInfo) {
  try {
    const sql = `
      INSERT INTO fcm_tokens (token, device_info)
      VALUES (?, ?)
      ON DUPLICATE KEY UPDATE device_info = VALUES(device_info), updated_at = NOW()
    `;
    // deviceInfo가 객체면 문자열로 변환, 문자열이면 그대로 사용
    const infoStr = typeof deviceInfo === 'object' ? JSON.stringify(deviceInfo) : deviceInfo;
    
    const [result] = await pool.query(sql, [token, infoStr]);
    return result;
  } catch (err) {
    console.error('[DB Error] addToken:', err.message);
    throw err;
  }
}

// 전체 토큰 조회
async function getAllTokens() {
  try {
    const [rows] = await pool.query('SELECT token FROM fcm_tokens');
    return rows.map(row => row.token);
  } catch (err) {
    console.error('[DB Error] getAllTokens:', err.message);
    return [];
  }
}

module.exports = { addToken, getAllTokens };