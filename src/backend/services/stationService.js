// services/stationService.js
// index.ejs연동 완료

const busModel = require('../models/busModel'); // 버스 상태 업데이트를 위해 모델 사용

// 최대 탑승 인원 설정 (버스 서비스와 동일한 정책을 공유할 수 있음)
const MAX_PASSENGERS = 45;

/**
 * 정류장에서의 인원 증감 및 점심 모드 상태 변경을 처리합니다.
 * @param {string} busId - 버스 ID
 * @param {number} countChange - 인원 변화량 (탑승 시 +N, 하차 시 -N)
 * @param {boolean} is_lunch_mode - 점심 모드 상태 (정류장 센서에서 전달받음)
 * @returns {Promise<Object>} 처리 결과
 */
const handlePassengerCountUpdate = async (busId, countChange, is_lunch_mode) => {
    // 1. 유효성 검사 및 정책 판단 (Service Layer)
    // 모델을 통해 DB에서 현재 인원을 가져오고 트랜잭션 내에서 업데이트
    try {
        // 2. DB 업데이트 전에, 현재 상태를 먼저 조회합니다.
        const currentBus = await busModel.getBusStatus(busId);

        if (!currentBus) {
            throw new Error("Bus not found");
        }

        // 3. 미리 계산해봅니다. (현재 인원 + 변화량)
        const nextCount = currentBus.passenger_count + countChange;

        // 4. 유효성 검사 (0명 미만이거나 45명 초과면 업데이트 거부)
        if (nextCount < 0 || nextCount > MAX_PASSENGERS) {
            console.warn(`[정책 위반] 버스 ${busId}: ${nextCount}명은 불가능합니다. (업데이트 차단됨)`);
            
            // 에러를 던지지 않고, '실패' 메시지만 리턴해서 서버가 죽지 않게 처리
            return { 
                success: false, 
                message: `Invalid passenger count: ${nextCount}. Update blocked.` 
            };
        }

        const result = await busModel.updateBusStatusOnly(busId, countChange, is_lunch_mode);

        return {
            busId,
            new_passengers: result.newPassengers,
            count_change: countChange,
            is_lunch_mode,
            message: "Passenger count and status updated successfully."
        };

    } catch (error) {
        console.error(`[Station Service Error] ${error.message}`);
        if (error.message === "Bus not found" || error.message.includes("not found")) {
            throw new Error(`Bus ID ${busId} not found.`);
        }
        throw new Error("Failed to update passenger count.");
    }
};

module.exports = {
    handlePassengerCountUpdate
};