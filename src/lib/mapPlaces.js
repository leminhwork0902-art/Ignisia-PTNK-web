// Gom địa chỉ từ danh mục 12+ điểm chuẩn của CLB, chiến dịch, workshop, lịch CLB và điểm tiếp nhận thành các "địa điểm" trên bản đồ.
// Cùng một địa chỉ chỉ ra MỘT ghim; ghim đó liệt kê mọi chiến dịch / hoạt động diễn ra ở đó và liên kết 2 chiều qua ?place=<slug>.

export const SCHOOL_ADDRESS = '153 Nguyễn Chí Thanh, Phường 9, Quận 5, TP. Hồ Chí Minh';
export const SCHOOL_CAMPUS2_ADDRESS = 'Khu đô thị Đại học Quốc gia TP.HCM, P. Đông Hòa, TP. Dĩ An, Bình Dương';
export const SCHOOL_MAP_QUERY =
  'Trường Phổ thông Năng khiếu ĐHQG-HCM, 153 Nguyễn Chí Thanh, Quận 5, TP.HCM';

const SCHOOL_COORDS = { lat: 10.7574, lng: 106.6626 };
const SCHOOL_CAMPUS2_COORDS = { lat: 10.87, lng: 106.803 };

/** Tọa độ trung tâm bán kính tập trung nhiều hoạt động nhất của CLB tại nội thành TP.HCM. */
export const HCMC_ACTIVITY_CENTER = {
  lat: 10.768,
  lng: 106.682,
  zoom: 12,
  radiusMeters: 7500,
};

