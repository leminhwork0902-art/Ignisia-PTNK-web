import React from 'react';
import { Pencil } from 'lucide-react';
import { TIER } from '../../lib/permissions';
import { useEditAccess } from '../../lib/editAccess';
import { openContentEditor } from '../../lib/contentBus';
import { getSection } from '../../data/contentRegistry';
import { useTr } from '../../lib/tr';

/** Nút ✏️ nhỏ cạnh một phần nội dung. Chỉ Ban Điều hành / Ban Dev thấy; mọi người khác không thấy gì. */
export default function AdminEditButton({ contentKey, className = '' }) {
  const tr = useTr();
  const { tier } = useEditAccess();
  if (tier !== TIER.ADMIN) return null;
  const section = getSection(contentKey);
  const name = section ? tr(section.label.vi, section.label.en, section.label.zh) : contentKey;
  return (
    <button
      type="button"
      data-testid={`edit-${contentKey}`}
      onClick={() => openContentEditor(contentKey)}
      title={tr(`Sửa: ${name}`, `Edit: ${name}`, `编辑：${name}`)}
      aria-label={tr(`Sửa: ${name}`, `Edit: ${name}`, `编辑：${name}`)}
      className={`inline-flex h-7 w-7 items-center justify-center rounded-full border border-orange-200 bg-white text-brand shadow-xs hover:bg-orange-50 ${className}`}
    >
      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}
