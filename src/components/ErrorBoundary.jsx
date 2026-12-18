import React from 'react';
import { translateNow } from '../lib/i18n';
import { reportClientError } from '../lib/errorLogApp';

// Bắt lỗi hiển thị để cả trang không bị trắng. Cũng gặp khi vừa deploy bản mới
// và trình duyệt còn giữ tên file cũ: tải lại trang là xong.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error('IGNISIA PTNK: lỗi hiển thị', error, info?.componentStack);
    // Gửi cho Ban Dev (đã lọc thông tin cá nhân; lỗi khi gửi không ảnh hưởng gì).
    reportClientError(error, { message: `Lỗi hiển thị: ${error?.message || ''}` });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-extrabold text-slate-900">
            {translateNow('Trang gặp lỗi khi hiển thị')}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {translateNow(
              'Bạn thử tải lại trang nhé. Nếu lỗi vẫn còn, hãy nhắn cho Fanpage của câu lạc bộ.'
            )}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-full bg-orange-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-orange-800"
          >
            {translateNow('Tải lại trang')}
          </button>
        </div>
      </div>
    );
  }
}
