export class FPSCounter {
  private frameCount = 0;
  private lastTime = performance.now();
  private currentFps = 0;

  public tick(now: number = performance.now()): number {
    this.frameCount++;
    const delta = now - this.lastTime;
    if (delta >= 1000) {
      this.currentFps = Math.round((this.frameCount * 1000) / delta);
      this.frameCount = 0;
      this.lastTime = now;
    }
    return this.currentFps;
  }

  public getFps(): number {
    return this.currentFps;
  }
}

/**
 * Creates a throttled loop function for camera inference to cap frame rate
 * at target FPS (e.g., 20-25 FPS) without starving the main thread.
 */
export function createFrameThrottler(targetFps: number = 22) {
  const minInterval = 1000 / targetFps;
  let lastExecTime = 0;

  return function shouldProcess(now: number = performance.now()): boolean {
    if (now - lastExecTime >= minInterval) {
      lastExecTime = now;
      return true;
    }
    return false;
  };
}
