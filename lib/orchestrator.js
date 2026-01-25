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
  logDecision
} from './state-manager.js';
import {
  buildOracleCapyPrompt,
  buildArchitectCapyPrompt,
  buildChampionCapyPrompt,
  parseTasks,
  getReadyTasks,
  getCompletedTaskIds,
  buildParallelSpawnConfigs,
  monitorTaskCompletion,
  generateExecutionSummary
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

    console.log(`✅ Session initialized: ${sessionId}`);
    console.log('');

    // Phase 2: Clarification (if not skipped)
    if (!skipClarification) {
      console.log('💬 Phase 2: Clarification');
      console.log('─────────────────────────');
      console.log('Oracle Capy would ask clarifying questions here...');
      console.log('(Agent spawning not implemented in this test)');
      console.log('');

      await updateAgentStatus('Oracle Capy', 'Simulated', projectRoot);
      await markProgressComplete('Clarification', projectRoot);
    }

    // Phase 3: Planning (if not skipped)
    if (!skipPlanning) {
      console.log('📋 Phase 3: Planning');
      console.log('────────────────────');
      console.log('Architect Capy would create implementation plan here...');
      console.log('(Agent spawning not implemented in this test)');
      console.log('');

      await updateAgentStatus('Architect Capy', 'Simulated', projectRoot);
      await markProgressComplete('Planning', projectRoot);
    }

    // Phase 4: Execution (if not dry run)
    if (!dryRun) {
      console.log('⚡ Phase 4: Execution');
      console.log('────────────────────');
      console.log('Champion Capys would execute tasks in parallel here...');
      console.log('(Agent spawning not implemented in this test)');
      console.log('');

      await updateAgentStatus('Champion Capys', 'Simulated', projectRoot);
      await markProgressComplete('Execution', projectRoot);
    }

    // Complete
    await updateStatus('complete', projectRoot);
    await markProgressComplete('Complete', projectRoot);

    console.log('✨ Workflow Complete!');
    console.log('════════════════════');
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
