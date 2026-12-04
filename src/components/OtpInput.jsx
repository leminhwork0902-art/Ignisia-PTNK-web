import React, { useEffect, useRef } from 'react';
import { OTP_LENGTH } from '../lib/authOtp';

/** 6 ô nhập mã. Gõ, xóa lùi, mũi tên, và dán cả dãy số đều chạy. */
export default function OtpInput({ value, onChange, disabled = false, autoFocus = true, hasError = false }) {
  const refs = useRef([]);
  const digits = Array.from({ length: OTP_LENGTH }, (_, i) => value[i] || '');

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  const setAt = (index, ch) => {
    const arr = digits.slice();
    arr[index] = ch;
    onChange(arr.join('').slice(0, OTP_LENGTH));
  };

  const onInput = (index, e) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) {
      setAt(index, '');
      return;
    }
    if (raw.length > 1) {
      const next = (value.slice(0, index) + raw).slice(0, OTP_LENGTH);
      onChange(next);
      refs.current[Math.min(next.length, OTP_LENGTH - 1)]?.focus();
      return;
    }
    setAt(index, raw);
    if (index < OTP_LENGTH - 1) refs.current[index + 1]?.focus();
  };

  const onKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      e.preventDefault();
      setAt(index - 1, '');
      refs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const onPaste = (e) => {
    const text = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!text) return;
    e.preventDefault();
    onChange(text);
    refs.current[Math.min(text.length, OTP_LENGTH - 1)]?.focus();
  };

  return (
    <div className="flex justify-center gap-2 sm:gap-2.5" onPaste={onPaste}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={OTP_LENGTH}
          disabled={disabled}
          aria-label={`${i + 1}/${OTP_LENGTH}`}
          onChange={(e) => onInput(i, e)}
          onKeyDown={(e) => onKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          className={`h-12 w-10 rounded-xl border bg-white text-center text-xl font-extrabold text-slate-900 outline-none transition focus:border-[#FF6B2C] focus:ring-2 focus:ring-orange-100 sm:h-14 sm:w-12 ${
            hasError ? 'border-red-300' : 'border-slate-200'
          }`}
        />
      ))}
    </div>
  );
}
