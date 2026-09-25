import { test } from 'node:test';
import * as assert from 'node:assert';
import { marked } from 'marked';
import { markedTerminal } from 'marked-terminal';

marked.use(markedTerminal() as any);

test('Markdown Terminal Rendering', async (t) => {
  await t.test('should render plain text', () => {
    const result = marked.parse('Hello world') as string;
    assert.ok(result.includes('Hello world'));
  });

  await t.test('should render code blocks', () => {
    const md = '```javascript\nconsole.log("hello");\n```';
    const result = marked.parse(md) as string;
    assert.ok(typeof result === 'string');
    assert.ok(result.length > 0);
  });

  await t.test('should render bold text', () => {
    const result = marked.parse('**bold text**') as string;
    assert.ok(result.includes('bold'));
  });

  await t.test('should render headings', () => {
    const result = marked.parse('# Title') as string;
    assert.ok(result.includes('Title'));
  });

  await t.test('should render lists', () => {
    const md = '- item 1\n- item 2\n- item 3';
    const result = marked.parse(md) as string;
    assert.ok(result.includes('item 1'));
    assert.ok(result.includes('item 2'));
  });

  await t.test('should render inline code', () => {
    const result = marked.parse('Use `npm install` to install') as string;
    assert.ok(result.includes('npm install'));
  });

  await t.test('should handle empty input', () => {
    const result = marked.parse('') as string;
    assert.strictEqual(typeof result, 'string');
  });
});
