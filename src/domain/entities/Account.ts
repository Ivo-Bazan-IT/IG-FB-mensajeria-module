import type { Platform } from '../value-objects/Platform.js';

/**
 * Cuenta logueada sobre la que el módulo recibe y responde mensajes.
 *
 * Representa una Página de Facebook o una cuenta de Instagram Business/Creator ya
 * autenticada. El flujo de OAuth/login queda fuera de alcance: se asume que el
 * `accessToken` ya fue obtenido por la app que integra el módulo.
 */
export interface Account {
  /** ID interno del módulo (clave en el repositorio). */
  readonly id: string;
  readonly platform: Platform;
  /**
   * ID de la cuenta en Meta: Page ID (Facebook) o IG User ID (Instagram).
   * Es el destinatario que aparece en `entry[].id` del webhook.
   */
  readonly externalId: string;
  /** Page Access Token o token de IG con permisos de mensajería. */
  readonly accessToken: string;
  readonly displayName?: string;
}
