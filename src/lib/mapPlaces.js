// Gom địa chỉ từ danh mục 12+ điểm chuẩn của CLB, chiến dịch, workshop, lịch CLB và điểm tiếp nhận thành các "địa điểm" trên bản đồ.
// Cùng một địa chỉ chỉ ra MỘT ghim; ghim đó liệt kê mọi chiến dịch / hoạt động diễn ra ở đó, phân nhóm 3 màu/biểu tượng, lọc theo Gen và liên kết 2 chiều qua ?place=<slug>.
import { inferCampaignGen } from './campaignFilter';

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
    icon: 'school',
    label: { vi: 'Cơ sở Trường PTNK', en: 'PTNK Campuses', zh: 'PTNK 校区' },
    shape: 'square',
    color: '#c2410c',
    pinBg: '#c2410c',
    pinRing: '#ffedd5',
    badgeClass: 'border-orange-300 bg-orange-50 text-orange-800',
  },
  {
    id: 'workshop',
    icon: 'workshop',
    label: { vi: 'Workshop & Bếp từ thiện', en: 'Workshops & Charity Kitchen', zh: '工作坊与爱心厨房' },
    shape: 'circle',
    color: '#2563eb',
    pinBg: '#2563eb',
    pinRing: '#dbeafe',
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-800',
  },
  {
    id: 'shelter',
    icon: 'shelter',
    label: { vi: 'Mái ấm & Trung tâm tri ân', en: 'Shelters & Care Centers', zh: '收容所与公益中心' },
    shape: 'house',
    color: '#059669',
    pinBg: '#059669',
    pinRing: '#d1fae5',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
];

const GROUP_BY_ID = new Map(MAP_PLACE_GROUPS.map((g) => [g.id, g]));

export function getPlaceGroupMeta(groupId) {
  return GROUP_BY_ID.get(groupId) || MAP_PLACE_GROUPS[1];
}

