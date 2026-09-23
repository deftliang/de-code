import * as readline from 'readline/promises';
import chalk from 'chalk';
import { search } from '@inquirer/prompts';
import { getProjectFiles } from '../utils/fsUtils.js';

export class Input {
  private rl: readline.Interface;
  private isSearching = false;

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: chalk.blue.bold('> ')
    });

    this.rl.on('SIGINT', () => {
      console.log(chalk.yellow('\nInput cancelled. Use Ctrl+D or type "exit" to quit.'));
      this.rl.prompt();
    });

    // Intercept @ for file picker
    process.stdin.on('keypress', async (char, key) => {
      if (this.isSearching) return;
      if (char === '@' && !key?.ctrl && !key?.meta) {
        this.isSearching = true;
        
        // Pause readline to let inquirer take over
        this.rl.pause();
        
        // Erase the '@' we just typed visually and internally
        // (Hack for readline internal buffer)
        const line = this.rl.line || '';
        (this.rl as any).line = line.endsWith('@') ? line.slice(0, -1) : line;
        (this.rl as any).cursor = (this.rl as any).line.length;
        
        // Move to new line for inquirer
        process.stdout.write('\n');
        
        const files = getProjectFiles(process.cwd());

        try {
          const selected = await search({
            message: 'Select file to mention:',
            source: async (input) => {
              input = input || '';
              return files
                .filter(f => f.toLowerCase().includes(input.toLowerCase()))
                .slice(0, 15) // limit results for speed
                .map(f => ({ value: f }));
            }
          });
          
          this.rl.resume();
          // Rewrite the prompt and the updated line
          this.rl.prompt(true);
          this.rl.write(selected + ' '); // append selected file
        } catch (e) {
          // Cancelled or errored
          this.rl.resume();
          this.rl.prompt(true);
        } finally {
          this.isSearching = false;
        }
      }
    });
  }

  async getInput(): Promise<string | null> {
    try {
      const line = await this.rl.question(chalk.blue.bold('> '));
      const trimmed = line.trim();
      if (trimmed === 'exit' || trimmed === 'quit') {
        return null;
      }
      if (trimmed.length > 0) {
        return trimmed;
      }
      return this.getInput(); // recursive retry if empty
    } catch (e: any) {
      if (e.code === 'ABORT_ERR') {
        return null;
      }
      return null;
    }
  }

  close(): void {
    this.rl.close();
  }
}
