import type { Account } from '../../domain/entities/Account.js';
import type { AccountRepository } from '../../domain/ports/AccountRepository.js';
import type { Platform } from '../../domain/value-objects/Platform.js';

/**
 * Implementación in-memory del AccountRepository, pensada para arrancar/test rápido.
 * Cada app reemplaza esto por su BD real implementando el puerto.
 */
export class InMemoryAccountRepository implements AccountRepository {
  private readonly byId = new Map<string, Account>();

  constructor(seed: readonly Account[] = []) {
    for (const account of seed) {
      this.byId.set(account.id, account);
    }
  }

  async findById(id: string): Promise<Account | null> {
    return this.byId.get(id) ?? null;
  }

  async findByExternalId(platform: Platform, externalId: string): Promise<Account | null> {
    for (const account of this.byId.values()) {
      if (account.platform === platform && account.externalId === externalId) {
        return account;
      }
    }
    return null;
  }

  async save(account: Account): Promise<void> {
    this.byId.set(account.id, account);
  }
}
