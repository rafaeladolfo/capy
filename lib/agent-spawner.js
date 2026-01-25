/**
 * Agent Spawner
 * Manages spawning and coordination of Capy agents
 */

import { readStateFile, writeStateFile, updateAgentStatus } from './state-manager.js';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * Agent configuration
 */
const AGENT_CONFIG = {
  'lead-capy': {
    model: 'sonnet',
    tools: ['Read', 'Write', 'Grep', 'Glob', 'Bash', 'Task'],
    canSpawn: true
  },
  'oracle-capy': {
    model: 'sonnet',
    tools: ['Read', 'Write', 'AskUserQuestion'],
    canSpawn: false
  },
  'architect-capy': {
    model: 'sonnet',
    tools: ['Read', 'Write', 'Glob', 'Grep'],
    canSpawn: false
  },
  'champion-capy': {
    model: 'haiku',
    tools: ['Read', 'Write', 'Edit', 'Bash', 'Grep', 'Glob'],
    mode: 'acceptEdits',
    canSpawn: false
  }
};

/**
 * Spawn agent configuration object
 * @param {string} agentType - Agent type (oracle-capy, architect-capy, champion-capy)
 * @param {Object} options - Spawn options
 * @returns {Object} - Agent spawn configuration
 */
export function buildSpawnConfig(agentType, options = {}) {
  const {
    name = agentType,
    description = '',
    prompt = '',
    model = null,
    mode = null,
    runInBackground = false
  } = options;

  const config = AGENT_CONFIG[agentType];
  if (!config) {
    throw new Error(`Unknown agent type: ${agentType}`);
  }

  return {
    subagent_type: 'general-purpose',
    name,
    description,
    prompt,
    model: model || config.model,
    mode: mode || config.mode,
    run_in_background: runInBackground
  };
}

/**
 * Build prompt for Oracle Capy
 * @param {Object} context - Context from STATE.md
 * @returns {string} - Prompt for Oracle Capy
 */
export function buildOracleCapyPrompt(context) {
  const { request, platforms, taskType, complexity, formatTier } = context;

  return `You are Oracle Capy, the clarification and meta-prompt specialist.

User Request: "${request}"

Classification:
- Platform: ${platforms?.join(', ') || 'unknown'}
- Task Type: ${taskType || 'unknown'}
- Complexity: ${complexity || 0}
- Format Tier: ${formatTier || 'unknown'}

Your tasks:
1. Ask 2-4 strategic clarifying questions to the user using AskUserQuestion tool
2. Based on the answers, generate an optimized prompt using the appropriate template
3. Write clarifications to .capy/CLARIFICATIONS.md
4. Write the optimized prompt to .capy/PROMPT.md
5. Update your status in .capy/STATE.md

Follow the instructions in agents/oracle-capy.md for detailed guidance.

Key points:
- Ask questions that matter for implementation
- Use the ${formatTier} tier template (templates/${platforms?.[0] || 'web'}/${formatTier}.md)
- Extract requirements and constraints from answers
- Generate a clear, actionable prompt

Begin by asking your clarifying questions.`;
}

/**
 * Build prompt for Architect Capy
 * @param {Object} context - Context from STATE.md
 * @returns {string} - Prompt for Architect Capy
 */
export function buildArchitectCapyPrompt(context) {
  const { request } = context;

  return `You are Architect Capy, the planning and task breakdown specialist.

Read the optimized prompt from .capy/PROMPT.md
Read the clarifications from .capy/CLARIFICATIONS.md

Your tasks:
1. Analyze the prompt to understand the full scope
2. Break down implementation into logical phases (3-7 phases based on complexity)
3. Create atomic, executable tasks with meta-prompts for each phase
4. Identify dependencies between tasks
5. Write the plan to .capy/PLAN.md
6. Write the detailed task breakdown to .capy/TASKS.md
7. Update your status in .capy/STATE.md

Follow the instructions in agents/architect-capy.md for detailed guidance.

Key principles:
- Tasks should be atomic (5-15 minutes each)
- Each task needs an executable meta-prompt
- Identify clear dependencies
- Tasks with no dependencies can run in parallel
- Meta-prompts should be self-contained

Original request: "${request}"

Begin by reading the prompt and clarifications, then create your plan.`;
}

