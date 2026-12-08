import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DatabaseZap, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ImageField, TripleField } from '../content/TreeEditor';
import { Badge, Btn, Empty, Field, INPUT, Notice, errorText, useMyEmail } from './ui';
import { confirmDialog, noticeDialog } from '../../lib/dialog';
import { askReauth } from '../../lib/reauth';
import { translateTree } from '../../lib/translateApi';
import { supabase } from '../../lib/supabaseClient';
import { rankItems } from '../../lib/fuzzy';
import { useTr } from '../../lib/tr';

const statusTone = { published: 'green', draft: 'amber', hidden: 'slate' };

function FieldInput({ field, value, onChange, tr }) {
  const label = tr(...field.label);
  const hint = field.hint ? tr(...field.hint) : '';
  const id = `f-${field.name}`;
  if (field.type === 'triple' || field.type === 'triplearea') {
    return <TripleEditor field={field} value={value} onChange={onChange} tr={tr} label={label} />;
  }
  if (field.type === 'kw') {
    return (
      <Field label={label}>
        <div className="space-y-1.5">
          {['vi', 'en', 'zh'].map((l) => (
            <div key={l} className="flex items-center gap-2">
              <span className="w-7 shrink-0 text-[10px] font-extrabold text-slate-500">{l.toUpperCase()}</span>
              <input className={INPUT} value={(value && value[l]) || ''} onChange={(e) => onChange({ ...(value || {}), [l]: e.target.value })} />
            </div>
          ))}
        </div>
      </Field>
    );
  }
  if (field.type === 'select') {
    return (
      <Field label={label} htmlFor={id}>
        <select id={id} className={INPUT} value={value} onChange={(e) => onChange(e.target.value)}>
          {field.options.map(([v, names]) => (
            <option key={v} value={v}>{tr(...names)}</option>
          ))}
        </select>
      </Field>
    );
  }
  if (field.type === 'bool') {
    return (
      <label className="flex items-start gap-2 text-sm font-semibold text-slate-700">
        <input type="checkbox" className="mt-1" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
        <span>{label}</span>
      </label>
    );
  }
  if (field.type === 'image') {
    return (
      <Field label={label}>
        <ImageField value={value} onChange={onChange} tr={tr} />
      </Field>
    );
  }
  if (field.type === 'area') {
    return (
      <Field label={label} hint={hint} htmlFor={id}>
        <textarea id={id} rows={5} className={`${INPUT} resize-y`} value={value || ''} onChange={(e) => onChange(e.target.value)} />
      </Field>
    );
  }
  return (
    <Field label={label} hint={hint} htmlFor={id}>
      <input id={id} type={field.type === 'date' ? 'date' : field.type === 'number' ? 'number' : 'text'} min={field.type === 'number' ? 0 : undefined} className={INPUT} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

function TripleEditor({ value, onChange, tr, label }) {
  const [busy, setBusy] = useState(false);
  const suggest = async () => {
    setBusy(true);
    try {
      const r = await translateTree(value);
      if (!r.ok) noticeDialog({ message: r.message || tr('Chưa dịch được.', 'Could not translate.', '暂时无法翻译。'), tone: 'warning' });
      else onChange(r.value);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-1">
      <p className="text-xs font-bold text-slate-700">{label}</p>
      <TripleField value={value || { vi: '', en: '', zh: '' }} onChange={onChange} tr={tr} onSuggest={suggest} busy={busy} />
    </div>
  );
}

/** Bảng + biểu mẫu thêm / sửa / ẩn / xóa dùng chung cho FAQ, ghi chú Bé Lửa, Tổ chức tin tưởng, Hành trình. */
export default function CrudTab({ config }) {
  const tr = useTr();
  const email = useMyEmail();
  const [state, setState] = useState({ status: 'loading', rows: [], error: '' });
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null); // { isNew, row, form }
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState('');

  const reload = useCallback(async () => {
    const r = await config.load(supabase);
    setState({ status: r.ok ? 'ready' : 'error', rows: r.rows || [], error: r.ok ? '' : r.error });
  }, [config]);

  useEffect(() => {
    reload();
  }, [reload]);

  const shown = useMemo(() => {
    if (!q.trim()) return state.rows;
    return rankItems(q, state.rows, config.searchText, { threshold: 0.45, limit: 300 }).map((r) => r.item);
  }, [q, state.rows, config]);

  const needsSeed = config.ensureSeed && state.status === 'ready' && state.rows.length === 0;

  const afterWrite = async () => {
    config.afterChange?.();
    await reload();
  };

  const runSeed = async () => {
    setBusy('seed');
    const r = await config.ensureSeed(supabase);
    setBusy('');
    if (!r.ok) noticeDialog({ message: errorText(r.error, tr), tone: 'warning' });
    else await afterWrite();
  };

  const startNew = () => {
    setFormError('');
    setEditing({ isNew: true, row: null, form: config.blank() });
  };
  const startEdit = (row) => {
    setFormError('');
    setEditing({ isNew: false, row, form: config.toForm(row) });
  };

  const save = async () => {
    setFormError('');
    const c = config.clean(editing.form, { rows: state.rows, isNew: editing.isNew });
    if (!c.ok) return setFormError(errorText(c.error, tr));
    setBusy('save');
    try {
      // Web chỉ dùng bảng khi bảng có dòng: thêm vào bảng trống phải nhập bản gốc trước, kẻo bản gốc biến mất.
      if (needsSeed) {
        const s = await config.ensureSeed(supabase);
        if (!s.ok) return setFormError(errorText(s.error, tr));
      }
      const r = await config.save(supabase, c.row, { isNew: editing.isNew, editing: editing.row });
      if (!r.ok) return setFormError(errorText(r.error, tr));
      setEditing(null);
      await afterWrite();
    } finally {
      setBusy('');
    }
  };

  const toggle = async (row) => {
    const t = config.toggle(row);
    setBusy(`t-${row.id}`);
    try {
      let r;
      if (t.formPatch) {
        const c = config.clean({ ...config.toForm(row), ...t.formPatch }, { rows: state.rows, isNew: false });
        r = c.ok ? await config.save(supabase, c.row, { isNew: false, editing: row }) : c;
      } else {
        const { id, ...patch } = t.patch;
        r = await config.save(supabase, { id, ...patch }, { isNew: false, editing: row });
      }
      if (!r.ok) noticeDialog({ message: errorText(r.error, tr), tone: 'warning' });
      else await afterWrite();
    } finally {
      setBusy('');
    }
  };

  const remove = async (row) => {
    const ok = await confirmDialog({
      title: tr('Xóa vĩnh viễn?', 'Delete permanently?', '永久删除？'),
      message: tr('Mục này sẽ bị xóa hẳn và không khôi phục được. Nếu chỉ muốn tạm cất đi, hãy bấm “Ẩn”. Việc xóa được ghi vào nhật ký thay đổi.', 'This will be deleted for good and cannot be restored. To just tuck it away, use “Hide”. Deletions are written to the audit log.', '此项将被彻底删除且无法恢复。若只想暂时收起，请点“隐藏”。删除会记入变更日志。'),
      confirmLabel: tr('Xóa', 'Delete', '删除'),
      tone: 'danger',
    });
    if (!ok) return;
    const verified = await askReauth({ email, reason: tr('Xác nhận xóa vĩnh viễn một mục nội dung', 'Confirm permanently deleting a content item', '确认永久删除一项内容') });
    if (!verified) return;
    setBusy(`d-${row.id}`);
    const r = await config.remove(supabase, row);
    setBusy('');
    if (!r.ok) noticeDialog({ message: errorText(r.error, tr), tone: 'warning' });
    else await afterWrite();
  };

  if (editing) {
    return (
      <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs" data-testid={`crud-form-${config.id}`}>
        <h3 className="text-base font-extrabold text-slate-900">
          {editing.isNew ? tr('Thêm', 'Add', '添加') : tr('Sửa', 'Edit', '编辑')} {tr(...config.noun)}
        </h3>
        {config.fields.map((f) => (
          <FieldInput key={f.name} field={f} value={editing.form[f.name]} onChange={(v) => setEditing((e) => ({ ...e, form: { ...e.form, [f.name]: v } }))} tr={tr} />
        ))}
        {formError ? <Notice tone="error">{formError}</Notice> : null}
        <div className="flex flex-wrap gap-2">
          <Btn tone="primary" onClick={save} busy={busy === 'save'} testid="crud-save">{tr('Lưu', 'Save', '保存')}</Btn>
          <Btn onClick={() => setEditing(null)}>{tr('Hủy', 'Cancel', '取消')}</Btn>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid={`crud-${config.id}`}>
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-[12rem] flex-1 sm:max-w-sm">
          <span className="sr-only">{tr('Tìm', 'Search', '搜索')}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Tìm trong danh sách…', 'Search the list…', '在列表中搜索…')} className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand" />
        </label>
        <span className="text-xs text-slate-500" role="status">{shown.length} / {state.rows.length}</span>
        <div className="ml-auto">
          <Btn tone="primary" icon={Plus} onClick={startNew} testid="crud-new">{tr('Thêm', 'Add', '添加')}</Btn>
        </div>
      </div>

      {state.status === 'error' ? <Notice tone="warn">{errorText(state.error, tr)}</Notice> : null}
      {needsSeed ? (
        <Notice>
          {tr(
            `Bảng chưa có dòng nào nên web đang dùng bộ gốc có sẵn trong mã (${config.seedCount} mục). Bấm “Nhập bộ gốc” để đưa vào cơ sở dữ liệu rồi mới sửa được từng mục. Thêm mục mới cũng sẽ tự nhập bộ gốc trước.`,
            `The table is empty, so the site uses the built-in set (${config.seedCount} items). Click “Import built-in set” to load it into the database so each item can be edited. Adding a new item also imports the set first.`,
            `数据表为空，网站正在使用内置内容（${config.seedCount} 项）。点击“导入内置内容”将其载入数据库后即可逐项编辑。添加新项时也会先自动导入。`
          )}
          <span className="ml-2 inline-block">
            <Btn icon={DatabaseZap} onClick={runSeed} busy={busy === 'seed'} testid="crud-seed">{tr('Nhập bộ gốc', 'Import built-in set', '导入内置内容')}</Btn>
          </span>
        </Notice>
      ) : null}

      {state.status === 'loading' ? (
        <p className="text-sm text-slate-400">{tr('Đang tải…', 'Loading…', '加载中…')}</p>
      ) : shown.length === 0 && !needsSeed ? (
        <Empty>{tr('Chưa có mục nào.', 'Nothing here yet.', '暂无内容。')}</Empty>
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
          {shown.map((row) => {
            const st = config.statusOf(row);
            const t = config.toggle(row);
            const canDelete = config.canDelete ? config.canDelete(row) : true;
            return (
              <li key={row.id} className="flex flex-wrap items-start gap-3 px-4 py-3" data-testid="crud-row">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-900">
                    <span className="break-words">{config.title(row, tr.lang)}</span>
                    {st !== 'published' ? <Badge tone={statusTone[st]}>{st === 'draft' ? tr('Nháp', 'Draft', '草稿') : tr('Đã ẩn', 'Hidden', '已隐藏')}</Badge> : null}
                  </p>
                  <p className="mt-0.5 flex flex-wrap gap-x-2 text-[11px] text-slate-400">
                    {config.meta(row, tr).map((m, i) => (
                      <span key={i}>{m}</span>
                    ))}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <Btn icon={Pencil} onClick={() => startEdit(row)}>{tr('Sửa', 'Edit', '编辑')}</Btn>
                  <Btn onClick={() => toggle(row)} busy={busy === `t-${row.id}`}>{tr(...t.label)}</Btn>
                  {canDelete ? <Btn tone="danger" icon={Trash2} onClick={() => remove(row)} busy={busy === `d-${row.id}`}>{tr('Xóa', 'Delete', '删除')}</Btn> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
