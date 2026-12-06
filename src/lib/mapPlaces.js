// Gom địa chỉ từ chiến dịch, workshop, lịch CLB và điểm tiếp nhận thành các "địa điểm" trên bản đồ.
// Cùng một địa chỉ chỉ ra MỘT ghim; ghim đó liệt kê mọi chiến dịch / hoạt động diễn ra ở đó,
// nhờ vậy bản đồ, thẻ chiến dịch và lịch CLB liên kết được với nhau theo cả hai chiều.

export const SCHOOL_ADDRESS = '153 Nguyễn Chí Thanh, Phường 9, Quận 5, TP. Hồ Chí Minh';
export const SCHOOL_MAP_QUERY =
  'Trường Phổ thông Năng khiếu ĐHQG-HCM, 153 Nguyễn Chí Thanh, Quận 5, TP.HCM';
const SCHOOL_COORDS = { lat: 10.7574, lng: 106.6626 };
const SCHOOL_CAMPUS2_COORDS = { lat: 10.87, lng: 106.803 };

/** Bỏ dấu, hạ chữ thường, gọn khoảng trắng — dùng để so địa chỉ và tìm kiếm không dấu. */
export function plain(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function isOnlineLocation(text) {
  return /\b(online|truc tuyen|zoom|google meet|meet|discord|teams)\b/.test(plain(text));
}

// Từ khóa chỉ rõ là trường PTNK.
const SCHOOL_WORDS = /\b(ptnk|nang khieu|153 nguyen chi thanh|thpt chuyen nang khieu)\b/;
// Phòng / khu vực nội bộ của trường — chỉ tính khi địa chỉ không nêu nơi khác.
const INTERNAL_WORDS =
  /\b(hoi truong|san truong|phong hoc|phong y te|phong sinh hoat|phong truyen thong|thu vien|canteen|can tin|nha thi dau|sanh truong|cong truong|truoc cong truong|khu a|khu b)\b/;
const OTHER_PLACE_WORDS =
  /\b(quan|huyen|phuong|xa|thi tran|tinh|tp|thanh pho|tieu hoc|thcs|mam non|thpt|trung hoc|dai hoc|benh vien|trung tam|chua|nha tho|mai am|cong vien)\b/;

export function isSchoolPlace(text) {
  const p = plain(text);
  if (!p) return false;
  if (SCHOOL_WORDS.test(p)) return true;
  return INTERNAL_WORDS.test(p) && !OTHER_PLACE_WORDS.test(p);
}

function isCampus2(text) {
  const p = plain(text);
  return /\b(co so 2|thu duc|linh trung)\b/.test(p) && SCHOOL_WORDS.test(p);
}

/** Khóa so sánh địa chỉ: "Q.5", "quận 5", "Quan 5" và "TPHCM" / "Hồ Chí Minh" cho cùng một khóa. */
export function addressKey(text) {
  let p = plain(text);
  p = p
    .replace(/\bq\s?(\d+)\b/g, 'quan $1')
    .replace(/\bp\s?(\d+)\b/g, 'phuong $1')
    .replace(/\b(tp ?hcm|tphcm|hcm|tp ho chi minh|thanh pho ho chi minh|sai gon|saigon)\b/g, 'hcm')
    .replace(/\b(viet nam|vietnam)\b/g, '')
    .replace(/\bho chi minh\b/g, 'hcm')
    .replace(/\s+/g, ' ')
    .trim();
  // Thành phố mặc định (TP.HCM) không làm hai địa chỉ khác nhau: "…, Bình Thạnh" = "…, Bình Thạnh, TP.HCM".
  const withoutCity = p.replace(/\bhcm\b/g, '').replace(/\s+/g, ' ').trim();
  return withoutCity || 'hcm';
}

/**
 * Các địa chỉ của một chiến dịch / workshop, mỗi địa chỉ kèm vai trò.
 * eventAddress (nơi diễn ra), recipientAddress (nơi nhận / bàn giao), location (trường cũ, dùng khi thiếu hai trường trên).
 */
export function campaignAddresses(camp) {
  if (!camp) return [];
  const out = [];
  const push = (role, value) => {
    const text = String(value || '').trim();
    if (!text || isOnlineLocation(text)) return;
    if (out.some((o) => addressKey(o.address) === addressKey(text))) return;
    out.push({ role, address: text });
  };
  push('event', camp.eventAddress);
  push('recipient', camp.recipientAddress);
  if (out.length === 0) push('event', camp.location);
  return out;
}

export function scheduleAddress(ev) {
  const text = String(ev?.address || ev?.location || '').trim();
  if (!text || isOnlineLocation(text)) return '';
  return text;
}

/** Chiến dịch / hoạt động này có địa điểm để xem trên bản đồ không? */
export function hasMapPlace(item, kind) {
  return kind === 'schedule' ? Boolean(scheduleAddress(item)) : campaignAddresses(item).length > 0;
}

function pinForText(text, explicit, index, lookup) {
  const lat = Number(explicit?.lat);
  const lng = Number(explicit?.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) return { lat, lng };
  return lookup(text, index);
}

/**
 * @param {object} args
 *   campaigns, hubs (clubConfig.charityLocations), scheduleItems
 *   lookup(text, index) -> { lat, lng }   (tra tọa độ theo tỉnh/quận, có giãn nhẹ để ghim không đè nhau)
 * @returns {Array} địa điểm, mỗi mục có: id, type ('campaign'|'hub'|'event'), title, locationName, mapQuery, lat, lng,
 *                  campaigns[], events[], roles[], hubObj, campaignObj (chiến dịch đầu tiên), isSchool
 */
export function buildPlaces({ campaigns = [], hubs = [], scheduleItems = [], lookup }) {
  const groups = new Map();
  let order = 0;

  const add = (rawAddress, entry, explicit, detectText = rawAddress) => {
    const school = isSchoolPlace(detectText);
    const campus2 = school && isCampus2(detectText);
    const key = school ? (campus2 ? 'school-2' : 'school-1') : addressKey(rawAddress);
    if (!key) return;
    let g = groups.get(key);
    if (!g) {
      g = {
        key,
        order: order++,
        address: school ? (campus2 ? 'Cơ sở Thủ Đức, Trường PTNK' : SCHOOL_ADDRESS) : rawAddress,
        mapQuery: school ? SCHOOL_MAP_QUERY : '',
        school,
        campus2,
        explicit: explicit || null,
        campaigns: [],
        events: [],
        roles: [],
        hub: null,
      };
      groups.set(key, g);
    }
    if (!g.explicit && explicit) g.explicit = explicit;
    if (entry.campaign && !g.campaigns.some((c) => c.id === entry.campaign.id)) g.campaigns.push(entry.campaign);
    if (entry.event && !g.events.some((e) => e.id === entry.event.id)) g.events.push(entry.event);
    if (entry.hub && !g.hub) {
      g.hub = entry.hub;
      // Điểm tiếp nhận do CLB lập có địa chỉ cụ thể hơn nên được ưu tiên hiển thị.
      g.address = entry.hub.address || g.address;
      if (entry.hub.mapQuery) g.mapQuery = entry.hub.mapQuery;
    }
    if (entry.role) g.roles.push({ role: entry.role, campaignId: entry.campaign?.id });
    if (!g.mapQuery && entry.mapQuery) g.mapQuery = entry.mapQuery;
  };

  // Điểm tiếp nhận do CLB lập trước: chúng quyết định tên và địa chỉ hiển thị cho ghim.
  (hubs || []).forEach((hub) => {
    const text = hub.address || hub.mapQuery || '';
    if (!text) return;
    add(text, { hub, mapQuery: hub.mapQuery }, { lat: hub.lat, lng: hub.lng }, `${hub.title || ''} ${text}`);
  });

  (campaigns || []).forEach((camp) => {
    const addrs = campaignAddresses(camp);
    const list = addrs.length ? addrs : [{ role: 'event', address: 'TP. Hồ Chí Minh' }];
    list.forEach((a, i) => {
      add(
        a.address,
        { campaign: camp, role: a.role, mapQuery: camp.mapQuery && i === 0 ? camp.mapQuery : `${a.address}, Việt Nam` },
        i === 0 ? { lat: camp.lat, lng: camp.lng } : null
      );
    });
  });

  (scheduleItems || []).forEach((ev) => {
    const text = scheduleAddress(ev);
    if (!text) return;
    add(text, { event: ev, mapQuery: `${text}, Việt Nam` }, { lat: ev.lat, lng: ev.lng });
  });

  const places = [];
  Array.from(groups.values())
    .sort((a, b) => a.order - b.order)
    .forEach((g, idx) => {
      const coords = g.school
        ? g.campus2
          ? SCHOOL_CAMPUS2_COORDS
          : SCHOOL_COORDS
        : pinForText(g.address, g.explicit, idx, lookup);
      const first = g.campaigns[0] || null;
      const type = g.hub || g.school ? 'hub' : first ? 'campaign' : 'event';
      let title;
      if (g.hub) title = g.hub.title;
      else if (g.school) title = g.campus2 ? 'Trường PTNK, Cơ sở Thủ Đức' : 'Trường PTNK, Cơ sở Quận 5';
      else if (first) title = first.title;
      else title = g.events[0]?.title || g.address;
      places.push({
        id: g.hub?.id ? `hub-${g.hub.id}` : g.school ? `school-${g.campus2 ? 2 : 1}` : `place-${g.key.replace(/\s+/g, '-').slice(0, 60)}`,
        rawId: g.hub?.id || null,
        key: g.key,
        type,
        isSchool: g.school,
        title,
        locationName: g.address,
        mapQuery: g.mapQuery || `${g.address}, Việt Nam`,
        lat: coords.lat,
        lng: coords.lng,
        campaigns: g.campaigns,
        events: g.events,
        roles: g.roles,
        campaignObj: first,
        hubObj: g.hub,
        description: g.hub?.description || first?.summary || g.events[0]?.description || '',
        image: g.hub?.image || first?.image || '',
        badge: g.hub?.badge || '',
      });
    });
  return places;
}

/** Tìm địa điểm theo mục được liên kết tới: { campaignId } hoặc { scheduleId } hoặc { address }. */
export function findPlaceFor(places, target) {
  if (!target) return null;
  if (target.campaignId != null) {
    return places.find((p) => p.campaigns.some((c) => String(c.id) === String(target.campaignId))) || null;
  }
  if (target.scheduleId != null) {
    return places.find((p) => p.events.some((e) => String(e.id) === String(target.scheduleId))) || null;
  }
  if (target.address) {
    const key = addressKey(target.address);
    return places.find((p) => p.key === key) || null;
  }
  return null;
}
