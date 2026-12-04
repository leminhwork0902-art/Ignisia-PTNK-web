import React, { useMemo, useState } from 'react';
import {
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Folder,
  FolderKanban,
  Lock,
  Maximize2,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  CLUB_DRIVE_SECTIONS,
  ROOT_CLUB_DRIVE,
  toDrivePreviewUrl,
} from '../data/clubDriveStructure';

import { safeEmbedUrl, safeUrl } from '../lib/safeUrl';
export default function ClubDriveHub({ accessInfo }) {
  const userDept = (accessInfo?.department || '').toUpperCase().trim();
  const roleLabel = (accessInfo?.roleLabel || '').toUpperCase();

  // Xác định quyền BOD (President / Vice President / Super Manager)
  const isBOD = useMemo(() => {
    if (accessInfo?.isSuperManager) return true;
    if (userDept === 'ALL' || userDept === 'BOD' || userDept === 'EXECUTIVE') return true;
    return ['PRESIDENT', 'VICE PRESIDENT', 'BOD', 'BAN ĐIỀU HÀNH'].some((kw) =>
      roleLabel.includes(kw)
    );
  }, [accessInfo, userDept, roleLabel]);

  // Mặc định mở đúng tab phân ban của thành viên khi vừa vào trang
  const initialSectionId = useMemo(() => {
    if (isBOD) return CLUB_DRIVE_SECTIONS[0]?.id;
    const matched = CLUB_DRIVE_SECTIONS.find((sec) =>
      sec.allowedDepartments?.some((d) => d.toUpperCase() === userDept)
    );
    return matched ? matched.id : CLUB_DRIVE_SECTIONS[0]?.id;
  }, [isBOD, userDept]);

  const [activeSectionId, setActiveSectionId] = useState(initialSectionId);
  const [inlineOpenIds, setInlineOpenIds] = useState({});
  const [modalDoc, setModalDoc] = useState(null);

  const canAccessSection = (section) => {
    if (isBOD) return true;
    if (section.accessType === 'BOD_ONLY') return false;
    return section.allowedDepartments?.some((d) => d.toUpperCase() === userDept);
  };

  const activeSection =
    CLUB_DRIVE_SECTIONS.find((s) => s.id === activeSectionId) || CLUB_DRIVE_SECTIONS[0];
  const hasAccess = activeSection ? canAccessSection(activeSection) : false;

  const toggleInlinePreview = (id) => {
    setInlineOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="mt-6 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
      {/* CỤC TRÊN CÙNG: INS | TOÀN CLB | DRIVE TỔNG */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-6 py-5 text-white">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-orange-400/30 bg-[#FF6B2C]/20 text-[#FF6B2C]">
              <FolderKanban className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold tracking-wide sm:text-lg">
                  {ROOT_CLUB_DRIVE.title}
                </h2>
                <span className="rounded-full border border-orange-400/30 bg-[#FF6B2C]/20 px-2.5 py-0.5 text-[11px] font-bold text-orange-200">
                  {isBOD
                    ? 'Quyền BOD • Toàn quyền Drive'
                    : `Phân ban của bạn: ${userDept || 'Chưa gắn ban'}`}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-300">{ROOT_CLUB_DRIVE.subtitle}</p>
            </div>
          </div>

          {isBOD ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setModalDoc({
                    title: ROOT_CLUB_DRIVE.sharedSheet.title,
                    url: ROOT_CLUB_DRIVE.sharedSheet.url,
                    type: 'file',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/20"
              >
                <FileText className="h-3.5 w-3.5 text-emerald-400" />
                <span>Kế hoạch TT Tổng</span>
              </button>
              <a
                href={safeUrl(ROOT_CLUB_DRIVE.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B2C] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#e85a1d]"
              >
                <span>Mở Drive Tổng CLB</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-300">
              <Lock className="h-3.5 w-3.5 text-orange-400" />
              <span>Thư mục gốc chỉ dành cho BOD • Chọn phân ban của bạn bên dưới</span>
            </div>
          )}
        </div>

        {/* THANH CHỌN CÁC MỤC CON: INS | PHÂN BAN | ... & MỤC BOD */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-4">
          {CLUB_DRIVE_SECTIONS.map((sec) => {
            const selected = sec.id === activeSection?.id;
            const allowed = canAccessSection(sec);
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSectionId(sec.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  selected
                    ? 'bg-[#FF6B2C] text-white shadow-sm'
                    : allowed
                    ? 'bg-white/10 text-white hover:bg-white/20'
                    : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200'
                }`}
              >
                {!allowed && <Lock className="h-3 w-3 opacity-75" />}
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* KHU VỰC HIỂN THỊ TÀI LIỆU CỦA MỤC ĐANG CHỌN */}
      {activeSection && (
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
                {activeSection.label}
              </h3>
              <p className="text-[11px] text-slate-500">
                {activeSection.accessType === 'BOD_ONLY'
                  ? 'Phạm vi truy cập: Chỉ Ban Điều Hành (BOD)'
                  : `Phạm vi truy cập: Ban Điều Hành (BOD) & Thành viên Ban ${activeSection.shortName}`}
              </p>
            </div>

            {hasAccess && activeSection.folderUrl && (
              <a
                href={safeUrl(activeSection.folderUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-extrabold text-[#FF6B2C] transition hover:bg-[#FF6B2C] hover:text-white"
              >
                <Folder className="h-3.5 w-3.5" />
                <span>Mở thư mục Drive {activeSection.shortName}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {!hasAccess ? (
            /* THÔNG BÁO KHI KHÔNG THUỘC PHÂN BAN HOẶC KHÔNG PHẢI BOD */
            <div className="rounded-2xl border border-orange-200/80 bg-orange-50/70 px-4 py-9 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-orange-100 text-[#FF6B2C]">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <p className="text-sm font-extrabold text-slate-900">
                {activeSection.accessType === 'BOD_ONLY'
                  ? 'Xin lỗi, nội dung quản lý chung này chỉ dành cho Ban Điều Hành (BOD).'
                  : 'Xin lỗi, bạn không thuộc ban này. Xin mời bạn vào đúng phân ban của mình!'}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {userDept && userDept !== 'ALL'
                  ? `Tài khoản của bạn hiện thuộc ban ${userDept}. Vui lòng chọn đúng mục INS | PHÂN BAN | ${userDept} ở thanh phía trên.`
                  : 'Nếu phân ban của bạn chưa được cập nhật, vui lòng liên hệ BOD hoặc HCNS.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeSection.quickNotes && activeSection.quickNotes.length > 0 && (
                <div className="rounded-2xl border border-orange-100 bg-orange-50/50 p-3.5 text-xs text-slate-700">
                  <p className="font-extrabold text-slate-900">
                    Lưu ý nhanh cho Ban {activeSection.shortName}:
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {activeSection.quickNotes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}

              {activeSection.items.length === 0 ? (
                <p className="py-3 text-xs italic text-slate-500">{activeSection.emptyNote}</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {activeSection.items.map((doc) => {
                    const isOpen = !!inlineOpenIds[doc.id];
                    const isFolder = doc.type === 'folder';
                    return (
                      <div
                        key={doc.id}
                        className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/40"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-white px-3.5 py-2.5">
                          <div className="flex min-w-0 items-center gap-2">
                            {isFolder ? (
                              <Folder className="h-4 w-4 shrink-0 text-amber-500" />
                            ) : (
                              <FileText className="h-4 w-4 shrink-0 text-[#FF6B2C]" />
                            )}
                            <span
                              className="truncate text-xs font-bold text-slate-800"
                              title={doc.title}
                            >
                              {doc.title}
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => toggleInlinePreview(doc.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-orange-50 hover:text-[#FF6B2C]"
                              title={isOpen ? 'Thu gọn khung xem' : 'Xem thu nhỏ tại chỗ'}
                            >
                              {isOpen ? (
                                <>
                                  <EyeOff className="h-3.5 w-3.5" />
                                  <span>Thu gọn</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>Xem thu nhỏ</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setModalDoc(doc)}
                              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-orange-50 hover:text-[#FF6B2C]"
                              title="Phóng to khung làm việc"
                            >
                              <Maximize2 className="h-3.5 w-3.5" />
                            </button>
                            <a
                              href={safeUrl(doc.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                              title="Mở trên Google Drive"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </div>

                        {isOpen && (
                          <div className="h-72 w-full bg-white">
                            <iframe
                              src={safeEmbedUrl(toDrivePreviewUrl(doc.url, doc.type))}
                              title={doc.title}
                              className="h-full w-full border-0"
                              loading="lazy"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODAL PHÓNG TO TÀI LIỆU */}
      {modalDoc && (
        <div
          onClick={() => setModalDoc(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[85vh] w-[94vw] max-w-6xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <FolderKanban className="h-4 w-4 shrink-0 text-[#FF6B2C]" />
                <h4 className="truncate text-sm font-extrabold text-slate-900">
                  {modalDoc.title}
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={safeUrl(modalDoc.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Mở tab mới</span>
                </a>
                <button
                  type="button"
                  onClick={() => setModalDoc(null)}
                  className="rounded-xl bg-slate-900 p-2 text-white hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100">
              <iframe
                src={safeEmbedUrl(toDrivePreviewUrl(modalDoc.url, modalDoc.type))}
                title={modalDoc.title}
                className="h-full w-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}