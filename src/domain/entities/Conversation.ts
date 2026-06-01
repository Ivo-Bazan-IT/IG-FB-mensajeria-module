import type { ParticipantId } from '../value-objects/ParticipantId.js';
import type { Platform } from '../value-objects/Platform.js';

/**
 * Hilo de mensajería entre la cuenta logueada y un contacto externo en una plataforma.
 *
 * Una conversación queda determinada por (account, contacto, plataforma). El módulo la
 * usa para agrupar mensajes inbound/outbound y para resolver a qué cuenta responder.
 */
export interface Conversation {
  /** ID interno del módulo. */
  readonly id: string;
  readonly platform: Platform;
  /** Cuenta del módulo dueña de la conversación. */
  readonly accountId: string;
  /** Contacto externo (PSID/IGSID). */
  readonly contact: ParticipantId;
  readonly createdAt: number;
  readonly lastMessageAt: number;
}
