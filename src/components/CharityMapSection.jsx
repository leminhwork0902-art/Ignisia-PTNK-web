import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Calendar,
  Compass,
  Crosshair,
  Edit3,
  ExternalLink,
  Eye,
  Flame,
  GraduationCap,
  Heart,
  HeartHandshake,
  Home,
  Lock,
  MapPin,
  Navigation,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import SlippyMap, { ShapeGlyph } from './SlippyMap';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { CAMPAIGN_GENS } from '../lib/campaignFilter';
import { circleBounds, distanceMeters } from '../lib/slippy';
import {
  HCMC_ACTIVITY_CENTER,
  MAP_PLACE_GROUPS,
  buildPlaces,
  findPlaceFor,
  googleMapsDirectionsUrl,
  plain,
} from '../lib/mapPlaces';
import { useEditAccess } from '../lib/editAccess';
import { useTr } from '../lib/tr';
import { formatVnd } from '../lib/format';
import MapCampaignBar from './MapCampaignBar';
import { distanceKm, formatKm, sortByDistance } from '../lib/nearMe';
import { campaignCauses } from '../lib/campaignCauses';

// Khung nhìn "Toàn Việt Nam": đất liền từ Cao Bằng đến Cà Mau cộng hai quần đảo.
const VIETNAM_BOUNDS = [
  { lat: 23.4, lng: 102.1 },
  { lat: 8.4, lng: 109.6 },
  { lat: 16.5, lng: 112.0 },
  { lat: 10.0, lng: 114.2 },
];
const HCMC_BOUNDS = circleBounds(HCMC_ACTIVITY_CENTER.lat, HCMC_ACTIVITY_CENTER.lng, HCMC_ACTIVITY_CENTER.radiusMeters);

// Mỗi nhóm có một màu và một hình riêng, để người khó phân biệt màu vẫn đọc được bản đồ.
const GROUP_STYLES = {
  school: {
    shape: 'square',
    fill: '#C2410C',
    fillSelected: '#7C2D12',
    dot: 'bg-orange-700',
    badgeClass: 'border-orange-300 bg-orange-50 text-orange-800',
    cardSelected: 'border-orange-600 bg-orange-50/40 ring-1 ring-orange-600',
    activePill: 'bg-orange-700 text-white',
  },
  workshop: {
    shape: 'circle',
    fill: '#2563EB',
    fillSelected: '#1E40AF',
    dot: 'bg-blue-600',
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-800',
    cardSelected: 'border-blue-500 bg-blue-50/40 ring-1 ring-blue-500',
    activePill: 'bg-blue-600 text-white',
  },
  shelter: {
    shape: 'house',
    fill: '#059669',
    fillSelected: '#047857',
    dot: 'bg-emerald-700',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    cardSelected: 'border-emerald-600 bg-emerald-50/40 ring-1 ring-emerald-600',
    activePill: 'bg-emerald-700 text-white',
  },
};

const MAP_SHAPES = Object.fromEntries(
  Object.entries(GROUP_STYLES).map(([k, v]) => [k, { shape: v.shape, fill: v.fill, fillSelected: v.fillSelected }])
);

const VIETNAM_COORDS_LOOKUP = [
  { keys: ['quận 5', 'nguyen chi thanh', 'năng khiếu', 'ptnk'], lat: 10.7574, lng: 106.6626 },
  { keys: ['quận 1', 'bến nghé', 'bến thành'], lat: 10.7769, lng: 106.7009 },
  { keys: ['quận 3'], lat: 10.7843, lng: 106.6844 },
  { keys: ['quận 4'], lat: 10.7578, lng: 106.7013 },
  { keys: ['quận 6'], lat: 10.7481, lng: 106.6352 },
  { keys: ['quận 7', 'phú mỹ hưng'], lat: 10.734, lng: 106.7218 },
  { keys: ['quận 8'], lat: 10.724, lng: 106.6286 },
  { keys: ['quận 10'], lat: 10.7745, lng: 106.6679 },
  { keys: ['quận 11'], lat: 10.7629, lng: 106.6501 },
  { keys: ['quận 12'], lat: 10.8671, lng: 106.6413 },
  { keys: ['bình thạnh'], lat: 10.8105, lng: 106.7091 },
  { keys: ['phú nhuận'], lat: 10.7992, lng: 106.6803 },
  { keys: ['gò vấp'], lat: 10.8387, lng: 106.6653 },
  { keys: ['tân bình'], lat: 10.8014, lng: 106.6526 },
  { keys: ['tân phú'], lat: 10.7901, lng: 106.6282 },
  { keys: ['bình tân'], lat: 10.7652, lng: 106.6038 },
  { keys: ['thủ đức', 'linh trung', 'đhqg', 'đông hòa'], lat: 10.87, lng: 106.803 },
  { keys: ['bình chánh'], lat: 10.6874, lng: 106.5939 },
  { keys: ['hóc môn'], lat: 10.8864, lng: 106.5923 },
  { keys: ['nhà bè'], lat: 10.6953, lng: 106.7049 },
  { keys: ['củ chi'], lat: 11.0066, lng: 106.5132 },
  { keys: ['cần giờ'], lat: 10.5083, lng: 106.8635 },
  { keys: ['hồ chí minh', 'tp.hcm', 'tphcm', 'sài gòn', 'saigon'], lat: 10.7769, lng: 106.7009 },
  { keys: ['hà nội', 'hanoi'], lat: 21.0285, lng: 105.8542 },
  { keys: ['hà giang', 'đồng văn', 'mèo vạc'], lat: 22.8233, lng: 104.9836 },
  { keys: ['lào cai', 'sa pa', 'sapa', 'bắc hà'], lat: 22.3364, lng: 103.8438 },
  { keys: ['yên bái', 'mù cang chải'], lat: 21.7168, lng: 104.8986 },
  { keys: ['sơn la', 'mộc châu'], lat: 21.3256, lng: 103.9188 },
  { keys: ['điện biên'], lat: 21.386, lng: 103.023 },
  { keys: ['lai châu'], lat: 22.3864, lng: 103.4703 },
  { keys: ['cao bằng'], lat: 22.6663, lng: 106.2522 },
  { keys: ['bắc kạn'], lat: 22.147, lng: 105.8348 },
  { keys: ['lạng sơn'], lat: 21.8537, lng: 106.7615 },
  { keys: ['tuyên quang'], lat: 21.7767, lng: 105.228 },
  { keys: ['thái nguyên'], lat: 21.5672, lng: 105.8252 },
  { keys: ['phú thọ'], lat: 21.3227, lng: 105.402 },
  { keys: ['quảng ninh', 'hạ long'], lat: 20.9599, lng: 107.0425 },
  { keys: ['hải phòng'], lat: 20.8449, lng: 106.6881 },
  { keys: ['thanh hóa'], lat: 19.8067, lng: 105.7852 },
  { keys: ['nghệ an', 'vinh'], lat: 18.6796, lng: 105.6813 },
  { keys: ['hà tĩnh'], lat: 18.3559, lng: 105.8877 },
  { keys: ['quảng bình', 'đồng hới'], lat: 17.4689, lng: 106.6223 },
  { keys: ['quảng trị', 'đông hà'], lat: 16.8163, lng: 107.1003 },
  { keys: ['huế', 'thừa thiên huế'], lat: 16.4637, lng: 107.5909 },
  { keys: ['đà nẵng'], lat: 16.0544, lng: 108.2022 },
  { keys: ['quảng nam', 'hội an', 'tam kỳ'], lat: 15.5394, lng: 108.0191 },
  { keys: ['quảng ngãi'], lat: 15.1214, lng: 108.8044 },
  { keys: ['bình định', 'quy nhơn'], lat: 13.7829, lng: 109.2197 },
  { keys: ['phú yên', 'tuy hòa'], lat: 13.0955, lng: 109.3209 },
  { keys: ['khánh hòa', 'nha trang'], lat: 12.2388, lng: 109.1967 },
  { keys: ['ninh thuận', 'phan rang'], lat: 11.5752, lng: 108.989 },
  { keys: ['bình thuận', 'phan thiết'], lat: 10.9289, lng: 108.1021 },
  { keys: ['kon tum'], lat: 14.3497, lng: 108.0005 },
  { keys: ['gia lai', 'pleiku'], lat: 13.9833, lng: 108.0 },
  { keys: ['đắk lắk', 'buôn ma thuột'], lat: 12.6667, lng: 108.05 },
  { keys: ['đắk nông', 'gia nghĩa'], lat: 12.0033, lng: 107.6876 },
  { keys: ['lâm đồng', 'đà lạt', 'bảo lộc'], lat: 11.9404, lng: 108.4583 },
  { keys: ['bình phước', 'đồng xoài'], lat: 11.535, lng: 106.8832 },
  { keys: ['tây ninh'], lat: 11.3352, lng: 106.1099 },
  { keys: ['bình dương', 'thủ dầu một'], lat: 10.9804, lng: 106.6519 },
  { keys: ['đồng nai', 'biên hòa'], lat: 10.9574, lng: 106.8427 },
  { keys: ['long đất', 'vũng tàu', 'bà rịa'], lat: 10.4368, lng: 107.2582 },
  { keys: ['long an', 'thủ thừa', 'tân an'], lat: 10.6068, lng: 106.3976 },
  { keys: ['tiền giang', 'mỹ tho'], lat: 10.36, lng: 106.36 },
  { keys: ['bến tre'], lat: 10.2434, lng: 106.3756 },
  { keys: ['trà vinh'], lat: 9.9347, lng: 106.3453 },
  { keys: ['vĩnh long'], lat: 10.2397, lng: 105.9572 },
  { keys: ['đồng tháp', 'cao lãnh'], lat: 10.4592, lng: 105.6325 },
  { keys: ['an giang', 'long xuyên', 'châu đốc'], lat: 10.3864, lng: 105.4352 },
  { keys: ['kiên giang', 'rạch giá', 'phú quốc'], lat: 10.0125, lng: 105.0809 },
  { keys: ['cần thơ'], lat: 10.0452, lng: 105.7469 },
  { keys: ['hậu giang', 'vị thanh'], lat: 9.7579, lng: 105.6413 },
  { keys: ['sóc trăng'], lat: 9.6025, lng: 105.9739 },
  { keys: ['bạc liêu'], lat: 9.294, lng: 105.7216 },
  { keys: ['cà mau', 'đất mũi'], lat: 9.1527, lng: 105.1961 },
];

