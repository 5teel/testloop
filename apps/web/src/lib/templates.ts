import type { DevicePlatform, TestTemplate } from '@testloop/sdk';

export interface TemplateGuide {
  id: TestTemplate;
  label: string;
  summary: string;
  minInsight: number;
  minMinutes: number;
  needsTasks: boolean;
  needsBugs: boolean;
  ratings: string[];
}

export const templateOrder: TestTemplate[] = [
  'smoke_test',
  'first_impression',
  'bug_hunt',
  'multiplayer_session',
  'device_matrix',
];

export const templateGuide: Record<TestTemplate, TemplateGuide> = {
  smoke_test: {
    id: 'smoke_test',
    label: 'Smoke test',
    summary: 'A short pass that the core path still works.',
    minInsight: 50,
    minMinutes: 5,
    needsTasks: true,
    needsBugs: false,
    ratings: [],
  },
  first_impression: {
    id: 'first_impression',
    label: 'First impression',
    summary: 'Fresh eyes on the first minutes: clarity, feel, and friction.',
    minInsight: 100,
    minMinutes: 10,
    needsTasks: false,
    needsBugs: false,
    ratings: ['ease_of_use', 'visual_design', 'clarity', 'performance'],
  },
  bug_hunt: {
    id: 'bug_hunt',
    label: 'Bug hunt',
    summary: 'A deeper pass for broken edges and steps that do not finish.',
    minInsight: 100,
    minMinutes: 15,
    needsTasks: false,
    needsBugs: true,
    ratings: [],
  },
  multiplayer_session: {
    id: 'multiplayer_session',
    label: 'Multiplayer session',
    summary: 'Several testers in one live lobby, checking in before it starts.',
    minInsight: 100,
    minMinutes: 10,
    needsTasks: false,
    needsBugs: true,
    ratings: ['responsiveness', 'synchronization', 'stability'],
  },
  device_matrix: {
    id: 'device_matrix',
    label: 'Device matrix',
    summary: 'The same build on more than one browser, size, or phone.',
    minInsight: 100,
    minMinutes: 8,
    needsTasks: false,
    needsBugs: true,
    ratings: [],
  },
};

export const platformOrder: DevicePlatform[] = ['web', 'ios', 'android', 'desktop'];

export function ratingLabel(key: string): string {
  return key.replaceAll('_', ' ');
}

export function isTemplate(value: string): value is TestTemplate {
  return templateOrder.includes(value as TestTemplate);
}
