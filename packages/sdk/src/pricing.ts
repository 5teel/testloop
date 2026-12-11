import type { DevicePlatform } from './types';

/** Platform scarcity multipliers. The highest requested platform wins. */
export const DEVICE_MULTIPLIERS: Record<DevicePlatform, number> = {
  web: 1,
  desktop: 1.25,
  android: 1.5,
  ios: 2,
};

/** Applied when more than one tester must be online at the same time. */
export const LIVE_SESSION_MULTIPLIER = 1.5;

/** Flat minutes deducted when a claimed tester misses slotTime. */
export const NO_SHOW_PENALTY_MINUTES = 5;

/** Hours after submission before unreviewed feedback is accepted. */
export const FEEDBACK_AUTO_ACCEPT_HOURS = 48;

export interface MinuteQuote {
  sessionMultiplier: number;
  deviceMultiplier: number;
  chargedMinutes: number;
}

export function deviceMultiplier(platforms?: DevicePlatform[]): number {
  if (!platforms || platforms.length === 0) {
    return 1;
  }
  return Math.max(...platforms.map(platform => DEVICE_MULTIPLIERS[platform]));
}

export function sessionMultiplier(concurrentTesters?: number): number {
  if (concurrentTesters && concurrentTesters > 1) {
    return LIVE_SESSION_MULTIPLIER;
  }
  return 1;
}

/**
 * chargedMinutes = ceil(minutesBudget * sessionMultiplier * deviceMultiplier)
 * This amount is escrowed only when the draft is published.
 */
export function quoteChargedMinutes(input: {
  minutesBudget: number;
  concurrentTesters?: number;
  platforms?: DevicePlatform[];
}): MinuteQuote {
  const session = sessionMultiplier(input.concurrentTesters);
  const device = deviceMultiplier(input.platforms);
  const chargedMinutes = Math.ceil(input.minutesBudget * session * device);
  return {
    sessionMultiplier: session,
    deviceMultiplier: device,
    chargedMinutes,
  };
}
