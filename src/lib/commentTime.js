/**
 * Thời gian của một bình luận Facebook hiển thị dưới bài: "vừa xong", "5 phút trước", "3 ngày trước", "2 tuần trước",
 * "4 tháng trước", "1 năm trước" (không hiện ngày cụ thể vì thời điểm chỉ là ước lượng từ chữ "1y", "3d"...).
 * Không có thời điểm (`at`) thì dùng chữ gốc trên Facebook; không có gì thì trả về chuỗi rỗng.
 */
export function commentAgo(comment, tr, now = Date.now()) {
  const at = comment && comment.at ? Date.parse(comment.at) : NaN;
  if (Number.isNaN(at)) return comment && comment.time ? String(comment.time) : '';
  const sec = Math.max(0, Math.round((now - at) / 1000));
  if (sec < 45) return tr('vừa xong', 'just now', '刚刚');
  const min = Math.round(sec / 60);
  if (min < 60) return tr(`${min} phút trước`, `${min}m ago`, `${min} 分钟前`);
  const hr = Math.round(min / 60);
  if (hr < 24) return tr(`${hr} giờ trước`, `${hr}h ago`, `${hr} 小时前`);
  const day = Math.floor(hr / 24);
  if (day < 7) return tr(`${day} ngày trước`, `${day}d ago`, `${day} 天前`);
  if (day < 35) {
    const w = Math.floor(day / 7);
    return tr(`${w} tuần trước`, `${w}w ago`, `${w} 周前`);
  }
  if (day < 365) {
    const mo = Math.max(1, Math.floor(day / 30));
    return tr(`${mo} tháng trước`, `${mo}mo ago`, `${mo} 个月前`);
  }
  const y = Math.max(1, Math.floor(day / 365));
  return tr(`${y} năm trước`, `${y}y ago`, `${y} 年前`);
}
