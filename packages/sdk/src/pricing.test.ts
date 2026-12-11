import { describe, it, expect } from 'vitest';
import { quoteChargedMinutes } from './pricing';

describe('quoteChargedMinutes', () => {
  it('charges the base budget for a solo web-less request', () => {
    expect(quoteChargedMinutes({ minutesBudget: 30 }).chargedMinutes).toBe(30);
  });

  it('uses the scarcest device multiplier', () => {
    const quote = quoteChargedMinutes({
      minutesBudget: 30,
      platforms: ['web', 'ios'],
    });
    expect(quote.deviceMultiplier).toBe(2);
    expect(quote.chargedMinutes).toBe(60);
  });

  it('applies the live-session multiplier when testers must overlap', () => {
    const quote = quoteChargedMinutes({
      minutesBudget: 10,
      concurrentTesters: 3,
      platforms: ['ios'],
    });
    expect(quote.sessionMultiplier).toBe(1.5);
    expect(quote.chargedMinutes).toBe(30);
  });

  it('rounds partial charges up', () => {
    const quote = quoteChargedMinutes({
      minutesBudget: 10,
      platforms: ['desktop'],
    });
    expect(quote.chargedMinutes).toBe(13);
  });
});
