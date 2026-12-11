import React, { useEffect, useMemo, useState } from 'react';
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
  Info,
  Lock,
  MapPin,
  Navigation,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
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

const VIETNAM_CENTER = { lat: 15.85, lng: 107.8 };
const VIETNAM_ZOOM = 6;

const GROUP_STYLES = {
  school: {
    fill: '#2563EB',
    fillSelected: '#1D4ED8',
    inner: '#1E3A8A',
    ping: 'bg-blue-500/45',
    pillSelected: 'border-blue-600 bg-blue-600 text-white',
    pillHover: 'group-hover:border-blue-300 group-hover:bg-blue-600 group-hover:text-white',
    dot: 'bg-blue-600',
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
    cardSelected: 'border-blue-500 bg-blue-50/35 shadow-md shadow-blue-100/60 ring-1 ring-blue-500',
    activePill: 'bg-blue-600 text-white',
  },
  workshop: {
    fill: '#EA580C',
    fillSelected: '#C2410C',
    inner: '#7C2D12',
    ping: 'bg-orange-500/45',
    pillSelected: 'border-orange-600 bg-orange-600 text-white',
    pillHover: 'group-hover:border-orange-300 group-hover:bg-orange-600 group-hover:text-white',
    dot: 'bg-orange-600',
    badgeClass: 'border-orange-200 bg-orange-50 text-orange-700',
    cardSelected: 'border-orange-500 bg-orange-50/35 shadow-md shadow-orange-100/60 ring-1 ring-orange-500',
    activePill: 'bg-orange-600 text-white',
  },
  shelter: {
    fill: '#059669',
    fillSelected: '#047857',
    inner: '#064E3B',
    ping: 'bg-emerald-500/45',
    pillSelected: 'border-emerald-600 bg-emerald-600 text-white',
    pillHover: 'group-hover:border-emerald-300 group-hover:bg-emerald-600 group-hover:text-white',
    dot: 'bg-emerald-600',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    cardSelected: 'border-emerald-500 bg-emerald-50/35 shadow-md shadow-emerald-100/60 ring-1 ring-emerald-500',
    activePill: 'bg-emerald-600 text-white',
  },
};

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

function resolveVietnamCoords(locationText, explicitLat, explicitLng, index = 0) {
  const numLat = Number(explicitLat);
  const numLng = Number(explicitLng);
  if (Number.isFinite(numLat) && Number.isFinite(numLng) && numLat !== 0 && numLng !== 0) {
    return { lat: numLat, lng: numLng };
  }

  const normalized = String(locationText || '').toLowerCase();
  const matched = VIETNAM_COORDS_LOOKUP.find((entry) =>
    entry.keys.some((k) => normalized.includes(k))
  );

  const baseLat = matched ? matched.lat : 10.7769;
  const baseLng = matched ? matched.lng : 106.7009;

  const angle = (index * 137.5 * Math.PI) / 180;
  const spread = index === 0 ? 0 : Math.min(0.24, 0.08 + (index % 4) * 0.04);
  return {
    lat: baseLat + Math.sin(angle) * spread,
    lng: baseLng + Math.cos(angle) * spread,
  };
}

function lookupCoords(text, index) {
  return resolveVietnamCoords(text, undefined, undefined, index);
}

/** Chiếu tọa độ (lat, lng) sang độ lệch pixel (dx, dy) theo phép chiếu Web Mercator quanh một tâm bất kỳ. */
function projectToMapPx(lat, lng, center = VIETNAM_CENTER, zoom = VIETNAM_ZOOM) {
  const scale = 256 * Math.pow(2, zoom);
  const mercatorY = (deg) => {
    const rad = (deg * Math.PI) / 180;
    return Math.log(Math.tan(Math.PI / 4 + rad / 2));
  };
  const dx = ((lng - center.lng) * scale) / 360;
  const dy = ((mercatorY(center.lat) - mercatorY(lat)) * scale) / (2 * Math.PI);
  return { dx, dy };
}

