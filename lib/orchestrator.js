/**
 * Orchestrator
 * Main workflow coordination for Capy system
 */

import { classify } from './classifier.js';
import { getTemplatePath, getFormatRecommendation } from './format-selector.js';
import {
  initializeSession,
  updateStatus,
  updateAgentStatus,
  markProgressComplete,
  appendNote,
  logDecision,
  batchUpdateState,
  saveContext
} from './state-manager.js';
import {
  buildOracleCapyPrompt,
  buildArchitectCapyPrompt,
  buildChampionCapyPrompt,
  buildSpawnConfig,
  generateToolAssignments,
  parseTasks,
  getReadyTasks,
  getCompletedTaskIds,
  buildParallelSpawnConfigs,
  monitorTaskCompletion,
  generateExecutionSummary,
  getAgentConfig
} from './agent-spawner.js';
import { isGitRepository, initializeRepository } from './git-manager.js';
import { CapyError, ErrorType, logError, formatErrorReport } from './error-handler.js';

/**
 * Orchestrate complete workflow
 * @param {string} request - User request
 * @param {Object} options - Options
 * @returns {Promise<Object>} - Workflow result
 */
export async function orchestrateWorkflow(request, options = {}) {
  const {
    projectRoot = process.cwd(),
    skipClarification = false,
    skipPlanning = false,
    dryRun = false
  } = options;

  const result = {
    sessionId: null,
    classification: null,
    clarifications: null,
    prompt: null,
    plan: null,
    tasks: null,
    execution: null,
    errors: []
  };

  try {
    // Phase 0: Setup
    console.log('🦫 Capy - Prompt Optimization System');
    console.log('═══════════════════════════════════');
    console.log('');

    // Check git repository
    if (!isGitRepository(projectRoot)) {
      console.log('📦 Initializing git repository...');
      initializeRepository(projectRoot);
    }

    // Phase 1: Classification
    console.log('🔍 Phase 1: Classification');
    console.log('─────────────────────────');

    const classification = classify(request);
    result.classification = classification;

    console.log(`Platform: ${classification.platforms.join(', ')}`);
    console.log(`Task Type: ${classification.taskType}`);
    console.log(`Complexity: ${classification.complexity}`);
    console.log(`Format Tier: ${classification.formatTier}`);
    console.log('');

    // Get format recommendation
    const recommendation = getFormatRecommendation(classification);
    console.log(`📝 Recommended Format: ${recommendation.name}`);
    console.log(`   Token Savings: ${recommendation.tokenSavings}`);
    console.log(`   Rationale: ${recommendation.rationale}`);
    console.log('');

    // Initialize session
    const sessionId = await initializeSession(projectRoot, {
      request,
      ...classification
    });
    result.sessionId = sessionId;

    await logDecision({
      title: `Selected ${recommendation.name} format`,
      rationale: recommendation.rationale,
      impact: `Estimated ${recommendation.tokenSavings} token savings`
    }, projectRoot);

    console.log(`Session initialized: ${sessionId}`);
    console.log('');

    // Resolve agent config
    await getAgentConfig(projectRoot);

    // Build phase descriptors for the calling command to execute
    const phases = [];

    // Phase 2: Clarification
    if (!skipClarification) {
      const oraclePrompt = buildOracleCapyPrompt({
        request,
        ...classification
      });
      const oracleConfig = buildSpawnConfig('oracle-capy', {
        name: 'Oracle Capy',
        description: 'Clarify requirements and generate optimized prompt',
        prompt: oraclePrompt
      });

      phases.push({
        name: 'clarification',
        agent: 'oracle-capy',
        spawnConfig: oracleConfig,
        onComplete: async () => {
          await batchUpdateState({
            agents: { 'Oracle Capy': 'Complete' },
            progress: ['Clarification']
          }, projectRoot);
          await saveContext({
            request,
            classification,
            lastPhase: 'clarification',
            completedWork: ['Classification', 'Clarification'],
            pendingWork: ['Planning', 'Execution'],
            resumeInstructions: 'Spawn Architect Capy to create plan and assign tools.'
          }, projectRoot);
        }
      });
    }

    // Phase 3: Planning + Tool Assignment (Architect now handles both)
    if (!skipPlanning) {
      let toolAssignments = null;
      try {
        toolAssignments = await generateToolAssignments(projectRoot);
      } catch {
        // No MCP tools available - that's fine
      }

      const architectPrompt = buildArchitectCapyPrompt({
        request,
        toolAssignments
      });
      const architectConfig = buildSpawnConfig('architect-capy', {
        name: 'Architect Capy',
        description: 'Create implementation plan, task breakdown, and tool assignments',
        prompt: architectPrompt
      });

      phases.push({
        name: 'planning',
        agent: 'architect-capy',
        spawnConfig: architectConfig,
        onComplete: async () => {
          await batchUpdateState({
            agents: { 'Architect Capy': 'Complete' },
            progress: ['Planning']
          }, projectRoot);
          await saveContext({
            request,
            classification,
            lastPhase: 'planning',
            completedWork: ['Classification', 'Clarification', 'Planning'],
            pendingWork: ['Execution'],
            resumeInstructions: 'Read TASKS.md and spawn Champion Capys for ready tasks.'
          }, projectRoot);
        }
      });
    }

    // Phase 4: Execution
    if (!dryRun) {
      phases.push({
        name: 'execution',
        agent: 'champion-capy',
        // Spawn configs built dynamically from TASKS.md after planning completes
        buildSpawnConfigs: async () => {
          const allTasks = await parseTasks(projectRoot);
          const completedIds = await getCompletedTaskIds(projectRoot);
          const readyTasks = getReadyTasks(allTasks, completedIds);
          return buildParallelSpawnConfigs(readyTasks, projectRoot);
        },
        onComplete: async () => {
          await batchUpdateState({
            agents: { 'Champion Capys': 'Complete' },
            progress: ['Execution']
          }, projectRoot);
          await saveContext({
            request,
            classification,
            lastPhase: 'execution',
            completedWork: ['Classification', 'Clarification', 'Planning', 'Execution'],
            pendingWork: [],
            resumeInstructions: 'All phases complete. Generate summary.'
          }, projectRoot);
        }
      });
    }

    result.phases = phases;

    // Mark complete (final state update)
    phases.push({
      name: 'completion',
      agent: null,
      onComplete: async () => {
        await batchUpdateState({
          status: 'complete',
          progress: ['Complete'],
          note: `Workflow completed at ${new Date().toISOString()}`
        }, projectRoot);
      }
    });

    console.log(`Workflow planned: ${phases.length} phases`);
    console.log(`Phases: ${phases.map(p => p.name).join(' -> ')}`);
    console.log('');

    return result;

  } catch (error) {
    const capyError = error instanceof CapyError
      ? error
      : new CapyError(ErrorType.UNKNOWN, error.message);

    result.errors.push(capyError);
    await logError(capyError, projectRoot);

    console.error('\n❌ Error occurred:');
    console.error(formatErrorReport(capyError));

    throw capyError;
  }
}

