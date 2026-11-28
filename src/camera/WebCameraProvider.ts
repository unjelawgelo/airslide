export interface CameraProvider {
  start(videoElement: HTMLVideoElement): Promise<MediaStream>;
  stop(): void;
  isAvailable(): Promise<boolean>;
  getStream(): MediaStream | null;
}

export class WebCameraProvider implements CameraProvider {
  private stream: MediaStream | null = null;
  private currentVideoElement: HTMLVideoElement | null = null;

  public async isAvailable(): Promise<boolean> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return false;
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.some((device) => device.kind === 'videoinput');
    } catch {
      return false;
    }
  }

  public async start(videoElement: HTMLVideoElement): Promise<MediaStream> {
    this.stop();
    this.currentVideoElement = videoElement;

    // Prefer front/user camera with balanced 640x480 resolution for low CPU footprint.
    // exposureMode + exposureCompensation help in dark environments by letting the camera
    // auto-expose aggressively so MediaPipe can still pick up the hand silhouette.
    const constraints: MediaStreamConstraints = {
      audio: false,
      video: {
        facingMode: 'user',
        width: { ideal: 640, min: 320, max: 1280 },
        height: { ideal: 480, min: 240, max: 720 },
        frameRate: { ideal: 30, min: 15, max: 30 },
        // @ts-ignore — advanced constraints are not in all TypeScript lib typings
        advanced: [{ exposureMode: 'continuous' }, { exposureCompensation: 1.5 }],
      },
    };

    try {
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      videoElement.srcObject = this.stream;
      videoElement.setAttribute('playsinline', 'true');
      videoElement.muted = true;

      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          resolve(); // Resolve even if onloadedmetadata takes long
        }, 3000);

        videoElement.onloadedmetadata = () => {
          clearTimeout(timeout);
          videoElement
            .play()
            .then(() => resolve())
            .catch((err) => {
              console.warn('Video play interrupted:', err);
              resolve();
            });
        };
        videoElement.onerror = (e) => {
          clearTimeout(timeout);
          reject(new Error(`Video stream error: ${e}`));
        };
      });

      return this.stream;
    } catch (err: unknown) {
      console.error('Error opening webcam stream:', err);
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`Webcam access error: ${message}`);
    }
  }

  public stop(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {
          console.warn('Error stopping track:', e);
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
}
