import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, ImagePlus, Languages, Loader2, Plus, Trash2 } from 'lucide-react';
import { ARRAY_TEMPLATES } from '../../data/contentRegistry';
import { blankLike, isTriple, missingTranslations } from '../../lib/contentCore';
import { fieldLabel, itemTitle, looksLikeImageKey, looksLikeUrlKey } from '../../lib/fieldLabels';
import { confirmDialog, noticeDialog } from '../../lib/dialog';
import { uploadOneImage } from '../../lib/socialUpload';
import { uploadErrorMessage } from '../../lib/cloudinary';
import { translateTree } from '../../lib/translateApi';

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const LANG_LABEL = { vi: 'VI', en: 'EN', zh: 'ZH' };
const INPUT = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand';

export function ImageField({ value, onChange, tr }) {
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const input = e.target;
    const file = input.files && input.files[0];
    if (!file) return;
    setBusy(true);
    try {
      onChange(await uploadOneImage(file));
    } catch (err) {
      noticeDialog({ message: uploadErrorMessage(err, tr), tone: 'warning' });
    } finally {
      setBusy(false);
      input.value = '';
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {value ? <img src={value} alt="" className="h-14 w-14 rounded-lg border border-slate-200 object-cover" /> : null}
      <input type="text" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="/images/intro/ten-anh.jpg  hoặc  https://..." className={`${INPUT} min-w-0 flex-1`} />
      <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-brand">
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />}
        {tr('Tải ảnh', 'Upload', '上传')}
        <input type="file" accept="image/*" className="hidden" onChange={pick} disabled={busy} />
      </label>
    </div>
  );
}

export function TripleField({ value, onChange, tr, onSuggest, busy }) {
  const miss = missingTranslations(value).length > 0;
  return (
    <div className="space-y-1.5">
      {['vi', 'en', 'zh'].map((l) => {
        const long = String(value[l] || '').length > 90 || String(value[l] || '').includes('\n');
        return (
          <div key={l} className="flex items-start gap-2">
            <span className={`mt-2 w-7 shrink-0 text-[10px] font-extrabold ${l === 'vi' ? 'text-brand' : 'text-slate-500'}`}>{LANG_LABEL[l]}</span>
            {long || l === 'vi' ? (
              <textarea rows={Math.min(8, Math.max(2, Math.ceil(String(value[l] || '').length / 90)))} value={value[l] || ''} onChange={(e) => onChange({ ...value, [l]: e.target.value })} className={`${INPUT} resize-y`} />
            ) : (
              <input type="text" value={value[l] || ''} onChange={(e) => onChange({ ...value, [l]: e.target.value })} className={INPUT} />
            )}
          </div>
        );
      })}
      {miss && onSuggest ? (
        <button type="button" onClick={onSuggest} disabled={busy} className="ml-9 inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-[11px] font-bold text-brand hover:bg-orange-100 disabled:opacity-60">
          {busy ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <Languages className="h-3 w-3" aria-hidden="true" />}
          {tr('Gợi ý dịch EN / ZH', 'Suggest EN / ZH', '建议英/中翻译')}
        </button>
      ) : null}
    </div>
  );
}

function Node({ name, value, base, onChange, tr, depth, nodeKey, onRemove, translateOne, busyKey }) {
  const label = typeof name === 'number' ? `#${name + 1}` : fieldLabel(name, tr);

  if (typeof value === 'boolean') {
    return (
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
        <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-orange-600" />
        {label}
      </label>
    );
  }

  if (typeof value === 'number') {
    return (
      <div>
        <label className="mb-1 block text-[11px] font-bold text-slate-600">{label}</label>
        <input type="number" value={Number.isFinite(value) ? value : 0} onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))} className={`${INPUT} max-w-xs`} />
      </div>
    );
  }

  if (typeof value === 'string') {
    const isImg = looksLikeImageKey(name);
    return (
      <div>
        <label className="mb-1 block text-[11px] font-bold text-slate-600">{label}</label>
        {isImg ? (
          <ImageField value={value} onChange={onChange} tr={tr} />
        ) : value.length > 90 || value.includes('\n') ? (
          <textarea rows={Math.min(8, Math.max(2, Math.ceil(value.length / 90)))} value={value} onChange={(e) => onChange(e.target.value)} className={`${INPUT} resize-y`} />
        ) : (
          <input type={looksLikeUrlKey(name) ? 'url' : 'text'} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT} />
        )}
      </div>
    );
  }

  if (isTriple(value)) {
    return (
      <div>
        <label className="mb-1 block text-[11px] font-bold text-slate-600">{label}</label>
        <TripleField value={value} onChange={onChange} tr={tr} onSuggest={translateOne ? () => translateOne(nodeKey, value, onChange) : null} busy={busyKey === nodeKey} />
      </div>
    );
  }

  if (Array.isArray(value)) return <ArrayNode {...{ name, label, value, base, onChange, tr, depth, nodeKey, translateOne, busyKey }} />;

  if (isPlain(value)) {
    return (
      <fieldset className={`rounded-2xl border border-slate-200/80 p-3 ${depth > 0 ? 'bg-slate-50/60' : 'bg-white'}`}>
        {label && depth > 0 ? <legend className="px-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-600">{label}</legend> : null}
        <div className="space-y-3">
          {Object.keys(value).map((k) => (
            <Node
              key={k}
              name={k}
              value={value[k]}
              base={base && base[k]}
              onChange={(v) => onChange({ ...value, [k]: v })}
              tr={tr}
              depth={depth + 1}
              nodeKey={`${nodeKey}.${k}`}
              translateOne={translateOne}
              busyKey={busyKey}
            />
          ))}
        </div>
      </fieldset>
    );
  }

  return null;
}

