import { describe, it, expect, beforeEach } from 'vitest';
import { AirSwipeDetector } from '../AirSwipeDetector';
import { detectHandPose } from '../PointingDetector';
import { HandLandmarks, HandPoseState } from '../GestureTypes';

function createSyntheticPointingPose(tipX: number, tipY: number): HandLandmarks {
  const landmarks: HandLandmarks = [];
  const wrist = { x: 0.5, y: 0.7, z: 0 };

  for (let i = 0; i < 21; i++) {
    landmarks.push({ x: 0.5, y: 0.6, z: 0 });
  }

  landmarks[0] = wrist;

  landmarks[1] = { x: 0.46, y: 0.65, z: 0 };
  landmarks[2] = { x: 0.44, y: 0.60, z: 0 };
  landmarks[3] = { x: 0.45, y: 0.57, z: 0 };
  landmarks[4] = { x: 0.47, y: 0.56, z: 0 };

  landmarks[5] = { x: 0.48, y: 0.55, z: 0 };
  landmarks[6] = { x: 0.48 + (tipX - 0.48) * 0.33, y: 0.55 + (tipY - 0.55) * 0.33, z: 0 };
  landmarks[7] = { x: 0.48 + (tipX - 0.48) * 0.66, y: 0.55 + (tipY - 0.55) * 0.66, z: 0 };
  landmarks[8] = { x: tipX, y: tipY, z: 0 };

  landmarks[9] = { x: 0.51, y: 0.55, z: 0 };
  landmarks[10] = { x: 0.51, y: 0.59, z: 0 };
  landmarks[11] = { x: 0.51, y: 0.62, z: 0 };
  landmarks[12] = { x: 0.51, y: 0.61, z: 0 };

  landmarks[13] = { x: 0.54, y: 0.56, z: 0 };
  landmarks[14] = { x: 0.54, y: 0.60, z: 0 };
  landmarks[15] = { x: 0.54, y: 0.62, z: 0 };
  landmarks[16] = { x: 0.54, y: 0.61, z: 0 };

  landmarks[17] = { x: 0.57, y: 0.57, z: 0 };
  landmarks[18] = { x: 0.57, y: 0.61, z: 0 };
  landmarks[19] = { x: 0.57, y: 0.63, z: 0 };
  landmarks[20] = { x: 0.57, y: 0.62, z: 0 };

  return landmarks;
}

function createSyntheticOpenPalm(centerX: number = 0.5, centerY: number = 0.5): HandLandmarks {
  const landmarks: HandLandmarks = [];
  for (let i = 0; i < 21; i++) {
    landmarks.push({ x: centerX, y: centerY + 0.1, z: 0 });
  }
  landmarks[0] = { x: centerX, y: centerY + 0.25, z: 0 };

  landmarks[5] = { x: centerX - 0.05, y: centerY + 0.08, z: 0 };
  landmarks[9] = { x: centerX, y: centerY + 0.07, z: 0 };
  landmarks[13] = { x: centerX + 0.05, y: centerY + 0.08, z: 0 };
  landmarks[17] = { x: centerX + 0.10, y: centerY + 0.10, z: 0 };

  landmarks[6] = { x: centerX - 0.06, y: centerY - 0.02, z: 0 };
  landmarks[10] = { x: centerX, y: centerY - 0.04, z: 0 };
  landmarks[14] = { x: centerX + 0.06, y: centerY - 0.02, z: 0 };
  landmarks[18] = { x: centerX + 0.11, y: centerY, z: 0 };

  landmarks[4] = { x: centerX - 0.15, y: centerY + 0.08, z: 0 }; // Thumb far away
  landmarks[8] = { x: centerX - 0.07, y: centerY - 0.18, z: 0 }; // Index
  landmarks[12] = { x: centerX, y: centerY - 0.22, z: 0 };
  landmarks[16] = { x: centerX + 0.07, y: centerY - 0.18, z: 0 };
  landmarks[20] = { x: centerX + 0.13, y: centerY - 0.12, z: 0 };

  return landmarks;
}

function createSyntheticPinchPose(focalX: number = 0.6, focalY: number = 0.3): HandLandmarks {
  const landmarks = createSyntheticOpenPalm(0.5, 0.5);
  // Bring thumb tip (4) and index tip (8) very close to focal spot
  landmarks[4] = { x: focalX - 0.01, y: focalY, z: 0 };
  landmarks[8] = { x: focalX + 0.01, y: focalY, z: 0 };
  return landmarks;
}

