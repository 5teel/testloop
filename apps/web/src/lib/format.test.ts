import { describe, expect, it } from 'vitest';
import { formatMinutes, ledgerLabel, safeHttpUrl } from './format';

describe('format', () => {
  it('labels ledger types, including grant', () => {
    expect(ledgerLabel('earned')).toBe('Earned');
    expect(ledgerLabel('grant')).toBe('Grant');
    expect(ledgerLabel('escrowed')).toBe('Escrowed');
  });

  it('formats signed minute amounts', () => {
    expect(formatMinutes(12)).toBe('12 min');
    expect(formatMinutes(8, true)).toBe('+8 min');
    expect(formatMinutes(-3, true)).toBe('−3 min');
  });

  it('accepts only http(s) app urls', () => {
    expect(safeHttpUrl('https://harbor.example/app')).toBe('https://harbor.example/app');
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpUrl('not a url')).toBeNull();
  });
});
