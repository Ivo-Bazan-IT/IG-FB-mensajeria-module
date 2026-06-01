import type { MessageContent } from '../value-objects/MessageContent.js';
import type { ParticipantId } from '../value-objects/ParticipantId.js';
import type { Platform } from '../value-objects/Platform.js';

/**
 * Dirección del mensaje respecto de la cuenta logueada.
 * - inbound: lo envió el contacto y lo recibimos por webhook.
 * - outbound: lo enviamos nosotros vía Send API.
 */
export type MessageDirection = 'inbound' | 'outbound';

/**
 * Un mensaje individual dentro de una conversación, normalizado entre plataformas.
 */
export interface Message {
  /** ID interno del módulo. */
  readonly id: string;
  /** ID del mensaje en Meta (`mid`), si está disponible. Útil para deduplicar. */
  readonly externalId?: string;
  readonly conversationId: string;
  readonly platform: Platform;
  readonly direction: MessageDirection;
  /** Quién envía. */
  readonly from: ParticipantId;
  /** Quién recibe. */
  readonly to: ParticipantId;
  readonly content: MessageContent;
  /** Epoch en milisegundos del evento, según Meta o el momento de envío. */
  readonly timestamp: number;
}