export const MAP_PLACE_GROUPS = [
  {
    id: 'school',
    label: { vi: 'Cơ sở Trường PTNK', en: 'PTNK Campuses', zh: 'PTNK 校区' },
    color: '#2563eb',
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
  },
  {
    id: 'workshop',
    label: { vi: 'Workshop & Bếp từ thiện', en: 'Workshops & Charity Kitchen', zh: '工作坊与爱心厨房' },
    color: '#ea580c',
    badgeClass: 'border-orange-200 bg-orange-50 text-orange-700',
  },
  {
    id: 'shelter',
    label: { vi: 'Mái ấm & Trung tâm thiện nguyện', en: 'Shelters & Care Centers', zh: '收容所与公益中心' },
    color: '#059669',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
];

/** 12 điểm ghim trọng điểm đã đối chiếu tọa độ chuẩn xác của CLB Ignisia PTNK qua 4 nhiệm kỳ. */
export const CANONICAL_PLACES = [
  {
    slug: 'ptnk-an-dong',
    group: 'school',
    isSchool: true,
    campus2: false,
    title: 'Trường Phổ thông Năng khiếu – Cơ sở An Đông (Q.5)',
    address: SCHOOL_ADDRESS,
    mapQuery: SCHOOL_MAP_QUERY,
    lat: 10.7574,
    lng: 106.6626,
    note: 'Cơ sở chính của Trường PTNK — nơi tiếp nhận quyên góp, tổ chức Tri ân cô chú lao công, phát hành ấn phẩm Wrapped in Wonder và Workshop Giáng sinh Springlebell (Hội trường lầu 5).',
    keywords: ['153 nguyen chi thanh', 'an dong', 'co so 1', 'ptnk q5', 'ptnk quan 5'],
  },
  {
    slug: 'ptnk-dong-hoa',
    group: 'school',
    isSchool: true,
    campus2: true,
    title: 'Trường Phổ thông Năng khiếu – Cơ sở Đông Hòa (ĐHQG-HCM)',
    address: SCHOOL_CAMPUS2_ADDRESS,
    mapQuery: 'Trường Phổ thông Năng khiếu Cơ sở 2, Khu đô thị ĐHQG-HCM',
    lat: 10.87,
    lng: 106.803,
    note: 'Cơ sở 2 tại Khu đô thị ĐHQG-HCM — địa điểm tổ chức Club Day 2026 (Gian hàng 19), tuyển thành viên và kết nối học sinh các lớp chuyên.',
    keywords: ['dong hoa', 'co so 2', 'thu duc', 'linh trung', 'dhqg', 'gian hang 19'],
  },
  {
    slug: 'bidv-tower-q1',
    group: 'workshop',
    title: 'Tòa nhà BIDV (24 Lê Thánh Tôn, Q.1)',
    address: 'Tầng 4, Tòa nhà BIDV, 24 Lê Thánh Tôn, Quận 1, TP. Hồ Chí Minh',
    mapQuery: '24 Lê Thánh Tôn, Bến Nghé, Quận 1, TP. Hồ Chí Minh',
    lat: 10.7798,
    lng: 106.7042,
    note: 'Địa điểm tổ chức Workshop Giáng sinh “Solace” (12/2024) do BIDV MetLife tài trợ không gian — đón hơn 200 khách và gây quỹ hơn 30.000.000 VNĐ.',
    keywords: ['bidv', '24 le thanh ton', 'solace'],
  },
  {
    slug: 'somo-tower-q1',
    group: 'workshop',
    title: 'Tòa nhà SOMO Tower (29 Nguyễn Khắc Nhu, Q.1)',
    address: 'Tòa nhà SOMO Tower, 29 Nguyễn Khắc Nhu, Quận 1, TP. Hồ Chí Minh',
    mapQuery: '29 Nguyễn Khắc Nhu, Cô Giang, Quận 1, TP. Hồ Chí Minh',
    lat: 10.7647,
    lng: 106.6948,
    note: 'Địa điểm tổ chức Workshop thủ công sáng tạo “Reverie” (01/06/2025) gây quỹ cho các dự án cộng đồng mùa hè Gen 2.0.',
    keywords: ['somo tower', '29 nguyen khac nhu', 'reverie'],
  },
  {
    slug: 'pne-building-q10',
    group: 'workshop',
    title: 'Tòa nhà PNE Building (357 Lê Hồng Phong, Q.10)',
    address: 'Tòa nhà PNE Building, 357 Lê Hồng Phong, Quận 10, TP. Hồ Chí Minh',
    mapQuery: '357 Lê Hồng Phong, Phường 2, Quận 10, TP. Hồ Chí Minh',
    lat: 10.7642,
    lng: 106.6744,
    note: 'Địa điểm tổ chức Workshop Giáng sinh “Pinocchia” (27/12/2025) với làm đèn Noel và chocobomb, thu hút hơn 100 người tham dự.',
    keywords: ['pne building', '357 le hong phong', 'pinocchia'],
  },
  {
    slug: 'quan-com-q4',
    group: 'workshop',
    title: 'Quán cơm từ thiện 98 Lê Quốc Hưng (Q.4)',
    address: '98 Lê Quốc Hưng, Quận 4, TP. Hồ Chí Minh',
    mapQuery: '98 Lê Quốc Hưng, Phường 13, Quận 4, TP. Hồ Chí Minh',
    lat: 10.7634,
    lng: 106.7061,
    note: 'Điểm nấu bếp và đóng gói chiến dịch “500 phần ăn – Yêu thương lan tỏa” (29/12/2024) trước khi xuất quân phát cho người vô gia cư và cô chú lao công 7 quận TP.HCM.',
    keywords: ['98 le quoc hung', 'quan com tu thien', '500 phan an'],
  },
  {
    slug: 'mai-am-kim-chi',
    group: 'shelter',
    title: 'Mái ấm Kim Chi (Chùa Long Thạnh, Long An)',
    address: 'Chùa Long Thạnh, Thị trấn Thủ Thừa, Huyện Thủ Thừa, Tỉnh Long An',
    mapQuery: 'Chùa Long Thạnh, Thủ Thừa, Long An',
    lat: 10.6068,
    lng: 106.3976,
    note: 'Điểm đến của chuyến đi “Trao em chú gấu nhỏ – Mái ấm Kim Chi lần 2” (29/03/2025) với gần 40 thành viên, trao 10.000.000đ tiền mặt cùng gấu bông, sữa, bánh và đồ chơi.',
    keywords: ['mai am kim chi', 'chua long thanh', 'thu thua', 'long an'],
  },
  {
    slug: 'mai-am-truyen-tin',
    group: 'shelter',
    title: 'Mái ấm Truyền Tin (Quận Bình Tân)',
    address: 'Mái ấm Truyền Tin, Quận Bình Tân, TP. Hồ Chí Minh',
    mapQuery: 'Mái ấm Truyền Tin, Quận Bình Tân, TP. Hồ Chí Minh',
    lat: 10.7652,
    lng: 106.6038,
    note: 'Điểm đến của chiến dịch “Hè trong nắng – Ấm trong tim” (20/06/2026) và nguồn hỗ trợ từ dự án vòng tay thủ công @ignisia.handmade.',
    keywords: ['mai am truyen tin', 'truyen tin', 'binh tan'],
  },
  {
    slug: 'mai-am-hoa-hong-nho',
    group: 'shelter',
    title: 'Mái ấm Hoa Hồng Nhỏ (Quận 7)',
    address: 'Mái ấm Hoa Hồng Nhỏ, Quận 7, TP. Hồ Chí Minh',
    mapQuery: 'Mái ấm Hoa Hồng Nhỏ, Quận 7, TP. Hồ Chí Minh',
    lat: 10.7385,
    lng: 106.7218,
    note: 'Cơ sở bảo trợ và nuôi dưỡng trẻ em gái có hoàn cảnh đặc biệt tại Quận 7 trong mạng lưới đồng hành thiện nguyện của CLB.',
    keywords: ['hoa hong nho', 'mai am hoa hong nho'],
  },
  {
    slug: 'mai-am-anh-sang',
    group: 'shelter',
    title: 'Mái ấm Ánh Sáng (Quận 3)',
    address: 'Mái ấm Ánh Sáng, Quận 3, TP. Hồ Chí Minh',
    mapQuery: 'Mái ấm Ánh Sáng, Quận 3, TP. Hồ Chí Minh',
    lat: 10.7811,
    lng: 106.6824,
    note: 'Điểm đến của hoạt động “Người lái đò thầm lặng 20/11” (20/11/2025) trao quà, học phẩm và giao lưu cùng các em nhỏ.',
    keywords: ['mai am anh sang', 'anh sang'],
  },
  {
    slug: 'mai-am-ga-sai-gon',
    group: 'shelter',
    title: 'Mái ấm Ga Sài Gòn (Quận 3)',
    address: 'Khu vực Mái ấm & Ga Sài Gòn, Quận 3, TP. Hồ Chí Minh',
    mapQuery: 'Ga Sài Gòn, 1 Nguyễn Thông, Quận 3, TP. Hồ Chí Minh',
    lat: 10.7824,
    lng: 106.6768,
    note: 'Điểm đến trong hành trình sẻ chia “Người lái đò thầm lặng 20/11” (20/11/2025) tại Quận 3.',
    keywords: ['ga sai gon', 'mai am ga sai gon'],
  },
  {
    slug: 'trung-tam-long-dat',
    group: 'shelter',
    title: 'Trung tâm Điều dưỡng Thương binh Long Đất (BR-VT)',
    address: 'Trung tâm Điều dưỡng Thương binh và Người có công Long Đất, Huyện Long Đất, Bà Rịa – Vũng Tàu',
    mapQuery: 'Trung tâm Điều dưỡng Thương binh Long Đất, Bà Rịa - Vũng Tàu',
    lat: 10.4368,
    lng: 107.2582,
    note: 'Địa điểm chuyến thăm hỏi, giao lưu văn nghệ và tri ân các thương bệnh binh nhân dịp 80 năm Quốc khánh 02/09/2025.',
    keywords: ['long dat', 'thuong binh', 'ba ria', 'vung tau'],
  },
];

/** Bỏ dấu, hạ chữ thường, gọn khoảng trắng — dùng để so địa chỉ và tìm kiếm không dấu. */
export function plain(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function slugifyPlace(text) {
  return plain(text).replace(/\s+/g, '-').slice(0, 64);
}

export function googleMapsDirectionsUrl(place) {
  if (!place) return 'https://www.google.com/maps';
  const lat = Number(place.lat);
  const lng = Number(place.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.mapQuery || place.locationName || place.title || '')}`;
}

export function isOnlineLocation(text) {
  return /\b(online|truc tuyen|zoom|google meet|meet|discord|teams)\b/.test(plain(text));
}

const SCHOOL_WORDS = /\b(ptnk|nang khieu|153 nguyen chi thanh|thpt chuyen nang khieu)\b/;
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
  return /\b(co so 2|dong hoa|thu duc|linh trung|dhqg)\b/.test(p) && SCHOOL_WORDS.test(p);
}

/** Khớp nhanh một chuỗi địa chỉ hoặc placeSlug về một trong 12 điểm chuẩn của CLB. */
export function matchCanonicalPlace(text, explicitSlug = '') {
  const slugClean = String(explicitSlug || '').trim().toLowerCase();
  if (slugClean) {
    const bySlug = CANONICAL_PLACES.find((p) => p.slug === slugClean);
    if (bySlug) return bySlug;
  }
  const p = plain(text);
  if (!p) return null;
  if (isSchoolPlace(p)) {
    return CANONICAL_PLACES.find((c) => c.slug === (isCampus2(p) ? 'ptnk-dong-hoa' : 'ptnk-an-dong')) || null;
  }
  return CANONICAL_PLACES.find((c) => c.keywords.some((kw) => p.includes(kw))) || null;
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
  const withoutCity = p.replace(/\bhcm\b/g, '').replace(/\s+/g, ' ').trim();
  return withoutCity || 'hcm';
}

function inferPlaceGroup({ canonical, school, text, campaigns }) {
  if (canonical?.group) return canonical.group;
  if (school) return 'school';
  const p = plain(`${text || ''} ${(campaigns || []).map((c) => `${c.category || ''} ${c.title || ''}`).join(' ')}`);
  if (/\b(mai am|chua|trung tam|dieu duong|thuong binh|bao tro|vien duong lao)\b/.test(p)) return 'shelter';
  return 'workshop';
}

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

export function hasMapPlace(item, kind) {
  return kind === 'schedule' ? Boolean(scheduleAddress(item)) : campaignAddresses(item).length > 0;
}

function pinForText(text, explicit, index, lookup) {
  const lat = Number(explicit?.lat);
  const lng = Number(explicit?.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) return { lat, lng };
  return typeof lookup === 'function' ? lookup(text, index) : SCHOOL_COORDS;
}

/**
 * Gom 12 điểm chuẩn + hubs + campaigns + scheduleItems thành danh sách ghim duy nhất trên Bản đồ thiện nguyện.
 */
export function buildPlaces({ campaigns = [], hubs = [], scheduleItems = [], lookup, includeCanonical = true } = {}) {
  const groups = new Map();
  let order = 0;

  const ensureGroup = (key, init) => {
    let g = groups.get(key);
    if (!g) {
      g = {
        key,
        order: order++,
        slug: init.slug || slugifyPlace(init.address || key),
        address: init.address || '',
        mapQuery: init.mapQuery || '',
        school: Boolean(init.school),
        campus2: Boolean(init.campus2),
        canonical: init.canonical || null,
        explicit: init.explicit || null,
        campaigns: [],
        events: [],
        roles: [],
        hub: null,
      };
      groups.set(key, g);
    }
    return g;
  };

  if (includeCanonical) {
    CANONICAL_PLACES.forEach((c) => {
      const key = c.isSchool ? (c.campus2 ? 'school-2' : 'school-1') : `canon-${c.slug}`;
      ensureGroup(key, {
        slug: c.slug,
        address: c.address,
        mapQuery: c.mapQuery,
        school: Boolean(c.isSchool),
        campus2: Boolean(c.campus2),
        canonical: c,
        explicit: { lat: c.lat, lng: c.lng },
      });
    });
  }

  const add = (rawAddress, entry, explicit, detectText = rawAddress, explicitSlug = '') => {
    const canonical = matchCanonicalPlace(`${detectText} ${rawAddress}`, explicitSlug);
    const school = Boolean(canonical?.isSchool) || isSchoolPlace(detectText);
    const campus2 = Boolean(canonical?.campus2) || (school && isCampus2(detectText));
    const key = canonical
      ? canonical.isSchool
        ? canonical.campus2
          ? 'school-2'
          : 'school-1'
        : `canon-${canonical.slug}`
      : school
        ? campus2
          ? 'school-2'
          : 'school-1'
        : addressKey(rawAddress);
    if (!key) return;

    const g = ensureGroup(key, {
      slug: canonical?.slug || (school ? (campus2 ? 'ptnk-dong-hoa' : 'ptnk-an-dong') : slugifyPlace(rawAddress)),
      address: canonical?.address || (school ? (campus2 ? SCHOOL_CAMPUS2_ADDRESS : SCHOOL_ADDRESS) : rawAddress),
      mapQuery: canonical?.mapQuery || (school ? SCHOOL_MAP_QUERY : ''),
      school,
      campus2,
      canonical,
      explicit: explicit || (canonical ? { lat: canonical.lat, lng: canonical.lng } : null),
    });

    if (!g.explicit && explicit) g.explicit = explicit;
    if (entry.campaign && !g.campaigns.some((c) => c.id === entry.campaign.id)) g.campaigns.push(entry.campaign);
    if (entry.event && !g.events.some((e) => e.id === entry.event.id)) g.events.push(entry.event);
    if (entry.hub && !g.hub) {
      g.hub = entry.hub;
      if (entry.hub.address) g.address = entry.hub.address;
      if (entry.hub.mapQuery) g.mapQuery = entry.hub.mapQuery;
    }
    if (entry.role) g.roles.push({ role: entry.role, campaignId: entry.campaign?.id });
    if (!g.mapQuery && entry.mapQuery) g.mapQuery = entry.mapQuery;
  };

  (hubs || []).forEach((hub) => {
    const text = hub.address || hub.mapQuery || '';
    if (!text) return;
    add(text, { hub, mapQuery: hub.mapQuery }, { lat: hub.lat, lng: hub.lng }, `${hub.title || ''} ${text}`, hub.slug);
  });

  (campaigns || []).forEach((camp) => {
    const addrs = campaignAddresses(camp);
    const list = addrs.length ? addrs : [{ role: 'event', address: 'TP. Hồ Chí Minh' }];
    list.forEach((a, i) => {
      add(
        a.address,
        { campaign: camp, role: a.role, mapQuery: camp.mapQuery && i === 0 ? camp.mapQuery : `${a.address}, Việt Nam` },
        i === 0 ? { lat: camp.lat, lng: camp.lng } : null,
        `${camp.title || ''} ${a.address}`,
        i === 0 ? camp.placeSlug || '' : ''
      );
    });
  });

  (scheduleItems || []).forEach((ev) => {
    const text = scheduleAddress(ev);
    if (!text) return;
    add(text, { event: ev, mapQuery: `${text}, Việt Nam` }, { lat: ev.lat, lng: ev.lng }, `${ev.title || ''} ${text}`, ev.placeSlug);
  });

  const places = [];
  Array.from(groups.values())
    .sort((a, b) => a.order - b.order)
    .forEach((g, idx) => {
      const coords = g.canonical
        ? { lat: g.canonical.lat, lng: g.canonical.lng }
        : g.school
          ? g.campus2
            ? SCHOOL_CAMPUS2_COORDS
            : SCHOOL_COORDS
          : pinForText(g.address, g.explicit, idx, lookup);

      const first = g.campaigns[0] || null;
      const group = inferPlaceGroup({ canonical: g.canonical, school: g.school, text: `${g.address} ${g.hub?.title || ''}`, campaigns: g.campaigns });
      const type = g.hub || g.school ? 'hub' : first ? 'campaign' : 'event';

      let title;
      if (g.hub?.title) title = g.hub.title;
      else if (g.canonical?.title) title = g.canonical.title;
      else if (g.school) title = g.campus2 ? 'Trường PTNK, Cơ sở Đông Hòa' : 'Trường PTNK, Cơ sở An Đông (Q.5)';
      else if (first) title = first.title;
      else title = g.events[0]?.title || g.address;

      const place = {
        id: g.hub?.id ? `hub-${g.hub.id}` : g.canonical ? `place-${g.canonical.slug}` : g.school ? `school-${g.campus2 ? 2 : 1}` : `place-${g.key.replace(/\s+/g, '-').slice(0, 60)}`,
        slug: g.slug,
        rawId: g.hub?.id || null,
        key: g.key,
        type,
        group,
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
        note: g.canonical?.note || '',
        description: g.hub?.description || g.canonical?.note || first?.summary || g.events[0]?.description || '',
        image: g.hub?.image || first?.image || '',
        badge: g.hub?.badge || '',
      };
      place.googleMapsUrl = googleMapsDirectionsUrl(place);
      places.push(place);
    });
  return places;
}

/** Tìm địa điểm theo mục được liên kết tới: { placeSlug / slug } hoặc { campaignId } hoặc { scheduleId } hoặc { address }. */
export function findPlaceFor(places, target) {
  if (!target || !Array.isArray(places)) return null;
  const slug = String(target.placeSlug || target.slug || '').trim().toLowerCase();
  if (slug) {
    const exact = places.find((p) => String(p.slug || '').toLowerCase() === slug || String(p.id || '').toLowerCase() === `place-${slug}`);
    if (exact) return exact;
  }
  if (target.campaignId != null) {
    const byCamp = places.find((p) => p.campaigns.some((c) => String(c.id) === String(target.campaignId)));
    if (byCamp) return byCamp;
  }
  if (target.scheduleId != null) {
    const byEv = places.find((p) => p.events.some((e) => String(e.id) === String(target.scheduleId)));
    if (byEv) return byEv;
  }
  if (target.address) {
    const canonical = matchCanonicalPlace(target.address);
    if (canonical) {
      const byCanon = places.find((p) => p.slug === canonical.slug);
      if (byCanon) return byCanon;
    }
    const key = addressKey(target.address);
    return places.find((p) => p.key === key || addressKey(p.locationName) === key) || null;
  }
  return null;
}