/**
 * Get workflow status
 * @param {string} projectRoot - Project root directory
 * @returns {Promise<Object>} - Workflow status
 */
export async function getWorkflowStatus(projectRoot = process.cwd()) {
  const { readStateFile } = await import('./state-manager.js');

  try {
    const stateContent = await readStateFile('STATE.md', projectRoot);

    if (!stateContent) {
      return {
        initialized: false,
        status: 'not_started'
      };
    }

    // Parse status
    const statusMatch = stateContent.match(/\*\*Status:\*\* (\w+)/);
    const status = statusMatch ? statusMatch[1] : 'unknown';

    // Parse progress
    const progress = {
      clarification: stateContent.includes('- [x] Clarification'),
      planning: stateContent.includes('- [x] Planning'),
      execution: stateContent.includes('- [x] Execution'),
      complete: stateContent.includes('- [x] Complete')
    };

    // Parse session ID
    const sessionMatch = stateContent.match(/\*\*Session ID:\*\* (\w+)/);
    const sessionId = sessionMatch ? sessionMatch[1] : null;

    return {
      initialized: true,
      status,
      progress,
      sessionId
    };

  } catch (error) {
    return {
      initialized: false,
      status: 'error',
      error: error.message
    };
  }
}

/**
 * Resume workflow from saved state
 * @param {string} projectRoot - Project root directory
 * @returns {Promise<Object>} - Resume result
 */
