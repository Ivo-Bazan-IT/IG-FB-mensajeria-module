import type { MessageContent } from '../../domain/value-objects/MessageContent.js';
import type { Platform } from '../../domain/value-objects/Platform.js';

/**
 * Representación normalizada de un mensaje entrante, ya extraído del payload crudo
 * del webhook de Meta por el WebhookParser. Es la entrada del caso de uso
 * ReceiveIncomingMessage, independiente del formato propio de cada plataforma.
 */
export interface IncomingMessageDTO {
  readonly platform: Platform;
  /** ID externo de la cuenta destino (`entry[].id`): Page ID o IG User ID. */
  readonly accountExternalId: string;
  /** Remitente (PSID/IGSID). */
  readonly senderId: string;
  /** ID del mensaje en Meta (`mid`), para deduplicar. */
  readonly externalMessageId?: string;
  readonly content: MessageContent;
  /** Epoch en milisegundos del evento. */
  readonly timestamp: number;
}
