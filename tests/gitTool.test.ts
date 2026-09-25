import { test } from 'node:test';
import * as assert from 'node:assert';
import { gitTool } from '../src/tools/gitTool.js';

test('gitTool', async (t) => {
  await t.test('should have correct metadata', () => {
    assert.strictEqual(gitTool.name, 'git');
    assert.strictEqual(gitTool.permissionLevel, 'ask');
    assert.strictEqual(gitTool.isReadOnly, false);
  });

  await t.test('should execute git status successfully', async () => {
    const result = await gitTool.execute({ subcommand: 'status' });
    assert.ok(result.includes('STDOUT:'));
    assert.ok(result.includes('branch'));
  });

  await t.test('should execute git log --oneline -5', async () => {
    const result = await gitTool.execute({ subcommand: 'log --oneline -5' });
    assert.ok(result.includes('STDOUT:'));
  });

  await t.test('should execute git diff --stat', async () => {
    const result = await gitTool.execute({ subcommand: 'diff --stat' });
    assert.ok(typeof result === 'string');
  });

  await t.test('should reject shell metacharacter semicolon', () => {
    const validation = gitTool.validateInput({ subcommand: 'status; rm -rf /' });
    assert.strictEqual(validation.valid, false);
  });

  await t.test('should reject shell metacharacter pipe', () => {
    const validation = gitTool.validateInput({ subcommand: 'log | cat' });
    assert.strictEqual(validation.valid, false);
  });

  await t.test('should reject shell metacharacter ampersand', () => {
    const validation = gitTool.validateInput({ subcommand: 'status && echo pwned' });
    assert.strictEqual(validation.valid, false);
  });

  await t.test('should reject shell metacharacter dollar', () => {
    const validation = gitTool.validateInput({ subcommand: 'log $HOME' });
    assert.strictEqual(validation.valid, false);
  });

  await t.test('should accept clean subcommands', () => {
    const cases = ['status', 'diff', 'log --oneline -10', 'branch -a', 'remote -v'];
    for (const sub of cases) {
      const validation = gitTool.validateInput({ subcommand: sub });
      assert.strictEqual(validation.valid, true, `Expected '${sub}' to be valid`);
    }
  });

  await t.test('should handle invalid git subcommand gracefully', async () => {
    const result = await gitTool.execute({ subcommand: 'nonexistent-subcommand-xyz' });
    assert.ok(result.includes('Exit Code:'));
  });

  await t.test('should generate valid OpenAI function schema', () => {
    const schema = gitTool.getOpenAISchema();
    assert.strictEqual(schema.type, 'function');
    assert.strictEqual(schema.function.name, 'git');
    assert.ok(schema.function.parameters);
  });
});