function makePalmPoseState(centerX: number, centerY: number): HandPoseState {
  return {
    isValidPose: true,
    poseType: 'OPEN_PALM',
    confidence: 0.95,
    trackingPoint: { x: centerX, y: centerY, z: 0 },
    wrist: { x: centerX, y: centerY + 0.2, z: 0 },
    palmCenter: { x: centerX, y: centerY, z: 0 },
    isPinching: false,
    pinchPoint: null,
    pinchDistance: 0.25,
    indexExtended: true,
    middleExtended: true,
    ringExtended: true,
    pinkyExtended: true,
    thumbExtended: true,
    isPointing: true,
    fingertip: { x: centerX, y: centerY, z: 0 },
  };
}

describe('PoseDetector with Pinch & Zoom', () => {
  it('detects a natural OPEN PALM pose without pinch', () => {
    const landmarks = createSyntheticOpenPalm(0.5, 0.4);
    const result = detectHandPose(landmarks);
    expect(result.isValidPose).toBe(true);
    expect(result.poseType).toBe('OPEN_PALM');
    expect(result.isPinching).toBe(false);
    expect(result.trackingPoint).not.toBeNull();
  });

  it('detects an intentional PINCH gesture for zooming into a specific spot', () => {
    const landmarks = createSyntheticPinchPose(0.72, 0.35);
    const result = detectHandPose(landmarks);
    expect(result.isValidPose).toBe(true);
    expect(result.isPinching).toBe(true);
    expect(result.poseType).toBe('PINCH');
    expect(result.pinchPoint).not.toBeNull();
    expect(result.pinchPoint?.x).toBeCloseTo(0.72, 2);
    expect(result.pinchPoint?.y).toBeCloseTo(0.35, 2);
  });

  it('detects an index finger POINTING pose as well', () => {
    const landmarks = createSyntheticPointingPose(0.48, 0.25);
    const result = detectHandPose(landmarks);
    expect(result.isValidPose).toBe(true);
    expect(result.isPinching).toBe(false);
    expect(result.poseType).toBe('POINTING');
  });

  it('handles null or empty landmarks gracefully', () => {
    expect(detectHandPose(null).isValidPose).toBe(false);
    expect(detectHandPose([]).isValidPose).toBe(false);
  });
});

describe('AirSwipeDetector with Palm Swiping', () => {
  let detector: AirSwipeDetector;

  beforeEach(() => {
    detector = new AirSwipeDetector({
      minDisplacement: 0.12,
      minDurationMs: 80,
      maxDurationMs: 900,
      cooldownMs: 600,
      smoothingAlpha: 1.0,
      isMirrored: true,
    });
  });

  it('detects an OPEN PALM swipe to the RIGHT (Next Photo)', () => {
    let firedEvent = null;
    detector.onGesture((event) => {
      firedEvent = event;
    });

    let time = 1000;
    detector.processFrame(makePalmPoseState(0.35, 0.50), time);

    time += 80;
    detector.processFrame(makePalmPoseState(0.45, 0.50), time);

    time += 80;
    const result = detector.processFrame(makePalmPoseState(0.56, 0.50), time);

    expect(result).not.toBeNull();
    expect(result?.direction).toBe('RIGHT');
    expect(result?.displacement).toBeCloseTo(0.21, 2);
    expect(firedEvent).toEqual(result);
    expect(detector.getPhase()).toBe('COOLDOWN');
  });

  it('detects an OPEN PALM swipe to the LEFT (Previous Photo)', () => {
    let time = 2000;
    detector.processFrame(makePalmPoseState(0.65, 0.50), time);

    time += 100;
    const result = detector.processFrame(makePalmPoseState(0.45, 0.50), time);

    expect(result).not.toBeNull();
    expect(result?.direction).toBe('LEFT');
    expect(result?.displacement).toBeCloseTo(-0.20, 2);
    expect(detector.getPhase()).toBe('COOLDOWN');
  });

  it('does NOT trigger when hand is held stationary', () => {
    let time = 3000;
    for (let i = 0; i < 8; i++) {
      time += 60;
      const res = detector.processFrame(makePalmPoseState(0.50, 0.50), time);
      expect(res).toBeNull();
    }
    expect(detector.getPhase()).toBe('TRACKING');
  });

  it('suppresses return stroke during cooldown period', () => {
    let time = 4000;
    detector.processFrame(makePalmPoseState(0.30, 0.50), time);
    time += 150;
    const swipe = detector.processFrame(makePalmPoseState(0.55, 0.50), time);
    expect(swipe).not.toBeNull();
    expect(detector.getPhase()).toBe('COOLDOWN');

    time += 200;
    const returnStroke = detector.processFrame(makePalmPoseState(0.30, 0.50), time);
    expect(returnStroke).toBeNull();
    expect(detector.getPhase()).toBe('COOLDOWN');
  });
});
