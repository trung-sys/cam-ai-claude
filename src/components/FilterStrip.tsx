import React from 'react';
import { useAppContext } from '../AppContext';
import { FILTERS } from '../filters';

export const FilterStrip: React.FC = () => {
  const { filterMode, activeFilter, updateState } = useAppContext();

  if (!filterMode) return null;

  return (
    <div className="h-24 flex items-center gap-4 px-6 overflow-x-auto border-b border-white/5 pointer-events-auto hide-scrollbar">
      <div className="flex items-center gap-4 mx-auto">
        {FILTERS.map(filter => {
          const isActive = activeFilter.id === filter.id;
          return (
            <button
              key={filter.id}
              onClick={() => updateState({ activeFilter: filter })}
              className={`flex flex-col items-center gap-1 shrink-0 ${isActive ? 'border-2 border-violet-500 p-1 rounded-2xl' : 'opacity-50 scale-90 hover:opacity-100 hover:scale-95 transition-all'}`}
            >
              <div 
                className={`w-14 h-14 rounded-xl overflow-hidden border border-white/10 ${isActive ? 'bg-indigo-500/60' : 'bg-white/5'}`}
                style={{ filter: filter.css }}
              >
                <img 
                  src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=200&auto=format&fit=crop" 
                  alt={filter.name}
                  className="w-full h-full object-cover mix-blend-overlay opacity-50"
                />
              </div>
              <span className={`text-[10px] uppercase font-bold tracking-tight ${isActive ? 'text-violet-300' : 'text-white'}`}>
                {filter.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