export async function resumeWorkflow(projectRoot = process.cwd()) {
  const status = await getWorkflowStatus(projectRoot);

  if (!status.initialized) {
    throw new CapyError(
      ErrorType.STATE_FILE,
      'No workflow to resume. Session not initialized.'
    );
  }

  console.log('🔄 Resuming workflow...');
  console.log(`Session: ${status.sessionId}`);
  console.log(`Current status: ${status.status}`);
  console.log('');

  // Check what's completed
  const completed = [];
  const pending = [];

  if (status.progress.clarification) completed.push('Clarification');
  else pending.push('Clarification');

  if (status.progress.planning) completed.push('Planning');
  else pending.push('Planning');

  if (status.progress.execution) completed.push('Execution');
  else pending.push('Execution');

  console.log(`✅ Completed: ${completed.join(', ') || 'None'}`);
  console.log(`⏳ Pending: ${pending.join(', ') || 'None'}`);
  console.log('');

  // Load context checkpoint if available
  let context = null;
  try {
    const { loadContext } = await import('./state-manager.js');
    context = await loadContext(projectRoot);
    if (context) {
      console.log('Loaded context checkpoint from CONTEXT.md');
      console.log(`Last phase: ${context.lastPhase || 'unknown'}`);
      console.log('');
    }
  } catch {
    // No context file - that's fine
  }

  // Continue from where we left off
  if (!status.progress.clarification) {
    console.log('Next: Clarification phase');
  } else if (!status.progress.planning) {
    console.log('Next: Planning phase');
  } else if (!status.progress.execution) {
    console.log('Next: Execution phase');
  } else {
    console.log('Workflow already complete!');
  }

  return {
    status: status.status,
    progress: status.progress,
    context,
    nextPhase: !status.progress.clarification ? 'clarification'
      : !status.progress.planning ? 'planning'
      : !status.progress.execution ? 'execution'
      : 'complete'
  };
}

/**
 * Abort workflow
 * @param {string} projectRoot - Project root directory
 * @param {string} reason - Reason for abort
 */
export async function abortWorkflow(projectRoot = process.cwd(), reason = 'User requested') {
  console.log('🛑 Aborting workflow...');

  await updateStatus('aborted', projectRoot);
  await appendNote(`Workflow aborted: ${reason}`, projectRoot);

  console.log(`Reason: ${reason}`);
  console.log('✅ Workflow aborted');
}

/**
 * Generate workflow summary
 * @param {string} projectRoot - Project root directory
 * @returns {Promise<string>} - Formatted summary
 */
export async function generateWorkflowSummary(projectRoot = process.cwd()) {
  const status = await getWorkflowStatus(projectRoot);

  if (!status.initialized) {
    return 'No workflow found.';
  }

  const summary = [];

  summary.push('╔══════════════════════════════════════╗');
  summary.push('║     CAPY WORKFLOW SUMMARY           ║');
  summary.push('╠══════════════════════════════════════╣');
  summary.push('');
  summary.push(`Session: ${status.sessionId || 'Unknown'}`);
  summary.push(`Status: ${status.status}`);
  summary.push('');
  summary.push('Progress:');
  summary.push(`  ${status.progress.clarification ? '✅' : '⏳'} Clarification`);
  summary.push(`  ${status.progress.planning ? '✅' : '⏳'} Planning`);
  summary.push(`  ${status.progress.execution ? '✅' : '⏳'} Execution`);
  summary.push(`  ${status.progress.complete ? '✅' : '⏳'} Complete`);
  summary.push('');

  // Get execution summary if available
  try {
    const execSummary = await generateExecutionSummary(projectRoot);
    if (execSummary.total > 0) {
      summary.push('Tasks:');
      summary.push(`  Total: ${execSummary.total}`);
      summary.push(`  Completed: ${execSummary.completed}`);
      summary.push(`  Pending: ${execSummary.pending}`);
      summary.push(`  Completion: ${execSummary.completionRate}%`);
      summary.push('');
    }
  } catch (error) {
    // Ignore if tasks not available
  }

  summary.push('╚══════════════════════════════════════╝');

  return summary.join('\n');
}
