import React from 'react';
import { Pencil } from 'lucide-react';
import { useEditAccess } from '../../lib/editAccess';
import { openContentEditor } from '../../lib/contentBus';
import { getSection } from '../../data/contentRegistry';
import { useTr } from '../../lib/tr';

/**
 * Nút ✏️ nhỏ cạnh mỗi khối nội dung:
 *  - Ban Điều hành / Ban Dev (direct): mở trình sửa và xuất bản trực tiếp.
 *  - Trưởng / Phó ban (propose): mở đúng trình sửa nhưng ở chế độ gửi đề xuất chờ duyệt.
 *  - Các cấp khác (hidden): ẩn hoàn toàn.
 */
export default function AdminEditButton({ contentKey, className = '' }) {
  const tr = useTr();
  const { contentEditMode } = useEditAccess();
  if (contentEditMode === 'hidden') return null;

  const isPropose = contentEditMode === 'propose';
  const section = getSection(contentKey);
  const name = section ? tr(section.label.vi, section.label.en, section.label.zh) : contentKey;
  const label = isPropose
    ? tr(`Đề xuất sửa: ${name}`, `Propose edit: ${name}`, `建议修改：${name}`)
    : tr(`Sửa: ${name}`, `Edit: ${name}`, `编辑：${name}`);

  return (
    <button
      type="button"
      data-testid={isPropose ? `propose-${contentKey}` : `edit-${contentKey}`}
      onClick={() => openContentEditor(contentKey)}
      title={label}
      aria-label={label}
      className={`inline-flex h-7 w-7 items-center justify-center rounded-full border shadow-xs transition ${
        isPropose
          ? 'border-amber-200 bg-amber-50/80 text-amber-700 hover:bg-amber-100'
          : 'border-orange-200 bg-white text-brand hover:bg-orange-50'
      } ${className}`}
    >
      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}