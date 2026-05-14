import React from 'react';
import { useAppContext } from '../AppContext';
import { X, Trash2, ShieldAlert } from 'lucide-react';
import { motion } from 'motion/react';

export const SettingsPanel: React.FC = () => {
  const { updateState, sensitivity, captureDelay, updateState: update, photos } = useAppContext();

  return (
    <motion.div 
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed inset-y-0 right-0 w-full max-w-sm z-50 bg-[#0A0A0A]/80 backdrop-blur-3xl border-l border-white/10 shadow-2xl flex flex-col"
    >
      <div className="p-6 border-b border-white/10 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-white">Settings</h2>
        <button 
          onClick={() => updateState({ showSettings: false })}
          className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        {/* Sensitivity */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-white/80 flex justify-between">
            Gesture Sensitivity
            <span className="text-white/50">{Math.round(sensitivity * 100)}%</span>
          </label>
          <input 
            type="range"
            min="0.4"
            max="0.95"
            step="0.05"
            value={sensitivity}
            onChange={(e) => update({ sensitivity: parseFloat(e.target.value) })}
            className="w-full accent-purple-500"
          />
          <div className="flex justify-between text-xs text-white/40">
            <span>More False Positives</span>
            <span>Needs Perfect Gesture</span>
          </div>
        </div>

        {/* Capture Delay */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-white/80">Capture Delay</label>
          <div className="flex bg-black rounded-lg p-1 border border-white/10">
            {[0, 1, 3].map(val => (
              <button
                key={val}
                onClick={() => update({ captureDelay: val })}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                  captureDelay === val ? 'bg-white/20 text-white' : 'text-white/50 hover:text-white'
                }`}
              >
                {val === 0 ? 'Instant' : `${val}s`}
              </button>
            ))}
          </div>
        </div>

        {/* Dangerous Actions */}
        <div className="pt-8 border-t border-white/10 space-y-4">
          <button 
            onClick={() => {
              if (confirm('Delete all saved photos? This cannot be undone.')) {
                update({ photos: [] });
              }
            }}
            disabled={photos.length === 0}
            className="w-full py-3 rounded-lg bg-red-500/10 text-red-500 font-medium flex items-center justify-center gap-2 hover:bg-red-500/20 disabled:opacity-50"
          >
            <Trash2 size={18} />
            Empty Photo Library
          </button>
        </div>
      </div>
    </motion.div>
  );
};
