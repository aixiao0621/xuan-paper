'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { TextElement, BackgroundConfig, CanvasConfig } from '@/lib/types';

interface DesignCanvasProps {
  texts: TextElement[];
  background: BackgroundConfig;
  canvas: CanvasConfig;
  selectedTextId: string | null;
  onTextSelect: (id: string | null) => void;
  onTextDrag: (id: string, x: number, y: number) => void;
  fontLoaded: boolean;
  fontLoadVersion?: number;
  fontName?: string;
}

export default function DesignCanvas({
  texts,
  background,
  canvas,
  selectedTextId,
  onTextSelect,
  onTextDrag,
  fontLoaded,
  fontLoadVersion = 0,
  fontName = 'CustomFont',
}: DesignCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const noiseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDraggingRef = useRef(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const draggedTextIdRef = useRef<string | null>(null);
  const [noiseReady, setNoiseReady] = useState(false);

  // 创建噪点纹理缓存（仅在客户端）
  useEffect(() => {
    const noiseCanvas = document.createElement('canvas');
    noiseCanvas.width = canvas.width;
    noiseCanvas.height = canvas.height;
    const noiseCtx = noiseCanvas.getContext('2d');
    if (!noiseCtx) return;

    const imageData = noiseCtx.createImageData(canvas.width, canvas.height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const noise = Math.random() * background.noiseOpacity;
      data[i] = 128;     // R - 中性灰
      data[i + 1] = 128; // G
      data[i + 2] = 128; // B
      data[i + 3] = noise; // Alpha - 透明度
    }

    noiseCtx.putImageData(imageData, 0, 0);
    noiseCanvasRef.current = noiseCanvas;
    setNoiseReady(true);
  }, [canvas.width, canvas.height, background.noiseOpacity]);

  // 绘制背景渐变
  const drawBackground = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const { topColor, bottomColor, gradientDirection } = background;

    let gradient: CanvasGradient;

    if (gradientDirection === 'vertical') {
      gradient = ctx.createLinearGradient(0, 0, 0, height);
    } else if (gradientDirection === 'horizontal') {
      gradient = ctx.createLinearGradient(0, 0, width, 0);
    } else {
      gradient = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, Math.max(width, height) / 2);
    }

    gradient.addColorStop(0, topColor);
    gradient.addColorStop(1, bottomColor);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // 添加噪点纹理（叠加模式）
    if (noiseReady && noiseCanvasRef.current) {
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.drawImage(noiseCanvasRef.current, 0, 0);
      ctx.restore();
    }
  }, [background, noiseReady]);

  // 绘制文字
  const drawTexts = useCallback((ctx: CanvasRenderingContext2D) => {
    texts.forEach((text) => {
      ctx.save();
      ctx.translate(text.x, text.y);
      ctx.rotate((text.rotation * Math.PI) / 180);
      ctx.globalAlpha = text.opacity;

      ctx.font = `${text.fontSize}px ${fontName}, "Noto Serif SC", "Songti SC", serif`;
      ctx.fillStyle = text.color;
      ctx.textBaseline = 'top';

      if (text.vertical) {
        // 竖排文字：逐字绘制，每个字符单独一行
        const chars = text.content.split('');
        const charWidth = text.fontSize * 0.8; // 竖排时字符宽度约为字号的 80%
        const lineHeight = text.fontSize * 1.1;
        chars.forEach((char, index) => {
          ctx.fillText(char, 0, index * lineHeight);
        });
      } else {
        // 横排文字：正常绘制
        ctx.fillText(text.content, 0, 0);
      }

      // 然后绘制选中状态（在文字上方）
      if (text.id === selectedTextId) {
        const padding = 10;

        let bounds: { width: number; height: number };

        if (text.vertical) {
          // 竖排文字的边界框
          const chars = text.content.split('');
          const lineHeight = text.fontSize * 1.1;
          const totalHeight = chars.length * lineHeight;
          const charWidth = text.fontSize * 0.8;
          bounds = { width: charWidth, height: totalHeight };
        } else {
          // 横排文字的边界框
          const metrics = ctx.measureText(text.content);
          bounds = { width: metrics.width, height: text.fontSize };
        }

        const { width, height } = bounds;

        // 绘制选中边框 - 使用更淡的颜色，避免遮挡文字
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(-padding, -padding, width + padding * 2, height + padding * 2);
        ctx.setLineDash([]);

        // 绘制控制点 - 只在角落绘制，避免遮挡文字
        ctx.fillStyle = 'rgba(59, 130, 246, 0.8)';
        const corners = [
          { x: -padding, y: -padding },
          { x: width + padding, y: -padding },
          { x: -padding, y: height + padding },
          { x: width + padding, y: height + padding },
        ];
        corners.forEach(corner => {
          ctx.beginPath();
          ctx.arc(corner.x, corner.y, 5, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      ctx.restore();
    });
  }, [texts, selectedTextId, fontName]);

  // 主渲染函数
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvas;

    // 清空画布
    ctx.clearRect(0, 0, width, height);

    // 绘制背景
    drawBackground(ctx, width, height);

    // 绘制文字
    drawTexts(ctx);
  }, [drawBackground, drawTexts, fontLoadVersion]);

  useEffect(() => {
    render();
  }, [render]);

  // 处理鼠标按下事件
  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    // 从后往前检查文字（后绘制的在上层）
    for (let i = texts.length - 1; i >= 0; i--) {
      const text = texts[i];
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.font = `${text.fontSize}px ${fontName}, "Noto Serif SC", "Songti SC", serif`;

      let textLeft: number, textRight: number, textTop: number, textBottom: number;

      if (text.vertical) {
        // 竖排文字的边界框
        const chars = text.content.split('');
        const lineHeight = text.fontSize * 1.1;
        const totalHeight = chars.length * lineHeight;
        const charWidth = text.fontSize * 0.8;
        textLeft = text.x;
        textRight = text.x + charWidth;
        textTop = text.y;
        textBottom = text.y + totalHeight;
      } else {
        // 横排文字的边界框
        const metrics = ctx.measureText(text.content);
        textLeft = text.x;
        textRight = text.x + metrics.width;
        textTop = text.y;
        textBottom = text.y + text.fontSize;
      }

      if (x >= textLeft && x <= textRight && y >= textTop && y <= textBottom) {
        onTextSelect(text.id);
        isDraggingRef.current = true;
        draggedTextIdRef.current = text.id;
        dragOffsetRef.current = { x: x - text.x, y: y - text.y };
        return;
      }
    }

    // 点击空白区域取消选择
    onTextSelect(null);
  }, [texts, onTextSelect, fontName]);

  // 处理鼠标移动事件
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current || !draggedTextIdRef.current) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (e.clientX - rect.left) * scaleX - dragOffsetRef.current.x;
    const y = (e.clientY - rect.top) * scaleY - dragOffsetRef.current.y;

    onTextDrag(draggedTextIdRef.current, x, y);
  }, [onTextDrag]);

  // 处理鼠标释放事件
  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false;
    draggedTextIdRef.current = null;
  }, []);

  // 处理触摸事件
  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (touch.clientX - rect.left) * scaleX;
    const y = (touch.clientY - rect.top) * scaleY;

    for (let i = texts.length - 1; i >= 0; i--) {
      const text = texts[i];
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.font = `${text.fontSize}px ${fontName}, "Noto Serif SC", "Songti SC", serif`;

      let textLeft: number, textRight: number, textTop: number, textBottom: number;

      if (text.vertical) {
        // 竖排文字的边界框
        const chars = text.content.split('');
        const lineHeight = text.fontSize * 1.1;
        const totalHeight = chars.length * lineHeight;
        const charWidth = text.fontSize * 0.8;
        textLeft = text.x;
        textRight = text.x + charWidth;
        textTop = text.y;
        textBottom = text.y + totalHeight;
      } else {
        // 横排文字的边界框
        const metrics = ctx.measureText(text.content);
        textLeft = text.x;
        textRight = text.x + metrics.width;
        textTop = text.y;
        textBottom = text.y + text.fontSize;
      }

      if (x >= textLeft && x <= textRight && y >= textTop && y <= textBottom) {
        onTextSelect(text.id);
        isDraggingRef.current = true;
        draggedTextIdRef.current = text.id;
        dragOffsetRef.current = { x: x - text.x, y: y - text.y };
        e.preventDefault();
        return;
      }
    }

    onTextSelect(null);
  }, [texts, onTextSelect, fontName]);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current || !draggedTextIdRef.current) return;

    const touch = e.touches[0];
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (touch.clientX - rect.left) * scaleX - dragOffsetRef.current.x;
    const y = (touch.clientY - rect.top) * scaleY - dragOffsetRef.current.y;

    onTextDrag(draggedTextIdRef.current, x, y);
    e.preventDefault();
  }, [onTextDrag]);

  const handleTouchEnd = useCallback(() => {
    isDraggingRef.current = false;
    draggedTextIdRef.current = null;
  }, []);

  return (
    <div
      ref={containerRef}
      className="flex items-center justify-center p-8 bg-gradient-to-br from-stone-100 to-stone-200 rounded-2xl shadow-inner"
      style={{ minHeight: '500px' }}
    >
      <div className="relative shadow-2xl rounded-lg overflow-hidden" style={{ maxWidth: '100%', maxHeight: 'calc(100vh - 200px)' }}>
        <canvas
          ref={canvasRef}
          width={canvas.width}
          height={canvas.height}
          className="cursor-move"
          style={{
            width: 'auto',
            height: 'auto',
            maxWidth: '100%',
            maxHeight: 'calc(100vh - 250px)',
            objectFit: 'contain',
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        />
      </div>
    </div>
  );
}
