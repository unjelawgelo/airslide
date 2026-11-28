import { HandLandmarks, HandPoseState, NormalizedLandmark, HandPoseType } from './GestureTypes';

/**
 * 2D Euclidean distance between two landmarks
 */
export function distance2D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * MediaPipe landmark indices
 */
export const LANDMARK_INDEX = {
  WRIST: 0,
  THUMB_CMC: 1,
  THUMB_MCP: 2,
  THUMB_IP: 3,
  THUMB_TIP: 4,

  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_DIP: 7,
  INDEX_TIP: 8,

  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_DIP: 11,
  MIDDLE_TIP: 12,

  RING_MCP: 13,
  RING_PIP: 14,
  RING_DIP: 15,
  RING_TIP: 16,

  PINKY_MCP: 17,
  PINKY_PIP: 18,
  PINKY_DIP: 19,
  PINKY_TIP: 20,
} as const;

/**
 * Detects hand pose (OPEN PALM, POINTING, or PINCH FOR ZOOM).
 */
export function detectHandPose(landmarks: HandLandmarks | null | undefined): HandPoseState {
  if (!landmarks || landmarks.length < 21) {
    return {
      isValidPose: false,
      poseType: 'NONE',
      confidence: 0,
      trackingPoint: null,
      wrist: null,
      palmCenter: null,
      isPinching: false,
      pinchPoint: null,
      pinchDistance: 1,
      indexExtended: false,
      middleExtended: false,
      ringExtended: false,
      pinkyExtended: false,
      thumbExtended: false,
      isPointing: false,
      fingertip: null,
      reason: 'No hand detected',
    };
  }

  const wrist = landmarks[LANDMARK_INDEX.WRIST];
  const thumbTip = landmarks[LANDMARK_INDEX.THUMB_TIP];

  const indexMcp = landmarks[LANDMARK_INDEX.INDEX_MCP];
  const indexPip = landmarks[LANDMARK_INDEX.INDEX_PIP];
  const indexTip = landmarks[LANDMARK_INDEX.INDEX_TIP];

  const middleMcp = landmarks[LANDMARK_INDEX.MIDDLE_MCP];
  const middlePip = landmarks[LANDMARK_INDEX.MIDDLE_PIP];
  const middleTip = landmarks[LANDMARK_INDEX.MIDDLE_TIP];

  const ringMcp = landmarks[LANDMARK_INDEX.RING_MCP];
  const ringPip = landmarks[LANDMARK_INDEX.RING_PIP];
  const ringTip = landmarks[LANDMARK_INDEX.RING_TIP];

  const pinkyMcp = landmarks[LANDMARK_INDEX.PINKY_MCP];
  const pinkyPip = landmarks[LANDMARK_INDEX.PINKY_PIP];
  const pinkyTip = landmarks[LANDMARK_INDEX.PINKY_TIP];

  // Palm reference scale
  const palmScale = Math.max(0.01, distance2D(wrist, middleMcp));

  // Palm center
  const palmCenter: NormalizedLandmark = {
    x: (wrist.x * 0.35 + middleMcp.x * 0.65),
    y: (wrist.y * 0.35 + middleMcp.y * 0.65),
    z: (wrist.z * 0.35 + middleMcp.z * 0.65),
  };

  // 1. PINCH DETECTION (Thumb tip + Index tip brought close together)
  const distThumbToIndexTip = distance2D(thumbTip, indexTip);
  const isPinching = distThumbToIndexTip < palmScale * 0.42 || distThumbToIndexTip < 0.055;

  const pinchPoint: NormalizedLandmark = {
    x: (thumbTip.x + indexTip.x) / 2,
    y: (thumbTip.y + indexTip.y) / 2,
    z: ((thumbTip.z ?? 0) + (indexTip.z ?? 0)) / 2,
  };

  // 2. FINGER EXTENSION CHECKS
  const isIndexExtended = distance2D(indexTip, wrist) > distance2D(indexPip, wrist) * 1.05 &&
                          distance2D(indexTip, indexMcp) > palmScale * 0.55;

  const isMiddleExtended = distance2D(middleTip, wrist) > distance2D(middlePip, wrist) * 1.05 &&
                           distance2D(middleTip, middleMcp) > palmScale * 0.55;

  const isRingExtended = distance2D(ringTip, wrist) > distance2D(ringPip, wrist) * 1.05 &&
                         distance2D(ringTip, ringMcp) > palmScale * 0.55;

  const isPinkyExtended = distance2D(pinkyTip, wrist) > distance2D(pinkyPip, wrist) * 1.05 &&
                          distance2D(pinkyTip, pinkyMcp) > palmScale * 0.50;

  const isThumbExtended = distance2D(thumbTip, wrist) > palmScale * 0.9;

  const extendedFingersCount = (isIndexExtended ? 1 : 0) +
                               (isMiddleExtended ? 1 : 0) +
                               (isRingExtended ? 1 : 0) +
                               (isPinkyExtended ? 1 : 0);

  const isFist =
    distance2D(indexTip, indexMcp) < palmScale * 0.45 &&
    distance2D(middleTip, middleMcp) < palmScale * 0.45 &&
    distance2D(ringTip, ringMcp) < palmScale * 0.45 &&
    distance2D(pinkyTip, pinkyMcp) < palmScale * 0.45;

  let poseType: HandPoseType = 'NONE';
  let trackingPoint: NormalizedLandmark | null = null;
  let confidence = 0;
  let reason = 'Hand not in recognized pose';

  if (isPinching) {
    // PINCH GESTURE: Active when user brings thumb and index together
    poseType = 'PINCH';
    trackingPoint = pinchPoint;
    confidence = 0.98;
    reason = 'Pinch gesture active';
  } else if (isFist) {
    reason = 'Closed fist';
  } else if (extendedFingersCount >= 2) {
    // NATURAL OPEN PALM
    poseType = 'OPEN_PALM';
    trackingPoint = palmCenter;
    confidence = 0.96;
    reason = 'Open palm detected';
  } else if (isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
    // POINTING
    poseType = 'POINTING';
    trackingPoint = indexTip;
    confidence = 0.90;
    reason = 'Index pointing detected';
  } else {
    poseType = 'OPEN_PALM';
    trackingPoint = palmCenter;
    confidence = 0.85;
    reason = 'Hand detected';
  }

  const isValidPose = poseType !== 'NONE' && !isFist;

  return {
    isValidPose,
    poseType,
    confidence,
    trackingPoint: isValidPose ? trackingPoint : null,
    wrist,
    palmCenter,
    isPinching,
    pinchPoint: isPinching ? pinchPoint : null,
    pinchDistance: distThumbToIndexTip,
    indexExtended: isIndexExtended,
    middleExtended: isMiddleExtended,
    ringExtended: isRingExtended,
    pinkyExtended: isPinkyExtended,
    thumbExtended: isThumbExtended,
    isPointing: isValidPose,
    fingertip: trackingPoint,
    reason,
  };
}

export function detectPointingPose(landmarks: HandLandmarks | null | undefined): HandPoseState {
  return detectHandPose(landmarks);
}
