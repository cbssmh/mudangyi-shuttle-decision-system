// 지도 표시. 실패해도 위쪽 안내(status.js)는 계속 동작한다.
(function () {
  const busState = document.getElementById('bus-state');
  let map = null;
  const markers = {};

  const busRouteCoords = [
      [37.450983, 127.127464], [37.450786, 127.127474], [37.450426, 127.127623], [37.450418, 127.127690],
      [37.450370, 127.127870], [37.450347, 127.128077], [37.450032, 127.129233], [37.449908, 127.129731],
      [37.449889, 127.129785], [37.449892, 127.129871], [37.449930, 127.129929], [37.450012, 127.129994],
      [37.450582, 127.130241], [37.450899, 127.130335], [37.450882, 127.130319], [37.450940, 127.130360],
      [37.450946, 127.130389], [37.450996, 127.130476], [37.451029, 127.130543], [37.451154, 127.130843],
      [37.452123, 127.131391], [37.452151, 127.131412], [37.452243, 127.131526], [37.452292, 127.131680],
      [37.452481, 127.132171], [37.453018, 127.133602], [37.453172, 127.133779], [37.453450, 127.134142],
      [37.453517, 127.134284], [37.453573, 127.134522], [37.453700, 127.134692], [37.453715, 127.134705],
      [37.453810, 127.134777], [37.453973, 127.134828], [37.454118, 127.134833], [37.454331, 127.134808],
      [37.455065, 127.134729], [37.455504, 127.134697], [37.455424, 127.134538], [37.455217, 127.134556],
      [37.455125, 127.134651], [37.454824, 127.134685], [37.454112, 127.134768], [37.454021, 127.134760],
      [37.453830, 127.134706], [37.453751, 127.134639], [37.453737, 127.134622], [37.453618, 127.134434],
      [37.453460, 127.134072], [37.453372, 127.133955], [37.453169, 127.133681], [37.453020, 127.133482],
      [37.452616, 127.132400], [37.452382, 127.131854], [37.452298, 127.131429], [37.451990, 127.131227],
      [37.452038, 127.131096], [37.452331, 127.130893], [37.452588, 127.130667], [37.452617, 127.130448],
      [37.452549, 127.130197], [37.452428, 127.129947], [37.452057, 127.129465], [37.451929, 127.128773],
      [37.451921, 127.128733], [37.451882, 127.128401], [37.451754, 127.127435], [37.451513, 127.127478],
      [37.451064, 127.127468], [37.450983, 127.127464]
  ];

  const stationConfigs = [
      {lat: 37.450983, lng: 127.127464, name: '반도체<br>대학'},
      {lat: 37.452292, lng: 127.131680, name: '교육<br>대학원'},
      {lat: 37.453573, lng: 127.134522, name: '운동장<br>입구'},
      {lat: 37.455424, lng: 127.134538, name: 'IT대학<br>(도착)'},
      {lat: 37.455217, lng: 127.134556, name: 'IT대학<br>(출발)'},
      {lat: 37.453392, lng: 127.133955, name: '무당이<br>삼거리'},
      {lat: 37.452636, lng: 127.132400, name: '중앙<br>도서관'},
      {lat: 37.451921, lng: 127.128733, name: '예술<br>대학'},
      {lat: 37.451754, lng: 127.127435, name: '글로벌<br>센터'},
  ];

  if (window.L) {
    document.getElementById('map-fallback').remove();
    map = L.map('map', { zoomControl: false }).setView([37.4505, 127.1299], 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    [[38, 40, '#343a40'], [66, 70, '#343a40'], [0, 39, '#fa5252'], [39, 67, '#228be6']]
      .forEach(([from, to, color]) => L.polyline(busRouteCoords.slice(from, to), { color, weight: 6, opacity: 0.8 }).addTo(map));

    stationConfigs.forEach(({ lat, lng, name }) => {
      const icon = L.divIcon({ className: '', html: `<div class="map-label">${name}</div>`, iconSize: null, iconAnchor: [30, 30] });
      L.marker([lat, lng], { icon }).addTo(map);
    });
  }

  function removeMarker(id) {
    map.removeLayer(markers[id]);
    delete markers[id];
  }

  function drawBuses(buses) {
    if (!map) return;

    const visible = new Set(buses.map((bus) => bus.bus_id));
    Object.keys(markers).filter((id) => !visible.has(id)).forEach(removeMarker);

    buses.forEach((bus) => {
      const image = bus.bus_id === 'Gachon-Bus-105' ? '/icons/lunch_bus.png' : '/icons/default_bus.png';
      const icon = L.divIcon({
        className: '',
        html: `<div class="bus-marker"><img src="${image}" alt="버스"><span>${Number(bus.passenger_count)}</span></div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 35]
      });
      const popup = document.createElement('div');
      popup.textContent = bus.is_lunch_mode
        ? `${bus.bus_id}: 운행시간이 아닙니다`
        : `${bus.bus_id}: 탑승 ${bus.passenger_count}명`;
      const position = [bus.current_lat, bus.current_lng];

      if (markers[bus.bus_id]) {
        markers[bus.bus_id].setLatLng(position).setIcon(icon).setPopupContent(popup);
      } else {
        markers[bus.bus_id] = L.marker(position, { icon, zIndexOffset: 2000 }).bindPopup(popup).addTo(map);
      }
    });
  }

  async function refreshBuses() {
    let live = [];
    try {
      const result = await window.getJson('/api/bus/info');
      live = result.data.filter((bus) => !bus.is_stale);
      busState.textContent = live.length ? `실시간 버스 ${live.length}대` : '실시간 버스 정보 없음';
    } catch (error) {
      busState.textContent = '버스 정보를 불러오지 못했습니다';
    }
    // 실패하거나 오래되면 마커를 지운다.
    drawBuses(live);
  }

  refreshBuses();
  setInterval(refreshBuses, 5000);
})();
