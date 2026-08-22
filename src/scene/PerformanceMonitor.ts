export class PerformanceMonitor {
  private samples: number[] = [];
  private last = performance.now();
  private fps = 60;
  private lowSince = 0;

  tick(): number {
    const now = performance.now();
    const dt = now - this.last;
    this.last = now;
    if (dt > 0) {
      this.samples.push(1000 / dt);
      if (this.samples.length > 90) this.samples.shift();
      if (this.samples.length >= 10) {
        this.fps = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
      }
    }
    return this.fps;
  }

  get currentFps(): number {
    return this.fps;
  }

  isSustainedLow(): boolean {
    if (this.fps < 42) {
      if (this.lowSince === 0) this.lowSince = performance.now();
      return performance.now() - this.lowSince > 2000;
    }
    this.lowSince = 0;
    return false;
  }

  isHealthy(): boolean {
    return this.fps > 55;
  }
}
