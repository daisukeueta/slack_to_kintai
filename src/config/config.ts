import { Config } from '../types';
import dotenv from 'dotenv';

dotenv.config();

export function loadConfig(overrides?: Partial<Config>): Config {
  const config: Config = {
    slackApiToken: process.env.SLACK_API_TOKEN || '',
    channelId: process.env.SLACK_CHANNEL_ID || '',
    userIds: [],
    oldestTimestamp: 0,
    latestTimestamp: Date.now() / 1000,
    outputDir: process.env.OUTPUT_DIR || './output',
    logLevel: (process.env.LOG_LEVEL as Config['logLevel']) || 'info',
    ...overrides,
  };

  validateConfig(config);
  return config;
}

function validateConfig(config: Config): void {
  if (!config.slackApiToken) {
    throw new Error('SLACK_API_TOKEN is required');
  }
  if (!config.channelId) {
    throw new Error('SLACK_CHANNEL_ID is required');
  }
  if (config.userIds.length === 0) {
    throw new Error('At least one user ID is required');
  }
  if (config.oldestTimestamp >= config.latestTimestamp) {
    throw new Error('oldestTimestamp must be less than latestTimestamp');
  }
}

export const ATTENDANCE_MARKERS = {
  START: ':remote-starts:',
  END: ':remote-ends:',
} as const;

export const REST_THRESHOLD_HOURS = 4;
export const REST_DURATION = '1:00';