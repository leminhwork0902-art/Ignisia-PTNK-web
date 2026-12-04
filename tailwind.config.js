/** @type {import('tailwindcss').Config} */

// Các biến màu thương hiệu được khai báo ở src/index.css (:root) dưới dạng bộ ba RGB,
// để Tailwind vẫn hỗ trợ được hậu tố độ trong suốt, ví dụ bg-ember/10.
const fromVar = (name) => `rgb(var(${name}) / <alpha-value>)`;

// Thang xám ấm (giấy, mực). Ghi đè thang slate mặc định của Tailwind nên toàn bộ
// class slate-* sẵn có trong mã nguồn tự chuyển sang tông giấy ấm.
const warmNeutral = {
  50: '#FAF8F5',
  100: '#F5F2EB',
  200: '#E6E1D6',
  300: '#D3CCBE',
  400: '#A39C90',
  500: '#78716C',
  600: '#57534E',
  700: '#44403C',
  800: '#292524',
  900: '#1C1917',
  950: '#0F0D0C',
};

// Đỏ gạch / cam lửa trầm. 600 là màu nhấn chính, 700 là màu khi hover.
const ember = {
  50: '#FDF4EE',
  100: '#FAE6D9',
  200: '#F2CDB4',
  300: '#E6A783',
  400: '#D4784A',
  500: '#C4501F',
  600: '#B93815',
  700: '#9A3412',
  800: '#7C2D12',
  900: '#5C2410',
};

// Xanh rêu trầm cho trạng thái đã xác thực / tiền thu vào.
const moss = {
  50: '#F1F6F2',
  100: '#DDEADF',
  200: '#BCD5C1',
  300: '#8FB899',
  400: '#5E9770',
  500: '#3F7D4F',
  600: '#2F6B3B',
  700: '#265830',
  800: '#1F4727',
  900: '#18381F',
};

// Đỏ rượu vang dành cho cảnh báo và thao tác xóa, khác hẳn màu nhấn cam gạch.
const wine = {
  50: '#FBF1F2',
  100: '#F6DEE1',
  200: '#EBBCC3',
  300: '#DB909C',
  400: '#C65F72',
  500: '#B03A53',
  600: '#9B2C45',
  700: '#7F2338',
  800: '#661D2F',
  900: '#4F1824',
};

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
      },
      colors: {
        // Token ngữ nghĩa (đọc từ biến CSS)
        paper: {
          DEFAULT: fromVar('--bg-paper'),
          deep: fromVar('--bg-paper-deep'),
        },
        line: fromVar('--line-ink'),
        ink: {
          DEFAULT: fromVar('--ink-primary'),
          soft: fromVar('--ink-secondary'),
        },
        ember: {
          ...ember,
          DEFAULT: fromVar('--accent-ember'),
          hover: fromVar('--accent-ember-hover'),
        },
        moss: {
          ...moss,
          DEFAULT: fromVar('--signal-moss'),
        },
        wine,
        // Ghi đè thang màu mặc định để toàn bộ class cũ (slate-*, rose-*, red-*) đổi tông ấm
        slate: warmNeutral,
        stone: warmNeutral,
        rose: wine,
        red: wine,
      },
      boxShadow: {
        // Bóng đổ trung tính, chỉ dùng cho lớp nổi (menu thả xuống, hộp thoại)
        pop: '0 12px 32px -12px rgba(28, 25, 23, 0.28)',
      },
    },
  },
  plugins: [],
};
