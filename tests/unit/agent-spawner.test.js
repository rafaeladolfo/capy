/**
 * Agent Spawner Unit Tests
 * Run with: node tests/unit/agent-spawner.test.js
 */

import {
  buildSpawnConfig,
  buildOracleCapyPrompt,
  buildArchitectCapyPrompt,
  buildChampionCapyPrompt,
  getReadyTasks,
  calculateChampionCount,
  buildParallelSpawnConfigs,
  resetAgentConfig
} from '../../lib/agent-spawner.js';

// Reset config cache before tests
resetAgentConfig();

// Simple test framework
let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`✅ ${name}`);
    passed++;
  } catch (error) {
    console.log(`❌ ${name}`);
    console.log(`   ${error.message}`);
    failed++;
  }
}

function assertEqual(actual, expected, message = '') {
  if (actual !== expected) {
    throw new Error(`Expected "${expected}", got "${actual}". ${message}`);
  }
}

function assertIncludes(str, substring, message = '') {
  if (!str.includes(substring)) {
    throw new Error(`Expected "${str}" to include "${substring}". ${message}`);
  }
}

function assertArrayEqual(actual, expected, message = '') {
  const actualStr = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);
  if (actualStr !== expectedStr) {
    throw new Error(`Expected ${expectedStr}, got ${actualStr}. ${message}`);
  }
}

// Spawn Config Tests
console.log('\n--- Spawn Config Tests ---');

test('builds basic spawn config', () => {
  const config = buildSpawnConfig('oracle-capy', {
    name: 'Oracle Capy',
    description: 'Test agent',
    prompt: 'Do something'
  });

  assertEqual(config.subagent_type, 'general-purpose');
  assertEqual(config.name, 'Oracle Capy');
  assertEqual(config.model, 'haiku');
  assertEqual(config.prompt, 'Do something');
});

test('uses default model from agent config', () => {
  const config = buildSpawnConfig('champion-capy');
  assertEqual(config.model, 'haiku');
});

test('allows model override', () => {
  const config = buildSpawnConfig('champion-capy', { model: 'sonnet' });
  assertEqual(config.model, 'sonnet');
});

test('sets mode for minion', () => {
  const config = buildSpawnConfig('champion-capy');
  assertEqual(config.mode, 'acceptEdits');
});

test('throws error for unknown agent type', () => {
  let errorThrown = false;
  try {
    buildSpawnConfig('unknown-agent');
  } catch (error) {
    errorThrown = true;
    assertIncludes(error.message, 'Unknown agent type');
  }
  assertEqual(errorThrown, true);
});

// Prompt Building Tests
console.log('\n--- Prompt Building Tests ---');

test('builds Oracle Capy prompt', () => {
  const context = {
    request: 'Build a weather app',
    platforms: ['ios'],
    taskType: 'feature',
    complexity: 6,
    formatTier: 'medium'
  };

  const prompt = buildOracleCapyPrompt(context);

  assertIncludes(prompt, 'Oracle Capy');
  assertIncludes(prompt, 'Build a weather app');
  assertIncludes(prompt, 'ios');
  assertIncludes(prompt, '6');
  assertIncludes(prompt, 'medium');
});

test('builds Architect Capy prompt', () => {
  const context = {
    request: 'Build a weather app'
  };

  const prompt = buildArchitectCapyPrompt(context);

  assertIncludes(prompt, 'Architect Capy');
  assertIncludes(prompt, 'Build a weather app');
  assertIncludes(prompt, 'PROMPT.md');
  assertIncludes(prompt, 'PLAN.md');
  assertIncludes(prompt, 'BUFFS.md');
});

test('builds Architect Capy prompt with tool assignments', () => {
  const context = {
    request: 'Build a weather app',
    toolAssignments: '- figma [DESIGN]: Figma MCP server'
  };

  const prompt = buildArchitectCapyPrompt(context);

  assertIncludes(prompt, 'figma');
  assertIncludes(prompt, 'Tool Assignments');
});

test('builds Champion Capy prompt', () => {
  const task = {
    title: 'Create WeatherData model',
    metaPrompt: 'Create a Swift struct for weather data',
    expectedOutput: 'WeatherData.swift file'
  };

  const prompt = buildChampionCapyPrompt('task_001', task, 1);

  assertIncludes(prompt, 'Champion Capy 1');
  assertIncludes(prompt, 'task_001');
  assertIncludes(prompt, 'Create WeatherData model');
  assertIncludes(prompt, 'Create a Swift struct for weather data');
  assertIncludes(prompt, 'champion-capy.md');
});

// Task Filtering Tests
console.log('\n--- Task Filtering Tests ---');

test('identifies ready tasks with no dependencies', () => {
  const tasks = [
    { id: 'task_001', status: 'pending', assignedTo: null, dependencies: [] },
    { id: 'task_002', status: 'pending', assignedTo: null, dependencies: [] },
    { id: 'task_003', status: 'completed', assignedTo: 'champion-1', dependencies: [] }
  ];

  const ready = getReadyTasks(tasks, []);
  assertEqual(ready.length, 2);
  assertEqual(ready[0].id, 'task_001');
  assertEqual(ready[1].id, 'task_002');
});

