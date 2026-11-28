import React, { useEffect, useState, useCallback, useRef } from 'react';
import { PhotoController } from '../photos/PhotoController';
import { PhotoItem } from '../photos/PhotoRepository';
import { useCamera } from '../hooks/useCamera';
import { useAirGesture } from '../hooks/useAirGesture';
import { DebugPanel } from './DebugPanel';
import { ZoomEvent } from '../gesture/GestureTypes';
import { StatusBar } from '@capacitor/status-bar';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import '../styles/viewer.css';

export interface PhotoViewerProps {
  controller: PhotoController;
  onExit: () => void;
  debugMode?: boolean;
  zoomEnabled?: boolean;
}

export const PhotoViewer: React.FC<PhotoViewerProps> = ({
  controller,
  onExit,
  debugMode = false,
  zoomEnabled = true,
}) => {
  const [currentPhoto, setCurrentPhoto] = useState<PhotoItem | null>(() => controller.getCurrentPhoto());
  const [currentIndex, setCurrentIndex] = useState<number>(() => controller.getCurrentIndex());
  const [totalPhotos, setTotalPhotos] = useState<number>(() => controller.getTotal());
  const [transitionClass, setTransitionClass] = useState<string>('');
  const [lastSwipeDirection, setLastSwipeDirection] = useState<'LEFT' | 'RIGHT' | null>(null);
  const [imageError, setImageError] = useState<boolean>(false);

  // Zoom state
  const [zoomScale, setZoomScale] = useState<number>(1.0);
  const [zoomFocal, setZoomFocal] = useState<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const isZoomed = zoomScale > 1.05;

  // Setup camera
  const { videoRef, isStreaming, error: cameraError, startCamera, stopCamera } = useCamera();

  // Navigation handlers
  const handleNext = useCallback(() => {
    // Only advance photo if not currently zooming
    if (zoomScale > 1.05) return;
    setTransitionClass('photo-transition-next');
    setLastSwipeDirection('RIGHT');
    setImageError(false);
    controller.next();
  }, [controller, zoomScale]);

  const handlePrev = useCallback(() => {
    if (zoomScale > 1.05) return;
    setTransitionClass('photo-transition-prev');
    setLastSwipeDirection('LEFT');
    setImageError(false);
    controller.prev();
  }, [controller, zoomScale]);

  const handleAirSwipe = useCallback(
    (direction: 'LEFT' | 'RIGHT') => {
      if (direction === 'RIGHT') {
        handleNext();
      } else if (direction === 'LEFT') {
        handlePrev();
      }
    },
    [handleNext, handlePrev]
  );

  const handleAirZoom = useCallback((zoom: ZoomEvent) => {
    if (zoom.isZoomed) {
      setZoomScale(zoom.scale);
      setZoomFocal({ x: zoom.focalX, y: zoom.focalY });
    } else {
      setZoomScale(1.0);
    }
  }, []);

  const { debugInfo, currentLandmarks } = useAirGesture({
    videoRef,
    isStreaming,
    enabled: true,
    zoomEnabled,
    onSwipe: handleAirSwipe,
    onZoom: handleAirZoom,
    isMirrored: true,
  });

  // Subscribe to photo controller changes
  useEffect(() => {
    const unsubscribe = controller.subscribe((idx, photo) => {
      setCurrentIndex(idx);
      setCurrentPhoto(photo);
      setTotalPhotos(controller.getTotal());
      // Reset zoom when photo changes
      setZoomScale(1.0);
    });
    return unsubscribe;
  }, [controller]);

  // Start camera and enter fullscreen on mount
  useEffect(() => {
    startCamera();

    if (Capacitor.isNativePlatform()) {
      StatusBar.hide().catch(() => {});
    } else {
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
      } catch {
        // Ignored
      }
    }

    let backButtonHandle: { remove: () => void } | null = null;
    try {
      App.addListener('backButton', () => {
        if (zoomScale > 1.05) {
          // If zoomed in, back button unzooms first!
          setZoomScale(1.0);
        } else {
          onExit();
        }
      }).then((handle) => {
        backButtonHandle = handle;
      });
    } catch {
      // Ignored outside capacitor
    }

    return () => {
      stopCamera();
      if (backButtonHandle) {
        backButtonHandle.remove();
      }
      if (Capacitor.isNativePlatform()) {
        StatusBar.show().catch(() => {});
      } else {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
  }, [startCamera, stopCamera, onExit, zoomScale]);

  // Keyboard navigation fallback on PC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (zoomScale > 1.05) {
          setZoomScale(1.0);
        } else {
          onExit();
        }
      } else if (zoomEnabled && (e.key === '+' || e.key === '=')) {
        e.preventDefault();
        setZoomScale((prev) => Math.min(3.5, prev + 0.5));
      } else if (zoomEnabled && e.key === '-') {
        e.preventDefault();
        setZoomScale((prev) => Math.max(1.0, prev - 0.5));
      } else if (zoomEnabled && e.key === '0') {
        e.preventDefault();
        setZoomScale(1.0);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleNext, handlePrev, onExit, zoomScale, zoomEnabled]);

  const swipeTimeoutRef = useRef<number | null>(null);
  useEffect(() => {
    if (lastSwipeDirection) {
      if (swipeTimeoutRef.current) clearTimeout(swipeTimeoutRef.current);
      swipeTimeoutRef.current = window.setTimeout(() => {
        setLastSwipeDirection(null);
      }, 450);
    }
  }, [lastSwipeDirection]);

  const handleAnimationEnd = () => {
    setTransitionClass('');
  };

  const cameraStatusText = cameraError
    ? `Error: ${cameraError}`
    : isStreaming
    ? 'Active (Front/Webcam)'
    : 'Initializing...';

  return (
    <div className="viewer-container">
      {/* Hidden camera element for processing frames without UI clutter */}
      <video
        ref={videoRef}
        className="camera-hidden-video"
        playsInline
        muted
        autoPlay
      />

      {/* Subtle edge flash cue when a swipe occurs */}
      {lastSwipeDirection === 'RIGHT' && <div className="gesture-swipe-indicator right" />}
      {lastSwipeDirection === 'LEFT' && <div className="gesture-swipe-indicator left" />}

      {/* Subtle Exit Pill */}
      <button
        type="button"
        className="subtle-exit-pill"
        onClick={onExit}
        title="Exit to home (ESC)"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
        Exit
      </button>

      {/* Main Fullscreen Photograph Viewport */}
      <div className="photo-viewport">
        {currentPhoto && !imageError ? (
          <>
            <img
              key={currentPhoto.id}
              src={currentPhoto.url}
              alt={currentPhoto.name}
              className={`photo-element ${transitionClass}`}
              style={{
                transform: `scale(${zoomScale})`,
                transformOrigin: `${zoomFocal.x * 100}% ${zoomFocal.y * 100}%`,
              }}
              onAnimationEnd={handleAnimationEnd}
              onError={() => setImageError(true)}
            />
            {/* Subtle Focal Reticle when zooming to target spot */}
            {isZoomed && (
              <div
                className="zoom-focal-ring"
                style={{
                  left: `${zoomFocal.x * 100}%`,
                  top: `${zoomFocal.y * 100}%`,
                }}
              />
            )}
          </>
        ) : (
          <div className="viewer-empty">
            {imageError ? (
              <p>Unable to load photograph</p>
            ) : (
              <p>No photographs in collection</p>
            )}
          </div>
        )}
      </div>

      {/* Optional Debug Mode HUD */}
      {debugMode && (
        <DebugPanel
          debugInfo={debugInfo}
          landmarks={currentLandmarks}
          videoElement={videoRef.current}
          currentIndex={currentIndex}
          totalPhotos={totalPhotos}
          cameraStatus={cameraStatusText}
        />
      )}
    </div>
  );
};
