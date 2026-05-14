import React from 'react';
import { useAppContext } from '../AppContext';
import { X, Download, Trash2, Camera } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const GalleryPanel: React.FC = () => {
  const { updateState, photos, deletePhoto } = useAppContext();

  return (
    <motion.div 
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed inset-0 z-50 bg-[#0A0A0A] overflow-y-auto"
    >
      <div className="sticky top-0 z-10 bg-black/80 backdrop-blur-xl border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-white tracking-tight">Recents</h2>
        <button 
          onClick={() => updateState({ showLibrary: false })}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors"
        >
          <X size={20} className="text-white" />
        </button>
      </div>

      <div className="p-6">
        {photos.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[60vh] opacity-50">
            <Camera size={64} className="mb-4" />
            <p className="text-lg font-medium">Strike a pose to take your first photo</p>
          </div>
        ) : (
          <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
            {photos.map(photo => (
              <div key={photo.id} className="relative group rounded-xl overflow-hidden break-inside-avoid bg-[#1A1A1A] border border-white/5">
                <img 
                  src={photo.dataUrl} 
                  alt="Captured gesture" 
                  className="w-full h-auto"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold bg-purple-500/20 text-purple-300 px-2 py-1 rounded-md border border-purple-500/30">
                        {photo.filterName}
                      </span>
                      <p className="text-white/60 text-[10px] mt-2">
                        {new Date(photo.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <a 
                        href={photo.dataUrl} 
                        download={`gesturecam-${photo.id}.jpg`}
                        className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/40"
                      >
                        <Download size={14} />
                      </a>
                      <button 
                        onClick={() => deletePhoto(photo.id)}
                        className="w-8 h-8 rounded-full bg-red-500/80 backdrop-blur-md flex items-center justify-center text-white hover:bg-red-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};
