import * as readline from 'readline/promises';
import chalk from 'chalk';
import { getProjectFiles } from '../utils/fsUtils.js';

export class Input {
  private rl: readline.Interface;

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: chalk.blue.bold('> '),
      completer: this.completer.bind(this)
    });

    this.rl.on('SIGINT', () => {
      console.log(chalk.yellow('\nInput cancelled. Use Ctrl+D or type "exit" to quit.'));
      this.rl.prompt();
    });
  }

  private completer(line: string): [string[], string] {
    const tokens = line.split(/\s+/);
    const target = tokens.pop() || '';
    
    if (target.length === 0) {
      return [[], target];
    }

    const files = getProjectFiles(process.cwd());
    const matches = files.filter(f => f.startsWith(target));
    
    return [matches, target];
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
