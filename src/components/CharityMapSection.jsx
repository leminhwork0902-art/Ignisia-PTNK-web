import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Compass,
  Edit3,
  ExternalLink,
  Eye,
  Flame,
  Heart,
  HeartHandshake,
  Lock,
  Map,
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
import { buildPlaces, findPlaceFor, plain } from '../lib/mapPlaces';
import { useEditAccess } from '../lib/editAccess';
import { useTr } from '../lib/tr';

const VIETNAM_CENTER = { lat: 15.85, lng: 107.8 };
const VIETNAM_ZOOM = 6;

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
  { keys: ['thủ đức', 'linh trung', 'đhqg'], lat: 10.87, lng: 106.803 },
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
  { keys: ['vũng tàu', 'bà rịa'], lat: 10.346, lng: 107.0843 },
  { keys: ['long an', 'tân an'], lat: 10.5359, lng: 106.4137 },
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

function projectToVietnamMapPx(lat, lng, zoom = VIETNAM_ZOOM) {
  const scale = 256 * Math.pow(2, zoom);
  const mercatorY = (deg) => {
    const rad = (deg * Math.PI) / 180;
    return Math.log(Math.tan(Math.PI / 4 + rad / 2));
  };
  const dx = ((lng - VIETNAM_CENTER.lng) * scale) / 360;
  const dy = ((mercatorY(VIETNAM_CENTER.lat) - mercatorY(lat)) * scale) / (2 * Math.PI);
  return { dx, dy };
}

function formatCurrency(amount) {
  return `${Number(amount || 0).toLocaleString('vi-VN')}đ`;
}

function buildVietnamOverviewGoogleMapsUrl() {
  return `https://maps.google.com/maps?ll=${VIETNAM_CENTER.lat},${VIETNAM_CENTER.lng}&z=${VIETNAM_ZOOM}&t=m&hl=vi&output=embed`;
}

function buildGoogleMapsEmbedUrl(query) {
  const cleanQuery = encodeURIComponent(
    String(query || 'Trường Phổ thông Năng khiếu ĐHQG-HCM').trim()
  );
  return `https://maps.google.com/maps?q=${cleanQuery}&t=m&z=15&ie=UTF8&iwloc=&hl=vi&output=embed`;
}

function buildGoogleMapsDirectionUrl(query) {
  const cleanQuery = encodeURIComponent(
    String(query || 'Trường Phổ thông Năng khiếu ĐHQG-HCM').trim()
  );
  return `https://www.google.com/maps/dir/?api=1&destination=${cleanQuery}`;
}

