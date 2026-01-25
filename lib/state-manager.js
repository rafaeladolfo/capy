/**
 * Capy State Manager
 * Manages state files in .capy/ directory for agent communication
 */

import { promises as fs } from 'fs';
import path from 'path';

const CAPY_DIR = '.capy';

/**
 * Ensure .capy directory exists
 * @param {string} projectRoot - Project root directory
 */
export async function ensureCapyDir(projectRoot = process.cwd()) {
  const capyPath = path.join(projectRoot, CAPY_DIR);
  try {
    await fs.mkdir(capyPath, { recursive: true });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  return capyPath;
}

/**
 * Initialize state for a new session
 * @param {string} projectRoot - Project root directory
 * @param {Object} initialData - Initial session data
 * @returns {Promise<string>} - Session ID
 */
export async function initializeSession(projectRoot, initialData = {}) {
  const capyPath = await ensureCapyDir(projectRoot);
  const sessionId = Date.now().toString(36);

  const stateContent = `# Capy Session State

**Session ID:** ${sessionId}
**Created:** ${new Date().toISOString()}
**Status:** initialized

## Request
${initialData.request || 'No request provided'}

## Classification
- **Platforms:** ${initialData.platforms?.join(', ') || 'unknown'}
- **Task Type:** ${initialData.taskType || 'unknown'}
- **Complexity:** ${initialData.complexity || 0}
- **Format Tier:** ${initialData.formatTier || 'unknown'}

## Progress
- [ ] Clarification
- [ ] Planning
- [ ] Buffing
- [ ] Execution
- [ ] Complete

## Agents
- Lead Capy: Active
- Oracle Capy: Not started
- Architect Capy: Not started
- Buffer Capy: Not started
- Champion Capys: Not started

## Notes
Session initialized by Lead Capy.
`;

  await fs.writeFile(path.join(capyPath, 'STATE.md'), stateContent);
  return sessionId;
}

/**
 * Read a state file
 * @param {string} filename - Name of the file (e.g., 'STATE.md')
 * @param {string} projectRoot - Project root directory
 * @returns {Promise<string>} - File contents
 */
export async function readStateFile(filename, projectRoot = process.cwd()) {
  const capyPath = path.join(projectRoot, CAPY_DIR);
  const filePath = path.join(capyPath, filename);

  try {
    return await fs.readFile(filePath, 'utf-8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null; // File doesn't exist
    }
    throw error;
  }
}

/**
 * Write a state file
 * @param {string} filename - Name of the file (e.g., 'STATE.md')
 * @param {string} content - File contents
 * @param {string} projectRoot - Project root directory
 */
export async function writeStateFile(filename, content, projectRoot = process.cwd()) {
  const capyPath = await ensureCapyDir(projectRoot);
  const filePath = path.join(capyPath, filename);
  await fs.writeFile(filePath, content);
}

/**
 * Update STATE.md with new status
 * @param {string} status - New status value
 * @param {string} projectRoot - Project root directory
 */
export async function updateStatus(status, projectRoot = process.cwd()) {
  const stateContent = await readStateFile('STATE.md', projectRoot);
  if (!stateContent) {
    throw new Error('STATE.md not found. Initialize session first.');
  }

  const updated = stateContent.replace(
    /\*\*Status:\*\* \w+/,
    `**Status:** ${status}`
  );

  await writeStateFile('STATE.md', updated, projectRoot);
}

/**
 * Update agent status in STATE.md
 * @param {string} agentName - Agent name (e.g., 'Oracle Capy')
 * @param {string} status - Status (e.g., 'Active', 'Complete')
 * @param {string} projectRoot - Project root directory
 */
export async function updateAgentStatus(agentName, status, projectRoot = process.cwd()) {
  const stateContent = await readStateFile('STATE.md', projectRoot);
  if (!stateContent) {
    throw new Error('STATE.md not found. Initialize session first.');
  }

  const pattern = new RegExp(`- ${agentName}: .*`);
  const updated = stateContent.replace(
    pattern,
    `- ${agentName}: ${status}`
  );

  await writeStateFile('STATE.md', updated, projectRoot);
}

/**
 * Mark a progress item as complete
 * @param {string} item - Item name (e.g., 'Clarification', 'Planning')
 * @param {string} projectRoot - Project root directory
 */
export async function markProgressComplete(item, projectRoot = process.cwd()) {
  const stateContent = await readStateFile('STATE.md', projectRoot);
  if (!stateContent) {
    throw new Error('STATE.md not found. Initialize session first.');
  }

  const pattern = new RegExp(`- \\[ \\] ${item}`);
  const updated = stateContent.replace(
    pattern,
    `- [x] ${item}`
  );

  await writeStateFile('STATE.md', updated, projectRoot);
}

/**
 * Append notes to STATE.md
 * @param {string} note - Note to append
 * @param {string} projectRoot - Project root directory
 */
export async function appendNote(note, projectRoot = process.cwd()) {
  const stateContent = await readStateFile('STATE.md', projectRoot);
  if (!stateContent) {
    throw new Error('STATE.md not found. Initialize session first.');
  }

  const timestamp = new Date().toISOString();
  const updated = stateContent + `\n- ${timestamp}: ${note}`;

  await writeStateFile('STATE.md', updated, projectRoot);
}

/**
 * Write decision log
 * @param {Object} decision - Decision object
 * @param {string} projectRoot - Project root directory
 */
export async function logDecision(decision, projectRoot = process.cwd()) {
  const capyPath = await ensureCapyDir(projectRoot);
  const decisionsPath = path.join(capyPath, 'DECISIONS.md');

  let content = '';
  try {
    content = await fs.readFile(decisionsPath, 'utf-8');
  } catch (error) {
    // File doesn't exist, create header
    content = '# Lead Capy Decision Log\n\n';
  }

  const timestamp = new Date().toISOString();
  const entry = `## ${timestamp}

**Decision:** ${decision.title}
**Rationale:** ${decision.rationale}
**Impact:** ${decision.impact || 'N/A'}

`;

  await fs.writeFile(decisionsPath, content + entry);
}

/**
 * Write clarifications
 * @param {Array} clarifications - Array of Q&A objects
 * @param {string} projectRoot - Project root directory
 */
export async function writeClarifications(clarifications, projectRoot = process.cwd()) {
  const content = `# Oracle Capy Clarifications

**Session:** ${new Date().toISOString()}

## Questions & Answers

${clarifications.map((qa, i) => `### ${i + 1}. ${qa.question}

**Answer:** ${qa.answer}
`).join('\n')}

## Summary

${clarifications.length} clarification(s) gathered to optimize the prompt.
`;

  await writeStateFile('CLARIFICATIONS.md', content, projectRoot);
}

/**
 * Write optimized prompt
 * @param {string} promptContent - The optimized prompt
 * @param {Object} metadata - Metadata about the prompt
 * @param {string} projectRoot - Project root directory
 */
export async function writePrompt(promptContent, metadata = {}, projectRoot = process.cwd()) {
  const content = `# Optimized Prompt

**Generated:** ${new Date().toISOString()}
**Format Tier:** ${metadata.formatTier || 'unknown'}
**Complexity:** ${metadata.complexity || 0}

---

${promptContent}
`;

  await writeStateFile('PROMPT.md', content, projectRoot);
}

/**
 * Write implementation plan
 * @param {Object} plan - Plan object with phases
 * @param {string} projectRoot - Project root directory
 */
export async function writePlan(plan, projectRoot = process.cwd()) {
  const content = `# Implementation Plan

**Generated:** ${new Date().toISOString()}
**Phases:** ${plan.phases?.length || 0}

## Overview
${plan.overview || 'No overview provided'}

${plan.phases?.map((phase, i) => `## Phase ${i + 1}: ${phase.title}

**Goal:** ${phase.goal}

**Tasks:**
${phase.tasks?.map(task => `- ${task}`).join('\n') || 'No tasks'}

**Dependencies:** ${phase.dependencies?.join(', ') || 'None'}
`).join('\n') || ''}

## Success Criteria
${plan.successCriteria?.map(criteria => `- ${criteria}`).join('\n') || 'Not specified'}
`;

  await writeStateFile('PLAN.md', content, projectRoot);
}

/**
 * Write task breakdown
 * @param {Array} tasks - Array of task objects
 * @param {string} projectRoot - Project root directory
 */
export async function writeTasks(tasks, projectRoot = process.cwd()) {
  const content = `# Task Breakdown

**Generated:** ${new Date().toISOString()}
**Total Tasks:** ${tasks.length}

${tasks.map((task, i) => `## Task ${i + 1}: ${task.id}

**Title:** ${task.title}
**Status:** ${task.status || 'pending'}
**Assigned To:** ${task.assignedTo || 'unassigned'}
**Dependencies:** ${task.dependencies?.join(', ') || 'None'}

### Meta-Prompt
\`\`\`
${task.metaPrompt}
\`\`\`

### Expected Output
${task.expectedOutput || 'Not specified'}

---
`).join('\n')}
`;

  await writeStateFile('TASKS.md', content, projectRoot);
}

/**
 * Write champion result
 * @param {string} taskId - Task ID
 * @param {Object} result - Result object
 * @param {string} projectRoot - Project root directory
 */
export async function writeResult(taskId, result, projectRoot = process.cwd()) {
  const content = `# Task Result: ${taskId}

