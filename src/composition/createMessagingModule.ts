import type { SendMessageRequest, SendMessageResponse } from '../application/dto/SendMessageRequest.js';
import { ReceiveIncomingMessage } from '../application/use-cases/ReceiveIncomingMessage.js';
import { SendMessage } from '../application/use-cases/SendMessage.js';
import {
  VerifyWebhookSubscription,
  type WebhookVerificationParams,
} from '../application/use-cases/VerifyWebhookSubscription.js';
import type { Message } from '../domain/entities/Message.js';
import type { AccountRepository } from '../domain/ports/AccountRepository.js';
import type { Clock } from '../domain/ports/Clock.js';
import type { IdGenerator } from '../domain/ports/IdGenerator.js';
import type { Logger } from '../domain/ports/Logger.js';
import type { MessageRepository } from '../domain/ports/MessageRepository.js';
import type { MetaApiClient } from '../domain/ports/MetaApiClient.js';
import { ConsoleLogger } from '../infrastructure/logging/ConsoleLogger.js';
import { MetaGraphApiClient } from '../infrastructure/meta/MetaGraphApiClient.js';
import { WebhookParser } from '../infrastructure/meta/WebhookParser.js';
import { InMemoryAccountRepository } from '../infrastructure/persistence/InMemoryAccountRepository.js';
import { InMemoryMessageRepository } from '../infrastructure/persistence/InMemoryMessageRepository.js';
import { SignatureVerifier } from '../infrastructure/security/SignatureVerifier.js';
import { CryptoIdGenerator } from '../infrastructure/system/CryptoIdGenerator.js';
import { SystemClock } from '../infrastructure/system/SystemClock.js';

/**
 * Configuración del módulo. Solo `appSecret` y `verifyToken` son obligatorios; el resto
 * son adaptadores opcionales que cada app puede inyectar para reemplazar los defaults
 * (in-memory + cliente fetch + console logger). Esta es la costura clave de portabilidad.
 */
export interface MessagingModuleConfig {
  /** App Secret de Meta — verifica la firma de los webhooks. */
  readonly appSecret: string;
  /** Token de verificación del handshake del webhook. */
  readonly verifyToken: string;
  /** Versión de la Graph API; por defecto 'v19.0'. */
  readonly graphVersion?: string;

  // Adaptadores inyectables (override de los defaults):
  readonly accounts?: AccountRepository;
  readonly messages?: MessageRepository;
  readonly metaClient?: MetaApiClient;
  readonly logger?: Logger;
  readonly idGenerator?: IdGenerator;
  readonly clock?: Clock;
  /** Callback opcional que se ejecuta al recibir cada mensaje entrante. */
  readonly onMessageReceived?: (message: Message) => void | Promise<void>;
}

/**
 * API público del módulo: lo que cada app integradora consume. Expone operaciones de
 * alto nivel (verificar/manejar webhook, enviar mensaje) sin acoplar a ningún framework.
 */
export interface MessagingModule {
  /**
   * Maneja el handshake GET de verificación del webhook. Devuelve el challenge a
   * responder en texto plano, o null si la verificación falla (la app responde 403).
   */
  verifyWebhook(params: WebhookVerificationParams): string | null;

  /**
   * Procesa un POST de webhook entrante. Verifica la firma sobre el body crudo, parsea
   * los eventos y persiste los mensajes. Devuelve los mensajes persistidos.
   * @throws si la firma es inválida.
   */
  handleWebhook(rawBody: string | Buffer, signatureHeader: string | undefined): Promise<Message[]>;

  /** Envía una respuesta saliente a un contacto. */
  sendMessage(request: SendMessageRequest): Promise<SendMessageResponse>;

  /** Acceso a los repositorios (útil para tests/seed y para listar conversaciones). */
  readonly accounts: AccountRepository;
  readonly messages: MessageRepository;
}

/**
 * Factory de composición (composition root). Ensambla puertos y adaptadores, cablea los
 * casos de uso y devuelve el API público. Llamar una vez al iniciar la app.
 */
export function createMessagingModule(config: MessagingModuleConfig): MessagingModule {
  const logger = config.logger ?? new ConsoleLogger();
  const ids = config.idGenerator ?? new CryptoIdGenerator();
  const clock = config.clock ?? new SystemClock();

  const accounts = config.accounts ?? new InMemoryAccountRepository();
  const messages = config.messages ?? new InMemoryMessageRepository(ids, clock);
  const metaClient =
    config.metaClient ??
    new MetaGraphApiClient({ graphVersion: config.graphVersion ?? 'v19.0', logger });

  const signatureVerifier = new SignatureVerifier(config.appSecret);
  const webhookParser = new WebhookParser();

  const receiveIncoming = new ReceiveIncomingMessage({
    accounts,
    messages,
    ids,
    clock,
    logger,
    onMessageReceived: config.onMessageReceived ?? ((_msg: Message) => undefined),
  });
  const sendMessageUseCase = new SendMessage({ accounts, messages, metaClient, ids, clock, logger });
  const verifyWebhookUseCase = new VerifyWebhookSubscription({
    verifyToken: config.verifyToken,
    logger,
  });

  return {
    accounts,
    messages,

    verifyWebhook: (params) => verifyWebhookUseCase.execute(params),

    async handleWebhook(rawBody, signatureHeader) {
      if (!signatureVerifier.verify(rawBody, signatureHeader)) {
        throw new Error('Firma de webhook inválida');
      }

      const body = JSON.parse(typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8'));
      const incoming = webhookParser.parse(body);

      const persisted: Message[] = [];
      for (const dto of incoming) {
        const message = await receiveIncoming.execute(dto);
        if (message) persisted.push(message);
      }
      return persisted;
    },

    sendMessage: (request) => sendMessageUseCase.execute(request),
  };
}