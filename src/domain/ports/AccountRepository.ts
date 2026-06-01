import type { Account } from '../entities/Account.js';
import type { Platform } from '../value-objects/Platform.js';

/**
 * Puerto de persistencia de cuentas logueadas.
 *
 * El dominio define el contrato; la infraestructura provee la implementación
 * (in-memory por defecto, BD real en cada app).
 */
export interface AccountRepository {
  findById(id: string): Promise<Account | null>;

  /**
   * Resuelve la cuenta a partir del ID externo de Meta que llega en el webhook
   * (`entry[].id`). Necesario para saber con qué token responder.
   */
  findByExternalId(platform: Platform, externalId: string): Promise<Account | null>;

  save(account: Account): Promise<void>;
}
