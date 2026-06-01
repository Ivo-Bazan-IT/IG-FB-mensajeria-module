/**
 * Plataforma de mensajería de Meta sobre la que opera el módulo.
 *
 * Ambas se consumen a través de la misma Graph API pero difieren en
 * los IDs de participante (PSID vs IGSID) y en algunos campos del payload.
 */
export const Platform = {
  Facebook: 'facebook',
  Instagram: 'instagram',
} as const;

export type Platform = (typeof Platform)[keyof typeof Platform];

export function isPlatform(value: unknown): value is Platform {
  return value === Platform.Facebook || value === Platform.Instagram;
}
