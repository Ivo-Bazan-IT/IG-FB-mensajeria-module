import { describe, expect, it } from 'vitest';

import { WebhookParser } from '../src/infrastructure/meta/WebhookParser.js';
import { Platform } from '../src/domain/value-objects/Platform.js';

const parser = new WebhookParser();

describe('WebhookParser', () => {
  it('normaliza un mensaje de texto de Messenger', () => {
    const body = {
      object: 'page',
      entry: [
        {
          id: 'PAGE_123',
          messaging: [
            {
              sender: { id: 'PSID_1' },
              recipient: { id: 'PAGE_123' },
              timestamp: 1700000000000,
              message: { mid: 'mid.abc', text: 'hola' },
            },
          ],
        },
      ],
    };

    const dtos = parser.parse(body);
    expect(dtos).toHaveLength(1);
    expect(dtos[0]).toMatchObject({
      platform: Platform.Facebook,
      accountExternalId: 'PAGE_123',
      senderId: 'PSID_1',
      externalMessageId: 'mid.abc',
      content: { text: 'hola' },
    });
  });

  it('normaliza un mensaje de Instagram y detecta la plataforma', () => {
    const body = {
      object: 'instagram',
      entry: [
        {
          id: 'IG_USER_9',
          messaging: [
            {
              sender: { id: 'IGSID_2' },
              recipient: { id: 'IG_USER_9' },
              timestamp: 1700000001000,
              message: { mid: 'mid.xyz', text: 'hi' },
            },
          ],
        },
      ],
    };

    const dtos = parser.parse(body);
    expect(dtos).toHaveLength(1);
    expect(dtos[0]?.platform).toBe(Platform.Instagram);
    expect(dtos[0]?.senderId).toBe('IGSID_2');
  });

  it('ignora echos de mensajes propios', () => {
    const body = {
      object: 'page',
      entry: [
        {
          id: 'PAGE_123',
          messaging: [
            {
              sender: { id: 'PAGE_123' },
              message: { mid: 'mid.echo', text: 'respuesta', is_echo: true },
            },
          ],
        },
      ],
    };

    expect(parser.parse(body)).toHaveLength(0);
  });

  it('devuelve [] ante un payload sin entry', () => {
    expect(parser.parse({})).toEqual([]);
    expect(parser.parse(null)).toEqual([]);
  });
});
