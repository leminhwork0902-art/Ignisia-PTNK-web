/** @type {import('tailwindcss').Config} */
// Màu đọc từ biến CSS dạng "R G B" để vẫn dùng được độ trong suốt, ví dụ bg-brand/30.
const themeColor = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      },
      // Tiếng Việt chồng dấu (ặ, ễ, ợ...) nên cỡ chữ lớn cần dòng cao hơn mặc định của Tailwind (text-5xl trở lên mặc định line-height: 1,
      // và biến thể sm:text-5xl còn đè luôn leading-tight) kẻo dấu dòng dưới dính vào dấu dòng trên.
      fontSize: {
        '3xl': ['1.875rem', { lineHeight: '1.3' }],
        '4xl': ['2.25rem', { lineHeight: '1.25' }],
        '5xl': ['3rem', { lineHeight: '1.2' }],
        '6xl': ['3.75rem', { lineHeight: '1.18' }],
        '7xl': ['4.5rem', { lineHeight: '1.15' }],
        '8xl': ['6rem', { lineHeight: '1.12' }],
        '9xl': ['8rem', { lineHeight: '1.1' }],
      },
      // Bo góc và đổ bóng nhẹ hơn mặc định cho toàn bộ giao diện (bớt "bong bóng", bớt quầng sáng).
      borderRadius: {
        '2xl': '0.875rem',
        '3xl': '1.125rem',
      },
      boxShadow: {
        xl: '0 8px 24px -8px rgb(15 23 42 / 0.14)',
        '2xl': '0 14px 36px -14px rgb(15 23 42 / 0.24)',
      },
      // Bảng màu "cam thương hiệu" đọc từ biến CSS (xem :root trong src/index.css).
      // Ngoài mùa lễ giá trị y hệt màu cam cũ. Mùa Giáng sinh (html[data-season='xmas']) tự đổi sang hồng.
      // Chữ màu thương hiệu trên nền sáng dùng cam ĐẬM (--brand-ink, đạt tương phản AA 4.5:1) thay vì cam tươi
      // (cam tươi trên nền trắng chỉ đạt 2.84:1). Nền, nút, viền và đồ họa vẫn dùng cam tươi (bg-brand, border-brand...).
      // Chữ trên nền TỐI dùng text-brand-on-dark. Biểu tượng có class text-brand vẫn giữ cam tươi (xem src/index.css).
      textColor: {
        brand: {
          DEFAULT: themeColor('brand-ink'),
          deep: themeColor('brand-ink'),
          ember: themeColor('brand-ink'),
          burn: themeColor('brand-ink'),
          rust: themeColor('brand-ink'),
          hover: themeColor('brand-ink-hover'),
          soft: themeColor('brand-soft'),
          'on-dark': themeColor('brand-on-dark'),
        },
      },
      colors: {
        orange: {
          50: themeColor('o-50'),
          100: themeColor('o-100'),
          200: themeColor('o-200'),
          300: themeColor('o-300'),
          400: themeColor('o-400'),
          500: themeColor('o-500'),
          600: themeColor('o-600'),
          700: themeColor('o-700'),
          800: themeColor('o-800'),
          900: themeColor('o-900'),
          950: themeColor('o-950'),
        },
        brand: {
          DEFAULT: themeColor('brand'),
          hover: themeColor('brand-hover'),
          deep: themeColor('brand-deep'),
          light: themeColor('brand-light'),
          soft: themeColor('brand-soft'),
          ember: themeColor('brand-ember'),
          burn: themeColor('brand-burn'),
          sun: themeColor('brand-sun'),
          'sun-hover': themeColor('brand-sun-hover'),
          peach: themeColor('brand-peach'),
          apricot: themeColor('brand-apricot'),
          cream: themeColor('brand-cream'),
          sand: themeColor('brand-sand'),
          tangerine: themeColor('brand-tangerine'),
          mandarin: themeColor('brand-mandarin'),
          rust: themeColor('brand-rust'),
          'on-dark': themeColor('brand-on-dark'),
        },
        // Màu "ánh sáng" cuối dải gradient thương hiệu (cam sang vàng). Mùa Noel đổi sang hồng nhạt.
        glow: {
          300: themeColor('glow-300'),
          400: themeColor('glow-400'),
          500: themeColor('glow-500'),
        },
        ignisia: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          200: '#FED7AA',
          300: '#FDBA74',
          400: '#FB923C',
          500: '#F97316',
          600: '#EA580C',
          700: '#C2410C',
          rose: '#F43F5E',
          cream: '#FFFBF5',
        },
      },
    },
  },
  plugins: [],
};
