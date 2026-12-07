/*
 * Bật giao diện Giáng sinh TRƯỚC khi trang vẽ, để màn chờ, màn kiểm tra bảo mật và toàn bộ trang đã đúng tông hồng ngay từ đầu.
 * File riêng (không viết thẳng trong index.html) vì CSP của website không cho script nội tuyến.
 *
 * Mùa Noel: từ 1/12 đến hết 24/1 năm sau, theo giờ Việt Nam (UTC+7). Nhớ đổi cả src/lib/season.js và api/og.js nếu đổi ngày.
 * Xem thử: thêm ?theme=xmas vào địa chỉ để bật, ?theme=normal để tắt (nhớ trong tab đó). Bỏ lựa chọn: ?theme=auto.
 */
(function () {
  try {
    var vn = new Date(Date.now() + 7 * 3600 * 1000);
    var m = vn.getUTCMonth() + 1;
    var d = vn.getUTCDate();
    var on = m === 12 || (m === 1 && d <= 24);

    var forced = '';
    var match = /[?&]theme=(xmas|normal|auto)(?:&|#|$)/.exec(location.search);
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
    if (forced === 'xmas') on = true;
    else if (forced === 'normal') on = false;

    if (!on) return;
    var root = document.documentElement;
    root.setAttribute('data-season', 'xmas');

    var icon = document.querySelector('link[rel="icon"]');
    if (icon) {
      icon.setAttribute('href', '/images/xmas/logo-xmas.jpg');
    }
    var touch = document.querySelector('link[rel="apple-touch-icon"]');
    if (touch) {
      touch.setAttribute('href', '/images/xmas/logo-xmas.jpg');
    }
    var color = document.querySelector('meta[name="theme-color"]');
    if (color) {
      color.setAttribute('content', '#C72A5C');
    }
  } catch (e) {
    // Lỗi gì cũng bỏ qua: website vẫn chạy với giao diện thường.
  }
})();
