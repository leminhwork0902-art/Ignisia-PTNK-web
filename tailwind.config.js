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
      // Bảng màu "cam thương hiệu" đọc từ biến CSS (xem :root trong src/index.css).
      // Ngoài mùa lễ giá trị y hệt màu cam cũ. Mùa Giáng sinh (html[data-season='xmas']) tự đổi sang hồng.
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
