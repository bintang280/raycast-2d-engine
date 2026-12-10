export interface FrameMetrics {
  readonly fps: number;
  readonly deltaTime: number;
  readonly elapsedTime: number;
}

export type FrameCallback = (metrics: FrameMetrics) => void;

export class RenderLoop {
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private startTimestamp = 0;
  private frameCount = 0;
  private fpsAccumulator = 0;
  private currentFps = 60;
  private readonly onFrame: FrameCallback;

  constructor(onFrame: FrameCallback) {
    this.onFrame = onFrame;
  }

  public start(): void {
    if (this.rafId !== null) return;
    const now = performance.now();
    this.lastTimestamp = now;
    this.startTimestamp = now;
    this.rafId = requestAnimationFrame(this.tick);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private tick = (timestamp: number): void => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    // Batasi deltaTime maksimal 0.1 detik agar simulasi tetap stabil saat berpindah tab
    const deltaTime = Math.min(rawDt, 0.1);
    this.lastTimestamp = timestamp;

    this.frameCount++;
    this.fpsAccumulator += rawDt;
    if (this.fpsAccumulator >= 0.25) {
      this.currentFps = Math.round(this.frameCount / this.fpsAccumulator);
      this.frameCount = 0;
      this.fpsAccumulator = 0;
    }

    this.onFrame({
      fps: this.currentFps,
      deltaTime,
      elapsedTime: (timestamp - this.startTimestamp) / 1000,
    });

    this.rafId = requestAnimationFrame(this.tick);
  };
}
