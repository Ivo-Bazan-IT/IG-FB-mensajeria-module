import type { Clock } from '../../domain/ports/Clock.js';

/**
 * Reloj por defecto basado en el reloj del sistema.
 */
export class SystemClock implements Clock {
  now(): number {
    return Date.now();
  }
}
