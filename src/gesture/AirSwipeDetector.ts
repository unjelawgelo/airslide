import {
  AirSwipeDetectorConfig,
  GestureEvent,
  NormalizedLandmark,
  HandPoseState,
  TrackingPhase,
  TrackingPoint,
} from './GestureTypes';
export const DEFAULT_CONFIG: AirSwipeDetectorConfig = {
  minDisplacement: 0.12, // 12% screen width: effortlessly responsive for hand waving
  minDurationMs: 80, // 80ms minimum
  maxDurationMs: 950, // 950ms maximum duration
  cooldownMs: 650, // 650ms cooldown blocks the return backswing stroke
  smoothingAlpha: 0.45, // Responsive yet smooth filter
  maxVerticalRatio: 1.2, // Allows natural slightly diagonal waves while rejecting vertical lifting
  stationaryThreshold: 0.035,
  isMirrored: true, // Default true for webcam/front camera selfie experience
};

export class AirSwipeDetector {
  private config: AirSwipeDetectorConfig;
  private phase: TrackingPhase = 'IDLE';

  // Smoothed tracking anchor position (palm centroid or fingertip)
  private smoothedX: number | null = null;
  private smoothedY: number | null = null;

  // History buffer for temporal tracking
  private history: TrackingPoint[] = [];

  // Cooldown & re-arm timestamps
  private cooldownUntil: number = 0;
  private reArmTimestamp: number = 0;
  private stationaryStart: number = 0;
  private lastStationaryX: number = 0;

  // Last detected gesture for diagnostics/debug
  private lastGesture: GestureEvent | null = null;

  // Callback for gesture detection
  private onGestureCallback: ((event: GestureEvent) => void) | null = null;

