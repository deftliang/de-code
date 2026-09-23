import { buildTool } from './tool.js';
import { z } from 'zod';
import { execSync } from 'child_process';

const schema = z.object({
  subcommand: z.string()
    .describe("The git subcommand to execute (e.g., 'status', 'diff', 'log', 'commit')")
    .refine(val => !/[;&|$\n\r]/.test(val), { message: "Shell metacharacters are not allowed" }),
});

export const gitTool = buildTool({
  name: 'git',
  description: 'Execute a git subcommand securely.',
  inputSchema: schema,
  permissionLevel: 'ask',
  isReadOnly: false,
  execute: async ({ subcommand }: z.infer<typeof schema>) => {
    try {
      const output = execSync(`git ${subcommand}`, { encoding: 'utf-8', maxBuffer: 10 * 1024 * 1024 });
      let result = `STDOUT:\n${output}`;
      if (result.length > 10000) {
        result = result.substring(0, 10000) + '\n... (output truncated to 10000 characters)';
      }
      return result;
    } catch (error: any) {
      const stdout = error.stdout?.toString() || '';
      const stderr = error.stderr?.toString() || '';
      const exitCode = error.status ?? 1;
      
      let output = '';
      if (stdout) output += `STDOUT:\n${stdout}\n`;
      if (stderr) output += `STDERR:\n${stderr}\n`;
      
      if (output.length > 10000) {
        output = output.substring(0, 10000) + '\n... (output truncated to 10000 characters)';
      }
      
      return `Exit Code: ${exitCode}\n${output}`;
    }
  }
});
