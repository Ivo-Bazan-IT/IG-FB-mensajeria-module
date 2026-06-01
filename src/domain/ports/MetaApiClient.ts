import type { Account } from '../entities/Account.js';
import type { MessageContent } from '../value-objects/MessageContent.js';
import type { ParticipantId } from '../value-objects/ParticipantId.js';
import type { MessageTag } from '../value-objects/MessagingWindow.js';

/**
 * Tipo de messaging según la Graph API.
 * - RESPONSE: dentro de ventana de 24h
 * - MESSAGE_TAG: fuera de ventana, requiere etiqueta
 * - UPDATE: actualización de mensaje
 */
export type MessagingType = 'RESPONSE' | 'MESSAGE_TAG' | 'UPDATE';

/**
 * Comando para enviar un mensaje saliente a través de la Graph API de Meta.
 */
export interface SendMessageCommand {
  /** Cuenta logueada desde la que se envía (aporta token y plataforma). */
  readonly account: Account;
  /** Destinatario (PSID/IGSID). */
  readonly recipient: ParticipantId;
  readonly content: MessageContent;
  /** Tipo de messaging (RESPONSE o MESSAGE_TAG). */
  readonly messagingType?: MessagingType;
  /** Etiqueta de mensaje si fuera de ventana de 24h. */
  readonly tag?: MessageTag;
}

/**
 * Resultado del envío devuelto por Meta.
 */
export interface SendMessageResult {
  /** ID del mensaje en Meta (`message_id`). */
  readonly externalMessageId: string;
}

/**
 * Puerto hacia la Graph API de Meta (Send API).
 *
 * Aísla el dominio/aplicación del transporte HTTP concreto. El adaptador por defecto
 * (MetaGraphApiClient) lo implementa con `fetch`; las apps pueden inyectar el suyo
 * (p. ej. con reintentos, colas o un mock en tests).
 */
export interface MetaApiClient {
  sendMessage(command: SendMessageCommand): Promise<SendMessageResult>;
}
