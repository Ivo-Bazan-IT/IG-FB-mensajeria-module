/**
 * Errores específicos de la Graph API de Meta, con códigos y semánticas.
 */

export type GraphApiErrorCode =
  | 4
  | 100
  | 190
  | 200
  | 400
  | 500
  | 1001;

/**
 * Error de la Graph API con información estructurada para manejo de reintentos.
 */
export class GraphApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: GraphApiErrorCode | null = null,
    public readonly isTransient: boolean = false,
    public readonly isTokenError: boolean = false,
  ) {
    super(message);
    this.name = 'GraphApiError';
  }
}

/**
 * Parsea el cuerpo de error de la Graph API y devuelve un GraphApiError tipado.
 */
export function parseGraphApiError(response: Response, body: string): GraphApiError {
  let parsed: { error?: { code?: number; message?: string; type?: string } } = {};
  try {
    parsed = JSON.parse(body);
  } catch {
    // Si no es JSON, usamos el body como mensaje
  }

  const fbError = parsed.error;
  const code = (fbError?.code as GraphApiErrorCode) ?? null;
  const isTokenError = code === 190; // Access token expired/invalid
  const isTransient = code === 4 || code === 200 || response.status === 500;

  return new GraphApiError(
    `Graph API error ${response.status}: ${fbError?.message ?? body}`,
    response.status,
    code,
    isTransient,
    isTokenError,
  );
}