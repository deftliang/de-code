import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

let cachedFiles: string[] | null = null;
let cacheTime = 0;

export function getProjectFiles(cwd: string): string[] {
  const now = Date.now();
  if (cachedFiles && (now - cacheTime < 5000)) {
    return cachedFiles;
  }

  try {
    // Try git ls-files first
    const output = execSync('git ls-files', { cwd, encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] });
    cachedFiles = output.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  } catch (e) {
    // Fallback to recursive readdir
    cachedFiles = walkDirSync(cwd, cwd);
  }
  
  cacheTime = now;
  return cachedFiles;
}

function walkDirSync(dir: string, root: string): string[] {
  let results: string[] = [];
  try {
    const list = fs.readdirSync(dir);
    for (const file of list) {
      if (file === 'node_modules' || file === '.git' || file === 'dist') {
        continue;
      }
      const absolutePath = path.join(dir, file);
      const stat = fs.statSync(absolutePath);
      if (stat && stat.isDirectory()) {
        results = results.concat(walkDirSync(absolutePath, root));
      } else {
        results.push(path.relative(root, absolutePath));
      }
    }
  } catch (err) {
    // ignore
  }
  return results;
}
