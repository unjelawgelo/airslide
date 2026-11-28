import { FilesetResolver, HandLandmarker as MPHandLandmarker } from '@mediapipe/tasks-vision';
import { HandLandmarks } from './GestureTypes';

export interface HandLandmarkerService {
  initialize(): Promise<void>;
  detectFrame(video: HTMLVideoElement, timestamp: number): HandLandmarks | null;
  dispose(): void;
  isReady(): boolean;
}

class HandLandmarkerServiceImpl implements HandLandmarkerService {
  private landmarker: MPHandLandmarker | null = null;
  private initializingPromise: Promise<void> | null = null;
  private ready: boolean = false;
  private lastVideoTime: number = -1;

  public async initialize(): Promise<void> {
    if (this.ready) return;
    if (this.initializingPromise) return this.initializingPromise;

    this.initializingPromise = (async () => {
      try {
        // Resolve wasm files from local offline bundle path
        const wasmPath = `${window.location.origin}/mediapipe`;
        const vision = await FilesetResolver.forVisionTasks(wasmPath);

        const modelPath = `${window.location.origin}/models/hand_landmarker.task`;

        // Attempt GPU delegate first for smooth 30 FPS; fallback to CPU if GPU not available.
        // Confidence thresholds are lowered (0.5 → 0.35/0.4) for better detection in
        // low-light conditions and when hands are farther from the camera.
        try {
          this.landmarker = await MPHandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: modelPath,
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.35,
            minHandPresenceConfidence: 0.35,
            minTrackingConfidence: 0.4,
          });
        } catch (gpuError) {
          console.warn('MediaPipe GPU initialization failed, falling back to CPU:', gpuError);
          this.landmarker = await MPHandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: modelPath,
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.35,
            minHandPresenceConfidence: 0.35,
            minTrackingConfidence: 0.4,
          });
        }

        this.ready = true;
      } catch (err) {
        this.ready = false;
        this.initializingPromise = null;
        console.error('Failed to initialize MediaPipe Hand Landmarker:', err);
        throw err;
      }
    })();

    return this.initializingPromise;
  }

  public detectFrame(video: HTMLVideoElement, timestamp: number): HandLandmarks | null {
    if (!this.ready || !this.landmarker) return null;
    if (!video || video.readyState < 2) return null;

    // Avoid duplicate inference on the exact same frame
    if (video.currentTime === this.lastVideoTime) {
      return null;
    }
    this.lastVideoTime = video.currentTime;

    try {
      const results = this.landmarker.detectForVideo(video, timestamp);
      if (results.landmarks && results.landmarks.length > 0) {
        return results.landmarks[0] as HandLandmarks;
      }
      return null;
    } catch (err) {
      console.warn('Frame detection error:', err);
      return null;
    }
  }

  public isReady(): boolean {
    return this.ready;
  }

  public dispose(): void {
    if (this.landmarker) {
      try {
        this.landmarker.close();
      } catch (e) {
        console.warn('Error closing hand landmarker:', e);
      }
      this.landmarker = null;
    }
    this.ready = false;
    this.initializingPromise = null;
    this.lastVideoTime = -1;
  }
}

// Export singleton instance for reuse across components
export const handLandmarkerService: HandLandmarkerService = new HandLandmarkerServiceImpl();
