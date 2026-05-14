import React, { useEffect, useState } from 'react';
import { AppProvider, useAppContext } from './AppContext';
import { CameraView } from './components/CameraView';
import { TopBar } from './components/TopBar';
import { FilterStrip } from './components/FilterStrip';
import { SettingsPanel } from './components/SettingsPanel';
import { GalleryPanel } from './components/GalleryPanel';
import { useDeviceDetection } from './useDeviceDetection';
import { AnimatePresence, motion } from 'motion/react';

function AppContent() {
  const { showBanner, type, resolution, optimizedMode, icon } = useDeviceDetection();
  const { showLibrary, showSettings } = useAppContext();
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="fixed inset-0 bg-[#0A0A0A] text-white selection:bg-purple-500/30 flex flex-col overflow-hidden font-sans">
      {/* Neon Hover Background Effect */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-40 transition-opacity duration-300"
        style={{
          background: `radial-gradient(600px circle at ${mousePos.x}px ${mousePos.y}px, rgba(138,43,226,0.15), rgba(0,255,255,0.05) 40%, transparent 80%)`
        }}
      />

      <AnimatePresence>
        {showBanner && (
          <motion.div 
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className="absolute top-20 left-1/2 -translate-x-1/2 z-50 w-max max-w-[400px] bg-white/10 backdrop-blur-xl border border-white/20 rounded-full px-4 py-2 flex items-center justify-between text-xs shadow-2xl"
          >
            <div className="flex items-center gap-2">
              <span className="text-emerald-400 animate-pulse">●</span>
              <span>{icon} {type} detected • {resolution}</span>
            </div>
            <div className="text-white/40 ml-4">{optimizedMode}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <TopBar />
      <CameraView />
      
      <AnimatePresence>
        {showLibrary && <GalleryPanel key="gallery" />}
      </AnimatePresence>
      <AnimatePresence>
        {showSettings && <SettingsPanel key="settings" />}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

