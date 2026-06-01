import type { Message } from '../../domain/entities/Message.js';
import type { AccountRepository } from '../../domain/ports/AccountRepository.js';
import type { Clock } from '../../domain/ports/Clock.js';
import type { IdGenerator } from '../../domain/ports/IdGenerator.js';
import type { Logger } from '../../domain/ports/Logger.js';
import type { MessageRepository } from '../../domain/ports/MessageRepository.js';
import type { MetaApiClient } from '../../domain/ports/MetaApiClient.js';
import { isEmptyContent } from '../../domain/value-objects/MessageContent.js';
import type { MessageTag } from '../../domain/value-objects/MessagingWindow.js';
import { isInMessagingWindow } from '../../domain/value-objects/MessagingWindow.js';
import { createParticipantId } from '../../domain/value-objects/ParticipantId.js';
import { GraphApiError } from '../../infrastructure/meta/GraphApiError.js';
import type { SendMessageRequest, SendMessageResponse } from '../dto/SendMessageRequest.js';

export interface SendMessageDeps {
  readonly accounts: AccountRepository;
  readonly messages: MessageRepository;
  readonly metaClient: MetaApiClient;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  readonly logger: Logger;
  /** Máximo número de reintentos para errores transitorios. */
  readonly maxRetries?: number;
}

/**
 * Caso de uso: enviar una respuesta saliente a un contacto y persistirla.
 *
 * Resuelve la cuenta, envía vía MetaApiClient (Send API) y guarda el mensaje outbound
 * con el message_id devuelto por Meta.
 *
 * Características implementadas:
 *  - Validación de ventana de 24h / etiquetas de mensaje de Meta.
 *  - Reintentos automáticos para errores transitorios (rate limit, errores 5xx).
 *  - Manejo de errores de token expirado.
 */
export class SendMessage {
  constructor(private readonly deps: SendMessageDeps) {}

  async execute(request: SendMessageRequest): Promise<SendMessageResponse> {
    const { accounts, messages, metaClient, ids, clock, logger, maxRetries = 3 } = this.deps;

    if (isEmptyContent(request.content)) {
      throw new Error('No se puede enviar un mensaje sin texto ni adjuntos');
    }

    const account = await accounts.findById(request.accountId);
    if (!account) {
      throw new Error(`Cuenta no encontrada: ${request.accountId}`);
    }

    const recipient = createParticipantId(account.platform, request.recipientId);

    // Obtener conversación para validar la ventana de mensajería
    const conversation = await messages.findOrCreateConversation(account.id, recipient);

    // Determinar messaging_type según la ventana 24h
    const now = clock.now();
    const inWindow = isInMessagingWindow(conversation.lastMessageAt, now);
    const messagingType = inWindow ? 'RESPONSE' : 'MESSAGE_TAG';
    const messageTag = request.tag;

    // Validar que se proporcione tag si está fuera de ventana
    if (!inWindow && !messageTag) {
      throw new Error(
        'Fuera de la ventana de 24h. Proporcione una etiqueta de mensaje ' +
          '(tag) para mensajes fuera de ventana, o espere una respuesta del usuario.',
      );
    }

    // Envío con reintentos
    let attempts = 0;
    let lastError: Error | undefined;

    while (attempts <= maxRetries) {
      try {
        const result = await metaClient.sendMessage({
          account,
          recipient,
          content: request.content,
          messagingType,
          ...(messageTag ? { tag: messageTag } : {}),
        });

        const message: Message = {
          id: ids.generate(),
          externalId: result.externalMessageId,
          conversationId: conversation.id,
          platform: account.platform,
          direction: 'outbound',
          from: createParticipantId(account.platform, account.externalId),
          to: recipient,
          content: request.content,
          timestamp: now,
        };

        await messages.saveMessage(message);
        logger.info('Mensaje saliente enviado y persistido', {
          conversationId: conversation.id,
          messageId: message.id,
          externalMessageId: result.externalMessageId,
        });

        return {
          conversationId: conversation.id,
          messageId: message.id,
          externalMessageId: result.externalMessageId,
        };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // No reintentar errores de token o errores no transitorios
        if (error instanceof GraphApiError && (!error.isTransient || error.isTokenError)) {
          throw error;
        }

        attempts++;
        if (attempts <= maxRetries) {
          // Backoff exponencial: 100ms, 200ms, 400ms...
          const delay = 100 * 2 ** (attempts - 1);
          await new Promise((resolve) => setTimeout(resolve, delay));
          logger.warn('Reintento de envío de mensaje', { attempts, maxRetries, error: lastError.message });
        }
      }
    }

    throw lastError ?? new Error('Fallo al enviar mensaje después de reintentos');
  }
}