/** Chuyển bán kính (mét) quanh vĩ độ TP.HCM sang pixel ở mức zoom hiện tại để vẽ vòng khu vực hoạt động trọng điểm. */
function metersToPx(meters, lat, zoom) {
  const metersPerPx = (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
  return Math.max(40, Math.round(meters / metersPerPx));
}

function formatCurrency(amount) {
  return `${Number(amount || 0).toLocaleString('vi-VN')}đ`;
}

function buildOverviewGoogleMapsUrl(center, zoom) {
  return `https://maps.google.com/maps?ll=${center.lat},${center.lng}&z=${zoom}&t=m&hl=vi&output=embed`;
}

function buildGoogleMapsEmbedUrl(place) {
  const query =
    typeof place === 'string'
      ? place
      : place?.mapQuery ||
        (Number.isFinite(Number(place?.lat)) && Number.isFinite(Number(place?.lng))
          ? `${place.lat},${place.lng}`
          : 'Trường Phổ thông Năng khiếu ĐHQG-HCM');
  const cleanQuery = encodeURIComponent(String(query).trim());
  return `https://maps.google.com/maps?q=${cleanQuery}&t=m&z=15&ie=UTF8&iwloc=&hl=vi&output=embed`;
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
            className="inline-flex max-w-full items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-[10px] font-extrabold text-brand hover:bg-orange-100"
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
  const [mapMode, setMapMode] = useState('hcmc');
  const [searchQuery, setSearchQuery] = useState('');
  const [customPlaceInput, setCustomPlaceInput] = useState('');
  const [customPlaceQuery, setCustomPlaceQuery] = useState('');

  const [hubModalOpen, setHubModalOpen] = useState(false);
  const [hubForm, setHubForm] = useState(EMPTY_HUB_FORM);
  const [savingHub, setSavingHub] = useState(false);
  const [hubError, setHubError] = useState('');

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
          pl.note ||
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
      if (!q) return true;
      const hay = plain(
        `${item.title} ${item.locationName} ${item.note} ${item.description} ${item.slug} ${item.campaigns
          .map((c) => c.title)
          .join(' ')} ${item.events.map((e) => e.title).join(' ')}`
      );
      return hay.includes(pq) || item.title.toLowerCase().includes(q);
    });
  }, [mapLocations, groupFilter, searchQuery]);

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
      setSelectedId(matched.id);
      setMapMode('street');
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
      setSelectedId(place.id);
      setMapMode('street');
      if (!featuredHome && place.slug && typeof window !== 'undefined' && window.location.pathname.startsWith('/ban-do-thien-nguyen')) {
        window.history.replaceState(null, '', `/ban-do-thien-nguyen?place=${encodeURIComponent(place.slug)}`);
      }
    } else if (focus.address) {
      setCustomPlaceQuery(String(focus.address));
      setMapMode('street');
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
      return {
        id: 'custom-search',
        slug: '',
        type: 'custom',
        group: 'workshop',
        badge: tr('Tra cứu Google Maps', 'Google Maps Lookup', 'Google 地图查询'),
        badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        title: customPlaceQuery,
        locationName: customPlaceQuery,
        mapQuery: customPlaceQuery,
        note: tr('Vị trí tra cứu trực tiếp trên bản đồ Google Maps.', 'Direct address lookup on Google Maps.', '在 Google 地图上直接查询的位置。'),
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
        badge: tr('Cơ sở Trường PTNK', 'PTNK Campuses', 'PTNK 校区'),
        badgeClass: GROUP_STYLES.school.badgeClass,
        title: 'Trường Phổ thông Năng khiếu – Cơ sở An Đông (Q.5)',
        locationName: '153 Nguyễn Chí Thanh, Phường 9, Quận 5, TP. Hồ Chí Minh',
        mapQuery: 'Trường Phổ thông Năng khiếu ĐHQG-HCM, 153 Nguyễn Chí Thanh, Quận 5, TP.HCM',
        note: 'Cơ sở chính của Trường PTNK — điểm tiếp nhận quyên góp và tổ chức nhiều sự kiện của CLB.',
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
  };

  const handleCustomMapSearch = (e) => {
    e.preventDefault();
    const q = customPlaceInput.trim();
    if (!q) return;
    setCustomPlaceQuery(q);
    setMapMode('street');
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

  const activeOverviewConfig = mapMode === 'hcmc'
    ? { center: HCMC_ACTIVITY_CENTER, zoom: HCMC_ACTIVITY_CENTER.zoom }
    : { center: VIETNAM_CENTER, zoom: VIETNAM_ZOOM };

  const hcmcRadiusPx = useMemo(
    () => metersToPx(HCMC_ACTIVITY_CENTER.radiusMeters, HCMC_ACTIVITY_CENTER.lat, HCMC_ACTIVITY_CENTER.zoom),
    []
  );

  const hoangSaPos = useMemo(() => projectToMapPx(16.5, 112.0, VIETNAM_CENTER, VIETNAM_ZOOM), []);
  const truongSaPos = useMemo(() => projectToMapPx(10.0, 114.0, VIETNAM_CENTER, VIETNAM_ZOOM), []);

  const hcmcClusterCount = useMemo(() => {
    return filteredLocations.filter((item) => {
      const { dx, dy } = projectToMapPx(item.lat, item.lng, HCMC_ACTIVITY_CENTER, HCMC_ACTIVITY_CENTER.zoom);
      return Math.abs(dx) <= 420 && Math.abs(dy) <= 320;
    }).length;
  }, [filteredLocations]);

  const outsideHcmcCount = Math.max(0, filteredLocations.length - hcmcClusterCount);
  const activeStyle = groupStyleOf(activeLocation.group);

  return (
    <section
      id="ban-do-thien-nguyen"
      className={
        featuredHome
          ? 'border-b border-orange-100/80 bg-gradient-to-b from-orange-50/60 via-white to-slate-50/40 py-8 sm:py-10'
          : 'bg-slate-50/50 py-10'
      }
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {featuredHome && (
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1 text-xs font-extrabold text-brand">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand" />
                </span>
                <span>{tr('Bản đồ Dấu chân Thiện nguyện · 12+ điểm ghim', 'Charity Footprint Map · 12+ pins', '公益足迹地图 · 12+ 坐标点')}</span>
              </div>
              <h2 className="mt-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                {tr('Những nơi IGNISIA PTNK đã đi qua', 'Places IGNISIA PTNK has reached', 'IGNISIA PTNK 走过的地方')}
              </h2>
              <p className="mt-1 max-w-2xl text-xs text-slate-600 sm:text-sm">
                {tr(
                  'Phân màu trực quan 3 nhóm địa điểm: Cơ sở Trường PTNK (xanh dương), Workshop & Bếp từ thiện (cam lửa), Mái ấm & Trung tâm bảo trợ (xanh ngọc). Bấm vào từng ghim để xem ghi chú, chiến dịch và chỉ đường Google Maps.',
                  'Color-coded across 3 groups: PTNK Campuses (blue), Workshops & Charity Kitchens (orange), Shelters & Care Centers (emerald). Click any pin for notes, campaigns, and Google Maps directions.',
                  '按三大色系清晰区分：PTNK 校区（蓝）、工作坊与爱心厨房（橙）、收容所与公益中心（绿）。点击坐标查看地点说明、关联项目及 Google 地图导航。'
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
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${active ? 'bg-white' : st.dot}`}
                      aria-hidden="true"
                    />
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
                      : 'bg-brand text-white hover:bg-brand-hover'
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
                  aria-label={tr('Tra địa chỉ trên Google Maps', 'Look up an address on Google Maps', '在 Google 地图查询地址')}
                  placeholder={tr('Tra địa chỉ Google Maps…', 'Look up Google Maps…', '搜索 Google 地图地址…')}
                  className="w-full rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs outline-none focus:border-brand focus:bg-white sm:w-44"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-brand hover:text-brand"
                >
                  {tr('Tìm', 'Go', '查')}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* BỐ CỤC CHÍNH: Bản đồ khổ lớn bên trái — Danh sách 12+ điểm ghim bên phải */}
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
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
                            `Cụm hoạt động trọng điểm TP.HCM (${hcmcClusterCount}/${filteredLocations.length} điểm trong khung)`,
                            `Ho Chi Minh City Activity Cluster (${hcmcClusterCount}/${filteredLocations.length} pins in view)`,
                            `胡志明市核心活动圈（视野内 ${hcmcClusterCount}/${filteredLocations.length} 个点）`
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
                            `Còn ${outsideHcmcCount} điểm ngoại tỉnh (Long An, BR-VT…) — bấm “Toàn Việt Nam” để xem hết`,
                            `${outsideHcmcCount} regional sites (Long An, BR-VT…) — switch to “All Vietnam” to view all`,
                            `另有 ${outsideHcmcCount} 个外省地点（隆安、巴地头顿等）— 点击“越南全景”查看全部`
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
                <div className="flex flex-wrap items-center gap-1 rounded-full border border-slate-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setCustomPlaceQuery('');
                      setMapMode('hcmc');
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                      mapMode === 'hcmc' && !customPlaceQuery
                        ? 'bg-brand text-white shadow-2xs'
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
                    onClick={() => {
                      setCustomPlaceQuery('');
                      setMapMode('vietnam');
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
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
                    onClick={() => setMapMode('street')}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                      mapMode === 'street' || customPlaceQuery
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-blue-600'
                    }`}
                    data-testid="map-mode-street"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    <span>{tr('Phóng to địa điểm', 'Zoom to pin', '放大查看地点')}</span>
                  </button>
                </div>
              </div>

              <div className="relative h-[620px] w-full overflow-hidden bg-[#aad3df] sm:h-[680px]">
                {(mapMode === 'vietnam' || mapMode === 'hcmc') && !customPlaceQuery ? (
                  <>
                    <iframe
                      key={mapMode}
                      src={buildOverviewGoogleMapsUrl(activeOverviewConfig.center, activeOverviewConfig.zoom)}
                      title={tr('Bản đồ Google Maps các điểm thiện nguyện của IGNISIA PTNK', 'Google Maps of IGNISIA PTNK charity sites', 'IGNISIA PTNK 公益地点 Google 地图')}
                      className="pointer-events-none h-full w-full border-0"
                      loading="eager"
                      referrerPolicy="no-referrer-when-downgrade"
                    />

                    <div className="absolute inset-0 z-10">
                      {/* Vòng bán kính tập trung nhiều hoạt động nhất ở chế độ Cụm TP.HCM */}
                      {mapMode === 'hcmc' && (
                        <div
                          style={{
                            width: `${hcmcRadiusPx * 2}px`,
                            height: `${hcmcRadiusPx * 2}px`,
                          }}
                          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-orange-500/60 bg-orange-400/10"
                          aria-hidden="true"
                        >
                          <span className="absolute top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-orange-200 bg-white/90 px-2.5 py-0.5 text-[10px] font-extrabold text-brand shadow-2xs">
                            {tr('Vùng tập trung hoạt động (~7,5 km quanh Q.1–Q.5–Q.10)', 'Core activity radius (~7.5 km around D1–D5–D10)', '核心活动半径（第 1–5–10 郡周边约 7.5 公里）')}
                          </span>
                        </div>
                      )}

                      {/* Nhãn chủ quyền quần đảo ở góc nhìn Toàn Việt Nam */}
                      {mapMode === 'vietnam' && (
                        <>
                          <div
                            style={{
                              left: `calc(50% + ${hoangSaPos.dx}px)`,
                              top: `calc(50% + ${hoangSaPos.dy}px)`,
                            }}
                            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-red-200/80 bg-white/85 px-2 py-0.5 text-[9px] font-bold text-slate-700 shadow-2xs backdrop-blur-xs"
                          >
                            QĐ. Hoàng Sa (Việt Nam)
                          </div>
                          <div
                            style={{
                              left: `calc(50% + ${truongSaPos.dx}px)`,
                              top: `calc(50% + ${truongSaPos.dy}px)`,
                            }}
                            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-red-200/80 bg-white/85 px-2 py-0.5 text-[9px] font-bold text-slate-700 shadow-2xs backdrop-blur-xs"
                          >
                            QĐ. Trường Sa (Việt Nam)
                          </div>
                        </>
                      )}

                      {filteredLocations.map((item) => {
                        const { dx, dy } = projectToMapPx(
                          item.lat,
                          item.lng,
                          activeOverviewConfig.center,
                          activeOverviewConfig.zoom
                        );
                        // Ẩn các điểm nằm quá xa khung nhìn khi đang zoom vào Cụm TP.HCM
                        if (mapMode === 'hcmc' && (Math.abs(dx) > 450 || Math.abs(dy) > 350)) {
                          return null;
                        }
                        const isSelected = activeLocation?.id === item.id;
                        const st = groupStyleOf(item.group);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handlePinClick(item)}
                            style={{
                              left: `calc(50% + ${dx}px)`,
                              top: `calc(50% + ${dy}px)`,
                            }}
                            title={`${item.title} — ${item.locationName}`}
                            className={`group absolute -translate-x-1/2 -translate-y-full transition-transform duration-200 focus:outline-none ${
                              isSelected ? 'z-30 scale-120' : 'z-20 hover:z-30 hover:scale-120'
                            }`}
                          >
                            {isSelected && (
                              <span className={`absolute bottom-0 left-1/2 h-6 w-6 -translate-x-1/2 translate-y-1/2 animate-ping rounded-full ${st.ping}`} />
                            )}

                            <div className="relative flex flex-col items-center">
                              <svg
                                viewBox="0 0 36 48"
                                className="h-9 w-7 drop-shadow-[0_4px_6px_rgba(0,0,0,0.4)] sm:h-10 sm:w-8"
                              >
                                <path
                                  d="M18 1C8.6 1 1 8.6 1 18c0 12.2 17 29 17 29s17-16.8 17-29C35 8.6 27.4 1 18 1z"
                                  fill={isSelected ? st.fillSelected : st.fill}
                                  stroke="#FFFFFF"
                                  strokeWidth="2.2"
                                />
                                <circle cx="18" cy="18" r="6" fill={st.inner} />
                              </svg>

                              <span
                                className={`mt-0.5 truncate rounded-full border px-2 py-0.5 text-[10px] font-extrabold shadow-md transition ${
                                  isSelected
                                    ? `max-w-[200px] ${st.pillSelected}`
                                    : `max-w-[120px] border-slate-200 bg-white/95 text-slate-900 opacity-95 group-hover:max-w-[205px] ${st.pillHover}`
                                }`}
                              >
                                {item.title}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Thẻ tóm tắt + ghi chú địa điểm đang chọn */}
                    {activeLocation && (
                      <div className="absolute right-3 bottom-3 left-3 z-30 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-md sm:top-4 sm:right-auto sm:bottom-auto sm:left-4 sm:w-[370px] sm:p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${activeLocation.badgeClass}`}
                            >
                              <GroupIcon group={activeLocation.group} className="h-3 w-3" />
                              <span>{activeLocation.badge}</span>
                            </span>
                            <h3 className="mt-1 line-clamp-2 text-sm font-extrabold text-slate-900">
                              {activeLocation.title}
                            </h3>
                            <p className="mt-0.5 line-clamp-2 text-[11px] font-semibold text-slate-600">
                              {activeLocation.locationName}
                            </p>
                          </div>
                          {activeLocation.image && (
                            <img
                              src={optimizeCloudinaryUrl(activeLocation.image, 'f_auto,q_auto,w_200')}
                              alt={activeLocation.title}
                              width="48"
                              height="48"
                              loading="lazy"
                              decoding="async"
                              className="h-12 w-12 shrink-0 rounded-xl object-cover"
                            />
                          )}
                        </div>

                        {activeLocation.note && (
                          <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-slate-50 px-2.5 py-2 text-[11px] leading-relaxed text-slate-600">
                            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                            <span className="line-clamp-3">{activeLocation.note}</span>
                          </p>
                        )}

                        {activeLocation.type === 'campaign' && activeLocation.goal > 0 && (
                          <div className="mt-2">
                            <div className="flex justify-between text-[11px] font-bold">
                              <span className="text-brand">
                                {tr('Đã đạt', 'Raised', '已筹')} {formatCurrency(activeLocation.raised)}
                              </span>
                              <span className="text-slate-500">
                                {Math.min(100, Math.round((activeLocation.raised / activeLocation.goal) * 100))}%
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-brand"
                                style={{
                                  width: `${Math.min(100, Math.round((activeLocation.raised / activeLocation.goal) * 100))}%`,
                                }}
                              />
                            </div>
                          </div>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {activeLocation.campaignObj && onSelectCampaign && (
                            <button
                              type="button"
                              onClick={() => onSelectCampaign(activeLocation.campaignObj)}
                              className="inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-[11px] font-extrabold text-white shadow-xs transition hover:bg-brand-hover"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>{tr('Xem chiến dịch', 'View campaign', '查看项目')}</span>
                            </button>
                          )}
                          {activeLocation.campaignObj && onOpenDonate && (
                            <button
                              type="button"
                              onClick={() => onOpenDonate(activeLocation.campaignObj)}
                              className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1.5 text-[11px] font-extrabold text-brand transition hover:bg-orange-200"
                            >
                              <Heart className="h-3 w-3 fill-brand" />
                              <span>{tr('Ủng hộ', 'Donate', '捐助')}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setMapMode('street')}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-brand hover:text-brand"
                          >
                            <Navigation className="h-3 w-3 text-brand" />
                            <span>{tr('Phóng to', 'Zoom in', '放大')}</span>
                          </button>
                          <a
                            href={activeLocation.googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-blue-400 hover:text-blue-700"
                          >
                            <span>{tr('Chỉ đường', 'Directions', '导航')}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="relative h-full w-full">
                    <iframe
                      key={`${activeLocation.id}-${activeLocation.mapQuery}`}
                      src={buildGoogleMapsEmbedUrl(activeLocation)}
                      title={`Google Maps chi tiết - ${activeLocation.title}`}
                      className="h-full w-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                    {activeLocation.note && (
                      <div className="pointer-events-auto absolute right-3 bottom-3 left-3 z-20 rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-lg backdrop-blur-md sm:max-w-md">
                        <p className="text-xs font-extrabold text-slate-900">{activeLocation.title}</p>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{activeLocation.note}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Thanh chú thích màu ghim + Nút Mở chỉ đường Google Maps */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-white px-4 py-3 sm:px-6">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`inline-block h-2.5 w-2.5 rounded-full ${activeStyle.dot}`} />
                    <span>
                      {tr('Đang chọn:', 'Selected:', '当前选中：')}{' '}
                      <strong className="text-slate-900">{activeLocation.title}</strong>
                    </span>
                  </span>
                </div>
                <a
                  href={activeLocation.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-extrabold text-slate-800 transition hover:border-brand hover:bg-orange-50 hover:text-brand"
                >
                  <Navigation className="h-3.5 w-3.5 text-brand" />
                  <span>{tr('Mở chỉ đường Google Maps', 'Open Google Maps Directions', '打开 Google 地图导航')}</span>
                  <ExternalLink className="h-3 w-3 text-slate-500" />
                </a>
              </div>
            </div>
          </div>

          {/* Danh sách 12+ điểm ghim bên phải */}
          <div className="space-y-3 lg:col-span-4 lg:max-h-[790px] lg:overflow-y-auto lg:pr-1">
            {filteredLocations.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <MapPin className="mx-auto h-9 w-9 text-slate-300" />
                <p className="mt-2 text-sm font-extrabold text-slate-800">
                  {tr('Không tìm thấy địa điểm phù hợp', 'No matching places found', '未找到符合条件的地点')}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {tr(
                    'Thử chọn lại Tất cả hoặc nhập địa chỉ vào ô tra cứu Google Maps phía trên.',
                    'Try switching back to All or look up an address on Google Maps above.',
                    '请尝试切回全部或在上方 Google 地图搜索框输入地址。'
                  )}
                </p>
              </div>
            ) : (
              filteredLocations.map((item) => {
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
                            <Sparkles className="h-2.5 w-2.5" />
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
                      <span>{item.locationName}</span>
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
                          <span className="text-brand">{formatCurrency(item.raised)}</span>
                          <span className="text-slate-500">
                            {formatCurrency(item.goal)} ({progressPct}%)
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

                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                      {item.campaignObj && onSelectCampaign && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectCampaign(item.campaignObj);
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-[11px] font-extrabold text-white transition hover:bg-brand-hover"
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
                          className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-[11px] font-extrabold text-brand transition hover:bg-orange-200"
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
                          setMapMode('street');
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:border-blue-400 hover:text-blue-700"
                      >
                        <Building2 className="h-3 w-3 text-blue-600" />
                        <span>{tr('Phóng to', 'Zoom', '放大')}</span>
                      </button>
                      <a
                        href={item.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:border-brand hover:text-brand"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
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
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-brand-hover disabled:opacity-60"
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