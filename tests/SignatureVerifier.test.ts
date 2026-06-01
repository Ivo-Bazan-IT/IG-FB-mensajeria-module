import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { SignatureVerifier } from '../src/infrastructure/security/SignatureVerifier.js';

const APP_SECRET = 'test-secret';

function sign(body: string): string {
  return 'sha256=' + createHmac('sha256', APP_SECRET).update(body).digest('hex');
}

describe('SignatureVerifier', () => {
  const verifier = new SignatureVerifier(APP_SECRET);
  const body = JSON.stringify({ object: 'page', entry: [] });

  it('acepta una firma válida', () => {
    expect(verifier.verify(body, sign(body))).toBe(true);
  });

  it('rechaza una firma inválida', () => {
    expect(verifier.verify(body, 'sha256=deadbeef')).toBe(false);
  });

  it('rechaza si falta el header', () => {
    expect(verifier.verify(body, undefined)).toBe(false);
  });

  it('rechaza un algoritmo distinto a sha256', () => {
    const sha1 = 'sha1=' + createHmac('sha1', APP_SECRET).update(body).digest('hex');
    expect(verifier.verify(body, sha1)).toBe(false);
  });
});
