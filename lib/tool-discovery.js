/**
 * Tool Discovery Module
 * Discovers available MCP servers and tools for Champion buffing
 */

import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';

/**
 * Standard Claude Code config locations
 */
const CONFIG_PATHS = [
  path.join(os.homedir(), '.claude', 'config.json'),
  path.join(os.homedir(), '.config', 'claude', 'config.json'),
  path.join(process.cwd(), 'claude_code_config.json'),
  path.join(process.cwd(), '.claude', 'config.json')
];

/**
 * Tool categories for classification
 */
export const TOOL_CATEGORIES = {
  DESIGN: ['figma', 'sketch', 'adobe', 'design'],
  API: ['slack', 'github', 'gitlab', 'jira', 'confluence'],
  DATABASE: ['postgres', 'mysql', 'mongodb', 'redis', 'sqlite'],
  FILE: ['filesystem', 'git', 'docker'],
  TESTING: ['playwright', 'selenium', 'jest'],
  AI: ['openai', 'anthropic', 'llm'],
  WEB: ['fetch', 'http', 'browser', 'puppeteer'],
  PRODUCTIVITY: ['notion', 'calendar', 'email']
};

/**
 * Built-in Claude Code tools (should be filtered out)
 */
const BUILTIN_TOOLS = [
  'Read', 'Write', 'Edit', 'Bash', 'Glob', 'Grep',
  'Task', 'TaskOutput', 'WebFetch', 'WebSearch',
  'AskUserQuestion', 'Skill', 'EnterPlanMode', 'ExitPlanMode',
  'TaskCreate', 'TaskGet', 'TaskUpdate', 'TaskList',
  'NotebookEdit', 'TaskStop'
];

/**
 * Read and parse Claude Code configuration
 * @param {string} configPath - Path to config file
 * @returns {Promise<Object|null>} - Parsed config or null
 */
async function readConfig(configPath) {
  try {
    const content = await fs.readFile(configPath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

/**
 * Discover MCP servers from Claude configuration
 * @returns {Promise<Object[]>} - Array of MCP server definitions
 */
export async function discoverMCPServers() {
  const servers = [];

  for (const configPath of CONFIG_PATHS) {
    const config = await readConfig(configPath);
    if (!config?.mcpServers) continue;

    for (const [serverName, serverConfig] of Object.entries(config.mcpServers)) {
      servers.push({
        name: serverName,
        command: serverConfig.command,
        args: serverConfig.args || [],
        env: serverConfig.env || {},
        source: configPath,
        enabled: serverConfig.enabled !== false
      });
    }
  }

  return servers;
}

/**
 * Categorize a tool based on its name
 * @param {string} toolName - Name of the tool
 * @returns {string[]} - Array of matching categories
 */
export function categorizeTool(toolName) {
  const lower = toolName.toLowerCase();
  const categories = [];

  for (const [category, keywords] of Object.entries(TOOL_CATEGORIES)) {
    if (keywords.some(keyword => lower.includes(keyword))) {
      categories.push(category);
    }
  }

  return categories.length > 0 ? categories : ['OTHER'];
}

/**
 * Extract tool information from MCP server
 * @param {Object} server - MCP server definition
 * @returns {Object[]} - Array of tool definitions
 */
export function extractToolsFromServer(server) {
  // For now, we infer tools from server name
  // In a real implementation, we'd query the MCP server's capabilities
  const categories = categorizeTool(server.name);

  return [{
    name: server.name,
    serverName: server.name,
    categories,
    description: `Tools from ${server.name} MCP server`,
    enabled: server.enabled
  }];
}

/**
 * Discover all available tools from MCP servers
 * @returns {Promise<Object[]>} - Array of available tools
 */
export async function discoverAvailableTools() {
  const servers = await discoverMCPServers();
  const tools = [];

  for (const server of servers) {
    if (!server.enabled) continue;
    const serverTools = extractToolsFromServer(server);
    tools.push(...serverTools);
  }

  return tools;
}

/**
 * Check if a tool name is a built-in Claude tool
 * @param {string} toolName - Tool name
 * @returns {boolean}
 */
export function isBuiltInTool(toolName) {
  return BUILTIN_TOOLS.includes(toolName);
}

/**
 * Get tool recommendations for task description
 * @param {string} taskDescription - Task description
 * @param {Object[]} availableTools - Available tools
 * @returns {Object[]} - Recommended tools with relevance scores
 */
export function recommendToolsForTask(taskDescription, availableTools) {
  const lower = taskDescription.toLowerCase();
  const recommendations = [];

  for (const tool of availableTools) {
    let relevanceScore = 0;
    const reasons = [];

    // Check if task mentions tool name
    if (lower.includes(tool.name.toLowerCase())) {
      relevanceScore += 10;
      reasons.push(`Task mentions "${tool.name}"`);
    }

    // Check category matches
    for (const category of tool.categories) {
      const categoryKeywords = TOOL_CATEGORIES[category] || [];
      for (const keyword of categoryKeywords) {
        if (lower.includes(keyword)) {
          relevanceScore += 5;
          reasons.push(`Task involves ${category.toLowerCase()}: "${keyword}"`);
        }
      }
    }

    // Design tasks
    if (tool.categories.includes('DESIGN')) {
      if (lower.match(/\b(design|ui|ux|mockup|wireframe|prototype|component)\b/)) {
        relevanceScore += 3;
        reasons.push('Design work detected');
      }
    }

    // API integration tasks
    if (tool.categories.includes('API')) {
      if (lower.match(/\b(integrate|connect|api|sync|webhook|notification)\b/)) {
        relevanceScore += 3;
        reasons.push('API integration detected');
      }
    }

    // Database tasks
    if (tool.categories.includes('DATABASE')) {
      if (lower.match(/\b(database|db|query|schema|migration|data)\b/)) {
        relevanceScore += 3;
        reasons.push('Database work detected');
      }
    }

    if (relevanceScore > 0) {
      recommendations.push({
        tool,
        relevanceScore,
        reasons
      });
    }
  }

  // Sort by relevance score (descending)
  return recommendations.sort((a, b) => b.relevanceScore - a.relevanceScore);
}

/**
 * Generate tool manifest for a task
 * @param {Object} task - Task object with description
 * @param {Object[]} availableTools - Available tools
 * @returns {Object} - Tool manifest
 */
export async function generateToolManifest(task, availableTools = null) {
  if (!availableTools) {
    availableTools = await discoverAvailableTools();
  }

  const recommendations = recommendToolsForTask(task.description || task.title, availableTools);

  return {
    taskId: task.id,
    taskTitle: task.title,
    recommendedTools: recommendations.slice(0, 5), // Top 5
    requiresExternalTools: recommendations.length > 0,
    toolCount: recommendations.length,
    categories: [...new Set(recommendations.flatMap(r => r.tool.categories))]
  };
}

/**
 * Main discovery function - returns comprehensive tool information
 * @returns {Promise<Object>} - Complete tool discovery results
 */
export async function discoverTools() {
  const servers = await discoverMCPServers();
  const tools = await discoverAvailableTools();

  return {
    servers,
    tools,
    summary: {
      totalServers: servers.length,
      enabledServers: servers.filter(s => s.enabled).length,
      totalTools: tools.length,
      categoriesAvailable: [...new Set(tools.flatMap(t => t.categories))]
    }
  };
}
