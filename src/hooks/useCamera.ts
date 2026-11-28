import { useEffect, useRef, useState, useCallback } from 'react';
import { CameraManager } from '../camera/CameraManager';

export interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isStreaming: boolean;
  error: string | null;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
}

export function useCamera(): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    if (!videoRef.current) return;
    try {
      setError(null);
      const provider = CameraManager.getInstance().getProvider();
      await provider.start(videoRef.current);
      setIsStreaming(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      setIsStreaming(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    try {
      const provider = CameraManager.getInstance().getProvider();
      provider.stop();
    } catch (e) {
      console.warn('Error stopping camera:', e);
    }
    setIsStreaming(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return {
    videoRef,
    isStreaming,
    error,
    startCamera,
    stopCamera,
  };
}
