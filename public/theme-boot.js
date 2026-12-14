/*
 * Bật giao diện mùa lễ (Giáng sinh, Tết) TRƯỚC khi trang vẽ, để màn chờ, màn kiểm tra bảo mật và toàn bộ trang
 * đã đúng tông màu ngay từ đầu. File riêng (không viết thẳng trong index.html) vì CSP của website không cho script nội tuyến.
 *
 * Ngày của từng mùa tính theo giờ Việt Nam (UTC+7). Bảng ngày phải GIỐNG HỆT bảng trong src/data/seasons.js và api/og.js
 * (xem hướng dẫn đổi ngày ở đầu src/data/seasons.js; `npm test` sẽ báo nếu ba nơi bị lệch).
 * Xem thử: thêm ?theme=xmas hoặc ?theme=tet vào địa chỉ để bật, ?theme=normal để tắt (nhớ trong tab đó). Bỏ lựa chọn: ?theme=auto.
 */
(function () {
  try {
    // SEASONS-TABLE-BEGIN
    var SEASONS = [
      { id: 'xmas', from: [12, 1], to: [1, 24] },
      { id: 'tet', from: [2027, 1, 25], to: [2027, 2, 21] },
      { id: 'tet', from: [2028, 1, 25], to: [2028, 2, 10] },
    ];
    // SEASONS-TABLE-END

    // Giao diện riêng của từng mùa (màu thanh địa chỉ trên điện thoại, biểu tượng tab). Mùa nào không khai báo biểu tượng thì giữ biểu tượng thường.
    var LOOK = {
      xmas: { color: '#C72A5C', icon: '/images/xmas/favicon-48.png', touch: '/images/xmas/apple-touch-180.png' },
      tet: { color: '#C8102E' },
    };

    function inSeason(s, y, m, d) {
      var f = s.from;
      var t = s.to;
      if (f.length === 3) {
        var k = y * 10000 + m * 100 + d;
        return k >= f[0] * 10000 + f[1] * 100 + f[2] && k <= t[0] * 10000 + t[1] * 100 + t[2];
      }
      var md = m * 100 + d;
      var a = f[0] * 100 + f[1];
      var b = t[0] * 100 + t[1];
      return a <= b ? md >= a && md <= b : md >= a || md <= b;
    }

    var vn = new Date(Date.now() + 7 * 3600 * 1000);
    var y = vn.getUTCFullYear();
    var m = vn.getUTCMonth() + 1;
    var d = vn.getUTCDate();
    var season = '';
    for (var i = 0; i < SEASONS.length; i += 1) {
      if (inSeason(SEASONS[i], y, m, d)) {
        season = SEASONS[i].id;
        break;
      }
    }

    var forced = '';
    var match = /[?&]theme=(xmas|tet|normal|auto)(?:&|#|$)/.exec(location.search);
    try {
      if (match) {
        forced = match[1];
        if (forced === 'auto') sessionStorage.removeItem('ignisia_theme');
        else sessionStorage.setItem('ignisia_theme', forced);
      } else {
        forced = sessionStorage.getItem('ignisia_theme') || '';
      }
    } catch (e) {
      forced = match ? match[1] : '';
    }
    if (forced === 'xmas' || forced === 'tet') season = forced;
    else if (forced === 'normal') season = '';

    if (!season) return;
    document.documentElement.setAttribute('data-season', season);

    var look = LOOK[season] || {};
    if (look.icon) {
      var icon = document.querySelector('link[rel="icon"]');
      if (icon) icon.setAttribute('href', look.icon);
    }
    if (look.touch) {
      var touch = document.querySelector('link[rel="apple-touch-icon"]');
      if (touch) touch.setAttribute('href', look.touch);
    }
    if (look.color) {
      var color = document.querySelector('meta[name="theme-color"]');
      if (color) color.setAttribute('content', look.color);
    }
  } catch (e) {
    // Lỗi gì cũng bỏ qua: website vẫn chạy với giao diện thường.
  }
})();