const EMPTY_HUB_FORM = {
  id: '',
  title: '',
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
            className="inline-flex max-w-full items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-extrabold text-red-700 hover:bg-red-100"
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
  const [filterType, setFilterType] = useState('ALL');
  const [mapMode, setMapMode] = useState('vietnam');
  const [searchQuery, setSearchQuery] = useState('');
  const [customPlaceInput, setCustomPlaceInput] = useState('');
  const [customPlaceQuery, setCustomPlaceQuery] = useState('');

  const [hubModalOpen, setHubModalOpen] = useState(false);
  const [hubForm, setHubForm] = useState(EMPTY_HUB_FORM);
  const [savingHub, setSavingHub] = useState(false);

  const mapLocations = useMemo(() => {
    const places = buildPlaces({
      campaigns,
      hubs: Array.isArray(clubConfig.charityLocations) ? clubConfig.charityLocations : [],
      scheduleItems,
      lookup: lookupCoords,
    });
    return places.map((pl) => {
      const first = pl.campaignObj;
      const badge = pl.hubObj
        ? pl.badge || 'Điểm tiếp nhận CLB'
        : pl.isSchool
          ? 'Trường PTNK'
          : first
            ? first.category || 'Chiến dịch đã đi'
            : `Hoạt động • ${pl.events[0]?.date || 'Sắp tới'}`;
      const badgeClass =
        pl.type === 'hub'
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : pl.type === 'campaign'
            ? 'bg-red-50 text-red-600 border-red-200'
            : 'bg-sky-50 text-sky-700 border-sky-200';
      return {
        ...pl,
        badge,
        badgeClass,
        description:
          pl.description ||
          (first
            ? `Điểm triển khai chiến dịch ${first.title} (${first.code || 'IGNISIA'}).`
            : pl.events[0]
              ? `Hoạt động do ${pl.events[0].department || 'Toàn CLB'} tổ chức tại ${pl.locationName}.`
              : ''),
        goal: Number(first?.goal) || 0,
        raised: Number(first?.raised) || 0,
        supporters: Number(first?.supporters) || 0,
      };
    });
  }, [campaigns, clubConfig.charityLocations, scheduleItems]);

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pq = plain(searchQuery);
    return mapLocations.filter((item) => {
      if (filterType === 'campaign' && item.campaigns.length === 0) return false;
      if (filterType === 'hub' && !(item.hubObj || item.isSchool)) return false;
      if (filterType === 'event' && item.events.length === 0) return false;
      if (!q) return true;
      const hay = plain(
        `${item.title} ${item.locationName} ${item.description} ${item.campaigns.map((c) => c.title).join(' ')} ${item.events
          .map((e) => e.title)
          .join(' ')}`
      );
      return hay.includes(pq) || item.title.toLowerCase().includes(q);
    });
  }, [mapLocations, filterType, searchQuery]);

  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    if (filteredLocations.length === 0) return;
    if (!filteredLocations.some((item) => item.id === selectedId)) {
      setSelectedId(filteredLocations[0].id);
    }
  }, [filteredLocations, selectedId]);

  // "Xem trên bản đồ" từ thẻ chiến dịch / lịch CLB: chọn đúng ghim, phóng to rồi cuộn tới bản đồ.
  useEffect(() => {
    if (!focus) return;
    const place = findPlaceFor(mapLocations, focus);
    if (place) {
      setFilterType('ALL');
      setSearchQuery('');
      setCustomPlaceQuery('');
      setSelectedId(place.id);
      setMapMode('street');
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
        type: 'custom',
        badge: 'Tra cứu Google Maps',
        badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        title: customPlaceQuery,
        locationName: customPlaceQuery,
        mapQuery: customPlaceQuery,
        description: 'Vị trí tra cứu trực tiếp trên bản đồ Google Maps.',
        image: '',
        goal: 0,
        raised: 0,
        campaignObj: null,
        hubObj: null,
      };
    }
    return (
      filteredLocations.find((item) => item.id === selectedId) ||
      filteredLocations[0] ||
      mapLocations[0] || {
        id: 'default-ptnk',
        badge: 'Trụ sở chính',
        badgeClass: 'bg-red-50 text-red-600 border-red-200',
        title: 'CLB Thiện nguyện IGNISIA, Trường Phổ thông Năng khiếu',
        locationName: '153 Nguyễn Chí Thanh, phường An Đông, TP. Hồ Chí Minh',
        mapQuery: 'Trường Phổ thông Năng khiếu ĐHQG-HCM, 153 Nguyễn Chí Thanh, Quận 5, TP.HCM',
        description: 'Điểm kết nối các hoạt động thiện nguyện học sinh PTNK.',
        goal: 0,
        raised: 0,
        campaignObj: null,
        hubObj: null,
      }
    );
  }, [customPlaceQuery, filteredLocations, selectedId, mapLocations]);

  const handlePinClick = (item) => {
    setCustomPlaceQuery('');
    setSelectedId(item.id);
    if (item.campaignObj && onSelectCampaign) {
      onSelectCampaign(item.campaignObj);
    }
  };

  const handleSelectItemFromList = (item) => {
    setCustomPlaceQuery('');
    setSelectedId(item.id);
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
      setHubForm(EMPTY_HUB_FORM);
      setHubModalOpen(true);
    });
  };

  const openEditHubModal = (hubItem) => {
    const raw = hubItem.hubObj || hubItem;
    guard('hub', () => openHubForm(hubItem, raw));
  };

  const openHubForm = (hubItem, raw) => {
    setHubForm({
      id: raw.id || hubItem.rawId || '',
      title: raw.title || '',
      badge: raw.badge || 'Điểm tiếp nhận CLB',
      address: raw.address || hubItem.locationName || '',
      mapQuery: raw.mapQuery || '',
      lat: raw.lat || '',
      lng: raw.lng || '',
      description: raw.description || '',
      image: raw.image || '',
    });
    setHubModalOpen(true);
  };

  const handleHubFormSubmit = async (e) => {
    e.preventDefault();
    if (!hubForm.title.trim() || !hubForm.address.trim() || !onSaveLocation) return;
    setSavingHub(true);
    try {
      await onSaveLocation({
        id: hubForm.id || `hub-${Date.now()}`,
        title: hubForm.title.trim(),
        badge: hubForm.badge.trim() || 'Điểm tiếp nhận CLB',
        address: hubForm.address.trim(),
        mapQuery: hubForm.mapQuery.trim() || `${hubForm.address.trim()}, Việt Nam`,
        lat: hubForm.lat ? Number(hubForm.lat) : undefined,
        lng: hubForm.lng ? Number(hubForm.lng) : undefined,
        description: hubForm.description.trim(),
        image: hubForm.image.trim(),
      });
      setHubModalOpen(false);
    } finally {
      setSavingHub(false);
    }
  };

  const counts = useMemo(
    () => ({
      ALL: mapLocations.length,
      campaign: mapLocations.filter((i) => i.campaigns.length > 0).length,
      hub: mapLocations.filter((i) => i.hubObj || i.isSchool).length,
      event: mapLocations.filter((i) => i.events.length > 0).length,
    }),
    [mapLocations]
  );

  const hoangSaPos = useMemo(() => projectToVietnamMapPx(16.5, 112.0), []);
  const truongSaPos = useMemo(() => projectToVietnamMapPx(10.0, 114.0), []);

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
              <div className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3.5 py-1 text-xs font-extrabold text-red-700">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-600" />
                </span>
                <span>Bản đồ Dấu chân Thiện nguyện Việt Nam</span>
              </div>
              <h2 className="mt-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                Những nơi IGNISIA PTNK đã đến
              </h2>
              <p className="mt-1 max-w-2xl text-xs text-slate-600 sm:text-sm">
                Mỗi <strong className="text-red-600">dấu chỉ đỏ</strong> trên bản đồ Google Maps là
                một địa điểm câu lạc bộ đã triển khai chiến dịch. Bấm trực tiếp vào dấu chỉ đỏ để
                xem chi tiết chiến dịch và hồ sơ giải ngân.
              </p>
            </div>
            {onNavigateMapPage && (
              <button
                type="button"
                onClick={onNavigateMapPage}
                className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-800 shadow-2xs transition hover:border-brand hover:text-brand md:self-auto"
              >
                <span>Mở trang Bản đồ toàn màn hình</span>
              </button>
            )}
          </div>
        )}

        {/* Thanh lọc, tìm kiếm & nút Quản trị thêm điểm tiếp nhận */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5">
          <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'ALL', label: `Tất cả dấu chỉ (${counts.ALL})` },
                { id: 'campaign', label: `Chiến dịch đã đi (${counts.campaign})` },
                { id: 'hub', label: `Điểm tiếp nhận (${counts.hub})` },
                { id: 'event', label: `Hoạt động (${counts.event})` },
              ].map((tab) => {
                const active = filterType === tab.id && !customPlaceQuery;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setCustomPlaceQuery('');
                      setFilterType(tab.id);
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                      active
                        ? 'bg-brand text-white shadow-xs'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-brand'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}

              {showEdit && (
                <button
                  type="button"
                  onClick={openAddHubModal}
                  title={editLocked ? tr('Chỉ Ban điều hành mới sửa được bản đồ', 'Only the Executive Board can edit the map', '只有执行委员会可以编辑地图') : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold shadow-xs transition ${
                    editLocked
                      ? 'border border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                      : 'bg-slate-900 text-white hover:bg-brand'
                  }`}
                >
                  {editLocked ? <Lock className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  <span>
                    {editMode === 'propose'
                      ? tr('Đề xuất điểm tiếp nhận', 'Propose a drop-off point', '提议新增接收点')
                      : tr('Thêm điểm tiếp nhận', 'Add a drop-off point', '新增接收点')}
                  </span>
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label={tr('Lọc chiến dịch theo tên hoặc tỉnh thành', 'Filter campaigns by name or province', '按名称或省份筛选活动')}
                  placeholder="Lọc chiến dịch, tỉnh thành..."
                  className="w-full rounded-full border border-slate-200 bg-slate-50 py-1.5 pr-4 pl-9 text-xs outline-none focus:border-brand focus:bg-white"
                />
              </div>

              <form onSubmit={handleCustomMapSearch} className="flex gap-1.5">
                <input
                  type="text"
                  value={customPlaceInput}
                  onChange={(e) => setCustomPlaceInput(e.target.value)}
                  aria-label={tr('Tra địa chỉ trên Google Maps', 'Look up an address on Google Maps', '在 Google 地图查询地址')}
                  placeholder="Tra địa chỉ Google Maps..."
                  className="w-full rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs outline-none focus:border-brand focus:bg-white sm:w-48"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-brand hover:text-brand"
                >
                  Tìm
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* BỐ CỤC CHÍNH: Bản đồ Việt Nam Google Maps khổ lớn bên trái — Danh sách bên phải */}
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/90 px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-red-100 text-red-700">
                    <MapPin className="h-4 w-4 fill-red-600 text-white" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-slate-900 sm:text-sm">
                      Bản đồ Việt Nam trên Google Maps ({filteredLocations.length} dấu chỉ đỏ)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Bấm vào dấu chỉ đỏ bất kỳ để mở chi tiết chiến dịch từ tab Chiến dịch
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setCustomPlaceQuery('');
                      setMapMode('vietnam');
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                      mapMode === 'vietnam' && !customPlaceQuery
                        ? 'bg-red-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-red-600'
                    }`}
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>Toàn Việt Nam (Ghim đỏ)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapMode('street')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                      mapMode === 'street' || customPlaceQuery
                        ? 'bg-brand text-white shadow-2xs'
                        : 'text-slate-600 hover:text-brand'
                    }`}
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    <span>Phóng to địa điểm</span>
                  </button>
                </div>
              </div>

              <div className="relative h-[620px] w-full overflow-hidden bg-[#aad3df] sm:h-[680px]">
                {mapMode === 'vietnam' && !customPlaceQuery ? (
                  <>
                    <iframe
                      src={buildVietnamOverviewGoogleMapsUrl()}
                      title="Bản đồ Google Maps các điểm thiện nguyện của IGNISIA PTNK"
                      className="pointer-events-none h-full w-full border-0"
                      loading="eager"
                      referrerPolicy="no-referrer-when-downgrade"
                    />

                    <div className="absolute inset-0 z-10">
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

                      {filteredLocations.map((item) => {
                        const { dx, dy } = projectToVietnamMapPx(item.lat, item.lng);
                        const isSelected = activeLocation?.id === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handlePinClick(item)}
                            style={{
                              left: `calc(50% + ${dx}px)`,
                              top: `calc(50% + ${dy}px)`,
                            }}
                            title={`${item.title}, ${item.locationName} (bấm để xem chi tiết chiến dịch)`}
                            className={`group absolute -translate-x-1/2 -translate-y-full transition-transform duration-200 focus:outline-none ${
                              isSelected ? 'z-30 scale-125' : 'z-20 hover:z-30 hover:scale-125'
                            }`}
                          >
                            {isSelected && (
                              <span className="absolute bottom-0 left-1/2 h-6 w-6 -translate-x-1/2 translate-y-1/2 animate-ping rounded-full bg-red-500/50" />
                            )}

                            <div className="relative flex flex-col items-center">
                              <svg
                                viewBox="0 0 36 48"
                                className="h-9 w-7 drop-shadow-[0_4px_6px_rgba(0,0,0,0.42)] sm:h-10 sm:w-8"
                              >
                                <path
                                  d="M18 1C8.6 1 1 8.6 1 18c0 12.2 17 29 17 29s17-16.8 17-29C35 8.6 27.4 1 18 1z"
                                  fill={isSelected ? '#D93025' : '#EA4335'}
                                  stroke="#FFFFFF"
                                  strokeWidth="2.2"
                                />
                                <circle cx="18" cy="18" r="6.2" fill="#8E1913" />
                              </svg>

                              <span
                                className={`mt-0.5 truncate rounded-full border px-2 py-0.5 text-[10px] font-extrabold shadow-md transition ${
                                  isSelected
                                    ? 'max-w-[190px] border-red-600 bg-red-600 text-white'
                                    : 'max-w-[115px] border-slate-200 bg-white/95 text-slate-900 opacity-95 group-hover:max-w-[195px] group-hover:border-red-300 group-hover:bg-red-600 group-hover:text-white'
                                }`}
                              >
                                {item.title}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Thẻ tóm tắt đặt ở góc trên bên trái (vùng trống ngoài Việt Nam) để không che ghim TP.HCM & Miền Tây */}
                    {activeLocation && (
                      <div className="absolute right-3 bottom-3 left-3 z-30 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-md sm:top-4 sm:right-auto sm:bottom-auto sm:left-4 sm:w-[360px] sm:p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${activeLocation.badgeClass}`}
                            >
                              <MapPin className="h-3 w-3" />
                              <span>{activeLocation.badge}</span>
                            </span>
                            <h2 className="mt-1 truncate text-sm font-extrabold text-slate-900">
                              {activeLocation.title}
                            </h2>
                            <p className="mt-0.5 truncate text-[11px] font-semibold text-slate-600">
                              {activeLocation.locationName}
                            </p>
                          </div>
                          {activeLocation.image && (
                            <img
                              src={optimizeCloudinaryUrl(activeLocation.image, 'f_auto,q_auto,w_200')}
                              alt={activeLocation.title}
                              className="h-12 w-12 shrink-0 rounded-xl object-cover"
                            />
                          )}
                        </div>

                        {activeLocation.type === 'campaign' && activeLocation.goal > 0 && (
                          <div className="mt-2">
                            <div className="flex justify-between text-[11px] font-bold">
                              <span className="text-brand">
                                Đã đạt {formatCurrency(activeLocation.raised)}
                              </span>
                              <span className="text-slate-500">
                                {Math.min(
                                  100,
                                  Math.round((activeLocation.raised / activeLocation.goal) * 100)
                                )}
                                %
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-red-600"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.round((activeLocation.raised / activeLocation.goal) * 100)
                                  )}%`,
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
                              className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-xs transition hover:bg-red-700"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Xem chi tiết chiến dịch</span>
                            </button>
                          )}
                          {activeLocation.campaignObj && onOpenDonate && (
                            <button
                              type="button"
                              onClick={() => onOpenDonate(activeLocation.campaignObj)}
                              className="inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-brand-hover"
                            >
                              <Heart className="h-3 w-3 fill-white" />
                              <span>Ủng hộ</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setMapMode('street')}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-brand hover:text-brand"
                          >
                            <Navigation className="h-3 w-3 text-brand" />
                            <span>Phóng to</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <iframe
                    key={activeLocation.mapQuery}
                    src={buildGoogleMapsEmbedUrl(activeLocation.mapQuery)}
                    title={`Google Maps chi tiết - ${activeLocation.title}`}
                    className="h-full w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-white px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="inline-block h-3 w-3 rounded-full bg-red-600" />
                  <span>
                    Đang chọn: <strong className="text-slate-900">{activeLocation.title}</strong> (
                    {activeLocation.locationName})
                  </span>
                </div>
                <a
                  href={buildGoogleMapsDirectionUrl(activeLocation.mapQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-extrabold text-slate-800 transition hover:border-brand hover:bg-orange-50 hover:text-brand"
                >
                  <Navigation className="h-3.5 w-3.5 text-brand" />
                  <span>Mở ứng dụng Google Maps</span>
                  <ExternalLink className="h-3 w-3 text-slate-500" />
                </a>
              </div>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-4 lg:max-h-[790px] lg:overflow-y-auto lg:pr-1">
            {filteredLocations.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <MapPin className="mx-auto h-9 w-9 text-slate-300" />
                <p className="mt-2 text-sm font-extrabold text-slate-800">
                  Không tìm thấy địa điểm phù hợp
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Thử đổi bộ lọc hoặc nhập địa chỉ vào thanh tìm kiếm Google Maps phía trên.
                </p>
              </div>
            ) : (
              filteredLocations.map((item) => {
                const isSelected = !customPlaceQuery && activeLocation?.id === item.id;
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
                        ? 'border-red-500 bg-red-50/30 shadow-md shadow-red-100/60 ring-1 ring-red-500'
                        : 'border-slate-200/80 bg-white hover:border-orange-200 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${item.badgeClass}`}
                      >
                        {item.type === 'campaign' ? (
                          <HeartHandshake className="h-3 w-3" />
                        ) : item.type === 'event' ? (
                          <Calendar className="h-3 w-3" />
                        ) : (
                          <Flame className="h-3 w-3" />
                        )}
                        <span>{item.badge}</span>
                      </span>

                      <div className="flex items-center gap-1">
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                            <Sparkles className="h-2.5 w-2.5" />
                            <span>Đang ghim</span>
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
                              title="Sửa điểm tiếp nhận"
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
                              title="Xóa điểm tiếp nhận"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <h2 className="mt-2 text-sm font-extrabold text-slate-900">{item.title}</h2>

                    <p className="mt-1 flex items-start gap-1.5 text-xs font-semibold text-slate-600">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-700" />
                      <span>{item.locationName}</span>
                    </p>

                    {item.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {item.description}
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
                          className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1 text-[11px] font-extrabold text-white transition hover:bg-red-700"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Chi tiết chiến dịch</span>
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
                          <span>Ủng hộ</span>
                        </button>
                      )}
                      <a
                        href={buildGoogleMapsDirectionUrl(item.mapQuery)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:border-brand hover:text-brand"
                      >
                        <Navigation className="h-3 w-3 text-brand" />
                        <span>Chỉ đường</span>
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
                <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-red-100 text-red-700">
                  <MapPin className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {hubForm.id ? 'Cập nhật điểm trên bản đồ' : 'Thêm điểm tiếp nhận thiện nguyện'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Lưu trực tiếp vào cấu hình Bản đồ thiện nguyện trên Supabase
                  </p>
                </div>
              </div>
              <button
                aria-label="Đóng"
                type="button"
                onClick={() => setHubModalOpen(false)}
                className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleHubFormSubmit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tên địa điểm / Mái ấm / Điểm quyên góp *
                </label>
                <input
                  type="text"
                  required
                  value={hubForm.title}
                  onChange={(e) => setHubForm({ ...hubForm, title: e.target.value })}
                  placeholder="VD: Điểm tiếp nhận hiện vật, Trường PTNK cơ sở An Đông"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Nhãn phân loại</label>
                  <input
                    type="text"
                    value={hubForm.badge}
                    onChange={(e) => setHubForm({ ...hubForm, badge: e.target.value })}
                    placeholder="Điểm tiếp nhận CLB"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Từ khóa định vị Google Maps
                  </label>
                  <input
                    type="text"
                    value={hubForm.mapQuery}
                    onChange={(e) => setHubForm({ ...hubForm, mapQuery: e.target.value })}
                    placeholder="VD: 153 Nguyễn Chí Thanh, Quận 5"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Địa chỉ hiển thị *</label>
                <input
                  type="text"
                  required
                  value={hubForm.address}
                  onChange={(e) => setHubForm({ ...hubForm, address: e.target.value })}
                  placeholder="VD: 153 Nguyễn Chí Thanh, Phường 9, Quận 5, TP.HCM"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Vĩ độ (Lat, tùy chọn)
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
                    Kinh độ (Lng, tùy chọn)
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
                <label className="mb-1 block text-xs font-bold text-slate-700">Mô tả hoạt động</label>
                <textarea
                  rows={2}
                  value={hubForm.description}
                  onChange={(e) => setHubForm({ ...hubForm, description: e.target.value })}
                  placeholder="Ghi chú thời gian tiếp nhận, đầu mối phụ trách..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setHubModalOpen(false)}
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingHub}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-brand-hover disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{savingHub ? 'Đang lưu...' : 'Lưu điểm bản đồ'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}