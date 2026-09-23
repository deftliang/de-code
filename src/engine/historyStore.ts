import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

export class HistoryStore {
  private getHistoryFilePath(): string {
    return path.join(os.homedir(), '.de-agent', 'history.jsonl');
  }

  async save(messages: any[]): Promise<void> {
    const filePath = this.getHistoryFilePath();
    const dirPath = path.dirname(filePath);
    
    // Ensure directory exists
    await fs.mkdir(dirPath, { recursive: true });
    
    // Convert array of messages to JSONL format
    // If the array is empty, we write an empty string
    const jsonlContent = messages.length > 0 
      ? messages.map(msg => JSON.stringify(msg)).join('\n') + '\n'
      : '';
    
    // Write the entire history to file (overwriting existing)
    await fs.writeFile(filePath, jsonlContent, 'utf-8');
  }

  async load(): Promise<any[]> {
    const filePath = this.getHistoryFilePath();
    
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      
      if (!content.trim()) {
        return [];
      }
      
      // Parse JSONL format back into array of messages
      const lines = content.split('\n').filter(line => line.trim().length > 0);
      return lines.map(line => JSON.parse(line));
    } catch (error: any) {
      // Return empty array if file does not exist
      if (error.code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }
}
