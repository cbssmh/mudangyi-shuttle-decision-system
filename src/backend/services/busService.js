// services/busService.js
// index.ejs연동 완료
const busModel = require('../models/busModel');
const MAX_PASSENGERS = 45;

/**
 * 버스 GPS 위치 및 상태 갱신 요청을 처리합니다.
 * @param {string} busId - 버스 ID
 * @param {number} latitude - 위도
 * @param {number} longitude - 경도
 * @param {number} currentPassengers - 현재 탑승 인원 **(변수명 변경)**
 * @param {boolean} isLunchMode - 점심 모드 여부 **(변수명 변경)**
 * @returns {Promise<Object>} 처리 결과
 */
const handleLocationUpdate = async (busId, latitude, longitude, currentPassengers, isLunchMode) => {
    // 1. 비즈니스 로직: 승객 수 유효성 검사
    if (currentPassengers < 0 || currentPassengers > MAX_PASSENGERS) {
        throw new Error(`Invalid passenger count: ${currentPassengers}. Must be between 0 and ${MAX_PASSENGERS}.`);
    }
    
    // 2. Model 계층 호출 (변수명 일치)
    const success = await busModel.updateBusLocationAndStatus(
        busId,
        latitude,
        longitude,
        currentPassengers, // 카멜 케이스 사용
        isLunchMode        // 카멜 케이스 사용
    );
    
    // 3. 결과 처리
    if (!success) {
        throw new Error("Location update failed during DB transaction.");
    }
    
    return {
        busId,
        message: "Bus location and status updated successfully."
    };
};

/**
 * 모든 버스의 최신 상태 정보를 조회합니다.
 * @returns {Promise<Array<Object>>} 모든 버스의 상태 정보 배열
 */
const getBusStatuses = async () => {
    // 모델에서 직접 조회
    // *주의: model에서 DB 결과를 그대로 반환한다면, 여기서 snake_case 결과를 받게 됩니다.*
    return await busModel.getAllBusStatuses();
};

module.exports = {
    handleLocationUpdate,
    getBusStatuses
};