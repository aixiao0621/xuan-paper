'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import DesignCanvas from '@/components/DesignCanvas';
import ControlPanel from '@/components/ControlPanel';
import { DesignState, DEFAULT_CONFIG } from '@/lib/types';

export default function Home() {
  const [designState, setDesignState] = useState<DesignState>(DEFAULT_CONFIG);
  const [fontLoaded, setFontLoaded] = useState(false);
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
      ctx.font = `${text.fontSize}px CustomFont, "Noto Serif SC", "Songti SC", serif`;
      ctx.fillStyle = text.color;
      ctx.textBaseline = 'top';
      ctx.fillText(text.content, 0, 0);
      ctx.restore();
    });

    // 下载
    const link = document.createElement('a');
    link.download = `宣纸卡片_${Date.now()}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  }, [designState]);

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
            <div className="text-xs text-stone-400">
              {fontLoaded ? '✓ 字体已加载' : '⟳ 加载字体中...'}
            </div>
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
            />
          </div>
        </div>
      </main>

      {/* 底部提示 */}
      <footer className="mt-8 py-6 text-center text-stone-400 text-sm">
        <p>提示：点击文字可选中，拖拽可移动位置</p>
      </footer>
    </div>
  );
}
