/**
 * Unit Tests for Configuration Manager
 */

import {
  loadConfig,
  saveUserConfig,
  saveProjectConfig,
  getDefaultConfig,
  validateConfig,
  getConfigValue,
  setUserConfigValue,
  setProjectConfigValue,
  __testing__
} from '../../lib/config-manager.js';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';

const { DEFAULT_CONFIG, getUserConfigPath, getProjectConfigPath, deepMerge, AGENT_KEY_MAP, normalizeAgentKeys } = __testing__;

let testCount = 0;
let passCount = 0;

function test(name, fn) {
  testCount++;
  try {
    fn();
    passCount++;
    console.log(`✅ ${name}`);
  } catch (error) {
    console.log(`❌ ${name}`);
    console.log(`   ${error.message}`);
  }
}

function assertEquals(actual, expected, message) {
  const actualStr = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);
  if (actualStr !== expectedStr) {
    throw new Error(message || `Expected ${expectedStr}, got ${actualStr}`);
  }
}

function assertTrue(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function assertFalse(condition, message) {
  if (condition) {
    throw new Error(message || 'Assertion failed');
  }
}

// Helper to clean up test files
async function cleanup() {
  const testDir = path.join(os.tmpdir(), 'capy-config-test');
  try {
    await fs.rm(testDir, { recursive: true, force: true });
  } catch {
    // Ignore if doesn't exist
  }
}

console.log('Running Configuration Manager Tests...\n');

// Test: Default config has all required keys
test('Default config has all required keys', () => {
  const config = getDefaultConfig();

  assertTrue(config.agents !== undefined, 'Has agents');
  assertTrue(config.workflow !== undefined, 'Has workflow');
  assertTrue(config.templates !== undefined, 'Has templates');
  assertTrue(config.performance !== undefined, 'Has performance');
  assertTrue(config.logging !== undefined, 'Has logging');
  assertTrue(config.ui !== undefined, 'Has ui');
});

// Test: Default config has valid values
test('Default config has valid values', () => {
  const config = getDefaultConfig();

  assertEquals(config.agents['lead-capy'].model, 'opus');
  assertEquals(config.agents['oracle-capy'].model, 'haiku');
  assertEquals(config.agents['architect-capy'].model, 'sonnet');
  assertEquals(config.agents['champion-capy'].model, 'haiku');

  assertEquals(config.workflow.auto_commit, false);
  assertEquals(config.workflow.preview_mode, 'smart');
  assertEquals(config.workflow.parallel_minions, 10);

  assertEquals(config.templates.simple_threshold, 3);
  assertEquals(config.templates.medium_threshold, 8);

  assertEquals(config.performance.cache_classifications, true);
  assertEquals(config.performance.token_tracking, true);

  assertEquals(config.logging.level, 'info');
});

// Test: Deep merge combines objects correctly
test('Deep merge combines objects correctly', () => {
  const target = {
    a: { b: 1, c: 2 },
    d: 3
  };

  const source = {
    a: { c: 99, e: 4 },
    f: 5
  };

  const result = deepMerge(target, source);

  assertEquals(result.a.b, 1, 'Preserves target nested value');
  assertEquals(result.a.c, 99, 'Overrides with source nested value');
  assertEquals(result.a.e, 4, 'Adds source nested value');
  assertEquals(result.d, 3, 'Preserves target top-level value');
  assertEquals(result.f, 5, 'Adds source top-level value');
});

// Test: Deep merge doesn't mutate original objects
test('Deep merge doesn\'t mutate original objects', () => {
  const target = { a: { b: 1 } };
  const source = { a: { c: 2 } };

  deepMerge(target, source);

  assertEquals(target.a.c, undefined, 'Target unchanged');
  assertEquals(source.a.b, undefined, 'Source unchanged');
});

// Test: Validate config accepts valid configuration
test('Validate config accepts valid configuration', () => {
  const config = getDefaultConfig();
  const validation = validateConfig(config);

  assertTrue(validation.valid, 'Valid config passes');
  assertEquals(validation.errors.length, 0, 'No errors');
});

// Test: Validate config rejects invalid model
test('Validate config rejects invalid model', () => {
  const config = {
    agents: {
      'lead-capy': { model: 'invalid-model' }
    }
  };

  const validation = validateConfig(config);

  assertFalse(validation.valid, 'Invalid config fails');
  assertTrue(validation.errors.length > 0, 'Has errors');
  assertTrue(
    validation.errors[0].includes('Invalid model'),
    'Error mentions invalid model'
  );
});

// Test: Validate config rejects invalid preview_mode
test('Validate config rejects invalid preview_mode', () => {
  const config = {
    agents: getDefaultConfig().agents,
    workflow: { preview_mode: 'invalid' }
  };

  const validation = validateConfig(config);

  assertFalse(validation.valid);
  assertTrue(
    validation.errors.some(e => e.includes('preview_mode')),
    'Error mentions preview_mode'
  );
});

// Test: Validate config rejects invalid minion counts
test('Validate config rejects invalid minion counts', () => {
  const config = {
    agents: getDefaultConfig().agents,
    workflow: {
      min_minions: 0,
      max_minions: 10
    }
  };

  const validation = validateConfig(config);

  assertFalse(validation.valid);
  assertTrue(
    validation.errors.some(e => e.includes('min_minions')),
    'Error mentions min_minions'
  );
});

// Test: Validate config rejects max_minions > 20
test('Validate config rejects max_minions > 20', () => {
  const config = {
    agents: getDefaultConfig().agents,
    workflow: {
      min_minions: 1,
      max_minions: 25
    }
  };

  const validation = validateConfig(config);

  assertFalse(validation.valid);
  assertTrue(
    validation.errors.some(e => e.includes('max_minions')),
    'Error mentions max_minions'
  );
});

// Test: Validate config rejects min > max minions
test('Validate config rejects min > max minions', () => {
  const config = {
    agents: getDefaultConfig().agents,
    workflow: {
      min_minions: 10,
      max_minions: 5
    }
  };

  const validation = validateConfig(config);

  assertFalse(validation.valid);
  assertTrue(
    validation.errors.some(e => e.includes('greater than')),
    'Error mentions minions relationship'
  );
});

// Test: Validate config rejects simple >= medium threshold
test('Validate config rejects simple >= medium threshold', () => {
  const config = {
    agents: getDefaultConfig().agents,
    templates: {
      simple_threshold: 8,
      medium_threshold: 8
    }
  };

  const validation = validateConfig(config);

  assertFalse(validation.valid);
  assertTrue(
    validation.errors.some(e => e.includes('threshold')),
    'Error mentions thresholds'
  );
});

// Test: Validate config rejects invalid log level
test('Validate config rejects invalid log level', () => {
  const config = {
    agents: getDefaultConfig().agents,
    logging: { level: 'invalid' }
  };

  const validation = validateConfig(config);

  assertFalse(validation.valid);
  assertTrue(
    validation.errors.some(e => e.includes('log level')),
    'Error mentions log level'
  );
});

// Test: Validate config accepts all valid log levels
test('Validate config accepts all valid log levels', () => {
  const levels = ['debug', 'info', 'warn', 'error'];

  for (const level of levels) {
    const config = {
      agents: getDefaultConfig().agents,
      logging: { level }
    };

    const validation = validateConfig(config);
    assertTrue(validation.valid, `Level ${level} is valid`);
  }
});

// Test: Validate config accepts all valid preview modes
test('Validate config accepts all valid preview modes', () => {
  const modes = ['always', 'smart', 'never'];

  for (const mode of modes) {
    const config = {
      agents: getDefaultConfig().agents,
      workflow: { preview_mode: mode }
    };

    const validation = validateConfig(config);
    assertTrue(validation.valid, `Mode ${mode} is valid`);
  }
});

// Test: Validate config accepts all valid models
test('Validate config accepts all valid models', () => {
  const models = ['opus', 'sonnet', 'haiku'];

  for (const model of models) {
    const config = {
      agents: {
        'lead-capy': { model },
        'oracle-capy': { model },
        'architect-capy': { model },
        'champion-capy': { model }
      }
    };

    const validation = validateConfig(config);
    assertTrue(validation.valid, `Model ${model} is valid`);
  }
});

// Test: Backward-compatible key normalization
test('normalizeAgentKeys maps old keys to new keys', () => {
  const oldConfig = {
    agents: {
      chief: { model: 'opus' },
      talking: { model: 'sonnet' },
      planner: { model: 'sonnet' },
      minions: { model: 'haiku' }
    }
  };

  const normalized = normalizeAgentKeys(oldConfig);

  assertTrue(normalized.agents['lead-capy'] !== undefined, 'Has lead-capy');
  assertTrue(normalized.agents['oracle-capy'] !== undefined, 'Has oracle-capy');
  assertTrue(normalized.agents['architect-capy'] !== undefined, 'Has architect-capy');
  assertTrue(normalized.agents['champion-capy'] !== undefined, 'Has champion-capy');
  assertTrue(normalized.agents['chief'] === undefined, 'chief key removed');
  assertEquals(normalized.agents['lead-capy'].model, 'opus');
});

// Test: normalizeAgentKeys preserves new keys
test('normalizeAgentKeys preserves new keys', () => {
  const newConfig = {
    agents: {
      'lead-capy': { model: 'opus' },
      'oracle-capy': { model: 'haiku' }
    }
  };

  const normalized = normalizeAgentKeys(newConfig);

  assertEquals(normalized.agents['lead-capy'].model, 'opus');
  assertEquals(normalized.agents['oracle-capy'].model, 'haiku');
});

// Test: getUserConfigPath returns correct path
test('getUserConfigPath returns correct path', () => {
  const configPath = getUserConfigPath();
  assertTrue(configPath.includes('.capy'), 'Path includes .capy');
  assertTrue(configPath.includes('config.json'), 'Path includes config.json');
  assertTrue(configPath.startsWith(os.homedir()), 'Path starts with home directory');
});

// Test: getProjectConfigPath returns correct path
test('getProjectConfigPath returns correct path', () => {
  const cwd = '/test/project';
  const configPath = getProjectConfigPath(cwd);

  assertEquals(configPath, path.join(cwd, '.capy', 'config.json'));
});

// Test: getProjectConfigPath uses process.cwd() by default
test('getProjectConfigPath uses process.cwd() by default', () => {
  const configPath = getProjectConfigPath();
  assertTrue(configPath.startsWith(process.cwd()), 'Uses current directory');
});

// Summary
console.log(`\n${'='.repeat(50)}`);
console.log(`Tests: ${passCount}/${testCount} passed`);
console.log('='.repeat(50));

if (passCount === testCount) {
  console.log('\n✅ All tests passed!');
  process.exit(0);
} else {
  console.log(`\n❌ ${testCount - passCount} test(s) failed`);
  process.exit(1);
}
