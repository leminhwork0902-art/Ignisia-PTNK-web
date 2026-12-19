import React, { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import CrudTab from './manage/CrudTab';
import CompanionsTab from './manage/CompanionsTab';
import { AuditTab, ErrorsTab, MonitorTab, NewsletterTab, NoticesTab, QnaTab, SectionsTab, SponsorInquiriesTab, StatsTab, TrashTab } from './manage/Tabs';
import { FAQ_CONFIG, JOURNEY_CONFIG, NOTES_CONFIG, ORGS_CONFIG } from './manage/configs';
import { useEditAccess } from '../lib/editAccess';
import { TIER } from '../lib/permissions';
import { visibleTabs } from '../lib/manageCore';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { useTr } from '../lib/tr';

/**
 * Trang "Quản lý nội dung" (/quan-ly): chỉ Ban Điều hành và Ban Dev. Mọi thao tác ghi đều đi qua RLS của Supabase,
 * nên dù ai mở được trang này thì máy chủ vẫn từ chối nếu không đủ quyền.
 */
export default function ContentManagerPage({ campaigns = [], isDev = false }) {
  const tr = useTr();
  const { tier } = useEditAccess();
  const [tab, setTab] = useState('sections');
  const tabs = visibleTabs({ dev: isDev });

  if (tier !== TIER.ADMIN) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center" data-testid="manage-denied">
        <ShieldAlert className="mx-auto h-10 w-10 text-brand" aria-hidden="true" />
        <h1 className="mt-3 text-xl font-extrabold text-slate-900">{tr('Trang dành cho Ban Điều hành và Ban Dev', 'For the Executive Board and Dev department', '仅限执行委员会与技术组')}</h1>
        <p className="mt-2 text-sm text-slate-600">
          {tr('Hãy đăng nhập bằng tài khoản đã được thêm vào Ban Điều hành hoặc Ban Dev (ban chính hoặc ban phụ). Nếu bạn bật xác thực 2 bước, nhớ nhập mã 6 số.', 'Sign in with an account added to the Executive or Dev department (primary or secondary). If you use 2-step verification, enter the 6-digit code.', '请使用已加入执行委员会或技术组（主部门或副部门）的账号登录。如已开启两步验证，请输入 6 位验证码。')}
        </p>
      </div>
    );
  }

  const label = (t) => tr(...t.label);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8" data-testid="manage-page">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{tr('Quản lý nội dung', 'Content management', '内容管理')}</h1>
      <p className="mt-1 text-sm text-slate-600">
        {tr('Sửa nội dung web, hỏi đáp, thông báo và xem nhật ký ngay tại đây. Mọi thay đổi được ghi lại và có thể hoàn tác.', 'Edit site content, FAQ and notices, and review the audit log right here. Every change is recorded and can be undone.', '在这里编辑网站内容、问答和通知，并查看变更日志。所有修改都会被记录，并可撤销。')}
      </p>
      {!isSupabaseConfigured ? (
        <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          {tr('Chưa kết nối Supabase nên các thay đổi chưa thể lưu.', 'Supabase is not connected, so changes cannot be saved.', '尚未连接 Supabase，无法保存修改。')}
        </p>
      ) : null}

      <div role="tablist" aria-label={tr('Các mục quản lý', 'Management sections', '管理栏目')} className="mt-5 flex gap-1.5 overflow-x-auto pb-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            data-testid={`manage-tab-${t.id}`}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold ${tab === t.id ? 'bg-orange-700 text-white shadow-xs' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand hover:text-brand'}`}
          >
            {label(t)}
          </button>
        ))}
      </div>

      <div className="mt-5" role="tabpanel">
        {tab === 'sections' && <SectionsTab />}
        {tab === 'faq' && <CrudTab key="faq" config={FAQ_CONFIG} />}
        {tab === 'notes' && <CrudTab key="notes" config={NOTES_CONFIG} />}
        {tab === 'orgs' && <CrudTab key="orgs" config={ORGS_CONFIG} />}
        {tab === 'journey' && <CrudTab key="journey" config={JOURNEY_CONFIG} />}
        {tab === 'notices' && <NoticesTab campaigns={campaigns} />}
        {tab === 'newsletter' && <NewsletterTab />}
        {tab === 'sponsors' && <SponsorInquiriesTab />}
        {tab === 'qna' && <QnaTab campaigns={campaigns} />}
        {tab === 'companions' && <CompanionsTab campaigns={campaigns} />}
        {tab === 'audit' && <AuditTab />}
        {tab === 'trash' && <TrashTab />}
        {tab === 'stats' && <StatsTab />}
        {tab === 'monitor' && <MonitorTab />}
        {tab === 'errors' && isDev && <ErrorsTab />}
      </div>
    </div>
  );
}
