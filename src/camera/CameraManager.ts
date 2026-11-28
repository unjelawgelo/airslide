import { Capacitor } from '@capacitor/core';
import { CameraProvider, WebCameraProvider } from './WebCameraProvider';
import { AndroidCameraProvider } from './AndroidCameraProvider';

export class CameraManager {
  private static instance: CameraManager;
  private provider: CameraProvider;

  private constructor() {
    const isNative = Capacitor.isNativePlatform();
    const platform = Capacitor.getPlatform();

    if (isNative || platform === 'android') {
      this.provider = new AndroidCameraProvider();
    } else {
      this.provider = new WebCameraProvider();
    }
  }

  public static getInstance(): CameraManager {
    if (!CameraManager.instance) {
      CameraManager.instance = new CameraManager();
    }
    return CameraManager.instance;
  }

  public getProvider(): CameraProvider {
    return this.provider;
  }
}
