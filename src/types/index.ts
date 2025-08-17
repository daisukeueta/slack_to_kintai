export interface SlackMessage {
  ts: string;
  user: string;
  text: string;
  type: string;
}

export interface SlackApiResponse {
  ok: boolean;
  messages?: SlackMessage[];
  has_more?: boolean;
  response_metadata?: {
    next_cursor?: string;
  };
  error?: string;
}

export interface AttendanceRecord {
  date: string;
  weekday: string;
  start?: string;
  end?: string;
  rest: string;
}

export interface WorkSession {
  start?: number;
  end?: number;
}

export interface DailyAttendance {
  sessions: WorkSession[];
}

export interface MessageData {
  timestamp: string;
  date: string;
  text: string;
  userId: string;
}

export interface Config {
  slackApiToken: string;
  channelId: string;
  userIds: string[];
  oldestTimestamp: number;
  latestTimestamp: number;
  outputDir: string;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}

export interface MessageFilters {
  channelId: string;
  userIds: string[];
  oldest: number;
  latest: number;
}