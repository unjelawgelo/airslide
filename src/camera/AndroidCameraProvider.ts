import { CameraProvider } from './WebCameraProvider';
import { App } from '@capacitor/app';

export class AndroidCameraProvider implements CameraProvider {
  private stream: MediaStream | null = null;
  private currentVideoElement: HTMLVideoElement | null = null;
  private appStateListenerRemove: (() => void) | null = null;

  constructor() {
    this.setupAppLifecycle();
  }

  private setupAppLifecycle(): void {
    try {
      const handle = App.addListener('appStateChange', (state) => {
        if (!state.isActive) {
          // App went into background: mute/stop active tracks to save battery
          this.pauseStream();
        } else {
          // App returned to foreground: restart stream if video element was attached
          this.resumeStream();
        }
      });
      this.appStateListenerRemove = () => {
        handle.then((h) => h.remove()).catch(() => {});
      };
    } catch {
      // Running outside capacitor context
    }
  }

  private pauseStream(): void {
    if (this.stream) {
      this.stream.getVideoTracks().forEach((track) => {
        track.enabled = false;
      });
    }
  }

  private resumeStream(): void {
    if (this.stream) {
      this.stream.getVideoTracks().forEach((track) => {
        track.enabled = true;
      });
    } else if (this.currentVideoElement) {
      this.start(this.currentVideoElement).catch((err) => {
        console.warn('Failed to auto-resume Android camera stream:', err);
      });
    }
  }

  public async isAvailable(): Promise<boolean> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return false;
    }
    return true;
  }

  public async start(videoElement: HTMLVideoElement): Promise<MediaStream> {
    this.stop();
    this.currentVideoElement = videoElement;

    // Front-facing camera constraint for Android.
    // exposureMode + exposureCompensation boost brightness in dark rooms so MediaPipe
    // can detect the hand even with minimal ambient light.
    const constraints: MediaStreamConstraints = {
      audio: false,
      video: {
        facingMode: 'user',
        width: { ideal: 640, max: 1280 },
        height: { ideal: 480, max: 720 },
        frameRate: { ideal: 30, min: 15 },
        // @ts-ignore — advanced constraints not in all TypeScript lib typings
        advanced: [{ exposureMode: 'continuous' }, { exposureCompensation: 1.5 }],
      },
    };

    try {
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      videoElement.srcObject = this.stream;
      videoElement.setAttribute('playsinline', 'true');
      videoElement.muted = true;

      await new Promise<void>((resolve) => {
        videoElement.onloadedmetadata = () => {
          videoElement.play().catch(() => {});
          resolve();
        };
        setTimeout(resolve, 2000);
      });

      return this.stream;
    } catch (err: unknown) {
      console.error('Android camera start error:', err);
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`Android front camera error: ${message}`);
    }
  }

  public stop(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {
          console.warn('Error stopping Android camera track:', e);
        }
      });
      this.stream = null;
    }

    if (this.currentVideoElement) {
      this.currentVideoElement.srcObject = null;
      this.currentVideoElement = null;
    }
  }

  public getStream(): MediaStream | null {
    return this.stream;
  }

  public cleanup(): void {
    this.stop();
    if (this.appStateListenerRemove) {
      this.appStateListenerRemove();
      this.appStateListenerRemove = null;
    }
  }
}
