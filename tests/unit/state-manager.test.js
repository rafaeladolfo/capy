/**
 * Unit Tests for State Manager
 * Run with: node tests/unit/state-manager.test.js
 */

import {
  ensureCapyDir,
  initializeSession,
  readStateFile,
  writeStateFile,
  batchUpdateState,
  saveContext,
  loadContext,
  cleanupCapyDir
} from '../../lib/state-manager.js';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';

// Simple test framework
let passed = 0;
let failed = 0;

function test(name, fn) {
  return fn().then(() => {
    console.log(`\u2705 ${name}`);
    passed++;
  }).catch(error => {
    console.log(`\u274c ${name}`);
    console.log(`   ${error.message}`);
    failed++;
  });
}

function assertEqual(actual, expected, message = '') {
  if (actual !== expected) {
    throw new Error(`Expected "${expected}", got "${actual}". ${message}`);
  }
}

function assertTrue(condition, message = '') {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function assertIncludes(str, substring, message = '') {
  if (!str.includes(substring)) {
    throw new Error(`Expected string to include "${substring}". ${message}`);
  }
}

// Use a temp directory for tests
const testDir = path.join(os.tmpdir(), 'capy-state-test-' + Date.now());

async function setup() {
  await fs.mkdir(testDir, { recursive: true });
}

async function teardown() {
  try {
    await fs.rm(testDir, { recursive: true, force: true });
  } catch {
    // Ignore
  }
}

console.log('Running State Manager Tests...\n');

await setup();

// --- Session Initialization Tests ---
console.log('\n--- Session Tests ---');

await test('initializeSession creates STATE.md', async () => {
  const sessionId = await initializeSession(testDir, {
    request: 'Build a weather app',
    platforms: ['ios'],
    taskType: 'feature',
    complexity: 6,
    formatTier: 'medium'
  });

  assertTrue(sessionId.length > 0, 'Session ID is not empty');

  const state = await readStateFile('STATE.md', testDir);
  assertTrue(state !== null, 'STATE.md exists');
  assertIncludes(state, 'Build a weather app');
  assertIncludes(state, 'ios');
  assertIncludes(state, 'medium');
});

await test('initializeSession STATE.md has no Buffing or Buffer Capy', async () => {
  const state = await readStateFile('STATE.md', testDir);
  assertTrue(!state.includes('Buffing'), 'No Buffing checkbox');
  assertTrue(!state.includes('Buffer Capy'), 'No Buffer Capy agent');
});

// --- Batch Update Tests ---
console.log('\n--- Batch Update Tests ---');

await test('batchUpdateState applies status update', async () => {
  await batchUpdateState({ status: 'active' }, testDir);

  const state = await readStateFile('STATE.md', testDir);
  assertIncludes(state, '**Status:** active');
});

await test('batchUpdateState applies agent status', async () => {
  await batchUpdateState({
    agents: { 'Oracle Capy': 'Complete' }
  }, testDir);

  const state = await readStateFile('STATE.md', testDir);
  assertIncludes(state, 'Oracle Capy: Complete');
});

await test('batchUpdateState marks progress complete', async () => {
  await batchUpdateState({
    progress: ['Clarification']
  }, testDir);

  const state = await readStateFile('STATE.md', testDir);
  assertIncludes(state, '[x] Clarification');
});

await test('batchUpdateState applies all updates in single call', async () => {
  // Re-initialize for fresh state
  await initializeSession(testDir, {
    request: 'Test batch',
    platforms: ['web'],
    taskType: 'feature',
    complexity: 3,
    formatTier: 'simple'
  });

  await batchUpdateState({
    status: 'planning',
    agents: {
      'Oracle Capy': 'Complete',
      'Architect Capy': 'Active'
    },
    progress: ['Clarification'],
    note: 'Batch update test'
  }, testDir);

  const state = await readStateFile('STATE.md', testDir);
  assertIncludes(state, '**Status:** planning');
  assertIncludes(state, 'Oracle Capy: Complete');
  assertIncludes(state, 'Architect Capy: Active');
  assertIncludes(state, '[x] Clarification');
  assertIncludes(state, 'Batch update test');
});

// --- Context Persistence Tests ---
console.log('\n--- Context Persistence Tests ---');

await test('saveContext writes CONTEXT.md', async () => {
  await saveContext({
    request: 'Build a weather app',
    classification: { platforms: ['ios'], taskType: 'feature', complexity: 6 },
    lastPhase: 'clarification',
    decisions: { format: 'medium tier', api: 'OpenWeatherMap' },
    completedWork: ['Classification', 'Clarification'],
    pendingWork: ['Planning', 'Execution'],
    resumeInstructions: 'Spawn Architect Capy next.'
  }, testDir);

  const content = await readStateFile('CONTEXT.md', testDir);
  assertTrue(content !== null, 'CONTEXT.md exists');
  assertIncludes(content, 'Build a weather app');
  assertIncludes(content, 'clarification');
  assertIncludes(content, 'OpenWeatherMap');
});

await test('loadContext reads CONTEXT.md', async () => {
  const context = await loadContext(testDir);

  assertTrue(context !== null, 'Context loaded');
  assertEqual(context.lastPhase, 'clarification');
  assertEqual(context.request, 'Build a weather app');
  assertTrue(context.completedWork.length === 2, 'Has 2 completed items');
  assertTrue(context.pendingWork.length === 2, 'Has 2 pending items');
  assertIncludes(context.resumeInstructions, 'Architect Capy');
});

await test('loadContext returns null when no CONTEXT.md', async () => {
  // Use a fresh dir with no context file
  const emptyDir = path.join(os.tmpdir(), 'capy-empty-' + Date.now());
  await fs.mkdir(path.join(emptyDir, '.capy'), { recursive: true });

  const context = await loadContext(emptyDir);
  assertEqual(context, null);

  await fs.rm(emptyDir, { recursive: true, force: true });
});

await test('saveContext then loadContext round-trips correctly', async () => {
  const original = {
    request: 'Migrate auth from JWT to OAuth',
    classification: { platforms: ['web'], taskType: 'refactor', complexity: 10 },
    lastPhase: 'planning',
    decisions: { approach: 'incremental migration' },
    completedWork: ['Classification', 'Clarification', 'Planning'],
    pendingWork: ['Execution'],
    resumeInstructions: 'Read TASKS.md and spawn Champions.'
  };

  await saveContext(original, testDir);
  const loaded = await loadContext(testDir);

  assertEqual(loaded.lastPhase, original.lastPhase);
  assertEqual(loaded.request, original.request);
  assertEqual(loaded.completedWork.length, 3);
  assertEqual(loaded.pendingWork.length, 1);
  assertIncludes(loaded.resumeInstructions, 'Champions');
});

// --- Cleanup ---
await teardown();

// Summary
console.log('\n--- Test Summary ---');
console.log(`\u2705 Passed: ${passed}`);
console.log(`\u274c Failed: ${failed}`);
console.log(`Total: ${passed + failed}`);

if (failed === 0) {
  console.log('\nAll tests passed!');
  process.exit(0);
} else {
  console.log(`\n${failed} test(s) failed`);
  process.exit(1);
}
