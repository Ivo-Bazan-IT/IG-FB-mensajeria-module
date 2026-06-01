import type { Message } from '../../domain/entities/Message.js';
import type { AccountRepository } from '../../domain/ports/AccountRepository.js';
import type { Clock } from '../../domain/ports/Clock.js';
import type { IdGenerator } from '../../domain/ports/IdGenerator.js';
import type { Logger } from '../../domain/ports/Logger.js';
import type { MessageRepository } from '../../domain/ports/MessageRepository.js';
import {
  createParticipantId,
  participantIdEquals,
} from '../../domain/value-objects/ParticipantId.js';
import type { IncomingMessageDTO } from '../dto/IncomingMessageDTO.js';

export interface ReceiveIncomingMessageDeps {
  readonly accounts: AccountRepository;
  readonly messages: MessageRepository;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  readonly logger: Logger;
  /** Callback para reaccionar a mensajes entrantes; undefined para omitir. */
  readonly onMessageReceived?: ((message: Message) => void | Promise<void>) | undefined;
}

/**
 * Caso de uso: procesar un mensaje entrante ya normalizado (proveniente del webhook).
 *
 * Resuelve la cuenta destino, ubica/crea la conversación y persiste el mensaje inbound.
 * Devuelve el mensaje persistido (o null si la cuenta no está registrada o es un duplicado).
 *
 * Características implementadas:
 *  - Deduplicado por externalMessageId (Meta puede reenviar el mismo evento).
 *  - Callback opcional para que la app reaccione (auto-responder, etc.).
 *  - Actualización de lastMessageAt en la conversación.
 */
export class ReceiveIncomingMessage {
  constructor(private readonly deps: ReceiveIncomingMessageDeps) {}

  async execute(dto: IncomingMessageDTO): Promise<Message | null> {
    const { accounts, messages, ids, clock, logger, onMessageReceived } = this.deps;

    const account = await accounts.findByExternalId(dto.platform, dto.accountExternalId);
    if (!account) {
      logger.warn('Mensaje entrante para una cuenta no registrada', {
        platform: dto.platform,
        accountExternalId: dto.accountExternalId,
      });
      return null;
    }

    // Deduplicación: si ya existe un mensaje con el mismo externalId, lo ignoramos
    if (dto.externalMessageId) {
      const existing = await messages.findByExternalId(dto.externalMessageId);
      if (existing) {
        logger.debug('Mensaje entrante duplicado ignorado', { externalMessageId: dto.externalMessageId });
        return null;
      }
    }

    const sender = createParticipantId(dto.platform, dto.senderId);
    const conversation = await messages.findOrCreateConversation(account.id, sender);

    const message: Message = {
      id: ids.generate(),
      ...(dto.externalMessageId !== undefined ? { externalId: dto.externalMessageId } : {}),
      conversationId: conversation.id,
      platform: dto.platform,
      direction: 'inbound',
      from: sender,
      to: createParticipantId(dto.platform, account.externalId),
      content: dto.content,
      timestamp: dto.timestamp,
    };

    await messages.saveMessage(message);

    // Actualizar lastMessageAt de la conversación
    await messages.updateConversation({
      ...conversation,
      lastMessageAt: message.timestamp,
    });

    logger.info('Mensaje entrante persistido', {
      conversationId: conversation.id,
      messageId: message.id,
    });

    // Ejecutar callback de la app integradora (si existe)
    if (onMessageReceived) {
      await onMessageReceived(message);
    }

    return message;
  }
}
