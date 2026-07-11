const express = require('express');
const router = express.Router();

// 우리가 만든 모델과 서비스 가져오기
const { addToken, getAllTokens } = require('../models/tokenModel');
const { sendNotificationToToken } = require('../services/fcmService');
const {
    registerTokenSchema,
    sendNotificationSchema,
    validateBody
} = require('../validators/requestValidators');
const AppError = require('../errors/AppError');

// [1] 토큰 등록 API
// (fcm.html에서 /api/register-token 으로 요청함)
router.post('/register-token', validateBody(registerTokenSchema), async (req, res, next) => {
    const { token, deviceInfo } = req.validatedBody;
    try {
        // DB에 저장 (중복이면 업데이트)
        const result = await addToken(token, deviceInfo || null);
        
        // MariaDB INSERT 결과 확인 (affectedRows가 1 이상이면 성공)
        const isSuccess = result.affectedRows > 0;

        res.json({
            success: true,
            message: isSuccess ? "Token registered/updated" : "No changes made"
        });

    } catch (error) {
        console.error('[Notification Register Error]', error);
        return next(error);
    }
});

// [2] 알림 전송 API (테스트용)
// (Postman이나 cURL로 /api/send-notification 요청 시 사용)
router.post('/send-notification', validateBody(sendNotificationSchema), async (req, res, next) => {
    const { title, body } = req.validatedBody;
    try {
        // 모든 토큰 가져오기
        const tokens = await getAllTokens();
        
        if (tokens.length === 0) {
            return res.json({ success: true, count: 0, message: "No tokens found" });
        }

        console.log(`[Manual Send] Sending to ${tokens.length} devices...`);

        // 병렬 전송
        const promises = tokens.map(token => 
            sendNotificationToToken(token, title, body).catch(e => {
                console.error(`Failed to send to ${token.slice(0, 10)}...`);
            })
        );

        await Promise.allSettled(promises);

        res.json({ success: true, count: tokens.length, message: "Notification sent" });

    } catch (error) {
        console.error('[Notification Send Error]', error);
        return next(new AppError('Notification send failed.', 500, 'SEND_FAILED'));
    }
});

module.exports = router;
