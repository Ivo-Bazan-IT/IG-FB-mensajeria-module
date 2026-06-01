import { createHmac } from 'node:crypto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createMessagingModule, type MessagingModule } from '../src/index.js';
import type { Account } from '../src/domain/entities/Account.js';
import type { MetaApiClient } from '../src/domain/ports/MetaApiClient.js';
import { InMemoryAccountRepository } from '../src/infrastructure/persistence/InMemoryAccountRepository.js';
import { InMemoryMessageRepository } from '../src/infrastructure/persistence/InMemoryMessageRepository.js';
import { Platform } from '../src/domain/value-objects/Platform.js';
import { textContent } from '../src/domain/value-objects/MessageContent.js';
import { FixedClock, SequentialIdGenerator } from './helpers.js';

const APP_SECRET = 'secret';
const VERIFY_TOKEN = 'verify-me';

const account: Account = {
  id: 'acc-1',
  platform: Platform.Facebook,
  externalId: 'PAGE_123',
  accessToken: 'PAGE_TOKEN',
  displayName: 'Test Page',
};

function sign(body: string): string {
  return 'sha256=' + createHmac('sha256', APP_SECRET).update(body).digest('hex');
}

describe('MessagingModule (end-to-end de humo)', () => {
  let module: MessagingModule;
  let metaClient: MetaApiClient;

  beforeEach(() => {
    const ids = new SequentialIdGenerator();
    const clock = new FixedClock();
    metaClient = { sendMessage: vi.fn().mockResolvedValue({ externalMessageId: 'mid.sent' }) };

    module = createMessagingModule({
      appSecret: APP_SECRET,
      verifyToken: VERIFY_TOKEN,
      accounts: new InMemoryAccountRepository([account]),
      messages: new InMemoryMessageRepository(ids, clock),
      metaClient,
      idGenerator: ids,
      clock,
    });
  });

  it('verifyWebhook devuelve el challenge con token correcto', () => {
    const challenge = module.verifyWebhook({
      mode: 'subscribe',
      token: VERIFY_TOKEN,
      challenge: '12345',
    });
    expect(challenge).toBe('12345');
  });

  it('verifyWebhook devuelve null con token incorrecto', () => {
    expect(
      module.verifyWebhook({ mode: 'subscribe', token: 'wrong', challenge: '12345' }),
    ).toBeNull();
  });

  it('handleWebhook persiste un mensaje entrante con firma válida', async () => {
    const body = JSON.stringify({
      object: 'page',
      entry: [
        {
          id: 'PAGE_123',
          messaging: [
            {
              sender: { id: 'PSID_1' },
              recipient: { id: 'PAGE_123' },
              timestamp: 1700000000000,
              message: { mid: 'mid.in', text: 'hola' },
            },
          ],
        },
      ],
    });

    const persisted = await module.handleWebhook(body, sign(body));
    expect(persisted).toHaveLength(1);
    expect(persisted[0]?.direction).toBe('inbound');
    expect(persisted[0]?.content.text).toBe('hola');

    const messages = await module.messages.listMessages(persisted[0]!.conversationId);
    expect(messages).toHaveLength(1);
  });

  it('handleWebhook lanza si la firma es inválida', async () => {
    const body = JSON.stringify({ object: 'page', entry: [] });
    await expect(module.handleWebhook(body, 'sha256=bad')).rejects.toThrow(/firma/i);
  });

  it('sendMessage envía vía Meta y persiste el outbound', async () => {
    const res = await module.sendMessage({
      accountId: 'acc-1',
      recipientId: 'PSID_1',
      content: textContent('respuesta'),
    });

    expect(metaClient.sendMessage).toHaveBeenCalledOnce();
    expect(res.externalMessageId).toBe('mid.sent');

    const messages = await module.messages.listMessages(res.conversationId);
    expect(messages.some((m) => m.direction === 'outbound')).toBe(true);
  });
});
