// models/waitingModel.js
const { getPool } = require('../config/db');   // ✅ getPool 가져오기

// 전체 정류장 혼잡도
async function getAllStationsStatus() {
  const pool = getPool();                     // ✅ 풀 꺼내기
  const [rows] = await pool.query(
    `SELECT s.id, s.name,
            w.waiting_count, w.level_label, w.updated_at
     FROM station s
     LEFT JOIN station_waiting_status w
       ON s.id = w.station_id
     ORDER BY s.id`
  );
  return rows;
}

// 특정 정류장
async function getStationStatus(stationId) {
  const pool = getPool();                     // ✅ 풀 꺼내기
  const [rows] = await pool.query(
    `SELECT s.id, s.name,
            w.waiting_count, w.level_label, w.updated_at
     FROM station s
     LEFT JOIN station_waiting_status w
       ON s.id = w.station_id
     WHERE s.id = ?`,
    [stationId]
  );
  return rows[0] || null;
}

module.exports = { getAllStationsStatus, getStationStatus };