  constructor(config: Partial<AirSwipeDetectorConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Set callback to be invoked when an intentional air swipe is detected
   */
  public onGesture(callback: (event: GestureEvent) => void): void {
    this.onGestureCallback = callback;
  }

  public updateConfig(config: Partial<AirSwipeDetectorConfig>): void {
    this.config = { ...this.config, ...config };
  }

  public getConfig(): AirSwipeDetectorConfig {
    return { ...this.config };
  }

  public getPhase(): TrackingPhase {
    return this.phase;
  }

  public getLastGesture(): GestureEvent | null {
    return this.lastGesture;
  }

  public getSmoothedPosition(): { x: number; y: number } | null {
    if (this.smoothedX === null || this.smoothedY === null) return null;
    return { x: this.smoothedX, y: this.smoothedY };
  }

  public reset(): void {
    this.phase = 'IDLE';
    this.smoothedX = null;
    this.smoothedY = null;
    this.history = [];
    this.cooldownUntil = 0;
    this.reArmTimestamp = 0;
    this.stationaryStart = 0;
  }

  /**
   * Main frame update loop called with each camera inference frame
   */
  public processFrame(poseState: HandPoseState, timestamp: number = performance.now()): GestureEvent | null {
    const trackingAnchor = poseState.trackingPoint || poseState.fingertip;

    // Compute adaptive displacement threshold based on palm scale (hand distance from camera).
    // When the hand is far away, palmScale is small → normalized swipe displacement is also smaller.
    // We scale down minDisplacement proportionally so farther hands still trigger swipes.
    const palmScale = poseState.palmCenter && poseState.wrist
      ? Math.sqrt(
          Math.pow(poseState.palmCenter.x - poseState.wrist.x, 2) +
          Math.pow(poseState.palmCenter.y - poseState.wrist.y, 2)
        )
      : null;
    // Typical close-range palmScale ≈ 0.18; far-range ≈ 0.08.
    // Clamp adaptive factor between 0.6 (far) and 1.0 (close/normal).
    const adaptiveFactor = palmScale !== null
      ? Math.max(0.6, Math.min(1.0, palmScale / 0.18))
      : 1.0;
    const effectiveMinDisplacement = this.config.minDisplacement * adaptiveFactor;

    // 1. Check Cooldown
    if (this.phase === 'COOLDOWN') {
      if (timestamp >= this.cooldownUntil) {
        this.phase = 'WAITING_REARM';
        this.reArmTimestamp = timestamp;
        this.stationaryStart = timestamp;
        this.history = [];
      } else {
        // Still in cooldown; smooth position if available but don't fire swipes
        if (poseState.isValidPose && trackingAnchor) {
          this.updateSmoothing(trackingAnchor);
        }
        return null;
      }
    }

    // 2. Handle Hand Disappearance or Pose Lost
    if (!poseState.isValidPose || !trackingAnchor) {
      if (this.phase === 'TRACKING') {
        // User removed hand or closed palm: reset tracking buffer cleanly
        this.history = [];
        this.phase = 'IDLE';
        this.smoothedX = null;
        this.smoothedY = null;
      } else if (this.phase === 'WAITING_REARM') {
        // Hand removal while waiting to re-arm immediately re-arms the engine!
        this.reset();
      }
      return null;
    }

    // 3. Hand is in valid pose (Open Palm or Pointing)! Update smoothed coordinates
    const { userX, userY } = this.normalizeCoordinates(trackingAnchor);
    this.updateSmoothingWithCoords(userX, userY);

    const currX = this.smoothedX!;
    const currY = this.smoothedY!;

    // 4. Handle Re-Arming Phase
    if (this.phase === 'WAITING_REARM') {
      // Check if hand is held still or neutral
      const distFromStationary = Math.abs(currX - this.lastStationaryX);
      if (distFromStationary < this.config.stationaryThreshold) {
        if (timestamp - this.stationaryStart > 200) {
          // Hand held still for >200ms: safely re-arm!
          this.phase = 'TRACKING';
          this.history = [{ x: currX, y: currY, rawX: userX, rawY: userY, timestamp }];
        }
      } else {
        this.lastStationaryX = currX;
        this.stationaryStart = timestamp;
      }

      // Fallback: if in waiting_rearm for more than 1000ms, force re-arm
      if (timestamp - this.reArmTimestamp > 1000) {
        this.phase = 'TRACKING';
        this.history = [{ x: currX, y: currY, rawX: userX, rawY: userY, timestamp }];
      }
      return null;
    }

    // 5. Normal Tracking Phase
    if (this.phase === 'IDLE') {
      this.phase = 'TRACKING';
      this.history = [{ x: currX, y: currY, rawX: userX, rawY: userY, timestamp }];
      return null;
    }

    // Add current point to history
    this.history.push({ x: currX, y: currY, rawX: userX, rawY: userY, timestamp });

    // Prune history older than maxDurationMs
    const minTimestamp = timestamp - this.config.maxDurationMs;
    while (this.history.length > 0 && this.history[0].timestamp < minTimestamp) {
      this.history.shift();
    }

    if (this.history.length < 2) {
      return null;
    }

    // 6. Evaluate Swipes in Window
    const currentPoint = this.history[this.history.length - 1];

    for (let i = 0; i < this.history.length - 1; i++) {
      const startPoint = this.history[i];
      const duration = currentPoint.timestamp - startPoint.timestamp;

      if (duration < this.config.minDurationMs) {
        continue;
      }

      const deltaX = currentPoint.x - startPoint.x;
      const deltaY = currentPoint.y - startPoint.y;
      const absDeltaX = Math.abs(deltaX);
      const absDeltaY = Math.abs(deltaY);

      // Check horizontal displacement threshold
      if (absDeltaX >= effectiveMinDisplacement) {
        // Reject vertical raising/dropping of the hand
        if (absDeltaY > absDeltaX * this.config.maxVerticalRatio) {
          continue;
        }

        // We have a confirmed intentional swipe!
        const direction: 'LEFT' | 'RIGHT' = deltaX > 0 ? 'RIGHT' : 'LEFT';
        const velocity = absDeltaX / (duration / 1000);

        const event: GestureEvent = {
          direction,
          timestamp,
          displacement: deltaX,
          durationMs: duration,
          velocity,
          startX: startPoint.x,
          endX: currentPoint.x,
          poseType: poseState.poseType,
        };

        // Transition to COOLDOWN
        this.phase = 'COOLDOWN';
        this.cooldownUntil = timestamp + this.config.cooldownMs;
        this.lastGesture = event;
        this.history = [];

        if (this.onGestureCallback) {
          this.onGestureCallback(event);
        }

        return event;
      }
    }

    return null;
  }

  public normalizeCoordinates(landmark: NormalizedLandmark): { userX: number; userY: number } {
    let userX = landmark.x;
    const userY = landmark.y;

    if (!this.config.isMirrored) {
      userX = 1.0 - userX;
    }

    return { userX, userY };
  }

  private updateSmoothing(landmark: NormalizedLandmark): void {
    const { userX, userY } = this.normalizeCoordinates(landmark);
    this.updateSmoothingWithCoords(userX, userY);
  }

  private updateSmoothingWithCoords(x: number, y: number): void {
    if (this.smoothedX === null || this.smoothedY === null) {
      this.smoothedX = x;
      this.smoothedY = y;
    } else {
      const alpha = this.config.smoothingAlpha;
      this.smoothedX = alpha * x + (1 - alpha) * this.smoothedX;
      this.smoothedY = alpha * y + (1 - alpha) * this.smoothedY;
    }
  }
}
