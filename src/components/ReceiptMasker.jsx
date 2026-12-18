import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, ImagePlus, Loader2, ShieldCheck, Undo2, X } from 'lucide-react';
import { uploadErrorMessage, uploadImageToCloudinary } from '../lib/cloudinary';
import { JPEG_QUALITY, canUploadMasked, coveredPercent, maskPlan, normalizeRect, validateReceiptFile } from '../lib/receiptMask';
import { useTr } from '../lib/tr';

const VIEW_MAX_W = 620;

/**
 * Che thông tin nhạy cảm rồi mới tải ảnh hóa đơn lên. Ảnh gốc chỉ nằm trong bộ nhớ của trình duyệt này.
 * Kéo chuột (hoặc ngón tay) trên ảnh để vẽ ô đen. Bản tải lên là ảnh JPEG mới có ô đen đặc, không còn dữ liệu EXIF.
 */
export default function ReceiptMasker({ onDone, onClose }) {
  const tr = useTr();
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const dialogRef = useRef(null);
  const dragRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState({ w: 0, h: 0 });
  const [rects, setRects] = useState([]);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dialogRef.current?.focus();
    return () => {
      const el = imgRef.current;
      if (el && el.dataset.url) URL.revokeObjectURL(el.dataset.url);
    };
  }, []);

  const paint = useCallback(
    (extra) => {
      const canvas = canvasRef.current;
      const img = imgRef.current;
      if (!canvas || !img || !ready) return;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#000';
      rects.forEach((r) => ctx.fillRect(r.x, r.y, r.w, r.h));
      if (extra) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(extra.x, extra.y, extra.w, extra.h);
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2;
        ctx.strokeRect(extra.x, extra.y, extra.w, extra.h);
      }
    },
    [rects, ready]
  );

  useEffect(() => {
    paint(null);
  }, [paint, view]);

  const pick = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const code = validateReceiptFile(file);
    if (code) {
      setError(
        code === 'too_large'
          ? tr('Ảnh quá lớn (tối đa 12 MB). Hãy chọn ảnh nhỏ hơn.', 'The image is too large (12 MB max). Pick a smaller one.', '图片太大（最大 12 MB），请选择更小的图片。')
          : tr('Chỉ nhận ảnh JPG, PNG hoặc WebP.', 'Only JPG, PNG or WebP images are accepted.', '仅支持 JPG、PNG 或 WebP 图片。')
      );
      return;
    }
    setError('');
    setRects([]);
    setConfirmed(false);
    setReady(false);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const old = imgRef.current;
      if (old && old.dataset.url) URL.revokeObjectURL(old.dataset.url);
      img.dataset.url = url;
      imgRef.current = img;
      const w = Math.min(VIEW_MAX_W, img.naturalWidth);
      const h = Math.max(1, Math.round((img.naturalHeight * w) / img.naturalWidth));
      setView({ w, h });
      setReady(true);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError(tr('Không mở được ảnh này. Thử ảnh khác.', 'This image could not be opened. Try another.', '无法打开这张图片，请换一张。'));
    };
    img.src = url;
  };

  const point = (e) => {
    const c = canvasRef.current;
    const b = c.getBoundingClientRect();
    return { x: ((e.clientX - b.left) * c.width) / b.width, y: ((e.clientY - b.top) * c.height) / b.height };
  };
  const onDown = (e) => {
    if (!ready) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { start: point(e) };
  };
  const onMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const r = normalizeRect(d.start, point(e), { w: view.w, h: view.h }, 1);
    paint(r);
  };
  const onUp = (e) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;
    const r = normalizeRect(d.start, point(e), { w: view.w, h: view.h });
    if (r) {
      setRects((list) => [...list, r]);
      setConfirmed(false);
    } else {
      paint(null);
    }
  };

  const upload = async () => {
    const gate = canUploadMasked({ hasImage: ready, confirmed, busy });
    if (!gate.ok) return;
    setBusy(true);
    setError('');
    try {
      const img = imgRef.current;
      const plan = maskPlan({ natural: { w: img.naturalWidth, h: img.naturalHeight }, display: view, rects });
      const out = document.createElement('canvas');
      out.width = plan.out.w;
      out.height = plan.out.h;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(img, 0, 0, out.width, out.height);
      ctx.fillStyle = '#000';
      plan.rects.forEach((r) => ctx.fillRect(r.x, r.y, r.w, r.h));
      const blob = await new Promise((resolve) => out.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
      if (!blob) throw new Error('encode_failed');
      const file = new File([blob], 'hoa-don-da-che.jpg', { type: 'image/jpeg' });
      const url = await uploadImageToCloudinary(file);
      onDone(url);
    } catch (err) {
      setError(err && err.code ? uploadErrorMessage(err, tr) : tr('Không xử lý được ảnh. Thử lại hoặc chọn ảnh khác.', 'The image could not be processed. Try again or pick another.', '无法处理图片，请重试或换一张。'));
      setBusy(false);
    }
  };

  const percent = ready ? coveredPercent(rects, view) : 0;
  const gate = canUploadMasked({ hasImage: ready, confirmed, busy });

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 p-3">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={tr('Che thông tin trên hóa đơn', 'Cover private details on the receipt', '遮盖凭证上的隐私信息')}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            e.nativeEvent.stopImmediatePropagation?.();
            if (!busy) onClose();
          }
        }}
        className="relative max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl outline-none sm:p-6"
        data-testid="receipt-masker"
      >
        <button type="button" onClick={onClose} disabled={busy} className="absolute right-3 top-3 rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label={tr('Đóng', 'Close', '关闭')}>
          <X className="h-5 w-5" />
        </button>
        <h3 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          {tr('Che thông tin trên hóa đơn', 'Cover private details on the receipt', '遮盖凭证上的隐私信息')}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          {tr(
            'Ảnh gốc không rời khỏi máy bạn. Kéo trên ảnh để phủ ô đen lên họ tên, số tài khoản, số điện thoại, địa chỉ nhà và mã QR hoặc mã vạch. Chỉ ảnh đã che mới được tải lên.',
            'The original never leaves your device. Drag over the image to black out names, account numbers, phone numbers, home addresses and QR or barcodes. Only the covered copy is uploaded.',
            '原图不会离开你的设备。在图片上拖动，遮住姓名、账号、电话、住址以及二维码或条形码。只上传已遮盖的版本。'
          )}
        </p>

        <label className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-700 hover:border-orange-200 hover:text-brand">
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          {ready ? tr('Chọn ảnh khác', 'Choose another image', '换一张图片') : tr('Chọn ảnh hóa đơn', 'Choose a receipt image', '选择凭证图片')}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="sr-only" data-testid="receipt-file" />
        </label>

        {ready && (
          <div className="mt-4">
            <canvas
              ref={canvasRef}
              width={view.w}
              height={view.h}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={() => {
                dragRef.current = null;
                paint(null);
              }}
              className="max-w-full cursor-crosshair rounded-xl border border-slate-200 bg-slate-50"
              style={{ touchAction: 'none', width: view.w, height: 'auto' }}
              role="img"
              aria-label={tr('Ảnh hóa đơn, kéo để che', 'Receipt image, drag to cover', '凭证图片，拖动遮盖')}
              data-testid="receipt-canvas"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => { setRects((l) => l.slice(0, -1)); setConfirmed(false); }} disabled={rects.length === 0 || busy} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 disabled:opacity-40" data-testid="receipt-undo">
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                {tr('Hoàn tác', 'Undo', '撤销')}
              </button>
              <button type="button" onClick={() => { setRects([]); setConfirmed(false); }} disabled={rects.length === 0 || busy} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 disabled:opacity-40" data-testid="receipt-clear">
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                {tr('Bỏ hết ô đen', 'Remove all', '清除全部')}
              </button>
              <span className="text-[11px] text-slate-500" data-testid="receipt-covered">
                {rects.length === 0
                  ? tr('Chưa che chỗ nào', 'Nothing covered yet', '尚未遮盖')
                  : tr(`${rects.length} ô, che ${percent}% ảnh`, `${rects.length} boxes, ${percent}% covered`, `${rects.length} 个遮盖框，覆盖 ${percent}%`)}
              </span>
            </div>
            <label className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0" data-testid="receipt-confirm" />
              <span>
                {tr(
                  'Mình đã che họ tên, số tài khoản, số điện thoại, địa chỉ và mã QR hoặc mã vạch (nếu có) trên hóa đơn này.',
                  'I have covered names, account numbers, phone numbers, addresses and QR or barcodes (if any) on this receipt.',
                  '我已遮盖这张凭证上的姓名、账号、电话、地址以及二维码或条形码（如有）。'
                )}
              </span>
            </label>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-3 rounded-2xl bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700" data-testid="receipt-error">
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="min-h-11 rounded-full border border-slate-200 px-5 py-2 text-xs font-bold text-slate-700">
            {tr('Hủy', 'Cancel', '取消')}
          </button>
          <button type="button" onClick={upload} disabled={!gate.ok} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-orange-700 px-5 py-2 text-xs font-extrabold text-white hover:bg-orange-800 disabled:opacity-50" data-testid="receipt-upload">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            {busy ? tr('Đang tải lên…', 'Uploading…', '上传中…') : tr('Tải bản đã che lên', 'Upload the covered copy', '上传已遮盖的版本')}
          </button>
        </div>
      </div>
    </div>
  );
}