/**
 * Build prompt for Champion Capy
 * @param {string} taskId - Task ID to execute
 * @param {Object} task - Task object from TASKS.md
 * @param {number} championNumber - Champion number (for naming)
 * @returns {string} - Prompt for Champion Capy
 */
export function buildChampionCapyPrompt(taskId, task, championNumber) {
  return `You are Champion Capy ${championNumber}, a focused execution specialist.

Your assigned task: ${taskId}

Task Title: ${task.title || 'Untitled'}

Meta-Prompt:
${task.metaPrompt || task.description || 'No instructions provided'}

Expected Output: ${task.expectedOutput || 'See meta-prompt'}

Your workflow:
1. Read and understand your task meta-prompt above
2. Implement exactly what is specified
3. Test your implementation
4. Make an atomic git commit with format:
   capy(type): task title

   Task: ${taskId}
   Champion: champion-${championNumber}

   [Brief description]

5. Write results to .capy/RESULTS_${taskId}.md

Follow the instructions in agents/champion-capy.md for detailed guidance.

Key principles:
- Focus only on your assigned task
- Don't modify unrelated code
- Test before committing
- Use proper commit format
- Report clear results

Begin execution now.`;
}

/**
 * Parse tasks from TASKS.md
 * @param {string} projectRoot - Project root directory
 * @returns {Promise<Array>} - Array of task objects
 */
export async function parseTasks(projectRoot = process.cwd()) {
  const tasksContent = await readStateFile('TASKS.md', projectRoot);
  if (!tasksContent) {
    return [];
  }

  const tasks = [];
  const taskRegex = /## Task \d+: (\w+)\n\n\*\*Title:\*\* (.*?)\n\*\*Status:\*\* (.*?)\n\*\*Assigned To:\*\* (.*?)\n\*\*Dependencies:\*\* (.*?)\n\n### Meta-Prompt\n```\n([\s\S]*?)\n```\n\n### Expected Output\n([\s\S]*?)\n\n---/g;

  let match;
  while ((match = taskRegex.exec(tasksContent)) !== null) {
    const [, id, title, status, assignedTo, dependencies, metaPrompt, expectedOutput] = match;

    tasks.push({
      id,
      title,
      status,
      assignedTo: assignedTo === 'unassigned' ? null : assignedTo,
      dependencies: dependencies === 'None' ? [] : dependencies.split(', '),
      metaPrompt,
      expectedOutput
    });
  }

  return tasks;
}

/**
 * Get tasks ready for execution (no unresolved dependencies)
 * @param {Array} tasks - All tasks
 * @param {Array} completedTaskIds - IDs of completed tasks
 * @returns {Array} - Tasks ready to execute
 */
