import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, HeartHandshake, Share2 } from 'lucide-react';
import {
  COMPANION_PATH,
  MESSAGE_MAX,
  companionCampaigns,
  companionLink,
  companionPost,
  companionPreset,
} from '../lib/companion';
import CompanionCard from './CompanionCard';
import CompanionSaved from './CompanionSaved';
import { companionCodeFromSearch, companionPageLink, listCompanions } from '../lib/companionApi';
import { formatVnd } from '../lib/format';
import { formatMoneyInput, parseMoneyInput } from '../lib/moneyInput';
import { printOrigin } from '../lib/printSheet';
import { useMyProfile } from '../lib/profileApi';
import { qrDataUri } from '../lib/qr';
import { copyToClipboard, facebookShareHref } from '../lib/socialShare';
import { supabase } from '../lib/supabaseClient';
import { useTr } from '../lib/tr';
import { FacebookIcon } from './SocialIcons';

/** Trang "Đồng hành gây quỹ": chọn chiến dịch, đặt mục tiêu riêng, viết lời kêu gọi rồi chia sẻ link và mã QR. */
export default function CompanionPage({
  campaigns = [],
  currentUser = null,
  onOpenLogin,
  onOpenDonate,
  onNavigatePage,
}) {
  const tr = useTr();
  const { profile } = useMyProfile(currentUser);
  const open = useMemo(() => companionCampaigns(campaigns), [campaigns]);
  const [picked, setPicked] = useState(null); // null: chưa tự chọn; '': Quỹ chung
  const [goal, setGoal] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState('');
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Trang đồng hành lưu trên máy chủ (dot-15). Chưa chạy SQL thì available = false và phần này ẩn hẳn.
  const [viewCode, setViewCode] = useState(() => companionCodeFromSearch(window.location.search));
  const [view, setView] = useState({ status: 'idle', item: null });
  const [board, setBoard] = useState({ available: false, rows: [] });
  const [mine, setMine] = useState([]);
  const [reload, setReload] = useState(0);
  const me = currentUser?.email || '';
  useEffect(() => {
    const sync = () => setViewCode(companionCodeFromSearch(window.location.search));
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  useEffect(() => {
    if (!viewCode) {
      setView({ status: 'idle', item: null });
      return undefined;
    }
    let alive = true;
    setView({ status: 'loading', item: null });
    listCompanions(supabase, { code: viewCode, limit: 1 }).then((r) => {
      if (alive) setView({ status: r.failed ? 'failed' : r.rows[0] ? 'ready' : 'none', item: r.rows[0] || null });
    });
    return () => {
      alive = false;
    };
  }, [viewCode, me, reload]);
  useEffect(() => {
    let alive = true;
    listCompanions(supabase, { limit: 6 }).then((r) => alive && setBoard({ available: r.available, rows: r.rows }));
    return () => {
      alive = false;
    };
  }, [reload]);
  useEffect(() => {
    if (!me) {
      setMine([]);
      return undefined;
    }
    let alive = true;
    listCompanions(supabase, { mine: true, limit: 50 }).then((r) => alive && !r.failed && setMine(r.rows));
    return () => {
      alive = false;
    };
  }, [me, reload]);

  const preset = useMemo(
    () =>
      window.location.pathname.startsWith(COMPANION_PATH) ? companionPreset(window.location.search, campaigns) : '',
    [campaigns]
  );
  const chosenId = picked ?? (preset || open[0]?.id || '');
  const campaign = open.find((c) => c.id === chosenId) || null;
  const name = campaign ? campaign.title : tr('Quỹ chung IGNISIA', 'the IGNISIA General Fund', 'IGNISIA 公共基金');

  const amount = goal.trim() ? parseMoneyInput(goal) : 0;
  const goalBad = goal.trim() !== '' && !(amount > 0);
  const goalLine =
    amount > 0
      ? tr(
          `Mình muốn cùng bạn bè góp ${formatVnd(amount, 'vi')} cho ${name}.`,
          `I hope to raise ${formatVnd(amount, 'en')} with friends for ${name}.`,
          `我希望和朋友们一起为${name}筹集 ${formatVnd(amount, 'zh')}。`
        )
      : '';
  const intro =
    message.trim() ||
    tr(
      `Mình đang đồng hành cùng ${name}. Bạn xem thử và góp một tay nhé.`,
      `I am supporting ${name}. Have a look and join in if you can.`,
      `我正在支持${name}，欢迎了解并加入。`
    );
  const origin = printOrigin(window.location.origin);
  const saved = mine.find((m) => m.campaignId === String(campaign?.id || '')) || null;
  // Có trang riêng đã duyệt thì link dẫn tới trang đó, để khoản góp được cộng theo mã.
  const link =
    saved?.status === 'published'
      ? companionPageLink(saved.code, origin)
      : companionLink(campaign, profile?.username, origin);
  const post = companionPost({ message: intro, goalLine, link });
  const qr = useMemo(() => qrDataUri(link), [link]);
  const canNative = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const fundName = tr('Quỹ chung IGNISIA', 'IGNISIA General Fund', 'IGNISIA 公共基金');
  const campaignOf = (item) => campaigns.find((c) => String(c.id) === item.campaignId) || null;
  const titleOf = (item) =>
    item.campaignId ? campaignOf(item)?.title || tr('hoạt động đã gỡ', 'a removed activity', '已移除的活动') : fundName;
  const canGive = (item) => !item.campaignId || open.some((c) => String(c.id) === item.campaignId);
  const give = (item) => onOpenDonate?.(campaignOf(item), item);
  const show = (code) => {
    window.history.pushState(null, '', code ? `${COMPANION_PATH}?ma=${code}` : COMPANION_PATH);
    setViewCode(code);
    window.scrollTo({ top: 0 });
  };
  const others = board.rows.filter((r) => r.code !== viewCode);

  const copy = async (what, text) => {
    const ok = await copyToClipboard(text);
    setCopied(ok ? what : 'fail');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(''), 2500);
  };
  const nativeShare = async () => {
    try {
      await navigator.share({ text: companionPost({ message: intro, goalLine, link: '' }), url: link });
    } catch {
      // người dùng đóng hộp chia sẻ
    }
  };

  const steps = [
    [
      tr('Chọn chiến dịch', 'Pick a campaign', '选择项目'),
      tr(
        'Chọn hoạt động bạn muốn kêu gọi, hoặc Quỹ chung.',
        'Choose what you want to raise for, or the General Fund.',
        '选择你想号召支持的项目，或公共基金。'
      ),
    ],
    [
      tr('Viết lời của bạn', 'Write your message', '写下你的话'),
      tr(
        'Đặt mục tiêu riêng và kể vì sao bạn quan tâm.',
        'Set your own goal and say why you care.',
        '设定个人目标，说说你关心的理由。'
      ),
    ],
    [
      tr('Chia sẻ', 'Share', '分享'),
      tr(
        'Gửi bài viết, link hoặc mã QR cho bạn bè.',
        'Send the post, link or QR code to friends.',
        '把文字、链接或二维码发给朋友。'
      ),
    ],
  ];
  const field =
    'mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-brand';
  const btn =
    'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:border-brand hover:text-brand';

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6 lg:px-8" data-testid="companion-page">
      {view.status !== 'idle' && (
        <section
          aria-label={tr('Trang đồng hành', 'Fundraising page', '同行页面')}
          className="mb-10 border-b border-slate-200 pb-10"
          data-testid="companion-view"
        >
          {view.item ? (
            <>
              <CompanionCard
                big
                item={view.item}
                campaignTitle={titleOf(view.item)}
                onDonate={view.item.status === 'published' && canGive(view.item) ? give : undefined}
              />
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {view.item.status !== 'published'
                  ? tr(
                      'Chỉ bạn thấy trang này cho đến khi Ban Điều hành duyệt.',
                      'Only you can see this page until the Executive Board approves it.',
                      '执行委员会审核通过前，仅你本人可见此页面。'
                    )
                  : canGive(view.item)
                    ? tr(
                        `Số tiền cộng từ sao kê, theo các khoản có ghi mã ${view.item.code}. Tiền vào thẳng tài khoản quỹ của câu lạc bộ.`,
                        `Amounts come from the statement, counting transfers that carry code ${view.item.code}. Money goes straight to the club fund account.`,
                        `金额来自银行流水中备注含代码 ${view.item.code} 的款项，直接进入社团基金账户。`
                      )
                    : tr(
                        'Hoạt động này đã ngừng nhận ủng hộ. Cảm ơn bạn đã ghé xem.',
                        'This activity no longer takes donations. Thank you for stopping by.',
                        '该活动已停止接受捐赠，感谢你的关注。'
                      )}
              </p>
            </>
          ) : (
            <p role="status" className="text-sm text-slate-600">
              {view.status === 'loading'
                ? tr('Đang tải trang đồng hành…', 'Loading the fundraising page…', '正在加载同行页面…')
                : view.status === 'failed'
                  ? tr('Chưa tải được trang này. Bạn thử mở lại sau nhé.', 'Could not load this page. Please try again later.', '暂时无法加载此页面，请稍后再试。')
                  : tr('Không tìm thấy trang đồng hành này, hoặc trang chưa được duyệt.', 'This fundraising page was not found or is not approved yet.', '未找到该同行页面，或尚未通过审核。')}
            </p>
          )}
          <button
            type="button"
            onClick={() => show('')}
            className="mt-3 min-h-9 text-sm font-bold text-brand underline-offset-4 hover:underline"
          >
            {tr('Tạo lời kêu gọi của bạn', 'Create your own', '创建你自己的号召')}
          </button>
        </section>
      )}
      <h2 className="text-2xl font-extrabold leading-snug text-slate-900 sm:text-3xl">
        {tr('Rủ bạn bè cùng góp cho một chiến dịch', 'Invite friends to give to a campaign', '邀请朋友一起支持项目')}
      </h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
        {tr(
          'Bạn viết lời kêu gọi, trang này tạo sẵn bài đăng, link và mã QR. Người ủng hộ chuyển thẳng vào tài khoản quỹ của câu lạc bộ, bạn không cần giữ tiền hộ ai.',
          'You write the message; this page prepares the post, link and QR code. Donors transfer straight to the club fund account, so you never hold anyone’s money.',
          '你写号召的话，本页生成文字、链接和二维码。捐赠者直接转入社团基金账户，你无需代收任何款项。'
        )}
      </p>

      <ol className="mt-6 grid gap-4 border-y border-slate-200 py-5 sm:grid-cols-3">
        {steps.map(([title, body], i) => (
          <li key={title} className="flex gap-3">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-50 text-sm font-extrabold text-brand"
              aria-hidden="true"
            >
              {i + 1}
            </span>
            <span>
              <b className="block text-sm text-slate-900">{title}</b>
              <span className="text-sm text-slate-600">{body}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="min-w-0 space-y-5">
          <label className="block text-sm font-bold text-slate-800">
            {tr('Chiến dịch', 'Campaign', '项目')}
            <select
              value={campaign?.id || ''}
              onChange={(e) => setPicked(e.target.value)}
              className={`${field} border-slate-300`}
              data-testid="companion-campaign"
            >
              {open.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
              <option value="">{tr('Quỹ chung IGNISIA', 'IGNISIA General Fund', 'IGNISIA 公共基金')}</option>
            </select>
          </label>
          <div>
            <label htmlFor="companion-goal" className="block text-sm font-bold text-slate-800">
              {tr('Mục tiêu của bạn (không bắt buộc)', 'Your goal (optional)', '你的目标（可选）')}
            </label>
            <input
              id="companion-goal"
              type="text"
              inputMode="numeric"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              onBlur={() => {
                const n = parseMoneyInput(goal);
                if (n) setGoal(formatMoneyInput(n));
              }}
              aria-invalid={goalBad}
              aria-describedby={goalBad ? 'companion-goal-error' : undefined}
              placeholder={tr('Ví dụ: 500.000', 'e.g. 500,000', '例如：500,000')}
              className={`${field} ${goalBad ? 'border-red-500' : 'border-slate-300'}`}
              data-testid="companion-goal"
            />
            {goalBad && (
              <p id="companion-goal-error" role="alert" className="mt-1 text-xs font-semibold text-red-700">
                {tr(
                  'Chưa hiểu số này. Gõ kiểu 500000, 500.000 hoặc 500k.',
                  'Could not read this number. Try 500000 or 500k.',
                  '无法识别该数字，请输入如 500000 或 500k。'
                )}
              </p>
            )}
          </div>
          <label className="block text-sm font-bold text-slate-800">
            {tr('Lời kêu gọi của bạn', 'Your message', '你的号召')}
            <textarea
              value={message}
              maxLength={MESSAGE_MAX}
              rows={5}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={tr(
                'Vì sao bạn quan tâm tới hoạt động này?',
                'Why does this matter to you?',
                '你为什么关心这个项目？'
              )}
              className={`${field} resize-y border-slate-300 font-normal leading-relaxed`}
              data-testid="companion-message"
            />
            <span className="mt-1 block text-xs font-normal text-slate-600">
              {message.length}/{MESSAGE_MAX}
            </span>
          </label>
          {!currentUser && (
            <p className="text-sm text-slate-600">
              <button
                type="button"
                onClick={onOpenLogin}
                className="min-h-6 font-bold text-brand underline underline-offset-4"
              >
                {tr('Đăng nhập', 'Sign in', '登录')}
              </button>{' '}
              {tr(
                'để link có mã mời của bạn, câu lạc bộ sẽ biết ai đã giới thiệu thành viên mới.',
                'to add your invite code to the link, so the club knows who invited new members.',
                '即可在链接中加入你的邀请码，社团便能知道是谁邀请了新成员。'
              )}{' '}
              {board.available
                ? tr(
                    'Đăng nhập rồi bạn cũng lưu được trang riêng có mã chuyển khoản.',
                    'Once signed in you can also save your own page with a transfer code.',
                    '登录后还可保存带转账代码的专属页面。'
                  )
                : ''}
            </p>
          )}
          {currentUser && board.available && (
            <CompanionSaved
              key={campaign?.id || 'fund'}
              saved={saved}
              campaignId={campaign?.id || ''}
              goal={amount || 0}
              goalBad={goalBad}
              message={message}
              origin={origin}
              onLoad={(row) => {
                setMessage(row.message);
                setGoal(row.goal ? formatMoneyInput(row.goal) : '');
              }}
              onChanged={() => setReload((n) => n + 1)}
            />
          )}
        </div>

        <section
          aria-labelledby="companion-preview"
          className="min-w-0 rounded-3xl border border-slate-200 bg-slate-50 p-5"
        >
          <h3 id="companion-preview" className="text-base font-extrabold text-slate-900">
            {tr('Bài đăng của bạn', 'Your post', '你的帖子')}
          </h3>
          <p
            translate="no"
            className="mt-3 whitespace-pre-line break-words rounded-2xl bg-white p-4 text-sm leading-relaxed text-slate-800"
            data-testid="companion-post"
          >
            {post}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copy('post', post)}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-orange-700 px-5 text-sm font-bold text-white transition hover:bg-orange-800"
              data-testid="companion-copy"
            >
              {copied === 'post' ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              {copied === 'post' ? tr('Đã chép', 'Copied', '已复制') : tr('Chép bài đăng', 'Copy post', '复制帖子')}
            </button>
            <button type="button" onClick={() => copy('link', link)} className={btn}>
              {copied === 'link' ? tr('Đã chép', 'Copied', '已复制') : tr('Chép link', 'Copy link', '复制链接')}
            </button>
            <a href={facebookShareHref(link)} target="_blank" rel="noopener noreferrer" className={btn}>
              <FacebookIcon className="h-4 w-4 text-blue-600" />
              Facebook
            </a>
            {canNative && (
              <button type="button" onClick={nativeShare} className={btn}>
                <Share2 className="h-4 w-4" aria-hidden="true" />
                {tr('Chia sẻ khác', 'More', '更多')}
              </button>
            )}
          </div>
          <p role="status" className="mt-2 text-xs font-semibold text-red-700">
            {copied === 'fail'
              ? tr(
                  'Trình duyệt không cho chép. Bạn bôi đen bài đăng để chép tay nhé.',
                  'The browser blocked copying. Please select the text and copy it.',
                  '浏览器阻止了复制，请手动选择文字复制。'
                )
              : ''}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <img
              src={qr}
              alt={tr('Mã QR mở link của bạn', 'QR code for your link', '你的链接二维码')}
              width="128"
              height="128"
              className="h-32 w-32 rounded-xl bg-white p-1"
            />
            <a
              href={qr}
              download="ignisia-dong-hanh-qr.svg"
              className="min-h-6 text-sm font-bold text-brand underline-offset-4 hover:underline"
            >
              {tr('Tải mã QR', 'Download QR code', '下载二维码')}
            </a>
          </div>
        </section>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-relaxed text-slate-700">
        <p>
          {board.available
            ? tr(
                'Link của trang riêng đã duyệt giúp cộng khoản góp theo mã của bạn. Khoản không ghi mã vẫn vào quỹ như thường và hiện ở trang sao kê.',
                'An approved page link counts donations under your code. Transfers without the code still reach the fund and appear on the statement.',
                '通过已审核页面的链接捐款会计入你的代码；未写代码的款项仍进入基金，并显示在流水中。'
              )
            : tr(
            'Mục tiêu ở trên chỉ nằm trong bài đăng của bạn. Web chưa tách được số tiền theo từng người kêu gọi; mọi khoản nhận được đều hiện chung ở trang sao kê.',
            'The goal above only appears in your post. The site cannot yet count donations per fundraiser; everything received is listed on the public statement.',
            '以上目标只出现在你的帖子中。网站目前无法按号召人统计金额，所有收到的款项都列在公开流水中。'
          )}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => onOpenDonate?.(campaign)} className={btn}>
            <HeartHandshake className="h-4 w-4" aria-hidden="true" />
            {tr('Tự ủng hộ trước', 'Give first yourself', '自己先捐赠')}
          </button>
          <button type="button" onClick={() => onNavigatePage?.('statement')} className={btn}>
            {tr('Xem sao kê', 'View statement', '查看流水')}
          </button>
        </div>
      </div>

      {others.length > 0 && (
        <section aria-labelledby="companion-others" className="mt-10" data-testid="companion-others">
          <h3 id="companion-others" className="text-xl font-extrabold text-slate-900">
            {tr('Những người đang đồng hành', 'People fundraising with us', '同行筹款的朋友')}
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((r) => (
              <CompanionCard key={r.code} item={r} campaignTitle={titleOf(r)} onOpen={() => show(r.code)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
