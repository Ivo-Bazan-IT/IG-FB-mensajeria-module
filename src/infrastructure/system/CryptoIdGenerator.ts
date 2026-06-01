import { randomUUID } from 'node:crypto';

import type { IdGenerator } from '../../domain/ports/IdGenerator.js';

/**
 * Generador de IDs por defecto basado en UUID v4 (crypto nativo de Node).
 */
export class CryptoIdGenerator implements IdGenerator {
  generate(): string {
    return randomUUID();
  }
}
