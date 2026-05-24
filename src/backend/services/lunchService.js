// services/stationService.js
// index.ejs연동 완료
const axios = require('axios');
const cheerio = require('cheerio');

const CAFETERIA_URLS = {
    'vision_tower': { name: '비전타워 식당', url: 'https://www.gachon.ac.kr/kor/7347/subview.do' },
    'grad_school': { name: '교육대학원 식당', url: 'https://www.gachon.ac.kr/kor/7349/subview.do' },
    'dormitory': { name: '학생생활관 식당', url: 'https://www.gachon.ac.kr/kor/7350/subview.do' },
    'gym_medical': { name: '체육관(메디컬) 식당', url: 'https://www.gachon.ac.kr/kor/7351/subview.do' },
};

async function getLunchMenu(dateString, locationKey) {
    const locationInfo = CAFETERIA_URLS[locationKey];
    if (!locationInfo) return { menus: [], error: 'INVALID_LOCATION_KEY' };
    const url = locationInfo.url;
    const targetDateText = dateString.replace(/-/g, '.');

    try {
        const res = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36'
            }
        });

        const $ = cheerio.load(res.data);
        const menus = [];
        let found = false;

        // 1. TD/TH 순회 방식 (가장 정확한 탐색)
        $('td, th').each((i, el) => {
            if (found) return;

            const text = $(el).text().trim();

            if (text === targetDateText) {
                const $row = $(el).closest('tr');
                const cells = $row.find('td, th'); // td뿐만 아니라 th도 확인

                cells.each((idx, cell) => {
                    const cellText = $(cell).text().trim();

                    if (cellText === targetDateText) return;

                    if (cellText.length > 2) {
    const lines = cellText
        .split('\n')                                 // 줄 단위로 자르고
        .map(line => line.replace(/\s+/g, ' ').trim()) // 각 줄 안만 정리
        .filter(line => line.length > 0);              // 빈 줄 제거

    const cleanMenu = lines.join('\n');  // 다시 줄바꿈 포함해서 합침
    menus.push(cleanMenu);
}

                });

                if (menus.length > 0) found = true;
            }
        });

        // 2. 전체 TR 순회 방식 (보험용)
        if (!found) {
            $('tbody tr').each((i, el) => {
                const rowText = $(el).text();
                if (rowText.includes(targetDateText)) {
    const cleanText = rowText
        .replace(targetDateText, '')
        .split('\n')
        .map(line => line.replace(/\s+/g, ' ').trim())
        .filter(line => line.length > 0)
        .join('\n');

    if (cleanText.length > 5) menus.push(cleanText);
    found = true;
    return false;
}

            });
        }

        return {
            date: dateString,
            location: locationInfo.name,
            menus,
            error: null
        };

    } catch (err) {
        // 크롤링 자체의 에러(네트워크, 404 등) 처리
        return { date: dateString, location: locationInfo.name, menus: [], error: err.message };
    }
}

async function getAllLunchMenus(dateString) {
    const tasks = Object.keys(CAFETERIA_URLS).map(async (key) => {
        const data = await getLunchMenu(dateString, key);
        return [key, data];
    });
    
    // 모든 크롤링 작업을 병렬로 실행
    const results = await Promise.all(tasks);
    
    const cafeterias = {};
    results.forEach(([key, data]) => {
        cafeterias[key] = { name: data.location, menus: data.menus, error: data.error };
    });
    
    return { date: dateString, cafeterias };
}

module.exports = { getLunchMenu, getAllLunchMenus, CAFETERIA_URLS };