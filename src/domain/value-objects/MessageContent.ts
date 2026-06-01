/**
 * Contenido de un mensaje, normalizado e independiente de la plataforma.
 *
 * Meta entrega contenido heterogéneo (texto, adjuntos de imagen/video/audio/archivo,
 * respuestas rápidas, etc.). Aquí se modela un subconjunto suficiente para recibir y
 * responder; se ampliará en la fase de implementación.
 */

export type AttachmentType = 'image' | 'video' | 'audio' | 'file';

export interface Attachment {
  readonly type: AttachmentType;
  readonly url: string;
}

export interface MessageContent {
  /** Texto del mensaje. Puede ser undefined si el mensaje solo trae adjuntos. */
  readonly text?: string;
  readonly attachments: readonly Attachment[];
}

export function textContent(text: string): MessageContent {
  return { text, attachments: [] };
}

export function attachmentContent(attachments: readonly Attachment[]): MessageContent {
  return { attachments };
}

export function isEmptyContent(content: MessageContent): boolean {
  return !content.text?.trim() && content.attachments.length === 0;
}
