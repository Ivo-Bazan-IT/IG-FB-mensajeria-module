import type { Clock } from '../src/domain/ports/Clock.js';
import type { IdGenerator } from '../src/domain/ports/IdGenerator.js';

/** IdGenerator determinista: id-1, id-2, ... */
export class SequentialIdGenerator implements IdGenerator {
  private counter = 0;
  generate(): string {
    this.counter += 1;
    return `id-${this.counter}`;
  }
}

/** Clock fijo para tests. */
export class FixedClock implements Clock {
  constructor(private value = 1_700_000_000_000) {}
  now(): number {
    return this.value;
  }
  set(value: number): void {
    this.value = value;
  }
}
