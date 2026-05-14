export interface Filter {
  id: string;
  name: string;
  css: string;
  hasNoise?: boolean;
}

export const FILTERS: Filter[] = [
  { id: 'normal', name: 'Normal', css: 'none' },
  { id: 'vivid', name: 'Vivid', css: 'saturate(1.8) contrast(1.1)' },
  { id: 'chrome', name: 'Chrome', css: 'contrast(1.4) brightness(1.1) saturate(1.3)' },
  { id: 'fade', name: 'Fade', css: 'brightness(1.15) saturate(0.8) contrast(0.9)' },
  { id: 'noir', name: 'Noir', css: 'grayscale(1) contrast(1.3) brightness(0.95)' },
  { id: 'warm-sunset', name: 'Warm Sunset', css: 'sepia(0.4) saturate(1.6) hue-rotate(-15deg)' },
  { id: 'cool-blue', name: 'Cool Blue', css: 'hue-rotate(30deg) saturate(1.4) brightness(1.05)' },
  { id: 'golden-hour', name: 'Golden Hour', css: 'sepia(0.5) brightness(1.1) saturate(1.5)' },
  { id: 'dreamy-soft', name: 'Dreamy Soft', css: 'brightness(1.2) saturate(0.7) blur(0.5px) contrast(0.9)' },
  { id: 'cyberpunk', name: 'Cyberpunk', css: 'hue-rotate(200deg) saturate(2) contrast(1.3)' },
  { id: 'forest', name: 'Forest', css: 'hue-rotate(-30deg) saturate(1.5) brightness(0.95)' },
  { id: 'rose-tint', name: 'Rose Tint', css: 'hue-rotate(-40deg) saturate(1.4) brightness(1.05)' },
  { id: 'matte-earth', name: 'Matte Earth', css: 'sepia(0.3) contrast(0.85) saturate(0.9)' },
  { id: 'film-grain', name: 'Film Grain', css: 'contrast(1.1) brightness(0.98) saturate(1.1)', hasNoise: true },
  { id: 'vintage-kodak', name: 'Vintage Kodak', css: 'sepia(0.6) contrast(1.2) saturate(0.9) brightness(1.05)' },
  { id: 'neon-glow', name: 'Neon Glow', css: 'saturate(2.5) contrast(1.4) brightness(1.1)' },
  { id: 'pastel-pop', name: 'Pastel Pop', css: 'saturate(1.3) brightness(1.2) contrast(0.85)' },
  { id: 'dark-moody', name: 'Dark Moody', css: 'brightness(0.75) contrast(1.35) saturate(1.1)' },
  { id: 'summer-glow', name: 'Summer Glow', css: 'saturate(1.6) brightness(1.15) hue-rotate(10deg)' },
  { id: 'midnight', name: 'Midnight', css: 'hue-rotate(210deg) saturate(1.2) brightness(0.7) contrast(1.3)' },
];
