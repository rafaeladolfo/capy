/**
 * Task Analyzer Module
 * Analyzes tasks to determine required tools and generates buffing instructions
 */

import { recommendToolsForTask, discoverAvailableTools } from './tool-discovery.js';

/**
 * Task complexity indicators
 */
const COMPLEXITY_INDICATORS = {
  SIMPLE: ['add', 'create', 'update', 'fix', 'change'],
  MODERATE: ['implement', 'build', 'integrate', 'refactor'],
  COMPLEX: ['migrate', 'architecture', 'system', 'complete']
};

/**
 * Parse tasks from TASKS.md content
 * @param {string} tasksContent - Content of TASKS.md
 * @returns {Object[]} - Array of parsed tasks
 */
export function parseTasksFromMarkdown(tasksContent) {
  const tasks = [];
  const taskPattern = /(##\s+task_\d+:|<task id="task_\d+")/gi;
  const sections = tasksContent.split(taskPattern).filter(Boolean);

  let currentTaskId = null;

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];

    // Extract task ID
    const idMatch = section.match(/task_(\d+)/);
    if (idMatch) {
      currentTaskId = `task_${idMatch[1]}`;
      continue;
    }

    if (currentTaskId && section.trim()) {
      // Extract title
      const titleMatch = section.match(/(?:<title>|##\s+task_\d+:\s*)([^\n<]+)/i);
      const title = titleMatch ? titleMatch[1].trim() : 'Untitled Task';

      // Extract description/purpose/objective
      const descMatch = section.match(/(?:<purpose>|<objective>|Purpose:|Objective:)\s*([^<\n]+)/i);
      const description = descMatch ? descMatch[1].trim() : title;

      // Extract file paths
      const fileMatches = section.match(/(?:<file_path>|<file_targets>|File:)\s*([^<\n]+)/gi);
      const files = fileMatches ? fileMatches.map(m => m.replace(/<[^>]+>/g, '').replace(/File:/gi, '').trim()) : [];

      // Extract dependencies
      const depsMatch = section.match(/(?:<dependencies>|Dependencies:)\s*([^<]+)/i);
      const dependencies = depsMatch ? depsMatch[1].split(',').map(d => d.trim()).filter(Boolean) : [];

      tasks.push({
        id: currentTaskId,
        title,
        description,
        files,
        dependencies,
        rawContent: section
      });

      currentTaskId = null;
    }
  }

  return tasks;
}

/**
 * Analyze task to determine tool requirements
 * @param {Object} task - Task object
 * @param {Object[]} availableTools - Available tools from discovery
 * @returns {Object} - Analysis result
 */
export function analyzeTask(task, availableTools) {
  const taskText = `${task.title} ${task.description}`.toLowerCase();

  // Get tool recommendations
  const recommendations = recommendToolsForTask(taskText, availableTools);

  // Determine task complexity
  let complexity = 'SIMPLE';
  for (const [level, indicators] of Object.entries(COMPLEXITY_INDICATORS)) {
    if (indicators.some(indicator => taskText.includes(indicator))) {
      complexity = level;
    }
  }

  // Check for specific tool types needed
  const needsDesignTools = /\b(design|figma|sketch|ui|mockup|component)\b/i.test(taskText);
  const needsAPITools = /\b(api|integrate|slack|github|webhook)\b/i.test(taskText);
  const needsDatabaseTools = /\b(database|db|query|schema|sql)\b/i.test(taskText);
  const needsTestingTools = /\b(test|playwright|selenium|e2e)\b/i.test(taskText);

  return {
    taskId: task.id,
    taskTitle: task.title,
    complexity,
    toolNeeds: {
      design: needsDesignTools,
      api: needsAPITools,
      database: needsDatabaseTools,
      testing: needsTestingTools
    },
    recommendedTools: recommendations.filter(r => r.relevanceScore >= 5),
    requiresExternalTools: recommendations.length > 0 && recommendations[0].relevanceScore >= 5,
    standardToolsOnly: recommendations.length === 0 || recommendations[0].relevanceScore < 5
  };
}

/**
 * Generate buffing instructions for a task
 * @param {Object} task - Task object
 * @param {Object} analysis - Analysis result from analyzeTask
 * @param {string} formatTier - Format tier (simple/medium/complex)
 * @returns {string} - Buffing instructions in markdown
 */
export function generateBuffInstructions(task, analysis, formatTier = 'medium') {
  if (analysis.standardToolsOnly) {
    if (formatTier === 'simple') {
      return `\n**Required Tools:** Standard tools only (Read, Write, Edit, Bash)\n\nNo external MCP tools needed for this task.`;
    } else if (formatTier === 'medium') {
      return `\n<tools>\n  <required>Standard tools only</required>\n  <external>None needed</external>\n</tools>\n`;
    } else {
      return `\n<tool_requirements>\n  <standard_tools>Read, Write, Edit, Bash</standard_tools>\n  <external_tools>None required</external_tools>\n  <rationale>This task can be completed with standard file operations and shell commands</rationale>\n</tool_requirements>\n`;
    }
  }

  const tools = analysis.recommendedTools.slice(0, 3); // Top 3 tools

  if (formatTier === 'simple') {
    let instructions = `\n**Required Tools:**\n`;
    for (const rec of tools) {
      instructions += `- **${rec.tool.name}**: ${rec.reasons.join(', ')}\n`;
    }
    instructions += `\n**How to use:**\n`;
    instructions += `Use the ${tools.map(t => t.tool.name).join(' and ')} MCP server(s) to complete this task.\n`;
    return instructions;

  } else if (formatTier === 'medium') {
    let instructions = `\n<tools>\n`;
    instructions += `  <required>\n`;
    for (const rec of tools) {
      instructions += `    <tool name="${rec.tool.name}" server="${rec.tool.serverName}">\n`;
      instructions += `      <reason>${rec.reasons[0]}</reason>\n`;
      instructions += `      <relevance>${rec.relevanceScore}</relevance>\n`;
      instructions += `    </tool>\n`;
    }
    instructions += `  </required>\n`;
    instructions += `</tools>\n\n`;
    instructions += `Use the tools listed above via their respective MCP servers.\n`;
    return instructions;

  } else {
    // Complex format
    let instructions = `\n<tool_requirements>\n`;
    instructions += `  <external_tools>\n`;
    for (const rec of tools) {
      instructions += `    <tool>\n`;
      instructions += `      <name>${rec.tool.name}</name>\n`;
      instructions += `      <server>${rec.tool.serverName}</server>\n`;
      instructions += `      <categories>${rec.tool.categories.join(', ')}</categories>\n`;
      instructions += `      <relevance_score>${rec.relevanceScore}</relevance_score>\n`;
      instructions += `      <reasons>\n`;
      for (const reason of rec.reasons) {
        instructions += `        <reason>${reason}</reason>\n`;
      }
      instructions += `      </reasons>\n`;
      instructions += `    </tool>\n`;
    }
    instructions += `  </external_tools>\n`;
    instructions += `  <standard_tools>Read, Write, Edit, Bash (as needed)</standard_tools>\n`;
    instructions += `  <usage_instructions>\n`;
    instructions += `    Access the listed MCP server tools through Claude's tool interface.\n`;
    instructions += `    Refer to each tool's documentation for specific commands and capabilities.\n`;
    instructions += `  </usage_instructions>\n`;
    instructions += `</tool_requirements>\n`;
    return instructions;
  }
}

/**
 * Buff all tasks in a task list
 * @param {Object[]} tasks - Array of task objects
 * @param {Object[]} availableTools - Available tools from discovery
 * @param {string} formatTier - Format tier (simple/medium/complex)
 * @returns {Object[]} - Array of buffed tasks with tool assignments
 */
export async function buffTasks(tasks, availableTools = null, formatTier = 'medium') {
  if (!availableTools) {
    availableTools = await discoverAvailableTools();
  }

  const buffedTasks = [];

  for (const task of tasks) {
    const analysis = analyzeTask(task, availableTools);
    const buffInstructions = generateBuffInstructions(task, analysis, formatTier);

    buffedTasks.push({
      ...task,
      analysis,
      buffInstructions,
      buffed: true
    });
  }

  return buffedTasks;
}

/**
 * Generate BUFFS.md content
 * @param {Object[]} buffedTasks - Array of buffed tasks
 * @param {Object} toolSummary - Summary of available tools
 * @returns {string} - BUFFS.md content
 */
export function generateBuffsMarkdown(buffedTasks, toolSummary) {
  let content = `# Tool Assignments (Buffs)

**Generated:** ${new Date().toISOString()}

## Available Tools Summary

- **Total MCP Servers:** ${toolSummary.totalServers}
- **Enabled Servers:** ${toolSummary.enabledServers}
- **Total Tools:** ${toolSummary.totalTools}
- **Categories:** ${toolSummary.categoriesAvailable.join(', ')}

---

## Task Tool Assignments

`;

  for (const task of buffedTasks) {
    content += `### ${task.id}: ${task.title}\n\n`;

    if (task.analysis.standardToolsOnly) {
      content += `**Tool Requirements:** Standard tools only\n`;
      content += `**Reasoning:** This task can be completed with built-in file operations and shell commands.\n\n`;
    } else {
      content += `**Tool Requirements:**\n`;
      for (const rec of task.analysis.recommendedTools) {
        content += `- **${rec.tool.name}** (${rec.tool.serverName})\n`;
        content += `  - Relevance: ${rec.relevanceScore}\n`;
        content += `  - Reasons: ${rec.reasons.join('; ')}\n`;
      }
      content += `\n`;
    }

    content += `**Buffed Instructions:**\n`;
    content += task.buffInstructions;
    content += `\n---\n\n`;
  }

  return content;
}

/**
 * Main buffing function - analyzes and buffs all tasks
 * @param {string} tasksContent - Content of TASKS.md
 * @param {string} formatTier - Format tier (simple/medium/complex)
 * @returns {Promise<Object>} - Buffing result
 */
export async function buffTasksFromMarkdown(tasksContent, formatTier = 'medium') {
  const tasks = parseTasksFromMarkdown(tasksContent);
  const availableTools = await discoverAvailableTools();
  const buffedTasks = await buffTasks(tasks, availableTools, formatTier);

  const toolSummary = {
    totalServers: availableTools.length,
    enabledServers: availableTools.filter(t => t.enabled).length,
    totalTools: availableTools.length,
    categoriesAvailable: [...new Set(availableTools.flatMap(t => t.categories))]
  };

  const buffsMarkdown = generateBuffsMarkdown(buffedTasks, toolSummary);

  return {
    tasks: buffedTasks,
    toolSummary,
    buffsMarkdown,
    stats: {
      totalTasks: tasks.length,
      tasksNeedingExternalTools: buffedTasks.filter(t => !t.analysis.standardToolsOnly).length,
      tasksWithStandardToolsOnly: buffedTasks.filter(t => t.analysis.standardToolsOnly).length
    }
  };
}
