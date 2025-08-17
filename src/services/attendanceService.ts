import type { MessageData, DailyAttendance, AttendanceRecord, WorkSession } from '../types';
import { ATTENDANCE_MARKERS, REST_THRESHOLD_HOURS, REST_DURATION } from '../config/config';
import { format, getDay } from 'date-fns';

export class AttendanceService {
  processMessages(messages: MessageData[]): AttendanceRecord[] {
    const dailyData = this.groupMessagesByDate(messages);
    return this.convertToAttendanceRecords(dailyData);
  }

  processMessagesByUser(messages: MessageData[]): Map<string, AttendanceRecord[]> {
    const userMessagesMap = new Map<string, MessageData[]>();

    // Group messages by user
    for (const message of messages) {
      if (!userMessagesMap.has(message.userId)) {
        userMessagesMap.set(message.userId, []);
      }
      userMessagesMap.get(message.userId)!.push(message);
    }

    // Process each user's messages separately
    const userAttendanceMap = new Map<string, AttendanceRecord[]>();
    for (const [userId, userMessages] of userMessagesMap) {
      const dailyData = this.groupMessagesByDate(userMessages);
      const records = this.convertToAttendanceRecords(dailyData);
      userAttendanceMap.set(userId, records);
    }

    return userAttendanceMap;
  }

  private groupMessagesByDate(messages: MessageData[]): Map<string, DailyAttendance> {
    const dailyMap = new Map<string, DailyAttendance>();
    const dateMessagesMap = new Map<string, { timestamp: number; type: 'start' | 'end' }[]>();

    // First, collect all start/end messages by date
    for (const message of messages) {
      const timestamp = parseFloat(message.timestamp);
      const date = message.date;

      if (!dateMessagesMap.has(date)) {
        dateMessagesMap.set(date, []);
      }

      if (message.text.includes(ATTENDANCE_MARKERS.START)) {
        dateMessagesMap.get(date)!.push({ timestamp, type: 'start' });
      } else if (message.text.includes(ATTENDANCE_MARKERS.END)) {
        dateMessagesMap.get(date)!.push({ timestamp, type: 'end' });
      }
    }

    // Process each date's messages to create work sessions
    for (const [date, dateMessages] of dateMessagesMap) {
      // Sort messages by timestamp
      dateMessages.sort((a, b) => a.timestamp - b.timestamp);

      const sessions: WorkSession[] = [];
      let currentSession: WorkSession | null = null;

      for (const msg of dateMessages) {
        if (msg.type === 'start') {
          // Start a new session
          currentSession = { start: msg.timestamp };
        } else if (msg.type === 'end' && currentSession) {
          // Complete the current session
          currentSession.end = msg.timestamp;
          sessions.push(currentSession);
          currentSession = null;
        } else if (msg.type === 'end' && !currentSession) {
          // End without start - create a session with only end time
          sessions.push({ end: msg.timestamp });
        }
      }

      // If there's an unclosed session, add it
      if (currentSession) {
        sessions.push(currentSession);
      }

      dailyMap.set(date, { sessions });
    }

    return dailyMap;
  }

  private convertToAttendanceRecords(dailyData: Map<string, DailyAttendance>): AttendanceRecord[] {
    const records: AttendanceRecord[] = [];

    const sortedDates = Array.from(dailyData.keys()).sort();

    for (const date of sortedDates) {
      const attendance = dailyData.get(date)!;
      
      // If no sessions, create one empty record for the date
      if (attendance.sessions.length === 0) {
        const record = this.createAttendanceRecord(date, null);
        records.push(record);
      } else {
        // Create a record for each session
        for (const session of attendance.sessions) {
          const record = this.createAttendanceRecord(date, session);
          records.push(record);
        }
      }
    }

    return records;
  }

  private createAttendanceRecord(dateStr: string, session: WorkSession | null): AttendanceRecord {
    const [year, month, day] = dateStr.split('/').map(Number);
    const date = new Date(year!, month! - 1, day!);
    
    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const weekday = weekdays[getDay(date)] || 'Unknown';

    let start: string | undefined;
    let end: string | undefined;
    let rest = '0';

    if (session) {
      if (session.start) {
        const startDate = new Date(session.start * 1000);
        start = format(startDate, 'HH:mm:ss');
      }

      if (session.end) {
        const endDate = new Date(session.end * 1000);
        end = format(endDate, 'HH:mm:ss');
      }

      if (session.start && session.end) {
        const workHours = (session.end - session.start) / 3600;
        if (workHours >= REST_THRESHOLD_HOURS) {
          rest = REST_DURATION;
        }
      }
    }

    return {
      date: dateStr,
      weekday,
      start,
      end,
      rest,
    };
  }
}