import React, { Suspense, lazy, useEffect, useState } from 'react';
import { subscribeContentEditor } from '../../lib/contentBus';

const ContentSectionEditor = lazy(() => import('./ContentSectionEditor'));

/** Gắn MỘT lần ở App: nghe lệnh mở trình sửa từ nút ✏️ và trang Quản lý nội dung. Tải mã trình sửa khi cần mới tải. */
export default function ContentEditorHost() {
  const [key, setKey] = useState('');
  useEffect(() => subscribeContentEditor((k) => setKey(String(k || ''))), []);
  if (!key) return null;
  return (
    <Suspense fallback={null}>
      <ContentSectionEditor key={key} sectionKey={key} onClose={() => setKey('')} />
    </Suspense>
  );
}
