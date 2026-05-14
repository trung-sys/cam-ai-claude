import React, { createContext, useContext, useState, useEffect } from 'react';
import { Filter, FILTERS } from './filters';

interface Photo {
  id: string;
  timestamp: number;
  filterName: string;
  dataUrl: string;
}

interface AppState {
  sensitivity: number;
  captureDelay: number;
  faceMode: boolean;
  filterMode: boolean;
  activeFilter: Filter;
  photos: Photo[];
  cameraDeviceId: string | null;
  resolution: string;
  showLibrary: boolean;
  showSettings: boolean;
  addPhoto: (photo: Photo) => void;
  deletePhoto: (id: string) => void;
  updateState: (updates: Partial<AppState>) => void;
}

const AppContext = createContext<AppState | null>(null);

export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("Missing AppContext");
  return ctx;
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<Omit<AppState, 'addPhoto' | 'deletePhoto' | 'updateState'>>({
    sensitivity: 0.75,
    captureDelay: 3,
    faceMode: true,
    filterMode: false,
    activeFilter: FILTERS[0],
    photos: JSON.parse(localStorage.getItem('gesturecam_photos') || '[]'),
    cameraDeviceId: null,
    resolution: '1080p',
    showLibrary: false,
    showSettings: false,
  });

  useEffect(() => {
    localStorage.setItem('gesturecam_photos', JSON.stringify(state.photos));
  }, [state.photos]);

  const addPhoto = (photo: Photo) => {
    setState(prev => {
      const newPhotos = [photo, ...prev.photos].slice(0, 50); // Keep max 50
      return { ...prev, photos: newPhotos };
    });
  };

  const deletePhoto = (id: string) => {
    setState(prev => ({
      ...prev,
      photos: prev.photos.filter(p => p.id !== id)
    }));
  };

  const updateState = (updates: Partial<AppState>) => {
    setState(prev => ({ ...prev, ...updates }));
  };

  return (
    <AppContext.Provider value={{ ...state, addPhoto, deletePhoto, updateState }}>
      {children}
    </AppContext.Provider>
  );
};
