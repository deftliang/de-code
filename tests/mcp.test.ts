import { test, after, before } from 'node:test';
import * as assert from 'node:assert';
import * as fs from 'fs/promises';
import * as path from 'path';
import { McpManager } from '../src/mcp/mcpManager.js';
import { ToolRegistry } from '../src/tools/tool.js';

test('McpManager Integration', async (t) => {
  const mcpConfigPath = path.join(process.cwd(), '.de-agent-mcp.json');
  const mockServerPath = path.join(process.cwd(), 'tests', 'mockMcpServer.js');

  // Setup: create a local .de-agent-mcp.json pointing to our mock server
  await fs.writeFile(mcpConfigPath, JSON.stringify({
    mcpServers: {
      testmcp: {
        command: "node",
        args: [mockServerPath]
      }
    }
  }, null, 2));

  let mcpManager: McpManager;

  t.after(async () => {
    // Cleanup
    if (mcpManager) {
      await mcpManager.cleanup();
    }
    try {
      await fs.unlink(mcpConfigPath);
    } catch (e) {}
  });

  await t.test('should load tools from mock MCP server', async () => {
    const toolRegistry = new ToolRegistry();
    mcpManager = new McpManager();
    
    await mcpManager.initialize(toolRegistry);

    const tools = toolRegistry.getAll();
    // 1 tool from our mock server
    assert.equal(tools.length, 1);
    
    const mcpTool = tools[0];
    assert.equal(mcpTool.name, 'mcp_testmcp_mock_echo');
    assert.ok(mcpTool.description.includes('Echoes the input back'));
    assert.equal(mcpTool.permissionLevel, 'ask');
  });

  await t.test('should execute tool and get response via StdioClientTransport', async () => {
    const toolRegistry = new ToolRegistry();
    await mcpManager.initialize(toolRegistry); // re-initialize is fine or we can just get from previous test
    const tool = toolRegistry.get('mcp_testmcp_mock_echo');
    assert.ok(tool);

    const result = await tool.execute({ message: "Hello MCP" });
    assert.equal(result, "Mock received: Hello MCP");
  });
});
