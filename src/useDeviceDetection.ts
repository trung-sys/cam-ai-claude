import { useState, useEffect } from 'react';

export function useDeviceDetection() {
  const [deviceInfo, setDeviceInfo] = useState({
    type: 'Unknown',
    resolution: '',
    optimizedMode: '',
    showBanner: false,
    icon: '💻'
  });

  useEffect(() => {
    let type = 'Desktop';
    let icon = '💻';
    const ua = navigator.userAgent;
    
    if (/iPad|Macintosh/.test(ua) && 'ontouchend' in document) {
      type = 'iPad';
      icon = '📱';
    } else if (/iPhone/.test(ua)) {
      type = 'iPhone';
      icon = '📱';
    } else if (/Android/.test(ua)) {
      type = /Mobile/.test(ua) ? 'Android Phone' : 'Android Tablet';
      icon = type.includes('Tablet') ? '📟' : '📱';
    } else if (/Macintosh/.test(ua)) {
      type = 'Mac';
      icon = '💻';
    } else if (/Windows/.test(ua)) {
      type = 'Windows PC';
      icon = '💻';
    } else if (/Linux/.test(ua)) {
      type = 'Linux';
      icon = '💻';
    }

    const { width, height } = window.screen;
    const isMobile = window.innerWidth < 768;

    setDeviceInfo({
      type,
      resolution: `${width}x${height} display`,
      optimizedMode: isMobile ? 'Mobile-optimized mode active' : 'Desktop mode active',
      showBanner: true,
      icon
    });

    const timer = setTimeout(() => {
      setDeviceInfo(prev => ({ ...prev, showBanner: false }));
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  return deviceInfo;
}
