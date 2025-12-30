'use client';

import { useState, useCallback, useEffect, useRef, memo } from 'react';
import { createPortal } from 'react';

interface BackgroundColorPickerProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
}

// 颜色输入组件 - 使用 Portal 渲染避免父组件重新渲染影响
const ColorInputWrapper = memo(({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="color-input-wrapper" style={{ display: 'contents' }}>
      <input
        ref={inputRef}
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-10 h-10 rounded cursor-pointer border-0"
        style={{ pointerEvents: 'auto' }}
      />
    </div>
  );
});
ColorInputWrapper.displayName = 'ColorInputWrapper';

// 颜色选择器 - 完全独立的组件
const BackgroundColorPicker = memo(({ label, value, onChange }: BackgroundColorPickerProps) => {
  const [localValue, setLocalValue] = useState(value);
  const [isFocused, setIsFocused] = useState(false);
  const prevValueRef = useRef(value);

  // 外部值变化时同步（仅在未聚焦时）
  useEffect(() => {
    if (!isFocused && prevValueRef.current !== value) {
      setLocalValue(value);
      prevValueRef.current = value;
    }
  }, [value, isFocused]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    if (localValue !== value && /^#[0-9A-Fa-f]{6}$/.test(localValue)) {
      onChange(localValue);
    } else {
      setLocalValue(value);
    }
  }, [localValue, value, onChange]);

  return (
    <div className="mb-3">
      <label className="text-xs text-stone-600 block mb-1">{label}</label>
      <div className="flex gap-2">
        <ColorInputWrapper value={value} onChange={onChange} />
        <input
          type="text"
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          className="flex-1 px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-400 font-mono"
          placeholder="#000000"
        />
      </div>
    </div>
  );
});

BackgroundColorPicker.displayName = 'BackgroundColorPicker';

export default BackgroundColorPicker;
