import { EventEmitter } from 'node:events';
import { NextFunction, Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { loggerInfoMock } = vi.hoisted(() => ({ loggerInfoMock: vi.fn() }));
vi.mock('../../utils/logger.js', () => ({ logger: { info: loggerInfoMock } }));

import { requestLogger } from '../../middleware/requestLogger.js';

describe('requestLogger', () => {
  afterEach(() => vi.clearAllMocks());

  it('logs route metadata only, never request bodies, query values, IPs, or user agents', () => {
    const request = {
      method: 'POST',
      baseUrl: '/api/profile',
      route: { path: '/draft' },
      originalUrl: '/api/profile/draft?email=private@example.com',
      body: { aboutYourself: 'Private profile text', mobile: '+919876543210' },
      query: { email: 'private@example.com' },
      ip: '192.0.2.10',
      get: () => 'private-device-agent',
    } as unknown as Request;
    const responseEmitter = new EventEmitter();
    const response = Object.assign(responseEmitter, { statusCode: 200 }) as unknown as Response;
    const next = vi.fn() as NextFunction;

    requestLogger(request, response, next);
    responseEmitter.emit('finish');

    expect(next).toHaveBeenCalledOnce();
    expect(loggerInfoMock).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        route: '/api/profile/draft',
        status: 200,
      })
    );
    const logged = JSON.stringify(loggerInfoMock.mock.calls);
    expect(logged).not.toContain('Private profile text');
    expect(logged).not.toContain('private@example.com');
    expect(logged).not.toContain('+919876543210');
    expect(logged).not.toContain('192.0.2.10');
    expect(logged).not.toContain('private-device-agent');
  });
});
