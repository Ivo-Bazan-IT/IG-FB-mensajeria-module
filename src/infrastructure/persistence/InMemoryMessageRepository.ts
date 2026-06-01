import type { Conversation } from '../../domain/entities/Conversation.js';
import type { Message } from '../../domain/entities/Message.js';
import type { Clock } from '../../domain/ports/Clock.js';
import type { IdGenerator } from '../../domain/ports/IdGenerator.js';
import type { MessageRepository } from '../../domain/ports/MessageRepository.js';
import {
  participantIdEquals,
  type ParticipantId,
} from '../../domain/value-objects/ParticipantId.js';

/**
 * Implementación in-memory del MessageRepository.
 *
 * Necesita IdGenerator y Clock para materializar conversaciones nuevas en
 * findOrCreateConversation; se inyectan para mantener el comportamiento determinista.
 */
export class InMemoryMessageRepository implements MessageRepository {
  private readonly conversations = new Map<string, Conversation>();
  private readonly messagesByConversation = new Map<string, Message[]>();

  constructor(
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async findOrCreateConversation(
    accountId: string,
    contact: ParticipantId,
  ): Promise<Conversation> {
    for (const conversation of this.conversations.values()) {
      if (
        conversation.accountId === accountId &&
        participantIdEquals(conversation.contact, contact)
      ) {
        return conversation;
      }
    }

    const now = this.clock.now();
    const conversation: Conversation = {
      id: this.ids.generate(),
      platform: contact.platform,
      accountId,
      contact,
      createdAt: now,
      lastMessageAt: now,
    };
    this.conversations.set(conversation.id, conversation);
    this.messagesByConversation.set(conversation.id, []);
    return conversation;
  }

  async findConversationById(id: string): Promise<Conversation | null> {
    return this.conversations.get(id) ?? null;
  }

  async saveMessage(message: Message): Promise<void> {
    const list = this.messagesByConversation.get(message.conversationId) ?? [];
    list.push(message);
    this.messagesByConversation.set(message.conversationId, list);
  }

  async listMessages(conversationId: string): Promise<readonly Message[]> {
    return [...(this.messagesByConversation.get(conversationId) ?? [])];
  }

  async findByExternalId(externalId: string): Promise<Message | null> {
    for (const messages of this.messagesByConversation.values()) {
      const found = messages.find((m) => m.externalId === externalId);
      if (found) return found;
    }
    return null;
  }

  async updateConversation(conversation: Conversation): Promise<void> {
    this.conversations.set(conversation.id, conversation);
  }
}
