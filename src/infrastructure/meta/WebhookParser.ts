import type { IncomingMessageDTO } from '../../application/dto/IncomingMessageDTO.js';
import {
  attachmentContent,
  textContent,
  type Attachment,
  type AttachmentType,
} from '../../domain/value-objects/MessageContent.js';
import { Platform } from '../../domain/value-objects/Platform.js';

/**
 * Tipos mínimos del payload de webhook de Meta (Messenger e Instagram comparten forma).
 * Solo se modela lo necesario para extraer mensajes entrantes; se ampliará más adelante.
 *
 * @see https://developers.facebook.com/docs/messenger-platform/webhooks
 */
interface RawWebhookBody {
  object?: string; // 'page' (Messenger) | 'instagram'
  entry?: RawEntry[];
}

interface RawEntry {
  id?: string; // Page ID o IG User ID (cuenta destino)
  time?: number;
  messaging?: RawMessagingEvent[];
}

interface RawMessagingEvent {
  sender?: { id?: string };
  recipient?: { id?: string };
  timestamp?: number;
  message?: {
    mid?: string;
    text?: string;
    attachments?: Array<{ type?: string; payload?: { url?: string } }>;
    is_echo?: boolean;
  };
}

/**
 * Normaliza el payload crudo de un webhook de Meta a una lista de IncomingMessageDTO.
 *
 * Distingue la plataforma por el campo `object` (`instagram` ⇒ Instagram; resto ⇒ Facebook).
 * Ignora eventos que no son mensajes de usuario (echos, entregas, lecturas, etc.).
 */
export class WebhookParser {
  parse(body: unknown): IncomingMessageDTO[] {
    const raw = body as RawWebhookBody;
    if (!raw || !Array.isArray(raw.entry)) return [];

    const platform = raw.object === 'instagram' ? Platform.Instagram : Platform.Facebook;
    const result: IncomingMessageDTO[] = [];

    for (const entry of raw.entry) {
      const accountExternalId = entry.id;
      if (!accountExternalId || !Array.isArray(entry.messaging)) continue;

      for (const event of entry.messaging) {
        const dto = this.toDTO(platform, accountExternalId, event);
        if (dto) result.push(dto);
      }
    }

    return result;
  }

  private toDTO(
    platform: Platform,
    accountExternalId: string,
    event: RawMessagingEvent,
  ): IncomingMessageDTO | null {
    const message = event.message;
    const senderId = event.sender?.id;

    // Solo nos interesan mensajes entrantes reales (no echos de nuestros propios envíos).
    if (!message || message.is_echo || !senderId) return null;

    const attachments = this.mapAttachments(message.attachments);
    const content =
      message.text !== undefined ? textContent(message.text) : attachmentContent(attachments);

    return {
      platform,
      accountExternalId,
      senderId,
      ...(message.mid !== undefined ? { externalMessageId: message.mid } : {}),
      content,
      timestamp: event.timestamp ?? 0,
    };
  }

  private mapAttachments(
    raw: Array<{ type?: string; payload?: { url?: string } }> | undefined,
  ): Attachment[] {
    if (!Array.isArray(raw)) return [];
    const allowed: AttachmentType[] = ['image', 'video', 'audio', 'file'];
    const result: Attachment[] = [];
    for (const a of raw) {
      const url = a.payload?.url;
      const type = a.type as AttachmentType | undefined;
      if (url && type && allowed.includes(type)) {
        result.push({ type, url });
      }
    }
    return result;
  }
}
