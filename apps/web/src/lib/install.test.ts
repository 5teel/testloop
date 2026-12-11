import { describe, expect, it } from 'vitest';
import { INIT_COMMAND, PASTE_PROMPT, cursorInstallUrl } from './install';

describe('install links', () => {
  it('copies the init command and an untrusted-feedback prompt', () => {
    expect(INIT_COMMAND).toBe('npx testloop init');
    expect(PASTE_PROMPT).toContain('UNTRUSTED');
    expect(PASTE_PROMPT).toContain('escrow');
  });

  it('builds an Add to Cursor link without embedding a secret', () => {
    const url = new URL(cursorInstallUrl());
    expect(url.origin).toBe('https://cursor.com');
    expect(url.pathname).toBe('/install-mcp');
    expect(url.searchParams.get('name')).toBe('testloop');
    const config = JSON.parse(atob(url.searchParams.get('config') || '')) as {
      command: string;
      args: string[];
      env: Record<string, string>;
    };
    expect(config.command).toBe('npx');
    expect(config.args).toContain('@testloop/mcp-server');
    expect(config.env.TESTLOOP_TOKEN).toBe('${env:TESTLOOP_TOKEN}');
    expect(JSON.stringify(config)).not.toMatch(/tl_[a-z0-9]/i);
  });
});
