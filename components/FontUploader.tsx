'use client';

import { useState, useCallback, useRef } from 'react';
import { Upload } from 'lucide-react';

interface FontUploaderProps {
  onFontLoad: (fontName: string, displayName: string) => void;
  currentFontName?: string;
}

export default function FontUploader({ onFontLoad, currentFontName }: FontUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 检查文件类型
    if (!file.name.toLowerCase().endsWith('.ttf') && !file.name.toLowerCase().endsWith('.otf')) {
      alert('请选择 TTF 或 OTF 格式的字体文件');
      return;
    }

    setIsUploading(true);

    try {
      // 使用 FileReader 读取文件为 ArrayBuffer
      const reader = new FileReader();
      reader.onload = async (event) => {
        const arrayBuffer = event.target?.result as ArrayBuffer;
        if (!arrayBuffer) return;

        // 提取字体显示名称（文件名去掉扩展名）
        const displayName = file.name.replace(/\.(ttf|otf)$/i, '');

        // 创建唯一的内部字体名称
        const fontName = 'CustomFont_' + Date.now();

        // 创建 FontFace
        const fontFace = new FontFace(fontName, arrayBuffer);

        // 加载字体
        await fontFace.load();

        // 添加到 document
        document.fonts.add(fontFace);

        // 等待字体准备好
        await document.fonts.ready;

        // 通知父组件：传递内部名称和显示名称
        onFontLoad(fontName, displayName);

        setIsUploading(false);
      };

      reader.onerror = () => {
        alert('字体文件读取失败');
        setIsUploading(false);
      };

      reader.readAsArrayBuffer(file);
    } catch (error) {
      console.error('字体加载失败:', error);
      alert('字体加载失败，请确保文件格式正确');
      setIsUploading(false);
    }
  }, [onFontLoad]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleResetFont = useCallback(() => {
    // 重新加载默认字体
    const loadDefaultFont = async () => {
      try {
        const font = new FontFace('CustomFont', 'url(/font.ttf)');
        const loadedFont = await font.load();
        document.fonts.add(loadedFont);
        await document.fonts.ready;
        onFontLoad('CustomFont', '汇文明朝体');
      } catch (error) {
        console.error('默认字体加载失败:', error);
      }
    };
    loadDefaultFont();
  }, [onFontLoad]);

  return (
    <div className="mb-4">
      <label className="text-xs text-stone-600 block mb-2">自定义字体</label>
      <div className="flex items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".ttf,.otf"
          onChange={handleFileSelect}
          className="hidden"
        />
        <button
          onClick={handleUploadClick}
          disabled={isUploading}
          className="flex-1 py-2 px-3 text-xs border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Upload size={14} />
          {isUploading ? '加载中...' : '上传字体文件'}
        </button>
        {currentFontName && currentFontName !== 'CustomFont' && (
          <button
            onClick={handleResetFont}
            className="py-2 px-3 text-xs border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors"
            title="重置为默认字体"
          >
            重置
          </button>
        )}
      </div>
      <p className="text-xs text-stone-400 mt-2">
        支持 .ttf 和 .otf 格式，文件完全在本地处理
      </p>
    </div>
  );
}