/** 12 điểm ghim trọng điểm đã đối chiếu tọa độ chuẩn xác của CLB Ignisia PTNK qua 4 nhiệm kỳ. */
export const CANONICAL_PLACES = [
  {
    slug: 'ptnk-an-dong',
    group: 'school',
    isSchool: true,
    campus2: false,
    gens: ['gen1', 'gen2', 'gen3', 'gen4'],
    title: 'Trường Phổ thông Năng khiếu – Cơ sở Quận 5',
    address: SCHOOL_ADDRESS,
    mapQuery: SCHOOL_MAP_QUERY,
    lat: 10.7574,
    lng: 106.6626,
    note: 'Cơ sở Quận 5 của Trường PTNK. CLB nhận quyên góp và tổ chức nhiều hoạt động ở đây, như Tri ân cô chú lao công, Pre-order “Wrapped in Wonder” và Workshop “Springlebell” ngày 20/12/2026 tại Hội trường lầu 5.',
    noteEn: 'PTNK’s District 5 campus. The club collects donations and runs many activities here, such as the cleaning-staff appreciation day, the “Wrapped in Wonder” pre-order and the “Springlebell” workshop on 20 Dec 2026 in the 5th-floor hall.',
    noteZh: 'PTNK 第五郡校区。社团在这里接收捐赠并举办多项活动，如感谢清洁叔叔阿姨、“Wrapped in Wonder”预购，以及 2026 年 12 月 20 日在五楼礼堂举行的“Springlebell”工作坊。',
    trips: [
      { date: '2026-12-20', gen: 'gen4', title: 'Workshop Giáng sinh “Springlebell”', campaignId: 'ws-springlebell-2026' },
      { date: '2026-11-24', gen: 'gen4', title: 'Pre-order Merch “Wrapped in Wonder”', campaignId: 'merch-wrapped-in-wonder-2026' },
      { date: '2025-03-08', gen: 'gen2', title: 'Tri ân cô chú lao công PTNK 8/3' },
    ],
    keywords: ['153 nguyen chi thanh', 'an dong', 'co so 1', 'co so quan 5', 'ptnk q5', 'ptnk quan 5', 'springlebell', 'wrapped in wonder'],
  },
  {
    slug: 'ptnk-dong-hoa',
    group: 'school',
    isSchool: true,
    campus2: true,
    gens: ['gen3', 'gen4'],
    title: 'Trường Phổ thông Năng khiếu – Cơ sở Đông Hòa (ĐHQG-HCM)',
    address: SCHOOL_CAMPUS2_ADDRESS,
    mapQuery: 'Trường Phổ thông Năng khiếu Cơ sở 2, Khu đô thị ĐHQG-HCM',
    lat: 10.87,
    lng: 106.803,
    note: 'Cơ sở Đông Hòa trong khu đô thị ĐHQG-HCM. CLB mở Gian hàng 19 tại Club Day 2026 và gian hàng “Thời Niên Khiếu” ở đây.',
    noteEn: 'The Dong Hoa campus inside the VNU-HCM urban area. The club ran Booth 19 at Club Day 2026 and the “Thời Niên Khiếu” booth here.',
    noteZh: '位于越南国家大学胡志明市分校城区内的东和校区。社团在这里设立了 2026 年社团日 19 号展位和“Thời Niên Khiếu”展位。',
    trips: [
      { date: '2026-08-26', gen: 'gen3', title: 'Club Day 2026 – Gian hàng 19' },
      { date: '2026-11-10', gen: 'gen4', title: 'Gian hàng “Thời Niên Khiếu” (30 năm PTNK)' },
    ],
    keywords: ['dong hoa', 'co so 2', 'thu duc', 'linh trung', 'dhqg', 'gian hang 19', 'thoi nien khieu'],
  },
  {
    slug: 'bidv-tower-q1',
    group: 'workshop',
    gens: ['gen2'],
    title: 'Tòa nhà BIDV (24 Lê Thánh Tôn, Q.1)',
    address: 'Tầng 4, Tòa nhà BIDV, 24 Lê Thánh Tôn, Quận 1, TP. Hồ Chí Minh',
    mapQuery: '24 Lê Thánh Tôn, Bến Nghé, Quận 1, TP. Hồ Chí Minh',
    lat: 10.7798,
    lng: 106.7042,
    note: 'Tầng 4 tòa nhà BIDV, 24 Lê Thánh Tôn, Quận 1: nơi tổ chức Workshop “Solace” ngày 07/12/2024. Có hơn 200 người tiếp cận, gần 50 thành viên chuẩn bị, gây quỹ hơn 30.000.000 VNĐ.',
    noteEn: '4th floor of the BIDV building, 24 Le Thanh Ton, District 1: venue of the “Solace” workshop on 7 Dec 2024. It reached over 200 people, nearly 50 members prepared it, and it raised over VND 30,000,000.',
    noteZh: '1 郡黎圣宗街 24 号 BIDV 大楼 4 楼：2024 年 12 月 7 日“Solace”工作坊举办地。触达 200 多人，近 50 名成员参与筹备，筹得 3000 多万越南盾。',
    trips: [
      { date: '2024-12-07', gen: 'gen2', title: 'Workshop Giáng sinh “Solace”', campaignId: 'ws-solace-2024' },
    ],
    keywords: ['bidv', '24 le thanh ton', 'solace'],
  },
  {
    slug: 'somo-tower-q1',
    group: 'workshop',
    gens: ['gen2'],
    title: 'Tòa nhà SOMO Tower (29 Nguyễn Khắc Nhu, Q.1)',
    address: 'Tòa nhà SOMO Tower, 29 Nguyễn Khắc Nhu, Quận 1, TP. Hồ Chí Minh',
    mapQuery: '29 Nguyễn Khắc Nhu, Cô Giang, Quận 1, TP. Hồ Chí Minh',
    lat: 10.7647,
    lng: 106.6948,
    note: 'SOMO Tower, 29 Nguyễn Khắc Nhu, Quận 1: nơi tổ chức Workshop thủ công “Reverie” ngày 01/06/2025.',
    noteEn: 'SOMO Tower, 29 Nguyen Khac Nhu, District 1: venue of the “Reverie” handmade workshop on 1 Jun 2025.',
    noteZh: '1 郡阮克如街 29 号 SOMO Tower：2025 年 6 月 1 日“Reverie”手工工作坊举办地。',
    trips: [
      { date: '2025-06-01', gen: 'gen2', title: 'Workshop thủ công “Reverie”', campaignId: 'ws-reverie-2025' },
    ],
    keywords: ['somo tower', '29 nguyen khac nhu', 'reverie'],
  },
  {
    slug: 'pne-building-q10',
    group: 'workshop',
    gens: ['gen3'],
    title: 'Tòa nhà PNE Building (357 Lê Hồng Phong, Q.10)',
    address: 'Tòa nhà PNE Building, 357 Lê Hồng Phong, Quận 10, TP. Hồ Chí Minh',
    mapQuery: '357 Lê Hồng Phong, Phường 2, Quận 10, TP. Hồ Chí Minh',
    lat: 10.7642,
    lng: 106.6744,
    note: 'PNE Building, 357 Lê Hồng Phong, Quận 10: nơi tổ chức Workshop “Pinocchia” ngày 27/12/2025, làm đèn Noel và chocobomb. Hơn 100 người tham gia, 40 staff, gây quỹ hơn 10.000.000 VNĐ.',
    noteEn: 'PNE Building, 357 Le Hong Phong, District 10: venue of the “Pinocchia” workshop on 27 Dec 2025, with Christmas lamps and chocobombs. Over 100 participants, 40 staff, over VND 10,000,000 raised.',
    noteZh: '10 郡黎鸿峰街 357 号 PNE Building：2025 年 12 月 27 日“Pinocchia”工作坊举办地，活动内容是制作圣诞灯和巧克力炸弹。100 多人参加，40 名工作人员，筹得 1000 多万越南盾。',
    trips: [
      { date: '2025-12-27', gen: 'gen3', title: 'Workshop Giáng sinh “Pinocchia”', campaignId: 'ws-pinocchia-2025' },
    ],
    keywords: ['pne building', '357 le hong phong', 'pinocchia'],
  },
  {
    slug: 'quan-com-q4',
    group: 'workshop',
    gens: ['gen2'],
    title: 'Quán cơm từ thiện 98 Lê Quốc Hưng (Q.4)',
    address: '98 Lê Quốc Hưng, Quận 4, TP. Hồ Chí Minh',
    mapQuery: '98 Lê Quốc Hưng, Phường 13, Quận 4, TP. Hồ Chí Minh',
    lat: 10.7634,
    lng: 106.7061,
    note: 'Quán cơm từ thiện 98 Lê Quốc Hưng, Quận 4: nơi nấu và đóng gói cho hoạt động “500 phần ăn – Yêu thương lan tỏa” ngày 29/12/2024. Các phần ăn được phát ở quận 1, 3, 4, 5, 10, Bình Thạnh và Tân Bình.',
    noteEn: 'Charity canteen at 98 Le Quoc Hung, District 4: where meals were cooked and packed for “500 phần ăn – Yêu thương lan tỏa” on 29 Dec 2024. They were handed out in Districts 1, 3, 4, 5, 10, Binh Thanh and Tan Binh.',
    noteZh: '4 郡黎国兴街 98 号慈善饭堂：2024 年 12 月 29 日“500 phần ăn – Yêu thương lan tỏa”活动的烹饪与打包地点。餐食发放到第 1、3、4、5、10 郡以及平盛郡和新平郡。',
    trips: [
      { date: '2024-12-29', gen: 'gen2', title: '500 phần ăn – Yêu thương lan tỏa' },
    ],
    keywords: ['98 le quoc hung', 'quan com tu thien', '500 phan an'],
  },
  {
    slug: 'mai-am-kim-chi',
    group: 'shelter',
    gens: ['gen1', 'gen2'],
    title: 'Mái ấm Kim Chi (Chùa Long Thạnh, Long An)',
    address: 'Chùa Long Thạnh, Thị trấn Thủ Thừa, Huyện Thủ Thừa, Tỉnh Long An',
    mapQuery: 'Chùa Long Thạnh, Thủ Thừa, Long An',
    lat: 10.6068,
    lng: 106.3976,
    note: 'Mái ấm Kim Chi ở Chùa Long Thạnh, Thủ Thừa, Long An, nơi nuôi dưỡng gần 200 em nhỏ. Ngày 29/03/2025, gần 40 thành viên về chơi với các em và trao 10.000.000đ tiền mặt cùng gấu bông, sữa, bánh và đồ chơi.',
    noteEn: 'Kim Chi shelter at Long Thanh Pagoda, Thu Thua, Long An, home to nearly 200 children. On 29 Mar 2025 nearly 40 members played with the kids and handed over VND 10,000,000 in cash plus teddy bears, milk, snacks and toys.',
    noteZh: '位于隆安省 Thủ Thừa 隆盛寺的 Kim Chi 收容所，收养近 200 名孩子。2025 年 3 月 29 日，近 40 名成员与孩子们一起玩耍，并送上 1000 万越南盾现金以及玩具熊、牛奶、点心和玩具。',
    trips: [
      { date: '2025-03-29', gen: 'gen2', title: 'Trao em chú gấu nhỏ – Mái ấm Kim Chi lần 2' },
    ],
    keywords: ['mai am kim chi', 'chua long thanh', 'thu thua', 'long an'],
  },
  {
    slug: 'mai-am-truyen-tin',
    group: 'shelter',
    gens: ['gen3'],
    title: 'Mái ấm Truyền Tin (Quận Bình Tân)',
    address: 'Mái ấm Truyền Tin, Quận Bình Tân, TP. Hồ Chí Minh',
    mapQuery: 'Mái ấm Truyền Tin, Quận Bình Tân, TP. Hồ Chí Minh',
    lat: 10.7652,
    lng: 106.6038,
    note: 'Mái ấm Truyền Tin, Quận Bình Tân. Chuyến đi “Hè trong nắng – Ấm trong tim” ngày 20/06/2026 diễn ra ở đây. Lợi nhuận dự án vòng tay @ignisia.handmade cũng dành cho mái ấm này.',
    noteEn: 'Truyen Tin shelter, Binh Tan District. The “Hè trong nắng – Ấm trong tim” trip took place here on 20 Jun 2026. Profits from the @ignisia.handmade bracelet project also go to this shelter.',
    noteZh: '平新郡 Truyền Tin 收容所。2026 年 6 月 20 日“Hè trong nắng – Ấm trong tim”活动在这里举行。@ignisia.handmade 手链项目的利润也捐给这家收容所。',
    trips: [
      { date: '2026-06-20', gen: 'gen3', title: 'Hè trong nắng – Ấm trong tim' },
    ],
    keywords: ['mai am truyen tin', 'truyen tin', 'binh tan'],
  },
  {
    slug: 'mai-am-hoa-hong-nho',
    group: 'shelter',
    gens: ['gen1', 'gen3'],
    title: 'Mái ấm Hoa Hồng Nhỏ (Quận 7)',
    address: 'Mái ấm Hoa Hồng Nhỏ, Quận 7, TP. Hồ Chí Minh',
    mapQuery: 'Mái ấm Hoa Hồng Nhỏ, Quận 7, TP. Hồ Chí Minh',
    lat: 10.7385,
    lng: 106.7218,
    note: 'Mái ấm nuôi dưỡng trẻ em gái có hoàn cảnh đặc biệt ở Quận 7, nằm trong mạng lưới nơi CLB đồng hành.',
    noteEn: 'A shelter in District 7 that raises girls in difficult circumstances, part of the network of places the club supports.',
    noteZh: '位于 7 郡的收容所，抚养处境特殊的女孩，是社团长期陪伴的机构之一。',
    trips: [
      { date: '2025-11-20', gen: 'gen3', title: 'Đồng hành cùng Mái ấm Hoa Hồng Nhỏ' },
    ],
    keywords: ['hoa hong nho', 'mai am hoa hong nho'],
  },
  {
    slug: 'mai-am-anh-sang',
    group: 'shelter',
    gens: ['gen3'],
    title: 'Mái ấm Ánh Sáng (Quận 3)',
    address: 'Mái ấm Ánh Sáng, Quận 3, TP. Hồ Chí Minh',
    mapQuery: 'Mái ấm Ánh Sáng, Quận 3, TP. Hồ Chí Minh',
    lat: 10.7811,
    lng: 106.6824,
    note: 'Mái ấm Ánh Sáng, Quận 3: một trong hai mái ấm CLB ghé thăm trong hoạt động “Người lái đò thầm lặng” nhân ngày 20/11/2025, để lắng nghe và tri ân những người thầy, người cô làm việc ở đây.',
    noteEn: 'Anh Sang shelter, District 3: one of the two shelters the club visited for “Người lái đò thầm lặng” on 20 Nov 2025, to listen to and thank the teachers who work here.',
    noteZh: '3 郡 Ánh Sáng 收容所：2025 年 11 月 20 日“Người lái đò thầm lặng”活动中社团拜访的两家收容所之一，倾听并感谢在这里工作的老师们。',
    trips: [
      { date: '2025-11-20', gen: 'gen3', title: 'Người lái đò thầm lặng 20/11' },
    ],
    keywords: ['mai am anh sang', 'anh sang'],
  },
  {
    slug: 'mai-am-ga-sai-gon',
    group: 'shelter',
    gens: ['gen3'],
    title: 'Mái ấm Ga Sài Gòn (Quận 3)',
    address: 'Khu vực Mái ấm & Ga Sài Gòn, Quận 3, TP. Hồ Chí Minh',
    mapQuery: 'Ga Sài Gòn, 1 Nguyễn Thông, Quận 3, TP. Hồ Chí Minh',
    lat: 10.7824,
    lng: 106.6768,
    note: 'Mái ấm Ga Sài Gòn, Quận 3: một trong hai mái ấm CLB ghé thăm trong hoạt động “Người lái đò thầm lặng” nhân ngày 20/11/2025.',
    noteEn: 'Ga Sai Gon shelter, District 3: one of the two shelters the club visited for “Người lái đò thầm lặng” on 20 Nov 2025.',
    noteZh: '3 郡 Ga Sài Gòn 收容所：2025 年 11 月 20 日“Người lái đò thầm lặng”活动中社团拜访的两家收容所之一。',
    trips: [
      { date: '2025-11-20', gen: 'gen3', title: 'Người lái đò thầm lặng 20/11' },
    ],
    keywords: ['ga sai gon', 'mai am ga sai gon'],
  },
  {
    slug: 'trung-tam-long-dat',
    group: 'shelter',
    gens: ['gen2'],
    title: 'Trung tâm Điều dưỡng Thương binh Long Đất (BR-VT)',
    address: 'Trung tâm Điều dưỡng Thương binh và Người có công Long Đất, Huyện Long Đất, Bà Rịa – Vũng Tàu',
    mapQuery: 'Trung tâm Điều dưỡng Thương binh Long Đất, Bà Rịa - Vũng Tàu',
    lat: 10.4368,
    lng: 107.2582,
    note: 'Trung tâm Điều dưỡng Thương binh và Người có công Long Đất, Bà Rịa - Vũng Tàu. Nhân dịp 80 năm Quốc khánh 02/09/2025, CLB đến tặng bộ nồi chảo, nồi cơm điện, hỏi thăm sức khỏe, hát và trò chuyện cùng các thương binh.',
    noteEn: 'Long Dat Nursing Center for Wounded Veterans and Meritorious People, Ba Ria - Vung Tau. For the 80th National Day on 2 Sep 2025 the club brought pot sets and rice cookers, asked after the veterans’ health, sang and talked with them.',
    noteZh: '巴地头顿省隆土伤残军人和有功人员疗养中心。2025 年 9 月 2 日国庆 80 周年之际，社团送去锅具和电饭煲，探望伤残军人，与他们一起唱歌聊天。',
    trips: [
      { date: '2025-09-02', gen: 'gen2', title: 'Tri ân Thương bệnh binh nhân 80 năm Quốc khánh 2/9' },
    ],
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

const GEN_ORDER = ['gen4', 'gen3', 'gen2', 'gen1'];

function collectPlaceGens(canonical, campaigns, events) {
  const set = new Set(Array.isArray(canonical?.gens) ? canonical.gens : []);
  (campaigns || []).forEach((c) => set.add(inferCampaignGen(c)));
  (events || []).forEach((e) => {
    if (e?.date) set.add(inferCampaignGen({ date: e.date }));
  });
  if (set.size === 0) set.add('gen4');
  return GEN_ORDER.filter((g) => set.has(g));
}

function collectPlaceTrips(canonical, campaigns, events) {
  const trips = [];
  const seen = new Set();
  const pushTrip = (t) => {
    const key = plain(`${t.date || ''} ${t.title || ''}`);
    if (!key || seen.has(key)) return;
    seen.add(key);
    trips.push(t);
  };

  (campaigns || []).forEach((c) => {
    pushTrip({
      date: c.eventDate || c.endDate || '',
      gen: inferCampaignGen(c),
      title: c.title,
      campaignId: c.id,
      campaignObj: c,
    });
  });

  (events || []).forEach((e) => {
    pushTrip({
      date: e.date || '',
      gen: inferCampaignGen({ date: e.date }),
      title: e.title,
      scheduleId: e.id,
    });
  });

  (canonical?.trips || []).forEach((t) => {
    const alreadyById = t.campaignId && trips.some((x) => String(x.campaignId) === String(t.campaignId));
    if (!alreadyById) pushTrip({ ...t });
  });

  trips.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  return trips;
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
      const hasExplicit =
        Number.isFinite(Number(g.explicit?.lat)) &&
        Number.isFinite(Number(g.explicit?.lng)) &&
        Number(g.explicit.lat) !== 0 &&
        Number(g.explicit.lng) !== 0;
      // Chưa có tọa độ thật: ghim nằm ở trung tâm quận/huyện suy ra từ địa chỉ, không phải ở số nhà.
      const approx = !g.canonical && !g.school && !hasExplicit;

      const first = g.campaigns[0] || null;
      const group = inferPlaceGroup({ canonical: g.canonical, school: g.school, text: `${g.address} ${g.hub?.title || ''}`, campaigns: g.campaigns });
      const groupMeta = getPlaceGroupMeta(group);
      const type = g.hub || g.school ? 'hub' : first ? 'campaign' : 'event';
      const gens = collectPlaceGens(g.canonical, g.campaigns, g.events);
      const trips = collectPlaceTrips(g.canonical, g.campaigns, g.events);

      let title;
      if (g.hub?.title) title = g.hub.title;
      else if (g.canonical?.title) title = g.canonical.title;
      else if (g.school) title = g.campus2 ? 'Trường PTNK, Cơ sở Đông Hòa' : 'Trường PTNK, Cơ sở Quận 5';
      else if (first) title = first.title;
      else title = g.events[0]?.title || g.address;

      const place = {
        id: g.hub?.id ? `hub-${g.hub.id}` : g.canonical ? `place-${g.canonical.slug}` : g.school ? `school-${g.campus2 ? 2 : 1}` : `place-${g.key.replace(/\s+/g, '-').slice(0, 60)}`,
        slug: g.slug,
        rawId: g.hub?.id || null,
        key: g.key,
        type,
        group,
        groupMeta,
        gens,
        trips,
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
        noteEn: g.canonical?.noteEn || '',
        noteZh: g.canonical?.noteZh || '',
        approx,
        description: g.hub?.description || g.canonical?.note || first?.summary || g.events[0]?.description || '',
        image: g.hub?.image || first?.image || '',
        badge: g.hub?.badge || '',
      };
      place.googleMapsUrl = googleMapsDirectionsUrl(place);
      places.push(place);
    });
  return places;
}

/** Lọc danh sách địa điểm theo nhóm 3 màu/biểu tượng ('all' | 'school' | 'workshop' | 'shelter'). */
export function filterPlacesByGroup(places, groupId = 'all') {
  if (!Array.isArray(places)) return [];
  if (!groupId || groupId === 'all') return places;
  return places.filter((p) => p.group === groupId);
}

/** Lọc danh sách địa điểm theo nhiệm kỳ Gen ('all' | 'gen1' | 'gen2' | 'gen3' | 'gen4'). */
export function filterPlacesByGen(places, genId = 'all') {
  if (!Array.isArray(places)) return [];
  if (!genId || genId === 'all') return places;
  return places.filter((p) => Array.isArray(p.gens) && p.gens.includes(genId));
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