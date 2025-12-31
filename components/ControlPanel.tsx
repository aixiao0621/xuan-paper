'use client';

import { useState, useCallback, memo, useEffect, useRef } from 'react';
import {
  Type,
  Palette,
  Settings,
  Plus,
  Trash2,
  Download,
  RefreshCw,
  Layers,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Maximize2,
} from 'lucide-react';
import { TextElement, BackgroundConfig, CanvasConfig } from '@/lib/types';
import TextEditor from '@/components/TextEditor';
import BackgroundColorPicker from '@/components/BackgroundColorPicker';
import FontUploader from '@/components/FontUploader';

// Section 组件 - 移到外部避免重新创建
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

// Slider 组件 - 移到外部避免重新创建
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

// 数字输入框 - 使用本地 state
const NumberInput = memo(({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) => {
  const [localValue, setLocalValue] = useState(String(value));
  const [isFocused, setIsFocused] = useState(false);
  const prevValueRef = useRef(value);

  useEffect(() => {
    if (!isFocused && prevValueRef.current !== value) {
      setLocalValue(String(Math.round(value)));
      prevValueRef.current = value;
    }
  }, [value, isFocused]);

  return (
    <div>
      <label className="text-xs text-stone-600 block mb-1">{label}</label>
      <input
        type="number"
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => {
          setIsFocused(false);
          const num = Number(localValue);
          if (!isNaN(num) && num > 0 && num !== value) {
            onChange(num);
          } else {
            setLocalValue(String(Math.round(value)));
          }
        }}
        className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-400 font-mono"
      />
    </div>
  );
});
NumberInput.displayName = 'NumberInput';

interface ControlPanelProps {
  texts: TextElement[];
  background: BackgroundConfig;
  canvas: CanvasConfig;
  selectedTextId: string | null;
  onTextsChange: (texts: TextElement[]) => void;
  onBackgroundChange: (background: BackgroundConfig) => void;
  onCanvasChange: (canvas: CanvasConfig) => void;
  onDownload: () => void;
  onReset: () => void;
  onFontLoad: (fontName: string, displayName?: string) => void;
  currentFontName?: string;
}