export function getReadyTasks(tasks, completedTaskIds = []) {
  return tasks.filter(task => {
    // Skip if already assigned or completed
    if (task.assignedTo || task.status === 'completed') {
      return false;
    }

    // Skip if has unresolved dependencies
    if (task.dependencies.length > 0) {
      const unresolvedDeps = task.dependencies.filter(
        dep => !completedTaskIds.includes(dep)
      );
      if (unresolvedDeps.length > 0) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Get completed task IDs
 * @param {string} projectRoot - Project root directory
 * @returns {Promise<Array>} - Array of completed task IDs
 */
export async function getCompletedTaskIds(projectRoot = process.cwd()) {
  const capyDir = path.join(projectRoot, '.capy');

  try {
    const files = await fs.readdir(capyDir);
    const resultFiles = files.filter(f => f.startsWith('RESULTS_') && f.endsWith('.md'));

    return resultFiles.map(f => {
      const match = f.match(/RESULTS_(.+)\.md/);
      return match ? match[1] : null;
    }).filter(Boolean);
  } catch (error) {
    return [];
  }
}

/**
 * Assign task to champion
 * @param {string} taskId - Task ID
 * @param {string} championId - Champion identifier
 * @param {string} projectRoot - Project root directory
 */
export async function assignTask(taskId, championId, projectRoot = process.cwd()) {
  const tasksContent = await readStateFile('TASKS.md', projectRoot);
  if (!tasksContent) {
    throw new Error('TASKS.md not found');
  }

  // Update assigned to
  const pattern = new RegExp(`(## Task \\d+: ${taskId}[\\s\\S]*?\\*\\*Assigned To:\\*\\*) unassigned`);
  const updated = tasksContent.replace(pattern, `$1 ${championId}`);

  // Update status to in_progress
  const statusPattern = new RegExp(`(## Task \\d+: ${taskId}[\\s\\S]*?\\*\\*Status:\\*\\*) pending`);
  const final = updated.replace(statusPattern, `$1 in_progress`);

  await writeStateFile('TASKS.md', final, projectRoot);
}

/**
 * Calculate how many champions to spawn based on task count
 * @param {number} taskCount - Number of tasks
 * @returns {number} - Recommended champion count
 */
export function calculateChampionCount(taskCount) {
  if (taskCount <= 3) return Math.min(taskCount, 2);
  if (taskCount <= 8) return Math.min(taskCount, 5);
  return Math.min(taskCount, 10); // Cap at 10 concurrent champions
}

/**
 * Build parallel spawn configuration for multiple champions
 * @param {Array} readyTasks - Tasks ready for execution
 * @param {string} projectRoot - Project root directory
 * @returns {Array} - Array of spawn configurations
 */
export function buildParallelSpawnConfigs(readyTasks, projectRoot = process.cwd()) {
  const championCount = calculateChampionCount(readyTasks.length);
  const configs = [];

  for (let i = 0; i < Math.min(championCount, readyTasks.length); i++) {
    const task = readyTasks[i];
    const championNumber = i + 1;
    const championId = `champion-${championNumber}`;

    const config = buildSpawnConfig('champion-capy', {
      name: `Champion Capy ${championNumber}`,
      description: `Execute task ${task.id}`,
      prompt: buildChampionCapyPrompt(task.id, task, championNumber),
      runInBackground: true
    });

    configs.push({
      config,
      taskId: task.id,
      championId
    });
  }

  return configs;
}

/**
 * Monitor task completion
 * @param {Array} taskIds - Task IDs to monitor
 * @param {string} projectRoot - Project root directory
 * @param {number} pollInterval - Polling interval in ms
 * @returns {Promise<Object>} - Completion status
 */
export async function monitorTaskCompletion(taskIds, projectRoot = process.cwd(), pollInterval = 5000) {
  const startTime = Date.now();
  const maxWaitTime = 600000; // 10 minutes max

  while (Date.now() - startTime < maxWaitTime) {
    const completedIds = await getCompletedTaskIds(projectRoot);
    const stillPending = taskIds.filter(id => !completedIds.includes(id));

    if (stillPending.length === 0) {
      return {
        completed: true,
        taskIds: completedIds,
        duration: Date.now() - startTime
      };
    }

    // Wait before next check
    await new Promise(resolve => setTimeout(resolve, pollInterval));
  }

  // Timeout
  const completedIds = await getCompletedTaskIds(projectRoot);
  return {
    completed: false,
    completedTaskIds: completedIds.filter(id => taskIds.includes(id)),
    pendingTaskIds: taskIds.filter(id => !completedIds.includes(id)),
    timeout: true,
    duration: maxWaitTime
  };
}

/**
 * Generate execution summary
 * @param {string} projectRoot - Project root directory
 * @returns {Promise<Object>} - Execution summary
 */
export async function generateExecutionSummary(projectRoot = process.cwd()) {
  const tasks = await parseTasks(projectRoot);
  const completedIds = await getCompletedTaskIds(projectRoot);

  const completed = tasks.filter(t => completedIds.includes(t.id));
  const pending = tasks.filter(t => !completedIds.includes(t.id));

  return {
    total: tasks.length,
    completed: completed.length,
    pending: pending.length,
    completionRate: tasks.length > 0 ? (completed.length / tasks.length * 100).toFixed(1) : 0,
    tasks: {
      completed: completed.map(t => t.id),
      pending: pending.map(t => t.id)
    }
  };
}
