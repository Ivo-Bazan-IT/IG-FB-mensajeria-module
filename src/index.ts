/**
 * API público del módulo de mensajería de Meta.
 *
 * Punto de entrada único para las apps que integran el módulo. Re-exporta el composition
 * root, los contratos del dominio (para inyectar adaptadores propios) y los tipos públicos.
 */

// Composition root — lo que la mayoría de apps usan.
export {
  createMessagingModule,
  type MessagingModule,
  type MessagingModuleConfig,
} from './composition/createMessagingModule.js';

// Puertos (interfaces) — implementa estos para inyectar tu BD/cliente/logger.
export type { AccountRepository } from './domain/ports/AccountRepository.js';
export type { MessageRepository } from './domain/ports/MessageRepository.js';
export type {
  MetaApiClient,
  SendMessageCommand,
  SendMessageResult,
} from './domain/ports/MetaApiClient.js';
export type { Logger } from './domain/ports/Logger.js';
export type { IdGenerator } from './domain/ports/IdGenerator.js';
export type { Clock } from './domain/ports/Clock.js';

// Entidades y value objects del dominio.
export type { Account } from './domain/entities/Account.js';
export type { Conversation } from './domain/entities/Conversation.js';
export type { Message, MessageDirection } from './domain/entities/Message.js';
export {
  Platform,
  isPlatform,
} from './domain/value-objects/Platform.js';
export {
  createParticipantId,
  participantIdEquals,
  type ParticipantId,
} from './domain/value-objects/ParticipantId.js';
export {
  attachmentContent,
  isEmptyContent,
  textContent,
  type Attachment,
  type AttachmentType,
  type MessageContent,
} from './domain/value-objects/MessageContent.js';
export {
  type MessageTag,
  isInMessagingWindow,
} from './domain/value-objects/MessagingWindow.js';
export type { MessagingType } from './domain/ports/MetaApiClient.js';
export { GraphApiError } from './infrastructure/meta/GraphApiError.js';

// DTOs de los casos de uso.
export type { IncomingMessageDTO } from './application/dto/IncomingMessageDTO.js';
export type {
  SendMessageRequest,
  SendMessageResponse,
} from './application/dto/SendMessageRequest.js';
export type { WebhookVerificationParams } from './application/use-cases/VerifyWebhookSubscription.js';

// Adaptadores por defecto — exportados por si la app quiere reutilizarlos o componerlos.
export { ConsoleLogger } from './infrastructure/logging/ConsoleLogger.js';
export { MetaGraphApiClient } from './infrastructure/meta/MetaGraphApiClient.js';
export { WebhookParser } from './infrastructure/meta/WebhookParser.js';
export { SignatureVerifier } from './infrastructure/security/SignatureVerifier.js';
export { InMemoryAccountRepository } from './infrastructure/persistence/InMemoryAccountRepository.js';
export { InMemoryMessageRepository } from './infrastructure/persistence/InMemoryMessageRepository.js';
export { CryptoIdGenerator } from './infrastructure/system/CryptoIdGenerator.js';
export { SystemClock } from './infrastructure/system/SystemClock.js';