export default function ControlPanel({
  texts,
  background,
  canvas,
  selectedTextId,
  onTextsChange,
  onBackgroundChange,
  onCanvasChange,
  onDownload,
  onReset,
  onFontLoad,
  currentFontName = 'CustomFont',
}: ControlPanelProps) {
  const [activeTab, setActiveTab] = useState<'text' | 'background' | 'canvas'>('text');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    content: true,
    style: true,
    position: true,
    layers: true,
    background: true,
    paper: true,
    presets: true,
    canvas: true,
    actions: true,
    font: true,
  });

  const selectedText = texts.find((t) => t.id === selectedTextId);

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  // 使用 useCallback 稳定函数引用
  const updateSelectedText = useCallback((updates: Partial<TextElement>) => {
    if (!selectedTextId) return;
    onTextsChange(texts.map((t) => (t.id === selectedTextId ? { ...t, ...updates } : t)));
  }, [selectedTextId, texts, onTextsChange]);

  // 使用 useRef 存储 background，避免回调函数频繁重新创建
  const backgroundRef = useRef(background);
  useEffect(() => {
    backgroundRef.current = background;
  }, [background]);

  // 背景颜色更新函数 - 使用 ref 稳定引用
  const updateTopColor = useCallback((v: string) => {
    onBackgroundChange({ ...backgroundRef.current, topColor: v });
  }, [onBackgroundChange]);

  const updateBottomColor = useCallback((v: string) => {
    onBackgroundChange({ ...backgroundRef.current, bottomColor: v });
  }, [onBackgroundChange]);

  const addText = () => {
    const newText: TextElement = {
      id: Date.now().toString(),
      content: '新文字',
      x: canvas.width / 2,
      y: canvas.height / 2,
      fontSize: 60,
      color: '#231E1E',
      opacity: 1,
      rotation: 0,
    };
    onTextsChange([...texts, newText]);
  };

  const deleteText = (id: string) => {
    onTextsChange(texts.filter((t) => t.id !== id));
    if (selectedTextId === id) {
      // 选择另一个文字或清空选择
      const remaining = texts.filter((t) => t.id !== id);
      if (remaining.length > 0) {
        // 不自动选择其他文字，让用户手动选择
      }
    }
  };

  return (
    <div className="w-full h-full bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col">
      {/* 标题栏 */}
      <div className="bg-gradient-to-r from-stone-800 to-stone-900 text-white p-5">
        <h1 className="text-xl font-chinese font-medium flex items-center gap-2">
          <Sparkles size={20} />
          宣纸卡片设计器
        </h1>
        <p className="text-stone-400 text-xs mt-1">创建优雅的中式文字卡片</p>
      </div>

      {/* Tab 切换 */}
      <div className="flex border-b border-stone-200">
        <button
          onClick={() => setActiveTab('text')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors ${
            activeTab === 'text' ? 'text-stone-900 bg-stone-100 border-b-2 border-stone-900' : 'text-stone-500 hover:text-stone-700'
          }`}
        >
          <Type size={16} />
          文字
        </button>
        <button
          onClick={() => setActiveTab('background')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors ${
            activeTab === 'background' ? 'text-stone-900 bg-stone-100 border-b-2 border-stone-900' : 'text-stone-500 hover:text-stone-700'
          }`}
        >
          <Palette size={16} />
          背景
        </button>
        <button
          onClick={() => setActiveTab('canvas')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors ${
            activeTab === 'canvas' ? 'text-stone-900 bg-stone-100 border-b-2 border-stone-900' : 'text-stone-500 hover:text-stone-700'
          }`}
        >
          <Settings size={16} />
          设置
        </button>
      </div>

      {/* 内容区域 */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'text' && (
          <div>
            {/* 文字列表 */}
            <Section
              title="文字图层"
              icon={Layers}
              sectionKey="layers"
              isExpanded={expandedSections.layers}
              onToggle={toggleSection}
            >
              <div className="space-y-2">
                {texts.map((text, index) => (
                  <div
                    key={text.id}
                    onClick={() => {
                      // 选择文字的逻辑在父组件处理
                    }}
                    className={`p-3 rounded-lg border-2 transition-all cursor-pointer group ${
                      text.id === selectedTextId
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-stone-200 hover:border-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-stone-700 truncate flex-1">
                        {text.content || '(空文字)'}
                      </span>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteText(text.id);
                          }}
                          className="p-1.5 hover:bg-red-100 rounded transition-colors text-red-500"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                <button
                  onClick={addText}
                  className="w-full py-2.5 border-2 border-dashed border-stone-300 rounded-lg text-stone-500 hover:border-stone-400 hover:text-stone-600 hover:bg-stone-50 transition-all flex items-center justify-center gap-2 text-sm"
                >
                  <Plus size={16} />
                  添加文字
                </button>
              </div>
            </Section>

            {/* 选中文字的属性 */}
            {selectedText && (
              <TextEditor
                key={selectedText.id}
                text={selectedText}
                onUpdate={updateSelectedText}
                expandedSections={expandedSections}
                onToggleSection={toggleSection}
              />
            )}

            {!selectedText && (
              <div className="p-8 text-center text-stone-400 text-sm">
                点击画布上的文字进行编辑
              </div>
            )}
          </div>
        )}

        {activeTab === 'background' && (
          <div key="background-tab-content">
            <Section
              title="背景颜色"
              icon={Palette}
              sectionKey="background"
              isExpanded={expandedSections.background}
              onToggle={toggleSection}
            >
              <BackgroundColorPicker
                key="bg-top-color"
                label="顶部颜色"
                value={background.topColor}
                onChange={updateTopColor}
              />
              <BackgroundColorPicker
                key="bg-bottom-color"
                label="底部颜色"
                value={background.bottomColor}
                onChange={updateBottomColor}
              />
              <div className="mb-3">
                <label className="text-xs text-stone-600 block mb-2">渐变方向</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['vertical', 'horizontal', 'radial'] as const).map((dir) => (
                    <button
                      key={dir}
                      onClick={() => onBackgroundChange({ ...background, gradientDirection: dir })}
                      className={`py-2 px-3 text-xs rounded-lg border-2 transition-all ${
                        background.gradientDirection === dir
                          ? 'border-stone-800 bg-stone-100 text-stone-800'
                          : 'border-stone-200 text-stone-500 hover:border-stone-300'
                      }`}
                    >
                      {dir === 'vertical' ? '垂直' : dir === 'horizontal' ? '水平' : '径向'}
                    </button>
                  ))}
                </div>
              </div>
            </Section>

            <Section
              title="纸张效果"
              icon={Sparkles}
              sectionKey="paper"
              isExpanded={expandedSections.paper}
              onToggle={toggleSection}
            >
              <Slider
                label="噪点强度"
                value={background.noiseOpacity}
                onChange={(v) => onBackgroundChange({ ...background, noiseOpacity: v })}
                min={0}
                max={50}
              />
              <div className="mt-4 p-3 bg-stone-50 rounded-lg">
                <p className="text-xs text-stone-500">
                  噪点效果模拟宣纸的颗粒质感，调整强度可以获得不同的纸张质感效果。
                </p>
              </div>
            </Section>

            {/* 预设主题 */}
            <Section
              title="预设主题"
              icon={Palette}
              sectionKey="presets"
              isExpanded={expandedSections.presets}
              onToggle={toggleSection}
            >
              <div className="grid grid-cols-2 gap-2">
                {[
                  { name: '宣纸白', top: '#F8F8F6', bottom: '#EBE4E1' },
                  { name: '古纸黄', top: '#F5F0E6', bottom: '#E8DCC8' },
                  { name: '水墨灰', top: '#E8E8E8', bottom: '#D0D0D0' },
                  { name: '朱砂红', top: '#FDF5F0', bottom: '#F5E6E0' },
                ].map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => onBackgroundChange({ ...background, topColor: preset.top, bottomColor: preset.bottom })}
                    className="p-3 rounded-lg border-2 border-stone-200 hover:border-stone-400 transition-all"
                  >
                    <div
                      className="h-8 rounded mb-2"
                      style={{
                        background: `linear-gradient(to bottom, ${preset.top}, ${preset.bottom})`,
                      }}
                    />
                    <span className="text-xs text-stone-600">{preset.name}</span>
                  </button>
                ))}
              </div>
            </Section>
          </div>
        )}

        {activeTab === 'canvas' && (
          <div>
            <Section
              title="画布尺寸"
              icon={Maximize2}
              sectionKey="canvas"
              isExpanded={expandedSections.canvas}
              onToggle={toggleSection}
            >
              <div className="grid grid-cols-2 gap-3 mb-3">
                <NumberInput
                  label="宽度"
                  value={canvas.width}
                  onChange={(v) => onCanvasChange({ ...canvas, width: v })}
                />
                <NumberInput
                  label="高度"
                  value={canvas.height}
                  onChange={(v) => onCanvasChange({ ...canvas, height: v })}
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => onCanvasChange({ width: 1080, height: 1920, scale: canvas.scale })}
                  className="flex-1 py-2 text-xs border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors"
                >
                  手机竖屏
                </button>
                <button
                  onClick={() => onCanvasChange({ width: 1920, height: 1080, scale: canvas.scale })}
                  className="flex-1 py-2 text-xs border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors"
                >
                  手机横屏
                </button>
                <button
                  onClick={() => onCanvasChange({ width: 1080, height: 1080, scale: canvas.scale })}
                  className="flex-1 py-2 text-xs border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors"
                >
                  正方形
                </button>
              </div>
            </Section>

            <Section
              title="操作"
              icon={Settings}
              sectionKey="actions"
              isExpanded={expandedSections.actions}
              onToggle={toggleSection}
            >
              <button
                onClick={onReset}
                className="w-full py-3 mb-3 border-2 border-stone-300 rounded-lg text-stone-700 hover:bg-stone-50 transition-colors flex items-center justify-center gap-2"
              >
                <RefreshCw size={16} />
                重置设计
              </button>
            </Section>

            <Section
              title="字体"
              icon={Type}
              sectionKey="font"
              isExpanded={expandedSections.font}
              onToggle={toggleSection}
            >
              <FontUploader onFontLoad={onFontLoad} currentFontName={currentFontName} />
            </Section>
          </div>
        )}
      </div>

      {/* 底部操作栏 */}
      <div className="p-4 border-t border-stone-200 bg-stone-50">
        <button
          onClick={onDownload}
          className="w-full py-3 bg-gradient-to-r from-stone-800 to-stone-900 text-white rounded-lg hover:from-stone-900 hover:to-black transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2 font-medium"
        >
          <Download size={18} />
          下载图片
        </button>
      </div>
    </div>
  );
}
