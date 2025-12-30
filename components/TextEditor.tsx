'use client';

import { useState, useCallback, useEffect, useRef, memo, useMemo } from 'react';
import { Type, Palette, Maximize2, ChevronDown, ChevronUp } from 'lucide-react';
import { TextElement } from '@/lib/types';

interface TextEditorProps {
  text: TextElement;
  onUpdate: (updates: Partial<TextElement>) => void;
  expandedSections: Record<string, boolean>;
  onToggleSection: (section: string) => void;
}

// 颜色选择器组件 - 颜色选择器实时更新，文本输入框延迟更新
const ColorPicker = memo(({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => {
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
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)} // 实时更新
          className="w-10 h-10 rounded cursor-pointer border-0"
        />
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
ColorPicker.displayName = 'ColorPicker';

// 滑块组件
const Slider = memo(({ label, value, onChange, min, max, step = 1, unit = '' }: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}) => (
  <div className="mb-3">
    <div className="flex justify-between items-center mb-1">
      <label className="text-xs text-stone-600">{label}</label>
      <span className="text-xs text-stone-500 font-mono">
        {value}{unit}
      </span>
    </div>
    <input
      type="range"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      min={min}
      max={max}
      step={step}
      className="w-full h-1.5 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-stone-700 hover:accent-stone-800 transition-all"
    />
  </div>
));
Slider.displayName = 'Slider';

// 可折叠区域组件
const Section = memo(({ title, icon: Icon, sectionKey, isExpanded, onToggle, children }: {
  title: string;
  icon: any;
  sectionKey: string;
  isExpanded: boolean;
  onToggle: (key: string) => void;
  children: React.ReactNode;
}) => (
  <div className="border-b border-stone-200 last:border-0">
    <button
      onClick={() => onToggle(sectionKey)}
      className="w-full flex items-center justify-between p-4 hover:bg-stone-50 transition-colors"
    >
      <div className="flex items-center gap-2">
        <Icon size={16} className="text-stone-500" />
        <span className="text-sm font-medium text-stone-700">{title}</span>
      </div>
      {isExpanded ? <ChevronUp size={16} className="text-stone-400" /> : <ChevronDown size={16} className="text-stone-400" />}
    </button>
    {isExpanded && <div className="px-4 pb-4">{children}</div>}
  </div>
));
Section.displayName = 'Section';

// 数字输入框组件
const NumberInput = memo(({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) => {
  const [localValue, setLocalValue] = useState(String(value));
  const [isFocused, setIsFocused] = useState(false);
  const prevValueRef = useRef(value);

  // 外部值变化时同步（仅在未聚焦时）
  useEffect(() => {
    if (!isFocused && prevValueRef.current !== value) {
      setLocalValue(String(Math.round(value)));
      prevValueRef.current = value;
    }
  }, [value, isFocused]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    const num = Number(localValue);
    if (!isNaN(num) && num > 0 && num !== value) {
      onChange(num);
    } else {
      setLocalValue(String(Math.round(value)));
    }
  }, [localValue, value, onChange]);

  return (
    <div>
      <label className="text-xs text-stone-600 block mb-1">{label}</label>
      <input
        type="number"
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={handleBlur}
        className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-400 font-mono"
      />
    </div>
  );
});
NumberInput.displayName = 'NumberInput';

// 主编辑器组件
function TextEditor({ text, onUpdate, expandedSections, onToggleSection }: TextEditorProps) {
  // 使用 text.id 作为稳定 key，确保组件在内容变化时不会重新挂载
  const textKey = useMemo(() => text.id, [text.id]);

  return (
    <>
      <Section
        key="content"
        title="内容"
        icon={Type}
        sectionKey="content"
        isExpanded={expandedSections.content}
        onToggle={onToggleSection}
      >
        <textarea
          key={textKey}
          value={text.content}
          onChange={(e) => onUpdate({ content: e.target.value })}
          className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-400 resize-none font-chinese"
          rows={3}
          placeholder="输入文字内容..."
        />
      </Section>

      <Section
        key="style"
        title="样式"
        icon={Palette}
        sectionKey="style"
        isExpanded={expandedSections.style}
        onToggle={onToggleSection}
      >
        <ColorPicker
          label="颜色"
          value={text.color}
          onChange={(v) => onUpdate({ color: v })}
        />
        <Slider
          label="字号"
          value={text.fontSize}
          onChange={(v) => onUpdate({ fontSize: v })}
          min={12}
          max={300}
          unit="px"
        />
        <Slider
          label="不透明度"
          value={text.opacity * 100}
          onChange={(v) => onUpdate({ opacity: v / 100 })}
          min={0}
          max={100}
          step={1}
          unit="%"
        />
        <Slider
          label="旋转"
          value={text.rotation}
          onChange={(v) => onUpdate({ rotation: v })}
          min={-180}
          max={180}
          unit="°"
        />
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs text-stone-600">文字方向</label>
          <div className="flex gap-2">
            <button
              onClick={() => onUpdate({ vertical: false })}
              className={`px-3 py-1.5 text-xs rounded-lg border-2 transition-all ${
                !text.vertical
                  ? 'border-stone-800 bg-stone-100 text-stone-800'
                  : 'border-stone-200 text-stone-500 hover:border-stone-300'
              }`}
            >
              横排
            </button>
            <button
              onClick={() => onUpdate({ vertical: true })}
              className={`px-3 py-1.5 text-xs rounded-lg border-2 transition-all ${
                text.vertical
                  ? 'border-stone-800 bg-stone-100 text-stone-800'
                  : 'border-stone-200 text-stone-500 hover:border-stone-300'
              }`}
            >
              竖排
            </button>
          </div>
        </div>
      </Section>

      <Section
        key="position"
        title="位置"
        icon={Maximize2}
        sectionKey="position"
        isExpanded={expandedSections.position}
        onToggle={onToggleSection}
      >
        <div className="grid grid-cols-2 gap-3">
          <NumberInput
            label="X"
            value={text.x}
            onChange={(v) => onUpdate({ x: v })}
          />
          <NumberInput
            label="Y"
            value={text.y}
            onChange={(v) => onUpdate({ y: v })}
          />
        </div>
      </Section>
    </>
  );
}

// 不使用自定义比较函数，让 React 正确处理 props 变化
export default memo(TextEditor);

