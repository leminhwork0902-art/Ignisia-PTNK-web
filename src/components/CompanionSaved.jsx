import React, { useState } from 'react';
import { Check, Copy, Save, Trash2 } from 'lucide-react';
import { COMPANION_MESSAGE_MIN, companionPageLink, deleteCompanion, saveCompanion } from '../lib/companionApi';
import { confirmDialog } from '../lib/dialog';
import { copyToClipboard } from '../lib/socialShare';
import { supabase } from '../lib/supabaseClient';
import { useTr } from '../lib/tr';

/** Lưu lời kêu gọi thành trang riêng có mã chuyển khoản, để tiền góp được cộng theo người kêu gọi. */
export default function CompanionSaved({ saved, campaignId, goal, goalBad, message, origin, onLoad, onChanged }) {
  const tr = useTr();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState({ ok: true, text: '' });
  const [copied, setCopied] = useState(false);

  const errorText = (key) => {
    switch (key) {
      case 'login':
        return tr('Phiên đăng nhập đã hết. Bạn đăng nhập lại rồi lưu nhé.', 'Your session expired. Sign in again, then save.', '登录已过期，请重新登录后保存。');
      case 'message':
        return tr(`Viết lời kêu gọi ít nhất ${COMPANION_MESSAGE_MIN} ký tự rồi lưu.`, `Write a message of at least ${COMPANION_MESSAGE_MIN} characters, then save.`, `请先写至少 ${COMPANION_MESSAGE_MIN} 个字符的号召内容。`);
      case 'goal':
        return tr('Mục tiêu cần từ 10.000đ trở lên.', 'The goal must be at least 10,000 VND.', '目标金额至少为 10,000 越南盾。');
      case 'too_many':
        return tr('Mỗi người có tối đa 10 trang. Bạn xóa bớt một trang cũ nhé.', 'Each person can have up to 10 pages. Delete an old one first.', '每人最多 10 个页面，请先删除旧页面。');
      default:
        return tr('Chưa lưu được. Nội dung vẫn còn trong ô, bạn thử lại sau nhé.', 'Could not save. Your text is still here; please try again.', '未能保存，内容仍保留，请稍后重试。');
    }
  };

  const save = async () => {
    if (busy) return;
    if (goalBad || (goal > 0 && goal < 10000)) {
      setNote({ ok: false, text: errorText('goal') });
      return;
    }
    setBusy(true);
    const r = await saveCompanion(supabase, { campaignId, goal, message });
    setBusy(false);
    setNote(
      r.ok
        ? { ok: true, text: tr('Đã gửi. Ban Điều hành duyệt xong thì trang sẽ hiện công khai.', 'Sent. The page goes public once the Executive Board approves it.', '已提交，执行委员会审核后页面将公开。') }
        : { ok: false, text: errorText(r.error) }
    );
    if (r.ok) onChanged();
  };

  const remove = async () => {
    const yes = await confirmDialog({
      message: tr('Xóa trang đồng hành này? Tiền đã chuyển vẫn nằm trong sao kê, nhưng không còn được cộng theo mã của bạn.', 'Delete this fundraising page? Donations stay on the statement but will no longer be counted under your code.', '删除此同行页面？捐款仍保留在流水中，但不再计入你的代码。'),
      tone: 'danger',
    });
    if (!yes) return;
    setBusy(true);
    const ok = await deleteCompanion(supabase, saved.id);
    setBusy(false);
    setNote(ok ? { ok: true, text: tr('Đã xóa trang.', 'Page deleted.', '页面已删除。') } : { ok: false, text: tr('Chưa xóa được, bạn thử lại sau nhé.', 'Could not delete, please try again.', '未能删除，请稍后重试。') });
    if (ok) onChanged();
  };

  const status = {
    pending: tr('Đang chờ duyệt', 'Awaiting approval', '等待审核'),
    published: tr('Đang công khai', 'Public', '已公开'),
    hidden: tr('Ban Điều hành đã ẩn', 'Hidden by the Executive Board', '已被执行委员会隐藏'),
  };
  const btn =
    'inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 transition hover:border-brand hover:text-brand';

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4" data-testid="companion-saved">
      <h3 className="text-sm font-extrabold text-slate-900">{tr('Trang riêng của bạn', 'Your own page', '你的专属页面')}</h3>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        {tr(
          'Lưu lại để có mã chuyển khoản riêng. Khoản góp nào ghi mã này sẽ được cộng vào trang của bạn. Tên hiển thị, mục tiêu và lời kêu gọi sẽ công khai sau khi Ban Điều hành duyệt.',
          'Save to get your own transfer code. Donations carrying it are added to your page. Your display name, goal and message become public after the Executive Board approves them.',
          '保存后即可获得专属转账代码，备注含该代码的捐款会计入你的页面。显示名称、目标和号召内容经执行委员会审核后公开。'
        )}
      </p>
      {saved && (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-800">
          <b translate="no" className="rounded-lg bg-white px-2 py-1 font-mono" data-testid="companion-code">
            {saved.code}
          </b>
          <span className="text-xs font-bold text-slate-700">{status[saved.status]}</span>
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-orange-700 px-3.5 text-xs font-bold text-white transition hover:bg-orange-800 disabled:opacity-60"
          data-testid="companion-save"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          {saved ? tr('Lưu bản mới và gửi duyệt lại', 'Save changes and resubmit', '保存修改并重新提交') : tr('Lưu và gửi duyệt', 'Save and submit', '保存并提交审核')}
        </button>
        {saved && (
          <>
            <button type="button" onClick={() => onLoad(saved)} className={btn}>
              {tr('Nạp lại nội dung đã lưu', 'Load saved text', '载入已保存内容')}
            </button>
            {saved.status === 'published' && (
              <button
                type="button"
                className={btn}
                onClick={async () => setCopied(await copyToClipboard(companionPageLink(saved.code, origin)))}
              >
                {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                {copied ? tr('Đã chép', 'Copied', '已复制') : tr('Chép link trang', 'Copy page link', '复制页面链接')}
              </button>
            )}
            <button type="button" onClick={remove} disabled={busy} className={btn}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {tr('Xóa trang', 'Delete page', '删除页面')}
            </button>
          </>
        )}
      </div>
      <p role="status" className={`mt-2 text-xs font-semibold ${note.ok ? 'text-emerald-800' : 'text-red-700'}`}>
        {note.text}
      </p>
    </div>
  );
}
