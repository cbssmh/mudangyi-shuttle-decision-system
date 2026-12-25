const assert = require('node:assert/strict');
const test = require('node:test');

const { getLastBusInfo } = require('../services/lastBusService');

// 2027-01-04는 월요일. 시각은 한국 시간으로 적고 서버 시간대와 무관하게 해석한다.
const monday = (time) => getLastBusInfo(new Date(`2027-01-04T${time}:00+09:00`));

const cases = [
    ['08:00', 'BEFORE_FIRST', 30, '08:30', false],
    ['08:35', 'NORMAL', 5, '08:40', false],
    ['12:05', 'NORMAL', 55, '13:00', false],
    ['17:25', 'LAST_BUS', 5, '17:30', true],
    ['17:30', 'LAST_BUS', 0, '17:30', true],
    ['17:31', 'AFTER_LAST', null, null, false]
];

for (const [time, status, minutesToNext, nextBusTime, isLastBus] of cases) {
    test(`KST ${time} on a weekday is ${status}`, () => {
        const info = monday(time);
        assert.equal(info.status, status);
        assert.equal(info.minutesToNext, minutesToNext);
        assert.equal(info.nextBusTime, nextBusTime);
        assert.equal(info.isLastBus, isLastBus);
    });
}

test('UTC instant is converted to Korean time (regression: showed service ended at 08:42 KST)', () => {
    const info = getLastBusInfo(new Date('2027-01-03T23:42:00Z'));
    assert.equal(info.status, 'NORMAL');
    assert.equal(info.nextBusTime, '08:50');
});

test('weekends are reported as unconfirmed, using the Korean date', () => {
    // UTC로는 금요일, 한국은 토요일
    const info = getLastBusInfo(new Date('2027-01-08T23:30:00Z'));
    assert.equal(info.status, 'UNCONFIRMED');
    assert.equal(info.reasonCode, 'WEEKEND');
    assert.equal(info.nextBusTime, null);
    assert.equal(info.isLastBus, false);
});

test('listed holiday dates are reported as unconfirmed', () => {
    const previous = process.env.SHUTTLE_UNCONFIRMED_DATES;
    process.env.SHUTTLE_UNCONFIRMED_DATES = '2027-01-01, 2027-01-04';
    try {
        assert.equal(monday('09:00').reasonCode, 'LISTED_DATE');
    } finally {
        if (previous === undefined) delete process.env.SHUTTLE_UNCONFIRMED_DATES;
        else process.env.SHUTTLE_UNCONFIRMED_DATES = previous;
    }
});
