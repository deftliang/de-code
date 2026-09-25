import { test } from 'node:test';
import * as assert from 'node:assert';
import { getProjectFiles } from '../src/utils/fsUtils.js';

test('fsUtils - getProjectFiles', async (t) => {
  await t.test('should return an array of files', () => {
    const files = getProjectFiles(process.cwd());
    assert.ok(Array.isArray(files));
    assert.ok(files.length > 0);
  });

  await t.test('should include known project files', () => {
    const files = getProjectFiles(process.cwd());
    assert.ok(files.includes('package.json'), 'Should include package.json');
    assert.ok(files.includes('tsconfig.json'), 'Should include tsconfig.json');
    assert.ok(files.includes('src/index.ts'), 'Should include src/index.ts');
  });

  await t.test('should not include node_modules or .git paths', () => {
    const files = getProjectFiles(process.cwd());
    const hasNodeModules = files.some(f => f.includes('node_modules'));
    const hasGit = files.some(f => f.startsWith('.git/'));
    assert.strictEqual(hasNodeModules, false, 'Should not include node_modules');
    assert.strictEqual(hasGit, false, 'Should not include .git/');
  });

  await t.test('should use cache on repeated calls within 5 seconds', () => {
    const start = Date.now();
    const first = getProjectFiles(process.cwd());
    const second = getProjectFiles(process.cwd());
    const elapsed = Date.now() - start;
    
    // Second call should be near-instant (cached)
    assert.deepStrictEqual(first, second);
    assert.ok(elapsed < 500, `Two calls took ${elapsed}ms, expected <500ms with caching`);
  });
});
