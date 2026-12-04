import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  Film,
  Flame,
  Globe,
  Image as ImageIcon,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import {
  FACEBOOK_POSTS,
  FACEBOOK_VIDEOS,
  TIKTOK_VIDEOS,
} from '../data/socialLinks';

import { safeUrl } from '../lib/safeUrl';
function extractTikTokVideoId(url = '') {
  const match = url.match(/\/video\/(\d+)/);
  return match ? match[1] : null;
}

export default function SocialFeedSection({
  clubConfig = CLUB_CONFIG,
  activeTab = 'fb_posts',
  onChangeTab,
  isAdmin = false,
  socialEmbeds = [],
  onAddSocialEmbed,
  onDeleteSocialEmbed,
}) {
  const fbUrl = clubConfig.socials?.facebook || 'https://www.facebook.com/ignisiaptnk';
  const tiktokUrl = clubConfig.socials?.tiktok || 'https://www.tiktok.com/@ignisia.ptnk_';
  const encodedFb = encodeURIComponent(fbUrl);

  const [visibleFbPosts, setVisibleFbPosts] = useState(6);
  const [visibleFbVideos, setVisibleFbVideos] = useState(4);
  const [visibleTikToks, setVisibleTikToks] = useState(6);

  const [modalOpen, setModalOpen] = useState(false);
  const [embedForm, setEmbedForm] = useState({
    platform: 'facebook_post',
    title: '',
    url: '',
  });

  // Gộp bài Admin mới ghim trên web + danh sách gốc từ SocialLinks.js
  const allFbPosts = useMemo(() => {
    const custom = socialEmbeds
      .filter((item) => item.platform === 'facebook_post' || item.platform === 'facebook')
      .map((item) => ({
        id: item.id,
        url: item.url,
        title: item.title,
        isCustom: true,
      }));
    const defaults = FACEBOOK_POSTS.map((url, idx) => ({
      id: `fb-post-${idx}`,
      url,
      title: `Bài đăng & Hình ảnh IGNISIA #${idx + 1}`,
      isCustom: false,
    }));
    return [...custom, ...defaults];
  }, [socialEmbeds]);

  const allFbVideos = useMemo(() => {
    const custom = socialEmbeds
      .filter((item) => item.platform === 'facebook_video')
      .map((item) => ({
        id: item.id,
        url: item.url,
        title: item.title,
        isCustom: true,
      }));
    const defaults = FACEBOOK_VIDEOS.map((url, idx) => ({
      id: `fb-video-${idx}`,
      url,
      title: `Thước phim Facebook IGNISIA #${idx + 1}`,
      isCustom: false,
    }));
    return [...custom, ...defaults];
  }, [socialEmbeds]);

  const allTikToks = useMemo(() => {
    const custom = socialEmbeds
      .filter((item) => item.platform === 'tiktok')
      .map((item) => ({
        id: item.id,
        url: item.url,
        title: item.title,
        isCustom: true,
      }));
    const defaults = TIKTOK_VIDEOS.map((url, idx) => ({
      id: `tiktok-${idx}`,
      url,
      title: `TikTok IGNISIA #${idx + 1}`,
      isCustom: false,
    }));
    return [...custom, ...defaults];
  }, [socialEmbeds]);

  const handleCreateEmbed = (e) => {
    e.preventDefault();
    if (!embedForm.url.trim()) return;
    if (onAddSocialEmbed) {
      onAddSocialEmbed({
        id: `embed-${Date.now()}`,
        platform: embedForm.platform,
        title: embedForm.title.trim(),
        url: embedForm.url.trim(),
      });
    }
    setEmbedForm({ platform: 'facebook_post', title: '', url: '' });
    setModalOpen(false);
  };

  return (
    <section id="mang-xa-hoi" className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      {/* Thanh điều hướng các kênh MXH */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:p-7">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#FF6B2C]">
            <Flame className="h-3.5 w-3.5 fill-[#FF6B2C]" />
            <span>Lưu trữ truyền thông chính thức</span>
          </div>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Bảng tin Mạng xã hội {clubConfig.name}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Tổng hợp {allFbPosts.length} bài viết & hình ảnh Facebook, {allFbVideos.length} video Facebook và {allTikToks.length} thước phim TikTok
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeTab && onChangeTab('fb_posts')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold transition ${
              activeTab === 'fb_posts'
                ? 'bg-[#FF6B2C] text-white shadow-xs'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-orange-200 hover:text-[#FF6B2C]'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Bài viết & Ảnh FB ({allFbPosts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab && onChangeTab('fb_videos')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold transition ${
              activeTab === 'fb_videos'
                ? 'bg-[#FF6B2C] text-white shadow-xs'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-orange-200 hover:text-[#FF6B2C]'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            <span>Video FB ({allFbVideos.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab && onChangeTab('tiktok')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold transition ${
              activeTab === 'tiktok'
                ? 'bg-[#FF6B2C] text-white shadow-xs'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-orange-200 hover:text-[#FF6B2C]'
            }`}
          >
            <Video className="h-3.5 w-3.5" />
            <span>Kênh TikTok ({allTikToks.length})</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Ghim bài mới</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: BÀI VIẾT & HÌNH ẢNH NHÚNG TỪ FACEBOOK */}
      {activeTab === 'fb_posts' && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {allFbPosts.slice(0, visibleFbPosts).map((post) => (
              <div
                key={post.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs"
              >
                <div className="mb-3 flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2 truncate">
                    <Globe className="h-4 w-4 shrink-0 text-blue-600" />
                    <span className="truncate text-xs font-extrabold text-slate-800">
                      {post.title || 'Bài đăng Facebook IGNISIA'}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <a
                      href={safeUrl(post.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-600 hover:bg-blue-100"
                    >
                      <span>Xem gốc</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>

                    {isAdmin && post.isCustom && onDeleteSocialEmbed && (
                      <button
                        type="button"
                        onClick={() => onDeleteSocialEmbed(post.id)}
                        className="rounded-full bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                        title="Gỡ bài ghim"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
                  <iframe
                    title={post.title || post.id}
                    src={`https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(
                      post.url
                    )}&show_text=true&width=500`}
                    width="100%"
                    height="560"
                    style={{ border: 'none', overflow: 'hidden' }}
                    scrolling="no"
                    frameBorder="0"
                    loading="lazy"
                    allowFullScreen
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                  />
                </div>
              </div>
            ))}
          </div>

          {allFbPosts.length > visibleFbPosts && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setVisibleFbPosts((prev) => prev + 6)}
                className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-6 py-3 text-xs font-extrabold text-[#FF6B2C] shadow-xs transition hover:bg-orange-50"
              >
                <span>
                  Xem thêm bài viết & ảnh Facebook (còn {allFbPosts.length - visibleFbPosts} bài)
                </span>
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Dòng thời gian trực tiếp Fanpage */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-slate-900">
                Dòng thời gian trực tiếp Fanpage {clubConfig.name}
              </h3>
              <a
                href={safeUrl(fbUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                <span>Mở Fanpage Facebook</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
              <iframe
                title="IGNISIA PTNK Facebook Timeline"
                src={`https://www.facebook.com/plugins/page.php?href=${encodedFb}&tabs=timeline&width=500&height=520&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true`}
                width="100%"
                height="520"
                style={{ border: 'none', overflow: 'hidden' }}
                scrolling="no"
                frameBorder="0"
                loading="lazy"
                allowFullScreen
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: VIDEO NHÚNG TỪ FACEBOOK */}
      {activeTab === 'fb_videos' && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {allFbVideos.slice(0, visibleFbVideos).map((vid) => (
              <div
                key={vid.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs"
              >
                <div className="mb-3 flex items-center justify-between gap-2 px-1">
                  <span className="truncate text-xs font-extrabold text-slate-800">
                    {vid.title || 'Video Facebook IGNISIA'}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <a
                      href={safeUrl(vid.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-600 hover:bg-blue-100"
                    >
                      <span>Mở video</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {isAdmin && vid.isCustom && onDeleteSocialEmbed && (
                      <button
                        type="button"
                        onClick={() => onDeleteSocialEmbed(vid.id)}
                        className="rounded-full bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-100 bg-black">
                  <iframe
                    title={vid.title || vid.id}
                    src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
                      vid.url
                    )}&show_text=true&width=500`}
                    width="100%"
                    height="480"
                    style={{ border: 'none', overflow: 'hidden' }}
                    scrolling="no"
                    frameBorder="0"
                    loading="lazy"
                    allowFullScreen
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                  />
                </div>
              </div>
            ))}
          </div>

          {allFbVideos.length > visibleFbVideos && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setVisibleFbVideos((prev) => prev + 4)}
                className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-6 py-3 text-xs font-extrabold text-[#FF6B2C] shadow-xs transition hover:bg-orange-50"
              >
                <span>
                  Xem thêm video Facebook (còn {allFbVideos.length - visibleFbVideos} video)
                </span>
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: VIDEO TIKTOK */}
      {activeTab === 'tiktok' && (
        <div className="mt-6 space-y-6">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5">
            <span className="text-xs font-bold text-slate-700">
              Kênh chính thức: <strong>@ignisia.ptnk_</strong>
            </span>
            <a
              href={safeUrl(tiktokUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              <span>Mở kênh TikTok</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {allTikToks.slice(0, visibleTikToks).map((item) => {
              const videoId = extractTikTokVideoId(item.url);
              return (
                <div
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-extrabold text-slate-800">
                      {item.title || 'TikTok IGNISIA'}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <a
                        href={safeUrl(item.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-slate-100 p-1.5 text-slate-700 hover:bg-slate-200"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      {isAdmin && item.isCustom && onDeleteSocialEmbed && (
                        <button
                          type="button"
                          onClick={() => onDeleteSocialEmbed(item.id)}
                          className="rounded-full bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {videoId ? (
                    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-black">
                      <iframe
                        title={item.title || videoId}
                        src={`https://www.tiktok.com/embed/v2/${videoId}`}
                        width="100%"
                        height="560"
                        frameBorder="0"
                        loading="lazy"
                        allow="encrypted-media;"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <a
                      href={safeUrl(item.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-48 items-center justify-center rounded-2xl bg-slate-900 text-xs font-bold text-white"
                    >
                      Mở video trên TikTok ↗
                    </a>
                  )}
                </div>
              );
            })}
          </div>

          {allTikToks.length > visibleTikToks && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setVisibleTikToks((prev) => prev + 6)}
                className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-6 py-3 text-xs font-extrabold text-[#FF6B2C] shadow-xs transition hover:bg-orange-50"
              >
                <span>
                  Xem thêm video TikTok (còn {allTikToks.length - visibleTikToks} video)
                </span>
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modal ghim bài mới cho Admin */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">
                Ghim bài viết / video mới lên web
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEmbed} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Loại nội dung</label>
                <select
                  value={embedForm.platform}
                  onChange={(e) => setEmbedForm({ ...embedForm, platform: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6B2C]"
                >
                  <option value="facebook_post">Bài viết & Ảnh Facebook</option>
                  <option value="facebook_video">Video Facebook</option>
                  <option value="tiktok">Video TikTok</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Tiêu đề hiển thị</label>
                <input
                  type="text"
                  value={embedForm.title}
                  onChange={(e) => setEmbedForm({ ...embedForm, title: e.target.value })}
                  placeholder="VD: Mở bán Pre-order Wrapped In Wonder"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6B2C]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Đường dẫn bài viết / video *
                </label>
                <input
                  type="url"
                  required
                  value={embedForm.url}
                  onChange={(e) => setEmbedForm({ ...embedForm, url: e.target.value })}
                  placeholder="https://www.facebook.com/ignisiaptnk/posts/..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6B2C]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#FF6B2C] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#e85a1d]"
                >
                  Ghim lên trang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}