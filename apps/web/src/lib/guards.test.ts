import { describe, expect, it } from 'vitest';
import { spendCapMessage } from './guards';

describe('spend caps', () => {
  it('blocks a budget above the maximum', () => {
    expect(spendCapMessage(80, { maxMinutesPerTest: 40 }, true)).toMatch(/spend cap of 40/);
  });

  it('asks for confirmation above the approval line', () => {
    expect(spendCapMessage(30, { requireApprovalAbove: 20 }, false)).toMatch(/approval line/);
    expect(spendCapMessage(30, { requireApprovalAbove: 20 }, true)).toBeNull();
  });
});
