// models/busModel.js
const { getPool } = require('../config/db');

const MAX_PASSENGERS = 45;

/**
 * 버스의 최신 위치 및 상태를 갱신하고, 이동 이력을 저장하는 트랜잭션 로직.
 * bus_status (최신 상태)와 bus_log (이력) 테이블에 동시에 안전하게 기록합니다.
 * @param {string} busId - 버스 ID (PK)
 * @param {number} latitude - 위도
 * @param {number} longitude - 경도
 * @param {number} passengerCount - 현재 탑승 인원 
 * @param {boolean} isLunchMode - 점심 모드 여부
 * @returns {Promise<boolean>} 갱신 성공 여부
 */
const updateBusLocationAndStatus = async (busId, latitude, longitude, passengerCount, isLunchMode) => {
    let conn;
    try {
        conn = await getPool().getConnection();
        await conn.beginTransaction(); // 트랜잭션 시작

        // 1. bus_log: 이동 이력 저장 (INSERT)
        // 주의: DB 컬럼명은 snake_case 유지
        const logQuery = `
            INSERT INTO bus_log (bus_id, lat, lng, passenger_count, is_lunch_mode, created_at)
            VALUES (?, ?, ?, ?, ?, NOW())
        `;
        // 배열 내 변수명은 camelCase로 전달
        await conn.query(logQuery, [busId, latitude, longitude, passengerCount, isLunchMode]);

        // 2. bus_status: 최신 상태 갱신 (UPSERT - INSERT ON DUPLICATE KEY UPDATE)
        // 주의: DB 컬럼명은 snake_case 유지
        const statusQuery = `
            INSERT INTO bus_status (bus_id, current_lat, current_lng, passenger_count, is_lunch_mode, last_updated)
            VALUES (?, ?, ?, ?, ?, NOW())
            ON DUPLICATE KEY UPDATE
                current_lat = VALUES(current_lat),
                current_lng = VALUES(current_lng),
                passenger_count = VALUES(passenger_count),
                is_lunch_mode = VALUES(is_lunch_mode),
                last_updated = VALUES(last_updated)
        `;
        // 배열 내 변수명은 camelCase로 전달
        await conn.query(statusQuery, [busId, latitude, longitude, passengerCount, isLunchMode]);

        await conn.commit(); // 트랜잭션 커밋
        return true;
    } catch (error) {
        if (conn) {
            await conn.rollback(); // 오류 발생 시 롤백
        }
        console.error("트랜잭션 실패 (버스 위치/상태 갱신):", error);
        throw new Error("DB 트랜잭션 오류"); // 서비스 레이어로 오류 전파
    } finally {
        if (conn) {
            conn.release(); // 연결 반환
        }
    }
};

// ---

/**
 * 모든 버스의 최신 상태 정보를 조회합니다.
 * **반환 시 데이터베이스 컬럼명(snake_case)을 코드 변수명(camelCase)으로 매핑하여 반환하는 것이 일반적입니다.**
 * 이 예시에서는 DB 결과를 그대로 반환하고, 상위 계층(Service)에서 매핑한다고 가정합니다.
 * @returns {Promise<Array<Object>>} 모든 버스의 상태 정보 배열
 */
const getAllBusStatuses = async () => {
    try {
        const query = 'SELECT bus_id, current_lat, current_lng, passenger_count, is_lunch_mode, last_updated FROM bus_status';
        const [rows] = await getPool().query(query);
        return rows;
    } catch (error) {
        console.error("모든 버스 상태 조회 실패:", error);
        throw new Error("DB 조회 오류");
    }
};

// ---

/**
 * 특정 버스의 상태 정보를 업데이트합니다 (인원 증감, 점심 모드).
 * @param {string} busId - 버스 ID
 * @param {number} passengerChange - 인원 변화량 (+ 또는 -)
 * @param {boolean} isLunchMode - 새로운 점심 모드 상태 **(변경됨)**
 * @returns {Promise<Object>} 업데이트된 결과 정보
 */
const updateBusStatusOnly = async (busId, passengerChange, isLunchMode) => {
    let conn;
    try {
        conn = await getPool().getConnection();
        await conn.beginTransaction();

        // 1. 현재 인원 및 위치 조회 (트랜잭션 내에서 안전하게)
        const selectQuery = 'SELECT passenger_count, current_lat, current_lng FROM bus_status WHERE bus_id = ? FOR UPDATE';
        const [rows] = await conn.query(selectQuery, [busId]);
        const busStatus = rows[0];

        if (!busStatus) {
            await conn.rollback();
            throw new Error("Bus not found");
        }
        
        // 조회된 DB 컬럼명(passenger_count)을 사용
        const newPassengers = busStatus.passenger_count + passengerChange; 

        if (newPassengers < 0 || newPassengers > MAX_PASSENGERS) {
            await conn.rollback();
            return {
                success: false,
                busId: busId,
                newPassengers: newPassengers,
                message: `Invalid passenger count: ${newPassengers}. Update blocked.`
            };
        }

        // 2. bus_status 업데이트
        const updateQuery = `
            UPDATE bus_status
            SET passenger_count = ?, is_lunch_mode = ?, last_updated = NOW()
            WHERE bus_id = ?
        `;
        // 배열 내 변수명은 camelCase로 전달
        const [result] = await conn.query(updateQuery, [newPassengers, isLunchMode, busId]);

        // 3. bus_log에 상태 변경 이력 기록 (위치 정보는 변경되지 않으므로 기존 값 사용)
        const logQuery = `
            INSERT INTO bus_log (bus_id, lat, lng, passenger_count, is_lunch_mode, created_at)
            VALUES (?, ?, ?, ?, ?, NOW())
        `;
        // 조회된 DB 컬럼명(current_lat, current_lng)을 사용하여 로그에 기록
        await conn.query(logQuery, [busId, busStatus.current_lat, busStatus.current_lng, newPassengers, isLunchMode]);


        await conn.commit();
        // 반환 시에도 JavaScript 컨벤션을 따르는 key 이름을 사용하는 것이 좋습니다.
        return {
            busId: busId,
            newPassengers: newPassengers,
            affectedRows: result.affectedRows
        };
    } catch (error) {
        // ... (오류 처리 로직은 동일)
        if (conn) {
            await conn.rollback();
        }
        console.error("버스 상태 업데이트 트랜잭션 실패:", error);
        if (error.message === "Bus not found") {
             throw error;
        }
        throw new Error("DB 트랜잭션 오류");
    } finally {
        if (conn) {
            conn.release();
        }
    }
};

/**
 * 특정 버스의 현재 상태(인원 등)를 조회합니다. (검증 로직용)
 * @param {string} busId 
 */
const getBusStatus = async (busId) => {
    try {
        const query = 'SELECT passenger_count, is_lunch_mode FROM bus_status WHERE bus_id = ?';
        // mysql2는 [rows] 배열 구조 분해 할당을 사용
        const [rows] = await getPool().query(query, [busId]);
        return rows[0]; // 버스 정보 객체 하나만 반환
    } catch (error) {
        console.error("버스 상태 조회 실패:", error);
        throw new Error("DB 조회 오류");
    }
};

module.exports = {
    updateBusLocationAndStatus,
    getAllBusStatuses,
    updateBusStatusOnly,
    getBusStatus
};