test('filters out assigned tasks', () => {
  const tasks = [
    { id: 'task_001', status: 'pending', assignedTo: null, dependencies: [] },
    { id: 'task_002', status: 'pending', assignedTo: 'champion-1', dependencies: [] }
  ];

  const ready = getReadyTasks(tasks, []);
  assertEqual(ready.length, 1);
  assertEqual(ready[0].id, 'task_001');
});

test('filters out completed tasks', () => {
  const tasks = [
    { id: 'task_001', status: 'pending', assignedTo: null, dependencies: [] },
    { id: 'task_002', status: 'completed', assignedTo: null, dependencies: [] }
  ];

  const ready = getReadyTasks(tasks, []);
  assertEqual(ready.length, 1);
  assertEqual(ready[0].id, 'task_001');
});

test('filters tasks with unresolved dependencies', () => {
  const tasks = [
    { id: 'task_001', status: 'pending', assignedTo: null, dependencies: [] },
    { id: 'task_002', status: 'pending', assignedTo: null, dependencies: ['task_001'] },
    { id: 'task_003', status: 'pending', assignedTo: null, dependencies: ['task_001', 'task_002'] }
  ];

  const ready = getReadyTasks(tasks, []);
  assertEqual(ready.length, 1);
  assertEqual(ready[0].id, 'task_001');
});

test('includes tasks with resolved dependencies', () => {
  const tasks = [
    { id: 'task_001', status: 'completed', assignedTo: null, dependencies: [] },
    { id: 'task_002', status: 'pending', assignedTo: null, dependencies: ['task_001'] },
    { id: 'task_003', status: 'pending', assignedTo: null, dependencies: ['task_001'] }
  ];

  const ready = getReadyTasks(tasks, ['task_001']);
  assertEqual(ready.length, 2);
  assertEqual(ready[0].id, 'task_002');
  assertEqual(ready[1].id, 'task_003');
});

// Minion Count Calculation Tests
console.log('\n--- Minion Count Tests ---');

test('calculates minion count for small task set', () => {
  assertEqual(calculateChampionCount(1), 1);
  assertEqual(calculateChampionCount(2), 2);
  assertEqual(calculateChampionCount(3), 2);
});

test('calculates minion count for medium task set', () => {
  assertEqual(calculateChampionCount(5), 5);
  assertEqual(calculateChampionCount(8), 5);
});

test('calculates minion count for large task set', () => {
  assertEqual(calculateChampionCount(10), 10);
  assertEqual(calculateChampionCount(15), 10);
  assertEqual(calculateChampionCount(20), 10);
});

test('caps minion count at 10', () => {
  assertEqual(calculateChampionCount(100), 10);
});

// Parallel Spawn Config Tests
console.log('\n--- Parallel Spawn Config Tests ---');

test('builds spawn configs for multiple tasks', () => {
  const tasks = [
    {
      id: 'task_001',
      title: 'Create model',
      metaPrompt: 'Create data model',
      expectedOutput: 'Model file'
    },
    {
      id: 'task_002',
      title: 'Create view',
      metaPrompt: 'Create view',
      expectedOutput: 'View file'
    }
  ];

  const configs = buildParallelSpawnConfigs(tasks);

  assertEqual(configs.length, 2);
  assertEqual(configs[0].taskId, 'task_001');
  assertEqual(configs[0].championId, 'champion-1');
  assertEqual(configs[1].taskId, 'task_002');
  assertEqual(configs[1].championId, 'champion-2');

  assertIncludes(configs[0].config.name, 'Champion Capy 1');
  assertIncludes(configs[1].config.name, 'Champion Capy 2');
});

test('limits spawn configs to calculated minion count', () => {
  const tasks = Array.from({ length: 15 }, (_, i) => ({
    id: `task_${String(i + 1).padStart(3, '0')}`,
    title: `Task ${i + 1}`,
    metaPrompt: 'Do something',
    expectedOutput: 'Output'
  }));

  const configs = buildParallelSpawnConfigs(tasks);

  // Should cap at 10 minions
  assertEqual(configs.length, 10);
});

test('spawn configs have run_in_background enabled', () => {
  const tasks = [
    {
      id: 'task_001',
      title: 'Task 1',
      metaPrompt: 'Do something',
      expectedOutput: 'Output'
    }
  ];

  const configs = buildParallelSpawnConfigs(tasks);

  assertEqual(configs[0].config.run_in_background, true);
});

// Summary
console.log('\n--- Test Summary ---');
console.log(`✅ Passed: ${passed}`);
console.log(`❌ Failed: ${failed}`);
console.log(`📊 Total: ${passed + failed}`);

if (failed === 0) {
  console.log('\n🎉 All tests passed!');
  process.exit(0);
} else {
  console.log(`\n⚠️  ${failed} test(s) failed`);
  process.exit(1);
}
