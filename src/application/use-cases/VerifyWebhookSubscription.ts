import type { Logger } from '../../domain/ports/Logger.js';

export interface VerifyWebhookSubscriptionDeps {
  /** Token que la app registró en Meta y que Meta reenvía como `hub.verify_token`. */
  readonly verifyToken: string;
  readonly logger: Logger;
}

/**
 * Parámetros del handshake de verificación de webhook que Meta envía por GET.
 * (Los nombres incluyen punto en la query original: `hub.mode`, etc.)
 */
export interface WebhookVerificationParams {
  readonly mode: string | undefined;
  readonly token: string | undefined;
  readonly challenge: string | undefined;
}

/**
 * Caso de uso: responder al handshake de suscripción de webhook de Meta.
 *
 * Cuando configuras el webhook, Meta hace GET con `hub.mode=subscribe`,
 * `hub.verify_token=<tu token>` y `hub.challenge=<reto>`. Debes devolver el challenge
 * en texto plano si el token coincide.
 *
 * @returns el challenge a devolver, o null si la verificación falla.
 */
export class VerifyWebhookSubscription {
  constructor(private readonly deps: VerifyWebhookSubscriptionDeps) {}

  execute(params: WebhookVerificationParams): string | null {
    const { verifyToken, logger } = this.deps;

    if (params.mode === 'subscribe' && params.token === verifyToken) {
      return params.challenge ?? null;
    }

    logger.warn('Verificación de webhook fallida', { mode: params.mode });
    return null;
  }
}