function resolveVietnamCoords(locationText, explicitLat, explicitLng) {
  const numLat = Number(explicitLat);
  const numLng = Number(explicitLng);
  if (Number.isFinite(numLat) && Number.isFinite(numLng) && numLat !== 0 && numLng !== 0) {
    return { lat: numLat, lng: numLng };
  }
  // Không có tọa độ thật: đặt ở trung tâm quận/huyện khớp với địa chỉ (cờ `approx` báo cho người xem biết).
  const normalized = String(locationText || '').toLowerCase();
  const matched = VIETNAM_COORDS_LOOKUP.find((entry) => entry.keys.some((k) => normalized.includes(k)));
  return matched ? { lat: matched.lat, lng: matched.lng } : { lat: 10.7769, lng: 106.7009 };
}

function lookupCoords(text) {
  return resolveVietnamCoords(text);
}


function readPlaceSlugFromUrl() {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search || '');
    return String(params.get('place') || '').trim();
  } catch {
    return '';
  }
}

function groupStyleOf(group) {
  return GROUP_STYLES[group] || GROUP_STYLES.workshop;
}

function GroupIcon({ group, className = 'h-3 w-3' }) {
  if (group === 'school') return <GraduationCap className={className} aria-hidden="true" />;
  if (group === 'shelter') return <Home className={className} aria-hidden="true" />;
  return <Flame className={className} aria-hidden="true" />;
}

const EMPTY_HUB_FORM = {
  id: '',
  title: '',
  group: 'workshop',
  badge: 'Điểm tiếp nhận CLB',
  address: '',
  mapQuery: '',
  lat: '',
  lng: '',
  description: '',
  image: '',
};

