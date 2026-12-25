const crypto = require('crypto');
const AppError = require('../errors/AppError');

const digest = (value) => crypto.createHash('sha256').update(value).digest();

// 데이터를 바꾸는 API 보호. 키를 설정하지 않으면 쓰기를 전부 막는다.
function requireApiKey(req, res, next) {
    const expected = process.env.WRITE_API_KEY;

    if (!expected) {
        return next(new AppError('Write API is disabled.', 503, 'WRITE_API_DISABLED'));
    }

    const provided = req.get('x-api-key') || '';

    if (!crypto.timingSafeEqual(digest(provided), digest(expected))) {
        return next(new AppError('A valid API key is required.', 401, 'UNAUTHORIZED'));
    }

    return next();
}

module.exports = requireApiKey;
