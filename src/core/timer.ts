import { Check } from './model';
// Clock is injected so timing is independent from rendering and platform.
export class RehearsalClock {
  times: Record<string, number> = {};
  checks: Check[] = [];
  visited = new Set<string>();
  private started: number | null = null;
  constructor(
    public pageId: string,
    private now: () => number = () => performance.now(),
  ) {
    this.visited.add(pageId);
  }
  get running() {
    return this.started !== null;
  }
  resume() {
    if (!this.running) this.started = this.now();
  }
  pause() {
    if (this.started !== null) {
      this.times[this.pageId] = (this.times[this.pageId] || 0) + Math.max(0, this.now() - this.started);
      this.started = null;
    }
  }
  move(pageId: string) {
    const running = this.running;
    this.pause();
    this.pageId = pageId;
    this.visited.add(pageId);
    if (running) this.resume();
  }
  snapshot() {
    const times = { ...this.times };
    if (this.started !== null) times[this.pageId] = (times[this.pageId] || 0) + Math.max(0, this.now() - this.started);
    return { times, total: Object.values(times).reduce((a, b) => a + b, 0) };
  }
  check() {
    this.checks.push({ pageId: this.pageId, at: this.snapshot().total });
  }
}
