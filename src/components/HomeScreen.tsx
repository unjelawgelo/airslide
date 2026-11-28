import React, { useState, useEffect } from 'react';
import { PhotoPicker } from './PhotoPicker';
import { PhotoItem } from '../photos/PhotoRepository';
import { PhotoStorage } from '../photos/PhotoStorage';
import { generateSamplePhotos } from '../utils/imageUtils';

export interface HomeScreenProps {
  onPhotosLoaded: (photos: PhotoItem[], debug: boolean) => void;
  defaultDebugMode?: boolean;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onPhotosLoaded,
  defaultDebugMode = false,
}) => {
  const [debugMode, setDebugMode] = useState<boolean>(defaultDebugMode);
  const [loadingSamples, setLoadingSamples] = useState<boolean>(false);
  const [savedPhotos, setSavedPhotos] = useState<PhotoItem[]>([]);
  const [isLoadingSaved, setIsLoadingSaved] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    PhotoStorage.loadSavedPhotos()
      .then((photos) => { if (!cancelled) setSavedPhotos(photos); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setIsLoadingSaved(false); });
    return () => { cancelled = true; };
  }, []);

  const handlePhotosSelected = (photos: PhotoItem[]) => {
    if (photos.length > 0) {
      setSavedPhotos(photos);
      onPhotosLoaded(photos, debugMode);
    }
  };

  const handleResumeSaved = () => {
    if (savedPhotos.length > 0) onPhotosLoaded(savedPhotos, debugMode);
  };

  const handleClearSaved = async () => {
    await PhotoStorage.clear();
    setSavedPhotos([]);
  };

  const handleLoadSamples = () => {
    setLoadingSamples(true);
    setTimeout(() => {
      onPhotosLoaded(generateSamplePhotos(), debugMode);
      setLoadingSamples(false);
    }, 80);
  };

  return (
    <div className="home-container">

      {/* Title */}
      <div style={{ textAlign: 'center' }}>
        <h1 className="home-title">AirSlide</h1>
        <p className="home-subtitle">
          Gesture-controlled photo viewer. No touch required.
        </p>
      </div>

      {/* Gesture reference */}
      <div className="gesture-legend">
        <div className="gesture-legend-row">
          <span className="label">Wave hand right</span>
          <span className="action">Next photo</span>
        </div>
        <div className="gesture-legend-row">
          <span className="label">Wave hand left</span>
          <span className="action">Previous photo</span>
        </div>
        <div className="gesture-legend-row">
          <span className="label">Pinch (thumb + index)</span>
          <span className="action">Zoom in</span>
        </div>
        <div className="gesture-legend-row">
          <span className="label">Open hand</span>
          <span className="action">Zoom out</span>
        </div>
      </div>

      <div className="divider" />

      {/* Actions */}
      <div className="actions">

        {/* Resume saved photos */}
        {!isLoadingSaved && savedPhotos.length > 0 && (
          <button className="btn btn-white" onClick={handleResumeSaved}>
            Continue ({savedPhotos.length} photos)
          </button>
        )}

        {/* Upload / replace photos */}
        <PhotoPicker
          onPhotosSelected={handlePhotosSelected}
          className={`btn ${savedPhotos.length > 0 ? 'btn-outline' : 'btn-white'}`}
        >
          {savedPhotos.length > 0 ? 'Upload new photos' : 'Select photos'}
        </PhotoPicker>

        {/* Demo */}
        <button
          className="btn btn-outline"
          onClick={handleLoadSamples}
          disabled={loadingSamples}
        >
          {loadingSamples ? 'Loading...' : 'Try demo photos'}
        </button>

        {/* Clear saved */}
        {savedPhotos.length > 0 && (
          <button className="btn btn-ghost" onClick={handleClearSaved}>
            Clear saved photos
          </button>
        )}

      </div>

      {/* Footer */}
      <div className="home-footer">
        <span>Offline · v1.0</span>
        <label className="debug-toggle">
          <input
            type="checkbox"
            checked={debugMode}
            onChange={(e) => setDebugMode(e.target.checked)}
          />
          Debug
        </label>
      </div>

    </div>
  );
};
