/**
 * Ventana de mensajería de Meta: determina cuándo se puede enviar un mensaje libremente.
 *
 * Meta permite enviar mensajes de texto libres dentro de 24 horas posteriores al
 * último mensaje del usuario. Pasado ese tiempo, se requiere usar etiquetas ("message tags").
 */

/**
 * Tipo de etiqueta permitida para mensajes fuera de la ventana de 24h.
 * Estas etiquetas son predefinidas por Meta y no pueden elegirse arbitrariamente.
 */
export type MessageTag =
  | 'CONFIRMED_EVENT_UPDATE'
  | 'POST_PURCHASE_UPDATE'
  | 'ACCOUNT_UPDATE'
  | 'APPLICATION_UPDATE'
  | 'EXPIRATION_DATE_UPDATE'
  | 'FEATURE_FUNCTIONALITY_UPDATE'
  | 'TICKET_UPDATE'
  | 'SHIPPING_UPDATE'
  | 'RESERVATION_UPDATE'
  | 'ISSUE_RESOLUTION'
  | 'PAYMENT_UPDATE'
  | 'NON_PROMOTIONAL_MARKETING';

export interface MessagingWindow {
  /** Timestamp del último mensaje del usuario (trigger). */
  readonly lastUserMessageAt: number | null;
  /** Etiqueta a usar si está fuera de ventana. */
  readonly tag?: MessageTag;
}

/** Ventana 24h en milisegundos (24 * 60 * 60 * 1000 = 86400000). */
const WINDOW_24H_MS = 86_400_000;

/**
 * Determina si se puede enviar un mensaje dentro de la ventana de 24h.
 * La ventana se calcula desde el último mensaje del usuario (timestamp).
 *
 * @param lastUserMessageAt - Timestamp del último mensaje del usuario (null si nunca)
 * @param now - Timestamp actual
 * @returns true si está dentro de la ventana de 24h
 */
export function isInMessagingWindow(lastUserMessageAt: number | null, now: number): boolean {
  if (!lastUserMessageAt) return false;
  const elapsed = now - lastUserMessageAt;
  return elapsed <= WINDOW_24H_MS && elapsed >= 0;
}