// ESLint nhẹ (bản 9, cấu hình phẳng). Chỉ bắt lỗi thật: biến chưa khai báo, trùng khóa, mã không chạy tới...
// Chưa có luật về phong cách: việc đó để Prettier lo, và chỉ áp dụng cho tệp mới (xem .prettierrc.json).
// Cài: npm i -D eslint @eslint/js   ·   Chạy: npm run lint
import js from '@eslint/js';

const browser = {
  window: 'readonly', document: 'readonly', navigator: 'readonly', location: 'readonly', history: 'readonly',
  localStorage: 'readonly', sessionStorage: 'readonly', console: 'readonly', fetch: 'readonly',
  setTimeout: 'readonly', clearTimeout: 'readonly', setInterval: 'readonly', clearInterval: 'readonly',
  requestAnimationFrame: 'readonly', cancelAnimationFrame: 'readonly', queueMicrotask: 'readonly',
  URL: 'readonly', URLSearchParams: 'readonly', Blob: 'readonly', File: 'readonly', FileReader: 'readonly', FormData: 'readonly',
  Image: 'readonly', Event: 'readonly', CustomEvent: 'readonly', PopStateEvent: 'readonly', KeyboardEvent: 'readonly',
  HTMLElement: 'readonly', HTMLImageElement: 'readonly', Element: 'readonly', Node: 'readonly',
  MutationObserver: 'readonly', IntersectionObserver: 'readonly', ResizeObserver: 'readonly',
  AbortController: 'readonly', AbortSignal: 'readonly', TextEncoder: 'readonly', TextDecoder: 'readonly',
  crypto: 'readonly', performance: 'readonly', atob: 'readonly', btoa: 'readonly', matchMedia: 'readonly',
  getComputedStyle: 'readonly', Notification: 'readonly', BroadcastChannel: 'readonly', structuredClone: 'readonly',
  alert: 'readonly', confirm: 'readonly', prompt: 'readonly', Audio: 'readonly', DOMParser: 'readonly',
  ServiceWorkerRegistration: 'readonly', PushManager: 'readonly', XMLHttpRequest: 'readonly', Headers: 'readonly',
  IntersectionObserverEntry: 'readonly', ClipboardItem: 'readonly', DataTransfer: 'readonly', CSS: 'readonly',
  Option: 'readonly', self: 'readonly', globalThis: 'readonly', NodeFilter: 'readonly', createImageBitmap: 'readonly',
  Intl: 'readonly', WebSocket: 'readonly', Worker: 'readonly', DOMException: 'readonly', Range: 'readonly',
  getSelection: 'readonly', scrollTo: 'readonly', innerWidth: 'readonly', innerHeight: 'readonly', screen: 'readonly',
  HTMLInputElement: 'readonly', HTMLTextAreaElement: 'readonly', HTMLCanvasElement: 'readonly', SVGElement: 'readonly',
  ImageData: 'readonly', Path2D: 'readonly', OffscreenCanvas: 'readonly', speechSynthesis: 'readonly',
};

const node = {
  process: 'readonly', Buffer: 'readonly', console: 'readonly', fetch: 'readonly', URL: 'readonly', URLSearchParams: 'readonly',
  AbortSignal: 'readonly', AbortController: 'readonly', TextEncoder: 'readonly', TextDecoder: 'readonly',
  setTimeout: 'readonly', clearTimeout: 'readonly', setInterval: 'readonly', clearInterval: 'readonly',
  structuredClone: 'readonly', globalThis: 'readonly', crypto: 'readonly', Blob: 'readonly', FormData: 'readonly',
  queueMicrotask: 'readonly', Headers: 'readonly', Request: 'readonly', Response: 'readonly',
};

// Nhiều tệp trong src/ có dòng "eslint-disable-next-line react-hooks/exhaustive-deps". Dự án chưa cài eslint-plugin-react-hooks,
// nên khai báo luật rỗng cùng tên để các chú thích đó hợp lệ (không đổi hành vi, chỉ hết lỗi "Definition for rule ... was not found").
// Muốn kiểm tra phụ thuộc của hook thật thì cài eslint-plugin-react-hooks và thay khối này bằng plugin thật.
const reactHooksStub = { rules: { 'exhaustive-deps': { meta: { type: 'suggestion', schema: [] }, create: () => ({}) } } };

export default [
  {
    // .claude/ là kho công cụ riêng của trợ lý trên máy, không phải mã của web nên không quét.
    ignores: ['dist/**', '.test-build/**', 'node_modules/**', '.claude/**', '.git/**', 'public/**', 'google-apps-script/**', 'data/**', 'docs/**', 'backup/**', 'test-results/**', 'playwright-report/**'],
  },
  {
    // Chú thích "eslint-disable" thừa (luật không bật) chỉ là dấu vết cũ, không cần báo.
    linterOptions: { reportUnusedDisableDirectives: 'off' },
  },
  js.configs.recommended,
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...browser, importScripts: 'readonly' },
    },
    plugins: { 'react-hooks': reactHooksStub },
  },
  {
    files: ['api/**/*.js', 'scripts/**/*.mjs', 'tests/**/*.mjs', '*.config.js', '*.mjs', 'src/lib/webPush.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: node },
  },
  {
    // E2E: chạy trong Node nhưng có đoạn chạy trong trang (page.evaluate) nên cần cả hai nhóm biến toàn cục.
    files: ['e2e/**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...node, ...browser } },
  },
  {
    files: ['public/sw.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'script', globals: { ...browser, clients: 'readonly' } },
  },
  {
    rules: {
      // Biến chưa khai báo là lỗi thật: chặn hẳn.
      'no-undef': 'error',
      // JSX dùng <Component /> mà không có plugin react thì ESLint tưởng là biến thừa, nên bỏ qua tên viết hoa.
      'no-unused-vars': ['warn', { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^_', caughtErrors: 'none', ignoreRestSiblings: true }],
      // Mã cũ dùng nhiều khối catch rỗng có chú thích và biểu thức chính quy có ký tự điều khiển chủ ý.
      'no-empty': ['warn', { allowEmptyCatch: true }],
      'no-useless-escape': 'off',
      'no-control-regex': 'off',
      'no-misleading-character-class': 'off',
      'no-prototype-builtins': 'off',
      'no-case-declarations': 'warn',
      'no-fallthrough': 'warn',
      // ESLint 10 mới thêm luật này: mã cũ có nhiều chỗ "let x = null; try { x = ... } catch { x = null }", vô hại nên chỉ cảnh báo.
      'no-useless-assignment': 'warn',
    },
  },
];
