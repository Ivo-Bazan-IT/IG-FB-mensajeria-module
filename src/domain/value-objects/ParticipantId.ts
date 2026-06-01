import type { Platform } from './Platform.js';

/**
 * Identificador de un participante (el contacto externo o la cuenta) dentro de una plataforma.
 *
 * En Facebook Messenger es un PSID (Page-Scoped ID); en Instagram es un IGSID.
 * Se modela como value object para no confundir IDs entre plataformas.
 */
export interface ParticipantId {
  readonly platform: Platform;
  /** PSID (Facebook) o IGSID (Instagram). */
  readonly value: string;
}

export function createParticipantId(platform: Platform, value: string): ParticipantId {
  if (!value.trim()) {
    throw new Error('ParticipantId.value no puede estar vacío');
  }
  return { platform, value };
}

export function participantIdEquals(a: ParticipantId, b: ParticipantId): boolean {
  return a.platform === b.platform && a.value === b.value;
}
