import type { SpendCaps } from './storage';

export function spendCapMessage(budget: number, caps: SpendCaps, confirmed: boolean): string | null {
  if (caps.maxMinutesPerTest != null && budget > caps.maxMinutesPerTest) {
    return `This request is above your spend cap of ${caps.maxMinutesPerTest} minutes.`;
  }
  if (caps.requireApprovalAbove != null && budget > caps.requireApprovalAbove && !confirmed) {
    return `Confirm this request. It is above your ${caps.requireApprovalAbove} minute approval line.`;
  }
  return null;
}
