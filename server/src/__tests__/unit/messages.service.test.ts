import { describe, it, expect } from 'vitest';
import { SendMessageSchema } from '../../modules/messages/message.service.js';

describe('Messages Validation (Part F)', () => {
  it('rejects empty or whitespace-only messages', () => {
    expect(() => SendMessageSchema.parse({ body: '' })).toThrow();
    expect(() => SendMessageSchema.parse({ body: '   ' })).toThrow();
  });

  it('accepts valid trimmed message bodies up to 2000 chars', () => {
    const parsed = SendMessageSchema.parse({ body: '  Namaste, nice to connect!  ' });
    expect(parsed.body).toBe('Namaste, nice to connect!');
  });
});