/** Chiến dịch / hoạt động khác cùng diễn ra tại địa điểm này (liên kết sang tab Chiến dịch và Lịch CLB). */
function LinkedChips({ item, onSelectCampaign, onOpenSchedule, tr }) {
  const extraCampaigns = item.campaigns.slice(item.campaignObj ? 1 : 0);
  const primaryEvent = item.type === 'event' ? item.events[0] : null;
  const events = item.events;
  if (extraCampaigns.length === 0 && events.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      {extraCampaigns.map((c) =>
        onSelectCampaign ? (
          <button
            key={`c-${c.id}`}
            type="button"
            onClick={() => onSelectCampaign(c)}
            className="inline-flex min-h-6 max-w-full items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-[10px] font-extrabold text-brand hover:bg-orange-100"
          >
            <HeartHandshake className="h-3 w-3 shrink-0" />
            <span className="truncate">{c.title}</span>
          </button>
        ) : null
      )}
      {events.map((ev) =>
        onOpenSchedule ? (
          <button
            key={`e-${ev.id}`}
            type="button"
            onClick={() => onOpenSchedule(ev.id)}
            title={tr('Xem trong lịch CLB', 'View in the club schedule', '在社团日程中查看')}
            className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
              primaryEvent && primaryEvent.id === ev.id
                ? 'border-sky-300 bg-sky-100 text-sky-800 hover:bg-sky-200'
                : 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100'
            }`}
          >
            <Calendar className="h-3 w-3 shrink-0" />
            <span className="truncate">{ev.title}</span>
          </button>
        ) : null
      )}
    </div>
  );
}

export default function CharityMapSection({
  featuredHome = false,
  clubConfig = CLUB_CONFIG,
  campaigns = [],
  scheduleItems = [],
  editMode = 'hidden',
  focus = null,
  onFocusDone,
  onSelectCampaign,
  onOpenSchedule,
  onOpenDonate,
  onSaveLocation,
  onDeleteLocation,
  onNavigateMapPage,
}) {
  const tr = useTr();
  const { guard } = useEditAccess();
  // Trang chủ chỉ là bản xem nhanh: nút sửa chỉ hiện ở trang Bản đồ đầy đủ.
  const showEdit = !featuredHome && editMode !== 'hidden' && Boolean(onSaveLocation);
  const editLocked = editMode === 'locked';

  const [groupFilter, setGroupFilter] = useState('ALL');
  const [genFilter, setGenFilter] = useState('ALL');
  const [causeFilter, setCauseFilter] = useState('ALL');
  const [mapMode, setMapMode] = useState('hcmc');
  const [camSeq, setCamSeq] = useState(0);
  const [reveal, setReveal] = useState(null);
  const revealCounter = useRef(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [customPlaceInput, setCustomPlaceInput] = useState('');
  const [customPlaceQuery, setCustomPlaceQuery] = useState('');

  const [hubModalOpen, setHubModalOpen] = useState(false);
  const [hubForm, setHubForm] = useState(EMPTY_HUB_FORM);
  const [savingHub, setSavingHub] = useState(false);
  const [hubError, setHubError] = useState('');

  // Đổi góc nhìn bằng nút: tăng camSeq để bản đồ chạy lại dù góc nhìn đang trùng với lần trước.
  const chooseMode = (mode) => {
    setCustomPlaceQuery('');
    setReveal(null);
    setMapMode(mode);
    setCamSeq((n) => n + 1);
  };

  const groupMetaById = useMemo(() => {
    const m = {};
    MAP_PLACE_GROUPS.forEach((g) => {
      m[g.id] = g;
    });
    return m;
  }, []);

  const mapLocations = useMemo(() => {
    const places = buildPlaces({
      campaigns,
      hubs: Array.isArray(clubConfig.charityLocations) ? clubConfig.charityLocations : [],
      scheduleItems,
      lookup: lookupCoords,
      includeCanonical: true,
    });
    return places.map((pl) => {
      const first = pl.campaignObj;
      const group = pl.group || (pl.isSchool ? 'school' : 'workshop');
      const gMeta = groupMetaById[group];
      const st = groupStyleOf(group);
      const badge = pl.hubObj?.badge
        ? pl.hubObj.badge
        : gMeta
          ? tr(gMeta.label.vi, gMeta.label.en, gMeta.label.zh)
          : first?.category || tr('Địa điểm hoạt động', 'Activity site', '活动地点');
      return {
        ...pl,
        group,
        badge,
        badgeClass: st.badgeClass,
        note:
          (pl.noteEn ? tr(pl.note, pl.noteEn, pl.noteZh) : pl.note) ||
          pl.hubObj?.description ||
          (first
            ? tr(
                `Địa điểm triển khai hoạt động ${first.title}${first.code ? ` (#${first.code})` : ''}.`,
                `Location of ${first.title}${first.code ? ` (#${first.code})` : ''}.`,
                `${first.title}${first.code ? ` (#${first.code})` : ''} 活动地点。`
              )
            : pl.events[0]
              ? tr(
                  `Hoạt động do ${pl.events[0].department || 'Toàn CLB'} tổ chức tại ${pl.locationName}.`,
                  `Organized by ${pl.events[0].department || 'Ignisia PTNK'} at ${pl.locationName}.`,
                  `由 ${pl.events[0].department || '社团全体'} 在 ${pl.locationName} 举办。`
                )
              : ''),
        description: pl.description || pl.note || '',
        goal: Number(first?.goal) || 0,
        raised: Number(first?.raised) || 0,
        supporters: Number(first?.supporters) || 0,
        googleMapsUrl: pl.googleMapsUrl || googleMapsDirectionsUrl(pl),
      };
    });
  }, [campaigns, clubConfig.charityLocations, scheduleItems, groupMetaById, tr]);

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pq = plain(searchQuery);
    return mapLocations.filter((item) => {
      if (groupFilter !== 'ALL' && item.group !== groupFilter) return false;
      if (genFilter !== 'ALL' && !(Array.isArray(item.gens) && item.gens.includes(genFilter))) return false;
      if (causeFilter !== 'ALL' && !item.campaigns.some((c) => campaignCauses(c).includes(causeFilter))) return false;
      if (!q) return true;
      const hay = plain(
        `${item.title} ${item.locationName} ${item.note} ${item.description} ${item.slug} ${item.campaigns
          .map((c) => c.title)
          .join(' ')} ${item.events.map((e) => e.title).join(' ')}`
      );
      return hay.includes(pq) || item.title.toLowerCase().includes(q);
    });
  }, [mapLocations, groupFilter, genFilter, causeFilter, searchQuery]);

  // "Gần tôi": chỉ hỏi vị trí khi người xem bấm nút; vị trí nằm trong bộ nhớ trang, không lưu và không gửi đi.
  const [myPos, setMyPos] = useState(null);
  const [nearState, setNearState] = useState('');
  const listedLocations = useMemo(() => sortByDistance(filteredLocations, myPos), [filteredLocations, myPos]);
  const toggleNear = () => {
    if (myPos) {
      setMyPos(null);
      setNearState('');
      return;
    }
    if (!navigator.geolocation) {
      setNearState('failed');
      return;
    }
    setNearState('asking');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setMyPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        setNearState('');
      },
      (e) => setNearState(e?.code === 1 ? 'denied' : 'failed'),
      { timeout: 10000, maximumAge: 300000 }
    );
  };

  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    if (filteredLocations.length === 0) return;
    if (!filteredLocations.some((item) => item.id === selectedId)) {
      setSelectedId(filteredLocations[0].id);
    }
  }, [filteredLocations, selectedId]);

  // Đọc tham số URL ?place=<slug> khi truy cập trực tiếp /ban-do-thien-nguyen?place=<slug>
  useEffect(() => {
    if (featuredHome || mapLocations.length === 0) return;
    const applyFromUrl = () => {
      const slug = readPlaceSlugFromUrl();
      if (!slug) return;
      const matched = findPlaceFor(mapLocations, { placeSlug: slug });
      if (!matched) return;
      setGroupFilter('ALL');
      setSearchQuery('');
      setCustomPlaceQuery('');
      setGenFilter('ALL');
      setSelectedId(matched.id);
      chooseMode('street');
    };
    applyFromUrl();
    window.addEventListener('popstate', applyFromUrl);
    return () => window.removeEventListener('popstate', applyFromUrl);
  }, [featuredHome, mapLocations]);

  // "Xem trên bản đồ" từ thẻ chiến dịch / modal chi tiết / lịch CLB: phóng to tới đúng điểm ghim & đồng bộ ?place=<slug>.
  useEffect(() => {
    if (!focus) return;
    const place = findPlaceFor(mapLocations, focus);
    if (place) {
      setGroupFilter('ALL');
      setSearchQuery('');
      setCustomPlaceQuery('');
      setGenFilter('ALL');
      setSelectedId(place.id);
      chooseMode('street');
      if (!featuredHome && place.slug && typeof window !== 'undefined' && window.location.pathname.startsWith('/ban-do-thien-nguyen')) {
        window.history.replaceState(null, '', `/ban-do-thien-nguyen?place=${encodeURIComponent(place.slug)}`);
      }
    } else if (focus.address) {
      setReveal(null);
      setCustomPlaceQuery(String(focus.address));
      setMapMode('street');
      setCamSeq((n) => n + 1);
    }
    if (typeof document !== 'undefined') {
      window.requestAnimationFrame(() =>
        document.getElementById('ban-do-thien-nguyen')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      );
    }
    onFocusDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, mapLocations]);

  const activeLocation = useMemo(() => {
    if (customPlaceQuery) {
      const pos = lookupCoords(customPlaceQuery);
      return {
        id: 'custom-search',
        lat: pos.lat,
        lng: pos.lng,
        approx: true,
        gens: [],
        slug: '',
        type: 'custom',
        group: 'workshop',
        badge: tr('Địa chỉ tra cứu', 'Looked-up address', '查询的地址'),
        badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        title: customPlaceQuery,
        locationName: customPlaceQuery,
        mapQuery: customPlaceQuery,
        note: tr('Vị trí lấy theo khu vực trong địa chỉ. Muốn đúng số nhà, bạn mở Google Maps.', 'Position taken from the area in the address. Open Google Maps for the exact number.', '位置取自地址所在区域，如需精确门牌请打开 Google 地图。'),
        description: '',
        image: '',
        goal: 0,
        raised: 0,
        campaignObj: null,
        hubObj: null,
        googleMapsUrl: googleMapsDirectionsUrl({ mapQuery: customPlaceQuery }),
      };
    }
    return (
      filteredLocations.find((item) => item.id === selectedId) ||
      filteredLocations[0] ||
      mapLocations[0] || {
        id: 'place-ptnk-an-dong',
        slug: 'ptnk-an-dong',
        group: 'school',
        lat: 10.7574,
        lng: 106.6626,
        gens: ['gen4'],
        badge: tr('Cơ sở Trường PTNK', 'PTNK Campuses', 'PTNK 校区'),
        badgeClass: GROUP_STYLES.school.badgeClass,
        title: 'Trường Phổ thông Năng khiếu – Cơ sở An Đông (Q.5)',
        locationName: '153 Nguyễn Chí Thanh, Phường 9, Quận 5, TP. Hồ Chí Minh',
        mapQuery: 'Trường Phổ thông Năng khiếu ĐHQG-HCM, 153 Nguyễn Chí Thanh, Quận 5, TP.HCM',
        note: 'Cơ sở Quận 5 của Trường PTNK, nơi CLB nhận quyên góp và tổ chức nhiều sự kiện.',
        description: '',
        goal: 0,
        raised: 0,
        campaignObj: null,
        hubObj: null,
        googleMapsUrl: googleMapsDirectionsUrl({ lat: 10.7574, lng: 106.6626 }),
      }
    );
  }, [customPlaceQuery, filteredLocations, selectedId, mapLocations, tr]);

  const syncPlaceQueryUrl = (item) => {
    if (featuredHome || !item?.slug || typeof window === 'undefined') return;
    if (window.location.pathname.startsWith('/ban-do-thien-nguyen')) {
      window.history.replaceState(null, '', `/ban-do-thien-nguyen?place=${encodeURIComponent(item.slug)}`);
    }
  };

  const handlePinClick = (item) => {
    setCustomPlaceQuery('');
    setSelectedId(item.id);
    syncPlaceQueryUrl(item);
  };

  const handleSelectItemFromList = (item) => {
    setCustomPlaceQuery('');
    setSelectedId(item.id);
    syncPlaceQueryUrl(item);
    // Ở góc nhìn rộng: kéo bản đồ tới ghim nếu ghim đang nằm ngoài khung. Ở "Phóng to địa điểm": bản đồ tự đi theo.
    if (mapMode !== 'street') {
      revealCounter.current += 1;
      setReveal({ id: `reveal-${revealCounter.current}`, lat: item.lat, lng: item.lng, minZoom: 12 });
    }
  };

  const handleCustomMapSearch = (e) => {
    e.preventDefault();
    const q = customPlaceInput.trim();
    if (!q) return;
    // Địa chỉ ngoài danh sách: mở Google Maps ở tab mới (bản đồ này không nhúng khung của bên thứ ba).
    window.open(googleMapsDirectionsUrl({ mapQuery: q }), '_blank', 'noopener,noreferrer');
  };

  const openAddHubModal = () => {
    guard('hub', () => {
      setHubError('');
      setHubForm(EMPTY_HUB_FORM);
      setHubModalOpen(true);
    });
  };

  const openEditHubModal = (hubItem) => {
    const raw = hubItem.hubObj || hubItem;
    guard('hub', () => {
      setHubError('');
      setHubForm({
        id: raw.id || hubItem.rawId || '',
        title: raw.title || '',
        group: raw.group || hubItem.group || 'workshop',
        badge: raw.badge || 'Điểm tiếp nhận CLB',
        address: raw.address || hubItem.locationName || '',
        mapQuery: raw.mapQuery || '',
        lat: raw.lat || '',
        lng: raw.lng || '',
        description: raw.description || hubItem.note || '',
        image: raw.image || '',
      });
      setHubModalOpen(true);
    });
  };

  const handleHubFormSubmit = async (e) => {
    e.preventDefault();
    if (!hubForm.title.trim() || !hubForm.address.trim() || !onSaveLocation) return;
    setSavingHub(true);
    setHubError('');
    try {
      const result = await onSaveLocation({
        id: hubForm.id || `hub-${Date.now()}`,
        title: hubForm.title.trim(),
        group: hubForm.group || 'workshop',
        badge: hubForm.badge.trim() || 'Điểm tiếp nhận CLB',
        address: hubForm.address.trim(),
        mapQuery: hubForm.mapQuery.trim() || `${hubForm.address.trim()}, Việt Nam`,
        lat: hubForm.lat ? Number(hubForm.lat) : undefined,
        lng: hubForm.lng ? Number(hubForm.lng) : undefined,
        description: hubForm.description.trim(),
        image: hubForm.image.trim(),
      });
      if (result && result.ok === false) {
        setHubError(
          result.message ||
            tr(
              'Chưa thể lưu địa điểm. Vui lòng kiểm tra kết nối mạng rồi thử lại (dữ liệu bạn nhập vẫn được giữ nguyên).',
              'Could not save this location. Please check your connection and try again (your inputs are preserved).',
              '未能保存该地点，请检查网络连接后重试（您填写的内容已保留）。'
            )
        );
        return;
      }
      setHubModalOpen(false);
    } catch (err) {
      setHubError(
        err?.message ||
          tr(
            'Đã xảy ra lỗi khi lưu địa điểm. Vui lòng thử lại sau ít giây.',
            'An error occurred while saving the location. Please try again shortly.',
            '保存地点时发生错误，请稍后重试。'
          )
      );
    } finally {
      setSavingHub(false);
    }
  };

  const groupCounts = useMemo(
    () => ({
      ALL: mapLocations.length,
      school: mapLocations.filter((i) => i.group === 'school').length,
      workshop: mapLocations.filter((i) => i.group === 'workshop').length,
      shelter: mapLocations.filter((i) => i.group === 'shelter').length,
    }),
    [mapLocations]
  );

  const genCounts = useMemo(() => {
    const out = { ALL: mapLocations.length };
    CAMPAIGN_GENS.forEach((g) => {
      out[g.id] = mapLocations.filter((i) => Array.isArray(i.gens) && i.gens.includes(g.id)).length;
    });
    return out;
  }, [mapLocations]);

  const hcmcClusterCount = useMemo(
    () =>
      filteredLocations.filter(
        (item) =>
          distanceMeters(HCMC_ACTIVITY_CENTER.lat, HCMC_ACTIVITY_CENTER.lng, item.lat, item.lng) <=
          HCMC_ACTIVITY_CENTER.radiusMeters
      ).length,
    [filteredLocations]
  );
  const outsideHcmcCount = Math.max(0, filteredLocations.length - hcmcClusterCount);

  const mapMarkers = useMemo(() => {
    const list = filteredLocations.map((i) => ({ id: i.id, lat: i.lat, lng: i.lng, group: i.group, label: i.title }));
    if (customPlaceQuery && Number.isFinite(activeLocation.lat)) {
      list.push({ id: 'custom-search', lat: activeLocation.lat, lng: activeLocation.lng, group: 'workshop', label: customPlaceQuery });
    }
    return list;
  }, [filteredLocations, customPlaceQuery, activeLocation.lat, activeLocation.lng]);

  const camera = useMemo(() => {
    if (customPlaceQuery || mapMode === 'street') {
      return {
        id: `street:${camSeq}:${activeLocation.id}`,
        mode: 'focus',
        lat: activeLocation.lat,
        lng: activeLocation.lng,
        zoom: activeLocation.approx ? 14 : 16,
      };
    }
    if (reveal) return { ...reveal, mode: 'reveal' };
    if (mapMode === 'vietnam') return { id: `vn:${camSeq}`, mode: 'fit', points: VIETNAM_BOUNDS, pad: 28, maxZoom: 7 };
    return { id: `hcmc:${camSeq}`, mode: 'fit', points: HCMC_BOUNDS, pad: 28, maxZoom: 14 };
  }, [customPlaceQuery, mapMode, camSeq, reveal, activeLocation.id, activeLocation.lat, activeLocation.lng, activeLocation.approx]);

  const islandLabels = useMemo(
    () => [
      { id: 'hoang-sa', lat: 16.5, lng: 112.0, maxZoom: 8.6, text: tr('QĐ. Hoàng Sa (Việt Nam)', 'Hoang Sa Islands (Vietnam)', '黄沙群岛（越南）') },
      { id: 'truong-sa', lat: 10.0, lng: 114.0, maxZoom: 8.6, text: tr('QĐ. Trường Sa (Việt Nam)', 'Truong Sa Islands (Vietnam)', '长沙群岛（越南）') },
    ],
    [tr]
  );

  const activeStyle = groupStyleOf(activeLocation.group);

  return (
    <section
      id="ban-do-thien-nguyen"
      className={
        featuredHome
          ? 'border-b border-orange-100/80 bg-orange-50/40 py-8 sm:py-10'
          : 'bg-slate-50/50 py-10'
      }
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {featuredHome && (
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1 text-xs font-extrabold text-brand">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand" />
                </span>
                <span>{tr(`Bản đồ thiện nguyện · ${mapLocations.length} địa điểm`, `Charity map · ${mapLocations.length} places`, `公益地图 · ${mapLocations.length} 个地点`)}</span>
              </div>
              <h2 className="mt-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                {tr('Những nơi IGNISIA PTNK đã đi qua', 'Places IGNISIA PTNK has reached', 'IGNISIA PTNK 走过的地方')}
              </h2>
              <p className="mt-1 max-w-2xl text-xs text-slate-600 sm:text-sm">
                {tr(
                  'Mỗi hình là một nhóm địa điểm: ô vuông cam đậm là Trường PTNK, hình tròn xanh dương là nơi tổ chức workshop và bếp từ thiện, hình ngôi nhà xanh lá là mái ấm và trung tâm. Bấm vào một ghim để xem ghi chú, chiến dịch liên quan và đường đi.',
                  'Each shape is a group of places: the deep-orange square is PTNK, the blue circle is a workshop or charity-kitchen venue, the green house is a shelter or care center. Click a pin for notes, related campaigns and directions.',
                  '每种形状代表一类地点：深橙色方块是 PTNK 校区，蓝色圆形是工作坊与爱心厨房场地，绿色房屋是收容所与公益中心。点击坐标可查看说明、相关项目和路线。'
                )}
              </p>
            </div>
            {onNavigateMapPage && (
              <button
                type="button"
                onClick={onNavigateMapPage}
                className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-800 shadow-2xs transition hover:border-brand hover:text-brand md:self-auto"
              >
                <span>{tr('Mở trang Bản đồ đầy đủ', 'Open full Map page', '打开完整地图页')}</span>
              </button>
            )}
          </div>
        )}

        {/* Thanh lọc 3 nhóm màu ghim, tìm kiếm & nút Quản trị */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5">
          <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={tr('Lọc nhóm địa điểm', 'Filter place groups', '筛选地点分类')}>
              <button
                type="button"
                role="tab"
                aria-selected={groupFilter === 'ALL' && !customPlaceQuery}
                onClick={() => {
                  setCustomPlaceQuery('');
                  setGroupFilter('ALL');
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  groupFilter === 'ALL' && !customPlaceQuery
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {tr('Tất cả', 'All', '全部')} ({groupCounts.ALL})
              </button>

              {MAP_PLACE_GROUPS.map((g) => {
                const active = groupFilter === g.id && !customPlaceQuery;
                const st = groupStyleOf(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setCustomPlaceQuery('');
                      setGroupFilter(g.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                      active
                        ? `${st.activePill} border-transparent shadow-xs`
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <ShapeGlyph shape={st.shape} fill={active ? '#ffffff' : st.fill} stroke={active ? '#ffffff' : '#ffffff'} size={16} />
                    <span>{tr(g.label.vi, g.label.en, g.label.zh)}</span>
                    <span className={`text-[10px] ${active ? 'text-white/90' : 'text-slate-500'}`}>
                      ({groupCounts[g.id] || 0})
                    </span>
                  </button>
                );
              })}

              {showEdit && (
                <button
                  type="button"
                  onClick={openAddHubModal}
                  title={
                    editLocked
                      ? tr('Chỉ Ban điều hành mới sửa được bản đồ', 'Only the Executive Board can edit the map', '只有执行委员会可以编辑地图')
                      : undefined
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold shadow-xs transition ${
                    editLocked
                      ? 'border border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                      : 'bg-orange-700 text-white hover:bg-orange-800'
                  }`}
                >
                  {editLocked ? <Lock className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  <span>
                    {editMode === 'propose'
                      ? tr('Đề xuất điểm mới', 'Propose location', '提议新地点')
                      : tr('Thêm điểm bản đồ', 'Add location', '新增地点')}
                  </span>
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-60">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label={tr('Lọc địa điểm, mái ấm hoặc quận huyện', 'Filter places, shelters, or districts', '按地点、收容所或郡县筛选')}
                  placeholder={tr('Lọc mái ấm, trường, quận…', 'Filter shelter, campus, district…', '筛选地点、校区、郡县…')}
                  className="w-full rounded-full border border-slate-200 bg-slate-50 py-1.5 pr-4 pl-9 text-xs outline-none focus:border-brand focus:bg-white"
                />
              </div>

              <form onSubmit={handleCustomMapSearch} className="flex gap-1.5">
                <input
                  type="text"
                  value={customPlaceInput}
                  onChange={(e) => setCustomPlaceInput(e.target.value)}
                  aria-label={tr('Mở một địa chỉ khác trong Google Maps', 'Open another address in Google Maps', '在 Google 地图打开其他地址')}
                  placeholder={tr('Địa chỉ khác (mở Google Maps)', 'Another address (opens Google Maps)', '其他地址（在 Google 地图打开）')}
                  className="w-full rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs outline-none focus:border-brand focus:bg-white sm:w-44"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-brand hover:text-brand"
                >
                  {tr('Mở', 'Open', '打开')}
                </button>
              </form>
            </div>
          </div>
          <div
            className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3"
            role="tablist"
            aria-label={tr('Lọc theo nhiệm kỳ', 'Filter by term', '按届别筛选')}
            data-testid="map-gen-filter"
          >
            <span className="text-xs font-bold text-slate-700">{tr('Nhiệm kỳ:', 'Term:', '届别：')}</span>
            {[{ id: 'ALL', label: tr('Tất cả', 'All', '全部'), period: '' }, ...CAMPAIGN_GENS].map((g) => {
              const active = genFilter === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  title={g.period || undefined}
                  data-testid={`map-gen-${g.id}`}
                  onClick={() => setGenFilter(g.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    active ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {g.label} <span className={active ? 'text-white/80' : 'text-slate-500'}>({genCounts[g.id] ?? 0})</span>
                </button>
              );
            })}
          </div>
          <MapCampaignBar campaigns={campaigns} cause={causeFilter} onCause={setCauseFilter} onSelectCampaign={onSelectCampaign} />
        </div>

        {/* BỐ CỤC CHÍNH: Bản đồ khổ lớn bên trái — Danh sách 12+ điểm ghim bên phải */}
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/90 px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-white ${activeStyle.dot}`}>
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-slate-900 sm:text-sm">
                      {mapMode === 'hcmc' && !customPlaceQuery
                        ? tr(
                            `Cụm hoạt động trọng điểm TP.HCM (${hcmcClusterCount}/${filteredLocations.length} điểm trong vùng)`,
                            `Ho Chi Minh City Activity Cluster (${hcmcClusterCount}/${filteredLocations.length} places in the area)`,
                            `胡志明市核心活动圈（区域内 ${hcmcClusterCount}/${filteredLocations.length} 个地点）`
                          )
                        : mapMode === 'vietnam' && !customPlaceQuery
                          ? tr(
                              `Toàn cảnh Việt Nam (${filteredLocations.length} điểm ghim)`,
                              `Vietnam Overview (${filteredLocations.length} pins)`,
                              `越南全景（${filteredLocations.length} 个坐标点）`
                            )
                          : activeLocation.title}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {mapMode === 'hcmc' && outsideHcmcCount > 0 && !customPlaceQuery
                        ? tr(
                            `Còn ${outsideHcmcCount} điểm ở tỉnh khác (Long An, Vũng Tàu…). Bấm “Toàn Việt Nam” để xem đủ.`,
                            `${outsideHcmcCount} more places are in other provinces (Long An, Vung Tau…). Press “All Vietnam” to see them.`,
                            `另有 ${outsideHcmcCount} 个地点在外省（隆安、头顿等）。点击“越南全景”查看全部。`
                          )
                        : tr(
                            'Bấm vào ghim bất kỳ để xem ghi chú địa điểm, chiến dịch liên kết và chỉ đường',
                            'Click any pin for site notes, linked campaigns, and directions',
                            '点击任意坐标查看地点说明、关联项目与导航路线'
                          )}
                    </p>
                  </div>
                </div>

                {/* 3 nút chuyển góc nhìn: Cụm TP.HCM (bán kính nhiều hoạt động nhất) / Toàn Việt Nam / Phóng to địa điểm */}
                <div className="flex w-full flex-wrap items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1 sm:w-auto sm:rounded-full">
                  <button
                    type="button"
                    onClick={() => chooseMode('hcmc')}
                    className={`inline-flex flex-1 items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-extrabold transition sm:flex-none sm:py-1 ${
                      mapMode === 'hcmc' && !customPlaceQuery
                        ? 'bg-orange-700 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-brand'
                    }`}
                    title={tr('Phóng vào bán kính xuất hiện nhiều hoạt động nhất của CLB tại TP.HCM', 'Zoom into the core HCMC activity cluster', '缩放至社团活动最集中的胡志明市区域')}
                    data-testid="map-mode-hcmc"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    <span>{tr('Cụm TP.HCM', 'HCMC Cluster', '胡志明市核心圈')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => chooseMode('vietnam')}
                    className={`inline-flex flex-1 items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-extrabold transition sm:flex-none sm:py-1 ${
                      mapMode === 'vietnam' && !customPlaceQuery
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    data-testid="map-mode-vietnam"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>{tr('Toàn Việt Nam', 'All Vietnam', '越南全景')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => chooseMode('street')}
                    className={`inline-flex flex-1 items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-extrabold transition sm:flex-none sm:py-1 ${
                      mapMode === 'street' || customPlaceQuery
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    data-testid="map-mode-street"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    <span>{tr('Phóng to địa điểm', 'Zoom to pin', '放大查看地点')}</span>
                  </button>
                </div>
              </div>

                            <div className="relative w-full" data-testid="map-frame">
                <SlippyMap
                  className="h-[440px] w-full sm:h-[540px] lg:h-[600px]"
                  markers={mapMarkers}
                  selectedId={activeLocation.id}
                  onSelect={(id) => {
                    const item = filteredLocations.find((i) => i.id === id);
                    if (item) handlePinClick(item);
                  }}
                  shapes={MAP_SHAPES}
                  camera={camera}
                  radius={
                    mapMode === 'hcmc' && !customPlaceQuery
                      ? {
                          lat: HCMC_ACTIVITY_CENTER.lat,
                          lng: HCMC_ACTIVITY_CENTER.lng,
                          meters: HCMC_ACTIVITY_CENTER.radiusMeters,
                          label: tr('Vùng hoạt động chính, bán kính khoảng 7,5 km', 'Main activity area, about 7.5 km radius', '主要活动区域，半径约 7.5 公里'),
                        }
                      : null
                  }
                  labels={islandLabels}
                  ariaLabel={tr('Bản đồ các điểm thiện nguyện của IGNISIA PTNK', 'Map of IGNISIA PTNK charity sites', 'IGNISIA PTNK 公益地点地图')}
                />
              </div>

              {/* Thẻ thông tin địa điểm đang chọn: nằm dưới bản đồ để không che ghim */}
              {activeLocation && (
                <div className="border-t border-slate-200 bg-white p-4 sm:p-5" data-testid="map-summary">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="flex min-w-0 gap-3">
                      {activeLocation.image && (
                        <img
                          src={optimizeCloudinaryUrl(activeLocation.image, 'f_auto,q_auto,w_240')}
                          alt=""
                          width="64"
                          height="64"
                          loading="lazy"
                          decoding="async"
                          className="h-16 w-16 shrink-0 rounded-xl object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${activeLocation.badgeClass}`}>
                          <GroupIcon group={activeLocation.group} className="h-3 w-3" />
                          <span>{activeLocation.badge}</span>
                        </span>
                        <h3 className="mt-1 text-base font-bold text-slate-900">{activeLocation.title}</h3>
                        <p className="mt-0.5 text-xs font-semibold text-slate-600">{activeLocation.locationName}</p>
                        {activeLocation.approx && (
                          <p className="mt-1 text-xs text-slate-600" data-testid="map-approx">
                            {tr(
                              'Vị trí ước lượng theo khu vực, chưa phải số nhà chính xác.',
                              'Approximate position for the area, not the exact street number.',
                              '位置为所在区域的大致位置，并非精确门牌。'
                            )}
                          </p>
                        )}
                        {activeLocation.note && (
                          <p className="mt-2 max-w-prose text-sm leading-relaxed text-slate-700">{activeLocation.note}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 md:max-w-xs md:justify-end">
                      {activeLocation.campaignObj && onSelectCampaign && (
                        <button
                          type="button"
                          onClick={() => onSelectCampaign(activeLocation.campaignObj)}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-orange-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-orange-800"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{tr('Xem chiến dịch', 'View campaign', '查看项目')}</span>
                        </button>
                      )}
                      {activeLocation.campaignObj && onOpenDonate && (
                        <button
                          type="button"
                          onClick={() => onOpenDonate(activeLocation.campaignObj)}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-orange-100 px-3.5 py-2 text-xs font-bold text-orange-900 transition hover:bg-orange-200"
                        >
                          <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{tr('Ủng hộ', 'Donate', '捐助')}</span>
                        </button>
                      )}
                      <button
                          type="button"
                          onClick={() => chooseMode('street')}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:border-brand hover:text-brand"
                        >
                          <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{tr('Phóng to', 'Zoom in', '放大')}</span>
                        </button>
                      <a
                        href={activeLocation.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:border-brand hover:text-brand"
                      >
                        <span>{tr('Chỉ đường (Google Maps)', 'Directions (Google Maps)', '导航（Google 地图）')}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>

                  {activeLocation.type === 'campaign' && activeLocation.goal > 0 && (
                    <div className="mt-3 max-w-md">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-brand">
                          {tr('Đã đạt', 'Raised', '已筹')} {formatVnd(activeLocation.raised, tr.lang)}
                        </span>
                        <span className="text-slate-600">
                          {Math.min(100, Math.round((activeLocation.raised / activeLocation.goal) * 100))}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${Math.min(100, Math.round((activeLocation.raised / activeLocation.goal) * 100))}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Danh sách 12+ điểm ghim bên phải */}
          <div className="min-w-0 space-y-3 lg:col-span-4 lg:max-h-[790px] lg:overflow-y-auto lg:pr-1">
            {filteredLocations.length > 1 && (
              <div data-testid="map-near">
                <button
                  type="button"
                  aria-pressed={Boolean(myPos)}
                  disabled={nearState === 'asking'}
                  onClick={toggleNear}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition disabled:opacity-60 ${
                    myPos
                      ? 'bg-orange-700 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-brand hover:text-brand'
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {nearState === 'asking' ? tr('Đang tìm vị trí…', 'Locating…', '正在定位…') : tr('Gần tôi nhất', 'Nearest to me', '离我最近')}
                </button>
                <p role="status" className="mt-1.5 text-xs text-slate-600">
                  {myPos
                    ? tr(
                        'Khoảng cách ước lượng theo đường chim bay. Vị trí của bạn không được lưu.',
                        'Estimated straight-line distances. Your location is not stored.',
                        '距离为直线估算，你的位置不会被保存。'
                      )
                    : nearState === 'denied'
                      ? tr(
                          'Trình duyệt đang chặn vị trí. Bạn cho phép trong cài đặt trang rồi bấm lại.',
                          'Location is blocked. Allow it in the site settings, then try again.',
                          '浏览器已阻止定位，请在网站设置中允许后重试。'
                        )
                      : nearState === 'failed'
                        ? tr('Chưa lấy được vị trí. Bạn thử lại sau nhé.', 'Could not get your location. Please try again.', '无法获取位置，请稍后重试。')
                        : ''}
                </p>
              </div>
            )}
            {filteredLocations.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <MapPin className="mx-auto h-9 w-9 text-slate-300" />
                <p className="mt-2 text-sm font-extrabold text-slate-800">
                  {tr('Không tìm thấy địa điểm phù hợp', 'No matching places found', '未找到符合条件的地点')}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {tr(
                    'Thử chọn lại Tất cả, hoặc nhập một địa chỉ khác vào ô phía trên để mở Google Maps.',
                    'Try switching back to All, or type another address in the box above to open Google Maps.',
                    '请尝试切回全部，或在上方输入其他地址以打开 Google 地图。'
                  )}
                </p>
              </div>
            ) : (
              listedLocations.map((item) => {
                const isSelected = !customPlaceQuery && activeLocation?.id === item.id;
                const st = groupStyleOf(item.group);
                const progressPct =
                  item.goal > 0 ? Math.min(100, Math.round((item.raised / item.goal) * 100)) : 0;

                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectItemFromList(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectItemFromList(item);
                      }
                    }}
                    className={`cursor-pointer rounded-3xl border p-4 transition ${
                      isSelected
                        ? st.cardSelected
                        : 'border-slate-200/80 bg-white hover:border-orange-200 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${item.badgeClass}`}
                      >
                        <GroupIcon group={item.group} className="h-3 w-3" />
                        <span>{item.badge}</span>
                      </span>

                      <div className="flex items-center gap-1">
                        {isSelected && (
                          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${st.activePill}`}>
                            <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>{tr('Đang ghim', 'Pinned', '已选中')}</span>
                          </span>
                        )}
                        {showEdit && item.hubObj && onDeleteLocation && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditHubModal(item);
                              }}
                              className="rounded-full border border-slate-200 bg-white p-1 text-slate-600 hover:border-orange-300 hover:text-brand"
                              title={tr('Sửa địa điểm', 'Edit location', '编辑地点')}
                            >
                              <Edit3 className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteLocation(item.rawId);
                              }}
                              className="rounded-full border border-red-200 bg-red-50 p-1 text-red-700 hover:bg-red-100"
                              title={tr('Xóa địa điểm', 'Delete location', '删除地点')}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <h3 className="mt-2 text-sm font-extrabold text-slate-900">{item.title}</h3>

                    <p className="mt-1 flex items-start gap-1.5 text-xs font-semibold text-slate-600">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                      <span>
                        {item.locationName}
                        {myPos && (
                          <b className="whitespace-nowrap text-brand">
                            {' · '}
                            {tr('khoảng', 'about', '约')} {formatKm(distanceKm(myPos, item), tr.lang)}
                          </b>
                        )}
                      </span>
                    </p>

                    {item.note && (
                      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-500">
                        {item.note}
                      </p>
                    )}

                    <LinkedChips
                      item={item}
                      onSelectCampaign={onSelectCampaign}
                      onOpenSchedule={onOpenSchedule}
                      tr={tr}
                    />

                    {item.type === 'campaign' && item.goal > 0 && (
                      <div className="mt-2.5 rounded-2xl bg-slate-50 p-2.5">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-brand">{formatVnd(item.raised, tr.lang)}</span>
                          <span className="text-slate-500">
                            {formatVnd(item.goal, tr.lang)} ({progressPct}%)
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-brand"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                      {item.campaignObj && onSelectCampaign && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectCampaign(item.campaignObj);
                          }}
                          className="inline-flex items-center gap-1 min-h-9 rounded-full bg-orange-700 px-3 py-1 text-[11px] font-extrabold text-white transition hover:bg-orange-800"
                        >
                          <Eye className="h-3 w-3" />
                          <span>{tr('Chi tiết chiến dịch', 'Campaign details', '项目详情')}</span>
                        </button>
                      )}
                      {item.campaignObj && onOpenDonate && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenDonate(item.campaignObj);
                          }}
                          className="inline-flex min-h-9 items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-[11px] font-extrabold text-brand transition hover:bg-orange-200"
                        >
                          <Heart className="h-3 w-3 fill-brand" />
                          <span>{tr('Ủng hộ', 'Donate', '捐助')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectItemFromList(item);
                          chooseMode('street');
                        }}
                        className="inline-flex min-h-9 items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:border-blue-400 hover:text-blue-700"
                      >
                        <Building2 className="h-3 w-3 text-blue-600" />
                        <span>{tr('Phóng to', 'Zoom', '放大')}</span>
                      </button>
                      <a
                        href={item.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex min-h-9 items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:border-brand hover:text-brand"
                      >
                        <Navigation className="h-3 w-3 text-brand" />
                        <span>{tr('Chỉ đường', 'Directions', '导航')}</span>
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {hubModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-orange-100 text-brand">
                  <MapPin className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {hubForm.id
                      ? tr('Cập nhật điểm trên bản đồ', 'Update map location', '更新地图地点')
                      : editMode === 'propose'
                        ? tr('Đề xuất điểm bản đồ mới', 'Propose a new map location', '提议新增地图地点')
                        : tr('Thêm điểm trên bản đồ thiện nguyện', 'Add a charity map location', '新增公益地图地点')}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {editMode === 'propose'
                      ? tr('Đề xuất sẽ gửi chuông thông báo cho BOD & Ban Dev duyệt trước khi xuất bản.', 'Proposal will notify BOD & Dev team for review before publishing.', '提议将通知执行委员会与技术部审核后发布。')
                      : tr('Lưu trực tiếp vào cấu hình Bản đồ thiện nguyện trên Supabase.', 'Saved directly to the Charity Map config on Supabase.', '直接保存到 Supabase 的公益地图配置中。')}
                  </p>
                </div>
              </div>
              <button
                aria-label={tr('Đóng', 'Close', '关闭')}
                type="button"
                onClick={() => setHubModalOpen(false)}
                className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {hubError && (
              <div
                role="alert"
                className="mb-3 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
              >
                {hubError}
              </div>
            )}

            <form onSubmit={handleHubFormSubmit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {tr('Tên địa điểm / Mái ấm / Điểm quyên góp *', 'Place / Shelter / Drop-off name *', '地点 / 收容所 / 接收点名称 *')}
                </label>
                <input
                  type="text"
                  required
                  value={hubForm.title}
                  onChange={(e) => setHubForm({ ...hubForm, title: e.target.value })}
                  placeholder="VD: Mái ấm Truyền Tin (Q. Bình Tân)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {tr('Nhóm màu ghim', 'Pin color group', '坐标颜色分组')}
                  </label>
                  <select
                    value={hubForm.group}
                    onChange={(e) => setHubForm({ ...hubForm, group: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand"
                  >
                    {MAP_PLACE_GROUPS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {tr(g.label.vi, g.label.en, g.label.zh)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {tr('Nhãn phân loại', 'Badge label', '分类标签')}
                  </label>
                  <input
                    type="text"
                    value={hubForm.badge}
                    onChange={(e) => setHubForm({ ...hubForm, badge: e.target.value })}
                    placeholder="Điểm tiếp nhận CLB"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {tr('Địa chỉ hiển thị *', 'Display address *', '显示地址 *')}
                </label>
                <input
                  type="text"
                  required
                  value={hubForm.address}
                  onChange={(e) => setHubForm({ ...hubForm, address: e.target.value })}
                  placeholder="VD: 153 Nguyễn Chí Thanh, Phường 9, Quận 5, TP.HCM"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {tr('Từ khóa định vị Google Maps', 'Google Maps search query', 'Google 地图定位关键词')}
                </label>
                <input
                  type="text"
                  value={hubForm.mapQuery}
                  onChange={(e) => setHubForm({ ...hubForm, mapQuery: e.target.value })}
                  placeholder="VD: 153 Nguyễn Chí Thanh, Quận 5, TP.HCM"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {tr('Vĩ độ (Lat, tùy chọn)', 'Latitude (optional)', '纬度（可选）')}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={hubForm.lat}
                    onChange={(e) => setHubForm({ ...hubForm, lat: e.target.value })}
                    placeholder="VD: 10.7574"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {tr('Kinh độ (Lng, tùy chọn)', 'Longitude (optional)', '经度（可选）')}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={hubForm.lng}
                    onChange={(e) => setHubForm({ ...hubForm, lng: e.target.value })}
                    placeholder="VD: 106.6626"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {tr('Ghi chú địa điểm & hoạt động CLB', 'Place note & club activity', '地点说明与社团活动')}
                </label>
                <textarea
                  rows={3}
                  value={hubForm.description}
                  onChange={(e) => setHubForm({ ...hubForm, description: e.target.value })}
                  placeholder={tr('Nêu rõ đây là nơi nào, CLB đã tổ chức hoạt động gì tại đây…', 'Describe what this place is and what the club did here…', '说明地点简介及社团在此开展的活动…')}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setHubModalOpen(false)}
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  {tr('Hủy', 'Cancel', '取消')}
                </button>
                <button
                  type="submit"
                  disabled={savingHub}
                  className="inline-flex items-center gap-1.5 rounded-full bg-orange-700 px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-orange-800 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>
                    {savingHub
                      ? tr('Đang lưu…', 'Saving…', '保存中…')
                      : editMode === 'propose'
                        ? tr('Gửi đề xuất', 'Submit proposal', '提交提议')
                        : tr('Lưu điểm bản đồ', 'Save location', '保存地点')}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}