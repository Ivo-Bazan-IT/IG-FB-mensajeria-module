import type { MessageContent } from '../../domain/value-objects/MessageContent.js';
import type { MessageTag } from '../../domain/value-objects/MessagingWindow.js';

/**
 * Petición para enviar una respuesta saliente, tal como la invoca la app integradora.
 * Entrada del caso de uso SendMessage.
 */
export interface SendMessageRequest {
  /** ID interno de la cuenta del módulo desde la que se responde. */
  readonly accountId: string;
  /** ID del destinatario (PSID/IGSID). */
  readonly recipientId: string;
  readonly content: MessageContent;
  /**
   * Etiqueta de mensaje (tag) para mensajes fuera de la ventana de 24h.
   * Requerido si el usuario no ha escrito en las últimas 24 horas.
   */
  readonly tag?: MessageTag;
}

export interface SendMessageResponse {
  readonly conversationId: string;
  readonly messageId: string;
  readonly externalMessageId: string;
}
