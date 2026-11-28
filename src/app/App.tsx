import React, { useState, useMemo } from 'react';
import { HomeScreen } from '../components/HomeScreen';
import { PhotoViewer } from '../components/PhotoViewer';
import { PhotoRepository, PhotoItem } from '../photos/PhotoRepository';
import { PhotoController } from '../photos/PhotoController';
import '../styles/global.css';

export const App: React.FC = () => {
  const [view, setView] = useState<'HOME' | 'VIEWER'>('HOME');
  const [debugMode, setDebugMode] = useState<boolean>(false);
  const [zoomEnabled, setZoomEnabled] = useState<boolean>(true);

  const repository = useMemo(() => new PhotoRepository(), []);
  const controller = useMemo(() => new PhotoController(repository), [repository]);

  const handlePhotosLoaded = (photos: PhotoItem[], debug: boolean, zoom: boolean) => {
    repository.setPhotos(photos);
    controller.setIndex(0);
    setDebugMode(debug);
    setZoomEnabled(zoom);
    setView('VIEWER');
  };

  const handleExitViewer = () => {
    setView('HOME');
  };

  return (
    <div className="airslide-app">
      {view === 'HOME' ? (
        <HomeScreen
          onPhotosLoaded={handlePhotosLoaded}
          defaultDebugMode={debugMode}
          defaultZoomEnabled={zoomEnabled}
        />
      ) : (
        <PhotoViewer
          controller={controller}
          onExit={handleExitViewer}
          debugMode={debugMode}
          zoomEnabled={zoomEnabled}
        />
      )}
    </div>
  );
};

export default App;
