'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import DesignCanvas from '@/components/DesignCanvas';
import ControlPanel from '@/components/ControlPanel';
import { DesignState, DEFAULT_CONFIG } from '@/lib/types';

export default function Home() {
  const [designState, setDesignState] = useState<DesignState>(DEFAULT_CONFIG);
  const [fontLoaded, setFontLoaded] = useState(false);
  const [currentFontName, setCurrentFontName] = useState('CustomFont');
  const [fontDisplayName, setFontDisplayName] = useState('汇文明朝体');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 加载字体
  const [fontLoadVersion, setFontLoadVersion] = useState(0);

  useEffect(() => {
    const loadFont = async () => {
      try {
        const font = new FontFace('CustomFont', 'url(/font.ttf)');
        const loadedFont = await font.load();
        document.fonts.add(loadedFont);

        // 等待字体真正准备好被 Canvas 使用
        await document.fonts.ready;

        // 额外延迟确保浏览器完成字体布局
        setTimeout(() => {
          setFontLoaded(true);
          setFontLoadVersion(v => v + 1);
        }, 100);
      } catch {
        // 如果加载失败，使用系统字体
        setFontLoaded(true);
        setFontLoadVersion(v => v + 1);
      }
    };

    loadFont();
  }, []);

  // 处理自定义字体加载
  const handleFontLoad = useCallback((fontName: string, displayName: string) => {
    setCurrentFontName(fontName);
    setFontDisplayName(displayName);
    // 触发 Canvas 重新渲染
    setFontLoadVersion(v => v + 1);
  }, []);

  // 更新文字
  const handleTextsChange = useCallback((texts: typeof designState.texts) => {
    setDesignState((prev) => ({ ...prev, texts }));
  }, []);

  // 更新背景
  const handleBackgroundChange = useCallback((background: typeof designState.background) => {
    setDesignState((prev) => ({ ...prev, background }));
  }, []);

  // 更新画布
  const handleCanvasChange = useCallback((canvas: typeof designState.canvas) => {
    setDesignState((prev) => ({ ...prev, canvas }));
  }, []);

  // 选择文字
  const handleTextSelect = useCallback((id: string | null) => {
    setDesignState((prev) => ({ ...prev, selectedTextId: id }));
  }, []);

  // 拖拽文字
  const handleTextDrag = useCallback((id: string, x: number, y: number) => {
    setDesignState((prev) => ({
      ...prev,
      texts: prev.texts.map((t) => (t.id === id ? { ...t, x, y } : t)),
    }));
  }, []);

  // 下载图片
  const handleDownload = useCallback(() => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;

    // 创建高分辨率画布用于导出
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = designState.canvas.width;
    exportCanvas.height = designState.canvas.height;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    const { topColor, bottomColor, gradientDirection, noiseOpacity } = designState.background;

    // 绘制背景渐变
    let gradient: CanvasGradient;
    if (gradientDirection === 'vertical') {
      gradient = ctx.createLinearGradient(0, 0, 0, exportCanvas.height);
    } else if (gradientDirection === 'horizontal') {
      gradient = ctx.createLinearGradient(0, 0, exportCanvas.width, 0);
    } else {
      gradient = ctx.createRadialGradient(
        exportCanvas.width / 2,
        exportCanvas.height / 2,
        0,
        exportCanvas.width / 2,
        exportCanvas.height / 2,
        Math.max(exportCanvas.width, exportCanvas.height) / 2
      );
    }

    gradient.addColorStop(0, topColor);
    gradient.addColorStop(1, bottomColor);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // 创建噪点纹理并叠加
    const noiseCanvas = document.createElement('canvas');
    noiseCanvas.width = exportCanvas.width;
    noiseCanvas.height = exportCanvas.height;
    const noiseCtx = noiseCanvas.getContext('2d');
    if (noiseCtx) {
      const imageData = noiseCtx.createImageData(exportCanvas.width, exportCanvas.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const noise = Math.random() * noiseOpacity;
        data[i] = 128;     // R - 中性灰
        data[i + 1] = 128; // G
        data[i + 2] = 128; // B
        data[i + 3] = noise; // Alpha - 透明度
      }
      noiseCtx.putImageData(imageData, 0, 0);
      // 叠加噪点
      ctx.drawImage(noiseCanvas, 0, 0);
    }

    // 绘制文字
    designState.texts.forEach((text) => {
      ctx.save();
      ctx.translate(text.x, text.y);
      ctx.rotate((text.rotation * Math.PI) / 180);
      ctx.globalAlpha = text.opacity;
      ctx.font = `${text.fontSize}px ${currentFontName}, "Noto Serif SC", "Songti SC", serif`;
      ctx.fillStyle = text.color;
      ctx.textBaseline = 'top';

      if (text.vertical) {
        // 竖排文字：逐字绘制
        const chars = text.content.split('');
        const lineHeight = text.fontSize * 1.1;
        chars.forEach((char, index) => {
          ctx.fillText(char, 0, index * lineHeight);
        });
      } else {
        // 横排文字
        ctx.fillText(text.content, 0, 0);
      }

      ctx.restore();
    });

    // 下载
    const link = document.createElement('a');
    link.download = `宣纸卡片_${Date.now()}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  }, [designState, currentFontName]);

  // 重置
  const handleReset = useCallback(() => {
    setDesignState(DEFAULT_CONFIG);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-100 via-stone-50 to-amber-50">
      {/* 顶部导航 */}
      <header className="bg-white/80 backdrop-blur-md border-b border-stone-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-stone-800 to-stone-900 rounded-xl flex items-center justify-center">
              <span className="text-white text-lg font-serif">纸</span>
            </div>
            <div>
              <h1 className="text-lg font-medium text-stone-800">宣纸文字卡片设计器</h1>
              <p className="text-xs text-stone-500">中式美学设计工具</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs text-stone-400">{fontDisplayName}</span>
            <a
              href="https://github.com/aixiao0621"
              target="_blank"
              rel="noopener noreferrer"
              className="text-stone-400 hover:text-stone-600 transition-colors"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 16 16">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0016 8c0-4.42-3.58-8-8-8z"/>
              </svg>
            </a>
          </div>
        </div>
      </header>

      {/* 主内容区 */}
      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 左侧控制面板 */}
          <div className="lg:col-span-4 xl:col-span-3">
            <ControlPanel
              texts={designState.texts}
              background={designState.background}
              canvas={designState.canvas}
              selectedTextId={designState.selectedTextId}
              onTextsChange={handleTextsChange}
              onBackgroundChange={handleBackgroundChange}
              onCanvasChange={handleCanvasChange}
              onDownload={handleDownload}
              onReset={handleReset}
              onFontLoad={(fontName) => handleFontLoad(fontName, fontDisplayName)}
              currentFontName={currentFontName}
            />
          </div>

          {/* 右侧预览区域 */}
          <div className="lg:col-span-8 xl:col-span-9">
            <DesignCanvas
              texts={designState.texts}
              background={designState.background}
              canvas={designState.canvas}
              selectedTextId={designState.selectedTextId}
              onTextSelect={handleTextSelect}
              onTextDrag={handleTextDrag}
              fontLoaded={fontLoaded}
              fontLoadVersion={fontLoadVersion}
              fontName={currentFontName}
            />
          </div>
        </div>
      </main>

      {/* 底部提示 */}
      <footer className="mt-8 py-6 text-center">
        <p className="text-stone-400 text-sm">提示：点击文字可选中，拖拽可移动位置</p>
      </footer>
    </div>
  );
}
