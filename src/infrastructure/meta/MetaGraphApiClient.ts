import type {
  MetaApiClient,
  SendMessageCommand,
  SendMessageResult,
} from '../../domain/ports/MetaApiClient.js';
import { parseGraphApiError } from './GraphApiError.js';
import type { Logger } from '../../domain/ports/Logger.js';

export interface MetaGraphApiClientOptions {
  /** Versión de la Graph API, ej. 'v19.0'. */
  readonly graphVersion: string;
  /** Override de la base URL (útil en tests). Por defecto graph.facebook.com. */
  readonly baseUrl?: string;
  readonly logger: Logger;
  /** Inyectable para tests; por defecto el fetch global de Node 18+. */
  readonly fetchFn?: typeof fetch;
}

/**
 * Adaptador del puerto MetaApiClient sobre la Graph API usando `fetch` (Send API).
 *
 * Tanto Messenger como Instagram exponen el mismo endpoint `/{version}/me/messages`
 * autenticado con el access token de la cuenta. Soporta texto, adjuntos (imagen/video)
 * y messaging tipo con etiquetas para fuera de ventana de 24h.
 *
 * @see https://developers.facebook.com/docs/messenger-platform/send-messages
 */
export class MetaGraphApiClient implements MetaApiClient {
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;

  constructor(private readonly options: MetaGraphApiClientOptions) {
    this.baseUrl = options.baseUrl ?? 'https://graph.facebook.com';
    this.fetchFn = options.fetchFn ?? fetch;
  }

  async sendMessage(command: SendMessageCommand): Promise<SendMessageResult> {
    const { account, recipient, content, messagingType = 'RESPONSE', tag } = command;
    const url = `${this.baseUrl}/${this.options.graphVersion}/me/messages?access_token=${encodeURIComponent(account.accessToken)}`;

    const payload = {
      recipient: { id: recipient.value },
      message: this.buildMessagePayload(content),
      messaging_type: messagingType,
      ...(tag ? { tag } : {}),
    };

    const response = await this.fetchFn(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      this.options.logger.error('Fallo al enviar mensaje a la Graph API', {
        status: response.status,
        body: errorBody,
      });
      throw parseGraphApiError(response, errorBody);
    }

    const data = (await response.json()) as { message_id?: string };
    if (!data.message_id) {
      throw new Error('La Graph API no devolvió message_id');
    }

    return { externalMessageId: data.message_id };
  }

  /**
   * Construye el payload del mensaje para la Graph API.
   * Soporta texto, adjuntos (imagen/video) y combinaciones.
   */
  private buildMessagePayload(content: SendMessageCommand['content']): Record<string, unknown> {
    const message: Record<string, unknown> = {};

    if (content.text) {
      message.text = content.text;
    }

    const attachments = content.attachments;
    if (attachments.length > 0) {
      // Para un solo adjunto, usar el tipo específico
      if (attachments.length === 1) {
        const att = attachments[0]!;
        message.attachment = {
          type: att.type,
          payload: { url: att.url },
        };
      } else {
        // Para múltiples adjuntos, usar template
        message.attachment = {
          type: 'template',
          payload: {
            template_type: 'media',
            elements: attachments.map((att) => ({
              media_type: att.type,
              url: att.url,
            })),
          },
        };
      }
    }

    return message;
  }
}
