import { useEffect, useRef, useState, useCallback } from 'react';
import { handLandmarkerService } from '../gesture/HandLandmarker';
import { detectHandPose } from '../gesture/PointingDetector';
import { AirSwipeDetector } from '../gesture/AirSwipeDetector';
import {
  DebugGestureInfo,
  GestureEvent,
  HandLandmarks,
  HandPoseState,
  ZoomEvent,
} from '../gesture/GestureTypes';
import { createFrameThrottler, FPSCounter } from '../utils/performanceUtils';

export interface UseAirGestureOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isStreaming: boolean;
  enabled?: boolean;
  zoomEnabled?: boolean;
  onSwipe: (direction: 'LEFT' | 'RIGHT') => void;
  onZoom?: (zoom: ZoomEvent) => void;
  isMirrored?: boolean;
}

export interface UseAirGestureResult {
  isModelLoaded: boolean;
  modelError: string | null;
  debugInfo: DebugGestureInfo;
  currentLandmarks: HandLandmarks | null;
  currentPoseState: HandPoseState | null;
}

export function useAirGesture({
  videoRef,
  isStreaming,
  enabled = true,
  zoomEnabled = true,
  onSwipe,
  onZoom,
  isMirrored = true,
}: UseAirGestureOptions): UseAirGestureResult {
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [currentLandmarks, setCurrentLandmarks] = useState<HandLandmarks | null>(null);
  const [currentPoseState, setCurrentPoseState] = useState<HandPoseState | null>(null);

  const [debugInfo, setDebugInfo] = useState<DebugGestureInfo>({
    phase: 'IDLE',
    poseType: 'NONE',
    isValidPose: false,
    confidence: 0,
    anchorPoint: null,
    currentDisplacementX: 0,
    currentDisplacementY: 0,
    lastGesture: null,
    fps: 0,
    inferenceTimeMs: 0,
    isPointing: false,
    pointingConfidence: 0,
    fingertip: null,
    isPinching: false,
    zoomScale: 1.0,
    pinchFocalPoint: null,
  });

  const detectorRef = useRef<AirSwipeDetector | null>(null);
  const fpsCounterRef = useRef<FPSCounter>(new FPSCounter());
  const onSwipeRef = useRef(onSwipe);
  onSwipeRef.current = onSwipe;
  const onZoomRef = useRef(onZoom);
  onZoomRef.current = onZoom;
  const zoomEnabledRef = useRef(zoomEnabled);
  zoomEnabledRef.current = zoomEnabled;

  // Smoothing for pinch focal point
  const smoothFocalRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const detector = new AirSwipeDetector({ isMirrored });
    detector.onGesture((event: GestureEvent) => {
      onSwipeRef.current(event.direction);
    });
    detectorRef.current = detector;

    return () => {
      detector.reset();
      detectorRef.current = null;
    };
  }, [isMirrored]);

  useEffect(() => {
    let isCancelled = false;
    async function loadModel() {
      try {
        setModelError(null);
        await handLandmarkerService.initialize();
        if (!isCancelled) {
          setIsModelLoaded(true);
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          const msg = err instanceof Error ? err.message : String(err);
          setModelError(msg);
          console.error('HandLandmarker initialization failed:', err);
        }
      }
    }
    loadModel();
    return () => {
      isCancelled = true;
    };
  }, []);

  const animFrameIdRef = useRef<number | null>(null);

  const processLoop = useCallback(() => {
    const video = videoRef.current;
    const detector = detectorRef.current;

    if (!video || !isStreaming || !enabled || !isModelLoaded || !detector) {
      animFrameIdRef.current = requestAnimationFrame(processLoop);
      return;
    }

    const throttler = createFrameThrottler(24);
    const fpsCounter = fpsCounterRef.current;

    const frame = (now: number) => {
      if (!isStreaming || !enabled) return;

      if (throttler(now) && video.readyState >= 2 && !video.paused && !video.ended) {
        const startInference = performance.now();
        const fps = fpsCounter.tick(now);

        const landmarks = handLandmarkerService.detectFrame(video, now);
        const inferenceTime = Math.round(performance.now() - startInference);

        const pose = detectHandPose(landmarks);

        // Handle ZOOM logic (only when zoomEnabled)
        const activePinch = zoomEnabledRef.current && pose.isPinching;
        let currentZoomScale = 1.0;
        let focalPoint: { x: number; y: number } | null = null;

        if (activePinch && pose.pinchPoint) {
          // Normalize focal point: in selfie mirrored mode, left is right
          const rawX = isMirrored ? (1.0 - pose.pinchPoint.x) : pose.pinchPoint.x;
          const rawY = pose.pinchPoint.y;

          if (!smoothFocalRef.current) {
            smoothFocalRef.current = { x: rawX, y: rawY };
          } else {
            // Smooth focal point motion
            smoothFocalRef.current = {
              x: smoothFocalRef.current.x * 0.6 + rawX * 0.4,
              y: smoothFocalRef.current.y * 0.6 + rawY * 0.4,
            };
          }

          focalPoint = smoothFocalRef.current;
          currentZoomScale = 2.6; // High-clarity 2.6x zoom into specific focal spot

          if (onZoomRef.current) {
            onZoomRef.current({
              isZoomed: true,
              scale: currentZoomScale,
              focalX: focalPoint.x,
              focalY: focalPoint.y,
            });
          }
        } else {
          smoothFocalRef.current = null;
          if (onZoomRef.current) {
            onZoomRef.current({
              isZoomed: false,
              scale: 1.0,
              focalX: 0.5,
              focalY: 0.5,
            });
          }
        }

        // Only process horizontal swipes when NOT zooming!
        let gesture: GestureEvent | null = null;
        if (!activePinch) {
          gesture = detector.processFrame(pose, now);
        } else {
          // While pinching, reset swipe buffer so releasing doesn't cause sudden jump
          detector.reset();
        }

        setCurrentLandmarks(landmarks);
        setCurrentPoseState(pose);

        const smoothedPos = detector.getSmoothedPosition();
        const lastG = gesture || detector.getLastGesture();

        setDebugInfo({
          phase: activePinch ? 'ZOOMED' : detector.getPhase(),
          poseType: pose.poseType,
          isValidPose: pose.isValidPose,
          confidence: Math.round(pose.confidence * 100),
          anchorPoint: smoothedPos,
          currentDisplacementX: 0,
          currentDisplacementY: 0,
          lastGesture: lastG,
          fps,
          inferenceTimeMs: inferenceTime,
          isPointing: pose.isValidPose,
          pointingConfidence: Math.round(pose.confidence * 100),
          fingertip: smoothedPos,
          isPinching: activePinch,
          zoomScale: currentZoomScale,
          pinchFocalPoint: focalPoint,
        });
      }

      animFrameIdRef.current = requestAnimationFrame(frame);
    };

    animFrameIdRef.current = requestAnimationFrame(frame);
  }, [enabled, isMirrored, isModelLoaded, isStreaming, videoRef]);

  useEffect(() => {
    if (isStreaming && enabled && isModelLoaded) {
      processLoop();
    }

    return () => {
      if (animFrameIdRef.current !== null) {
        cancelAnimationFrame(animFrameIdRef.current);
        animFrameIdRef.current = null;
      }
      if (detectorRef.current) {
        detectorRef.current.reset();
      }
    };
  }, [enabled, isModelLoaded, isStreaming, processLoop]);

  return {
    isModelLoaded,
    modelError,
    debugInfo,
    currentLandmarks,
    currentPoseState,
  };
}