function ArrayNode({ name, label, value, base, onChange, tr, depth, nodeKey, translateOne, busyKey }) {
  const [open, setOpen] = useState({});
  const template = ARRAY_TEMPLATES[nodeKey] ?? (value.length ? value[0] : base && base.length ? base[0] : undefined);
  const lang = tr.lang || 'vi';
  const simpleStrings = value.length > 0 && value.every((v) => typeof v === 'string');

  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = value.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const remove = async (i) => {
    const ok = await confirmDialog({
      title: tr('Xóa mục này?', 'Delete this item?', '删除此条目？'),
      message: tr('Bạn vẫn hoàn tác được bằng lịch sử 20 bản gần nhất sau khi xuất bản.', 'You can still undo it from the last 20 versions after publishing.', '发布后仍可通过最近 20 个版本的历史记录撤销。'),
      tone: 'danger',
    });
    if (ok) onChange(value.filter((_, k) => k !== i));
  };
  const add = () => {
    if (template === undefined) {
      noticeDialog({ message: tr('Danh sách này đang trống và chưa có khuôn mẫu để thêm. Hãy dùng chế độ "Sửa mã JSON".', 'This list is empty and has no template. Use the “Edit JSON” mode.', '此列表为空且没有模板，请使用“编辑 JSON”模式。'), tone: 'info' });
      return;
    }
    onChange([...value, blankLike(template)]);
    setOpen((o) => ({ ...o, [value.length]: true }));
  };

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-600">
          {label} <span className="font-semibold text-slate-400">({value.length})</span>
        </span>
        <button type="button" onClick={add} className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-[11px] font-bold text-brand hover:bg-orange-100">
          <Plus className="h-3 w-3" aria-hidden="true" />
          {tr('Thêm mục', 'Add item', '添加条目')}
        </button>
      </div>
      <ul className="space-y-2">
        {value.map((item, i) => {
          const isOpen = simpleStrings || open[i];
          return (
            <li key={i} className="rounded-2xl border border-slate-200/80 bg-white">
              <div className="flex items-center gap-1 px-2 py-1.5">
                {simpleStrings ? (
                  <span className="w-6 text-center text-[11px] font-bold text-slate-400">{i + 1}</span>
                ) : (
                  <button type="button" onClick={() => setOpen((o) => ({ ...o, [i]: !o[i] }))} className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-xs font-bold text-slate-800" aria-expanded={Boolean(isOpen)}>
                    {isOpen ? <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    <span className="truncate">{itemTitle(item, i, lang)}</span>
                  </button>
                )}
                {simpleStrings ? (
                  <input type="text" value={item} onChange={(e) => onChange(value.map((x, k) => (k === i ? e.target.value : x)))} className={`${INPUT} flex-1`} />
                ) : null}
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={tr('Lên', 'Move up', '上移')} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30">
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label={tr('Xuống', 'Move down', '下移')} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30">
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => remove(i)} aria-label={tr('Xóa', 'Delete', '删除')} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50">
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              {isOpen && !simpleStrings ? (
                <div className="border-t border-slate-100 p-3">
                  <Node
                    name={i}
                    value={item}
                    base={template}
                    onChange={(v) => onChange(value.map((x, k) => (k === i ? v : x)))}
                    tr={tr}
                    depth={depth + 1}
                    nodeKey={`${nodeKey}.${i}`}
                    translateOne={translateOne}
                    busyKey={busyKey}
                  />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {!value.length ? <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">{tr('Chưa có mục nào.', 'No items yet.', '暂无条目。')}</p> : null}
    </div>
  );
}

/**
 * Trình sửa dạng cây cho một phần nội dung: tự dựng ô nhập theo kiểu dữ liệu (chữ, số, bật/tắt, 3 ngôn ngữ, ảnh, danh sách).
 * `rootKey` = khóa đăng ký (vd 'intro.activities'), dùng để tra khuôn mẫu cho danh sách rỗng.
 */
export default function TreeEditor({ value, base, onChange, tr, rootKey }) {
  const [busyKey, setBusyKey] = useState('');

  const translateOne = async (nodeKey, triple, setTriple) => {
    setBusyKey(nodeKey);
    try {
      const r = await translateTree(triple);
      if (!r.ok) noticeDialog({ message: r.message || tr('Chưa dịch được.', 'Could not translate.', '暂时无法翻译。'), tone: 'warning' });
      else setTriple(r.value);
    } finally {
      setBusyKey('');
    }
  };

  return (
    <Node
      name=""
      value={value}
      base={base}
      onChange={onChange}
      tr={tr}
      depth={0}
      nodeKey={rootKey}
      translateOne={translateOne}
      busyKey={busyKey}
    />
  );
}
