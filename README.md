# Slack to Kintai CSV Converter

A tool that fetches work start/end messages from Slack attendance channels and exports daily attendance data to CSV files.

## Overview

This script retrieves attendance messages from a specified Slack channel, identifies work start and end times using emoji markers, aggregates daily attendance data, and exports it in a CSV format suitable for time tracking systems.

## Features

- Fetches messages from specific users in Slack channels
- Identifies attendance using `:remote-starts:` and `:remote-ends:` emoji markers
- Aggregates daily attendance data
- Automatically sets 1-hour break time for work periods exceeding 4 hours
- Exports to CSV format with UTF-8 BOM encoding

## Installation and Setup

### Prerequisites

- Bun 1.0.0 or higher
- Slack Bot Token (starting with `xoxb-`)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd slack_to_kintai

# Install dependencies
bun install

# Set up environment variables
cp .env.example .env
# Edit .env file to configure your Slack token and channel ID
```

### Slack Bot Configuration

1. Create a new app at [Slack API](https://api.slack.com/apps)
2. Add the following OAuth scopes under OAuth & Permissions:
   - `channels:history` (for public channels)
   - `groups:history` (for private channels)
3. Copy the Bot User OAuth Token and add it to your `.env` file

## Basic Command Usage

### Fetch current month data for a single user
```bash
bun run src/index.ts --user-ids U0123456789
```

### Fetch data for multiple users
```bash
bun run src/index.ts --user-ids U0123456789,U9876543210
```

### Specify date range
```bash
bun run src/index.ts --user-ids U0123456789 --start-date 2024-01-01 --end-date 2024-01-31
```

### Specify output filename
```bash
bun run src/index.ts --user-ids U0123456789 --output january_attendance.csv
```

## Command Line Options

| Option | Short | Description | Required |
|--------|-------|-------------|----------|
| --user-ids | -u | Comma-separated Slack user IDs | ✅ |
| --start-date | -s | Start date (ISO format) | ❌ |
| --end-date | -e | End date (ISO format) | ❌ |
| --output | -o | Output filename | ❌ |
| --log-level | -l | Log level (debug/info/warn/error) | ❌ |
| --help | -h | Display help | ❌ |

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| SLACK_API_TOKEN | Slack Bot Token | ✅ |
| SLACK_CHANNEL_ID | Slack Channel ID | ✅ |
| OUTPUT_DIR | Output directory (default: ./output) | ❌ |
| LOG_LEVEL | Log level (default: info) | ❌ |

## Output Format

The CSV file is exported in the following format:

```csv
date,weekday,start,end,rest
2024/01/01,Monday,09:00:00,18:00:00,1:00
2024/01/02,Tuesday,09:30:00,17:30:00,1:00
```

- **date**: Date in YYYY/MM/DD format
- **weekday**: Day of the week in English
- **start**: Work start time in HH:MM:SS format
- **end**: Work end time in HH:MM:SS format
- **rest**: Break time (automatically set to 1:00 for work periods over 4 hours)

## Development

### Run Tests
```bash
bun test
```

### Type Checking
```bash
bun run typecheck
```

## License

MIT