import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import chalk from 'chalk';
import { ToolRegistry, buildTool, Tool } from '../tools/tool.js';

interface McpServerConfig {
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

interface McpConfig {
  mcpServers?: Record<string, McpServerConfig>;
}

export class McpManager {
  private clients: { name: string; client: Client; transport: StdioClientTransport }[] = [];

  constructor() {}

  async initialize(toolRegistry: ToolRegistry): Promise<void> {
    const config = await this.loadMergedConfig();
    
    if (!config.mcpServers || Object.keys(config.mcpServers).length === 0) {
      return; // No MCP servers configured
    }

    console.log(chalk.blue(`[MCP] Found ${Object.keys(config.mcpServers).length} server(s) in config. Initializing...`));

    for (const [name, serverConfig] of Object.entries(config.mcpServers)) {
      try {
        await this.startServer(name, serverConfig, toolRegistry);
      } catch (err: any) {
        console.warn(chalk.yellow(`[MCP] Warning: Failed to start MCP server '${name}': ${err.message}`));
      }
    }
  }

  private async loadMergedConfig(): Promise<McpConfig> {
    const merged: McpConfig = { mcpServers: {} };
    
    // 1. Global config
    const globalPath = path.join(os.homedir(), '.de-agent', 'mcp.json');
    await this.mergeConfigFromFile(globalPath, merged);

    // 2. Project config
    const localPath = path.join(process.cwd(), '.de-agent-mcp.json');
    await this.mergeConfigFromFile(localPath, merged);

    return merged;
  }

  private async mergeConfigFromFile(filePath: string, target: McpConfig): Promise<void> {
    try {
      const data = await fs.readFile(filePath, 'utf-8');
      const parsed = JSON.parse(data);
      if (parsed.mcpServers) {
        for (const [name, conf] of Object.entries(parsed.mcpServers)) {
          target.mcpServers![name] = conf as McpServerConfig;
        }
      }
    } catch (e: any) {
      // ignore if file doesn't exist
    }
  }

  private async startServer(name: string, config: McpServerConfig, toolRegistry: ToolRegistry): Promise<void> {
    const env: Record<string, string> = {};
    for (const [k, v] of Object.entries(process.env)) {
      if (v !== undefined) env[k] = v;
    }
    if (config.env) {
      for (const [k, v] of Object.entries(config.env)) {
        env[k] = v;
      }
    }
    
    const transport = new StdioClientTransport({
      command: config.command,
      args: config.args || [],
      env,
    });

    const client = new Client(
      { name: "de-agent", version: "0.1.0" },
      { capabilities: {} }
    );

    await client.connect(transport);

    const toolsResponse = await client.listTools();
    const tools = toolsResponse.tools || [];
    
    for (const mcpTool of tools) {
      const toolName = `mcp_${name}_${mcpTool.name}`;
      
      const wrappedTool: Tool = buildTool({
        name: toolName,
        description: `[MCP: ${name}] ${mcpTool.description || mcpTool.name}`,
        jsonSchema: mcpTool.inputSchema,
        permissionLevel: 'ask', // MCP tools default to ask since they are external
        execute: async (args: any) => {
          try {
            const result = await client.callTool({
              name: mcpTool.name,
              arguments: args
            });
            // MCP callTool returns a CallToolResult which has `content` array
            if (result && Array.isArray((result as any).content)) {
              const textParts = (result as any).content.filter((c: any) => c.type === 'text').map((c: any) => c.text);
              return textParts.join('\n');
            }
            return JSON.stringify(result);
          } catch (e: any) {
            throw new Error(`MCP tool error: ${e.message}`);
          }
        }
      });

      toolRegistry.register(wrappedTool);
    }

    console.log(chalk.green(`[MCP] Successfully loaded server '${name}' (${tools.length} tools)`));
    this.clients.push({ name, client, transport });
  }

  async cleanup(): Promise<void> {
    for (const { name, client, transport } of this.clients) {
      try {
        await client.close();
        await transport.close();
      } catch (e) {
        // ignore errors on cleanup
      }
    }
  }
}
