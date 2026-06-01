import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Verifica la firma `X-Hub-Signature-256` con la que Meta firma cada POST de webhook.
 *
 * Meta calcula HMAC-SHA256 sobre el cuerpo CRUDO de la petición usando el App Secret,
 * y lo envía en el header con el formato `sha256=<hexdigest>`. La verificación DEBE
 * hacerse sobre el body sin parsear (mismos bytes), por eso el módulo recibe el raw body.
 */
export class SignatureVerifier {
  constructor(private readonly appSecret: string) {}

  /**
   * @param rawBody  cuerpo crudo de la petición (string o Buffer), sin re-serializar.
   * @param signatureHeader  valor del header `X-Hub-Signature-256` (ej. "sha256=ab12...").
   * @returns true si la firma es válida.
   */
  verify(rawBody: string | Buffer, signatureHeader: string | undefined): boolean {
    if (!signatureHeader) return false;

    const [algo, received] = signatureHeader.split('=');
    if (algo !== 'sha256' || !received) return false;

    const expected = createHmac('sha256', this.appSecret).update(rawBody).digest('hex');

    const expectedBuf = Buffer.from(expected, 'hex');
    const receivedBuf = Buffer.from(received, 'hex');

    // Longitudes distintas ⇒ timingSafeEqual lanzaría; comparamos antes para evitarlo.
    if (expectedBuf.length !== receivedBuf.length) return false;

    return timingSafeEqual(expectedBuf, receivedBuf);
  }
}
