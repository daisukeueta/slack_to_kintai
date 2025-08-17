#!/usr/bin/env bun

import { parseArgs } from 'util';
import { loadConfig } from './config/config';
import { MessageService } from './services/messageService';
import { AttendanceService } from './services/attendanceService';
import { CsvGenerator } from './utils/csvUtils';
import { parseTimestampRange } from './utils/dateUtils';
import { logger } from './utils/logger';
import type { Config, MessageFilters } from './types';

async function main() {
  try {
    const args = parseCliArgs();
    const config = loadConfig({
      userIds: args.userIds,
      oldestTimestamp: args.oldest,
      latestTimestamp: args.latest,
      logLevel: args.logLevel,
    });

    logger.setLevel(config.logLevel);
    logger.info('Starting Slack to Kintai converter');
    logger.info(`Processing messages for users: ${config.userIds.join(', ')}`);
    logger.info(`Date range: ${new Date(config.oldestTimestamp * 1000).toISOString()} to ${new Date(config.latestTimestamp * 1000).toISOString()}`);

    const messageService = new MessageService(config.slackApiToken);
    const attendanceService = new AttendanceService();
    const csvGenerator = new CsvGenerator();

    const filters: MessageFilters = {
      channelId: config.channelId,
      userIds: config.userIds,
      oldest: config.oldestTimestamp,
      latest: config.latestTimestamp,
    };

    logger.info('Fetching messages from Slack...');
    const messages = await messageService.getUserMessages(filters);
    logger.info(`Found ${messages.length} messages`);

    if (messages.length === 0) {
      logger.warn('No messages found for the specified criteria');
      process.exit(0);
    }

    logger.info('Processing attendance data...');
    const userAttendanceMap = attendanceService.processMessagesByUser(messages);
    
    const outputPaths: string[] = [];
    
    for (const [userId, attendanceRecords] of userAttendanceMap) {
      logger.info(`Processing user ${userId}: ${attendanceRecords.length} attendance records`);
      
      if (attendanceRecords.length === 0) {
        logger.warn(`No attendance records for user ${userId}`);
        continue;
      }
      
      logger.info(`Generating CSV file for user ${userId}...`);
      
      // Generate filename with userId
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      const fileName = args.outputFile 
        ? `${userId}_${args.outputFile}`
        : `attendance_${userId}_${timestamp}.csv`;
      
      const outputPath = await csvGenerator.exportAttendance(
        attendanceRecords,
        config.outputDir,
        fileName
      );
      
      outputPaths.push(outputPath);
      logger.info(`CSV file for user ${userId} saved to: ${outputPath}`);
    }
    
    if (outputPaths.length === 0) {
      logger.warn('No CSV files were generated');
      console.log('\n⚠️ No attendance reports were generated');
    } else if (outputPaths.length === 1) {
      console.log(`\n✅ Successfully generated attendance report: ${outputPaths[0]}`);
    } else {
      console.log(`\n✅ Successfully generated ${outputPaths.length} attendance reports:`);
      outputPaths.forEach(path => console.log(`   - ${path}`));
    }

  } catch (error) {
    logger.error('Error processing attendance data:', error);
    
    let errorMessage = 'Unknown error';
    if (error instanceof Error) {
      errorMessage = error.message;
      
      if ((error as any).data?.error === 'missing_scope') {
        const needed = (error as any).data?.needed;
        if (needed) {
          errorMessage = `Missing required Slack API scope(s): ${needed}`;
        }
      }
    }
    
    console.error(`\n❌ Failed to generate attendance report: ${errorMessage}`);
    process.exit(1);
  }
}

function parseCliArgs() {
  const { values } = parseArgs({
    args: Bun.argv,
    options: {
      'user-ids': {
        type: 'string',
        short: 'u',
      },
      'start-date': {
        type: 'string',
        short: 's',
      },
      'end-date': {
        type: 'string',
        short: 'e',
      },
      'output': {
        type: 'string',
        short: 'o',
      },
      'log-level': {
        type: 'string',
        short: 'l',
      },
      'help': {
        type: 'boolean',
        short: 'h',
      },
    },
    strict: true,
    allowPositionals: true,
  });

  if (values.help) {
    printHelp();
    process.exit(0);
  }

  if (!values['user-ids']) {
    console.error('Error: --user-ids is required');
    printHelp();
    process.exit(1);
  }

  const userIds = values['user-ids'].split(',').map(id => id.trim());
  const { oldest, latest } = parseTimestampRange(values['start-date'], values['end-date']);

  return {
    userIds,
    oldest,
    latest,
    outputFile: values.output,
    logLevel: values['log-level'] as Config['logLevel'] | undefined,
  };
}

function printHelp() {
  console.log(`
Slack to Kintai CSV Converter

Usage:
  bun run src/index.ts --user-ids USER_ID1,USER_ID2 [options]

Options:
  -u, --user-ids       Comma-separated list of Slack user IDs (required)
  -s, --start-date     Start date in ISO format (default: first day of current month)
  -e, --end-date       End date in ISO format (default: last day of current month)
  -o, --output         Output CSV file name (default: attendance_TIMESTAMP.csv)
  -l, --log-level      Log level: debug, info, warn, error (default: info)
  -h, --help           Show this help message

Environment Variables:
  SLACK_API_TOKEN      Slack Bot token (required)
  SLACK_CHANNEL_ID     Slack channel ID (required)
  OUTPUT_DIR           Output directory (default: ./output)

Examples:
  # Process single user for current month
  bun run src/index.ts -u U0123456789

  # Process multiple users for specific date range
  bun run src/index.ts -u U0123456789,U9876543210 -s 2024-01-01 -e 2024-01-31

  # Specify output file name
  bun run src/index.ts -u U0123456789 -o january_attendance.csv
  `);
}

if (import.meta.main) {
  main();
}