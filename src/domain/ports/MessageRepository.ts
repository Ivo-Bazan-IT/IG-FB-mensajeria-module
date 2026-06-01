import type { Conversation } from '../entities/Conversation.js';
import type { Message } from '../entities/Message.js';
import type { ParticipantId } from '../value-objects/ParticipantId.js';

/**
 * Puerto de persistencia de conversaciones y mensajes.
 *
 * Agrupa ambos porque en la práctica se guardan juntos (un mensaje siempre pertenece
 * a una conversación). La implementación concreta decide el almacenamiento.
 */
export interface MessageRepository {
  /**
   * Devuelve la conversación existente entre la cuenta y el contacto, o la crea si no existe.
   * Centraliza aquí la lógica de "find or create" para que los casos de uso no la repitan.
   */
  findOrCreateConversation(accountId: string, contact: ParticipantId): Promise<Conversation>;

  findConversationById(id: string): Promise<Conversation | null>;

  saveMessage(message: Message): Promise<void>;

  /** Actualiza una conversación existente (ej. para actualizar lastMessageAt). */
  updateConversation(conversation: Conversation): Promise<void>;

  listMessages(conversationId: string): Promise<readonly Message[]>;

  /** Busca un mensaje ya persistido por su ID externo de Meta (mid). Para deduplicar eventos. */
  findByExternalId(externalId: string): Promise<Message | null>;
}