**Completed:** ${new Date().toISOString()}
**Champion:** ${result.championId || 'unknown'}
**Status:** ${result.status || 'completed'}

## Summary
${result.summary || 'No summary provided'}

## Files Modified
${result.filesModified?.map(file => `- ${file}`).join('\n') || 'None'}

## Git Commit
${result.commitHash || 'No commit made'}

## Notes
${result.notes || 'None'}
`;

  await writeStateFile(`RESULTS_${taskId}.md`, content, projectRoot);
}

/**
 * List all result files
 * @param {string} projectRoot - Project root directory
 * @returns {Promise<string[]>} - Array of result filenames
 */
export async function listResults(projectRoot = process.cwd()) {
  const capyPath = path.join(projectRoot, CAPY_DIR);

  try {
    const files = await fs.readdir(capyPath);
    return files.filter(f => f.startsWith('RESULTS_') && f.endsWith('.md'));
  } catch (error) {
    return [];
  }
}

/**
 * Clean up .capy directory (for testing or reset)
 * @param {string} projectRoot - Project root directory
 */
export async function cleanupCapyDir(projectRoot = process.cwd()) {
  const capyPath = path.join(projectRoot, CAPY_DIR);

  try {
    await fs.rm(capyPath, { recursive: true, force: true });
  } catch (error) {
    // Ignore if directory doesn't exist
  }
}
