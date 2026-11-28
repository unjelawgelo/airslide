/**
 * AirSlide Gesture Engine - Type Definitions
 */

export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
}

export type HandLandmarks = NormalizedLandmark[];

export type HandPoseType = 'OPEN_PALM' | 'POINTING' | 'PINCH' | 'NONE';

export interface HandPoseState {
  isValidPose: boolean;
  poseType: HandPoseType;
  confidence: number;
  // Tracking anchor: palm centroid for open palm, fingertip for pointing, pinch center for pinch
  trackingPoint: NormalizedLandmark | null;
  wrist: NormalizedLandmark | null;
  palmCenter: NormalizedLandmark | null;
  // Pinch gesture data for zoom
  isPinching: boolean;
  pinchPoint: NormalizedLandmark | null;
  pinchDistance: number;
  // Individual finger states
  indexExtended: boolean;
  middleExtended: boolean;
  ringExtended: boolean;
  pinkyExtended: boolean;
  thumbExtended: boolean;
  // Backward compatibility alias for PointingState
  isPointing: boolean;
  fingertip: NormalizedLandmark | null;
  reason?: string;
}

export type PointingState = HandPoseState;

export type SwipeDirection = 'LEFT' | 'RIGHT' | 'NONE';

export type TrackingPhase = 'IDLE' | 'TRACKING' | 'COOLDOWN' | 'WAITING_REARM' | 'ZOOMED';

export interface GestureEvent {
  direction: 'LEFT' | 'RIGHT';
  timestamp: number;
  displacement: number;
  durationMs: number;
  velocity: number;
  startX: number;
  endX: number;
  poseType?: HandPoseType;
}

export interface ZoomEvent {
  isZoomed: boolean;
  scale: number; // e.g. 1.0 (normal) to 2.8 (zoomed in)
  focalX: number; // 0..1 normalized focal point
  focalY: number; // 0..1 normalized focal point
}

export interface AirSwipeDetectorConfig {
  minDisplacement: number;
  minDurationMs: number;
  maxDurationMs: number;
  cooldownMs: number;
  smoothingAlpha: number;
  maxVerticalRatio: number;
  stationaryThreshold: number;
  isMirrored: boolean;
}

export interface TrackingPoint {
  x: number;
  y: number;
  rawX: number;
  rawY: number;
  timestamp: number;
}

export interface DebugGestureInfo {
  phase: TrackingPhase;
  poseType: HandPoseType;
  isValidPose: boolean;
  confidence: number;
  anchorPoint: { x: number; y: number } | null;
  currentDisplacementX: number;
  lastGesture: GestureEvent | null;
  fps: number;
  inferenceTimeMs: number;
  isPointing: boolean;
  pointingConfidence: number;
  fingertip: { x: number; y: number } | null;
  currentDisplacementY: number;
  // Zoom diagnostics
  isPinching: boolean;
  zoomScale: number;
  pinchFocalPoint: { x: number; y: number } | null;
}
