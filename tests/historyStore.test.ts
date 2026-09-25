import { test } from 'node:test';
import * as assert from 'node:assert';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { HistoryStore } from '../src/engine/historyStore.js';

const testDir = path.join(os.tmpdir(), `de-agent-test-${Date.now()}`);
const historyPath = path.join(testDir, 'history.jsonl');

// Patch HistoryStore to use a temp path instead of ~/.de-agent/
class TestHistoryStore extends HistoryStore {
  private getHistoryFilePath(): string {
    return historyPath;
  }
}

test('HistoryStore', async (t) => {
  await fs.mkdir(testDir, { recursive: true });

  t.after(async () => {
    try { await fs.rm(testDir, { recursive: true, force: true }); } catch {}
  });

  await t.test('load returns empty array when file does not exist', async () => {
    const store = new TestHistoryStore();
    const msgs = await store.load();
    assert.deepStrictEqual(msgs, []);
  });

  await t.test('save and load roundtrip works', async () => {
    const store = new TestHistoryStore();
    const messages = [
      { role: 'system', content: 'You are a helpful assistant.' },
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Hi there!' }
    ];

    await store.save(messages);
    const loaded = await store.load();

    assert.strictEqual(loaded.length, 3);
    assert.strictEqual(loaded[0].role, 'system');
    assert.strictEqual(loaded[1].content, 'Hello');
    assert.strictEqual(loaded[2].content, 'Hi there!');
  });

  await t.test('save overwrites previous data', async () => {
    const store = new TestHistoryStore();
    
    await store.save([{ role: 'user', content: 'first' }]);
    await store.save([{ role: 'user', content: 'second' }]);
    
    const loaded = await store.load();
    assert.strictEqual(loaded.length, 1);
    assert.strictEqual(loaded[0].content, 'second');
  });

  await t.test('save empty array clears the file', async () => {
    const store = new TestHistoryStore();
    
    await store.save([{ role: 'user', content: 'something' }]);
    await store.save([]);
    
    const loaded = await store.load();
    assert.deepStrictEqual(loaded, []);
  });

  await t.test('preserves complex message structures with toolCalls', async () => {
    const store = new TestHistoryStore();
    const messages = [
      { role: 'assistant', content: '', toolCalls: [{ id: 'tc_1', name: 'bash', arguments: { command: 'ls' } }] },
      { role: 'tool', toolCallId: 'tc_1', name: 'bash', content: 'file1.ts\nfile2.ts' }
    ];

    await store.save(messages);
    const loaded = await store.load();

    assert.strictEqual(loaded.length, 2);
    assert.strictEqual(loaded[0].toolCalls[0].name, 'bash');
    assert.strictEqual(loaded[1].toolCallId, 'tc_1');
  });
});
