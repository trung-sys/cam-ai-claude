import React from 'react';
import { useAppContext } from '../AppContext';
import { Settings, Sparkles, Focus, Filter } from 'lucide-react';

export const TopBar: React.FC = () => {
  const { faceMode, filterMode, updateState } = useAppContext();

  return (
    <nav className="h-16 px-6 flex items-center justify-between bg-black/40 backdrop-blur-md border-b border-white/5 z-40">
      <div className="flex items-center gap-2">
        <span className="text-xl font-semibold tracking-tight">GestureCam <span className="text-violet-400 font-normal">✦</span></span>
      </div>

      <div className="flex items-center gap-3">
        <button 
          onClick={() => updateState({ faceMode: !faceMode })}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-colors ${
            faceMode 
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' 
              : 'bg-white/5 border border-white/10 text-white hover:bg-white/10'
          }`}
        >
          <Focus className="w-4 h-4" />
          FACE MODE
        </button>
        <button 
           onClick={() => updateState({ filterMode: !filterMode })}
           className={`p-2.5 rounded-full transition-colors border ${
             filterMode 
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
              : 'bg-white/5 border-white/10 text-white hover:bg-white/10'
           }`}
        >
          <Filter className="w-5 h-5" />
        </button>
        <button 
          onClick={() => updateState({ showSettings: true })}
          className="p-2.5 bg-white/5 border border-white/10 rounded-full hover:bg-white/10 transition-colors"
        >
          <Settings className="w-5 h-5 text-white" />
        </button>
      </div>
    </nav>
  );
};
