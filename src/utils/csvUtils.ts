import { stringify } from 'csv-stringify/sync';
import { promises as fs } from 'fs';
import path from 'path';
import type { AttendanceRecord } from '../types';

export class CsvGenerator {
  async generateCsv(records: AttendanceRecord[]): Promise<string> {
    const headers = ['date', 'weekday', 'start', 'end', 'rest'];
    
    const csvData = stringify(records, {
      header: true,
      columns: headers,
      bom: true,
    });

    return csvData;
  }

  async saveToFile(csvData: string, outputDir: string, fileName?: string): Promise<string> {
    await fs.mkdir(outputDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const outputFileName = fileName || `attendance_${timestamp}.csv`;
    const outputPath = path.join(outputDir, outputFileName);

    await fs.writeFile(outputPath, csvData, 'utf-8');
    
    return outputPath;
  }

  async exportAttendance(
    records: AttendanceRecord[], 
    outputDir: string,
    fileName?: string
  ): Promise<string> {
    const csvData = await this.generateCsv(records);
    const filePath = await this.saveToFile(csvData, outputDir, fileName);
    return filePath;
  }
}