import { describe, it, expect } from 'vitest';
import { TestloopClient } from './client';

describe('TestloopClient', () => {
  it('should create a client with default options', () => {
    const client = new TestloopClient();
    expect(client).toBeInstanceOf(TestloopClient);
  });

  it('should create a client with custom baseUrl', () => {
    const client = new TestloopClient({ baseUrl: 'http://localhost:3000/v1' });
    expect(client).toBeInstanceOf(TestloopClient);
  });

  it('should create a client with API key', () => {
    const client = new TestloopClient({ apiKey: 'test-key' });
    expect(client).toBeInstanceOf(TestloopClient);
  });

  it('should create a client with token', () => {
    const client = new TestloopClient({ token: 'test-token' });
    expect(client).toBeInstanceOf(TestloopClient);
  });
});
