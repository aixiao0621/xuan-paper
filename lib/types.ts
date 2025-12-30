export interface TextElement {
  id: string;
  content: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  opacity: number;
  rotation: number;
  vertical?: boolean; // 是否竖排文字
}

export interface BackgroundConfig {
  topColor: string;
  bottomColor: string;
  noiseOpacity: number;
  gradientDirection: 'vertical' | 'horizontal' | 'radial';
}

export interface CanvasConfig {
  width: number;
  height: number;
  scale: number;
}

export interface DesignState {
  texts: TextElement[];
  background: BackgroundConfig;
  canvas: CanvasConfig;
  selectedTextId: string | null;
}

export const DEFAULT_CONFIG: DesignState = {
  texts: [
    {
      id: '1',
      content: '',
      x: 80,
      y: 700,
      fontSize: 100,
      color: '#231E1E',
      opacity: 1,
      rotation: 0,
      vertical: false,
    },
    {
      id: '2',
      content: '你是我的「耶穌」',
      x: 70,
      y: 1020,
      fontSize: 100,
      color: '#231E1E',
      opacity: 1,
      rotation: 0,
      vertical: false,
    },
  ],
  background: {
    topColor: '#F8F8F6',
    bottomColor: '#EBE4E1',
    noiseOpacity: 10,
    gradientDirection: 'vertical',
  },
  canvas: {
    width: 1079,
    height: 1755,
    scale: 0.4,
  },
  selectedTextId: null,
};
