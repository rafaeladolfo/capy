/**
 * Git Manager Unit Tests
 * Run with: node tests/unit/git-manager.test.js
 */

import {
  buildCommitMessage,
  isValidCommitType,
  parseCommitMessage
} from '../../lib/git-manager.js';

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

function assertNotIncludes(str, substring, message = '') {
  if (str.includes(substring)) {
    throw new Error(`Expected "${str}" not to include "${substring}". ${message}`);
  }
}

// Commit Message Building Tests
console.log('\n--- Commit Message Building Tests ---');

test('builds basic commit message', () => {
  const message = buildCommitMessage({
    type: 'feature',
    title: 'add dark mode'
  });

  assertIncludes(message, 'capy(feature): add dark mode');
  assertIncludes(message, 'Co-Authored-By: Champion Capy');
});

test('includes task ID when provided', () => {
  const message = buildCommitMessage({
    type: 'feature',
    title: 'add dark mode',
    taskId: 'task_001'
  });

  assertIncludes(message, 'Task: task_001');
});

test('includes champion ID when provided', () => {
  const message = buildCommitMessage({
    type: 'feature',
    title: 'add dark mode',
    championId: 'champion-1'
  });

  assertIncludes(message, 'Champion: champion-1');
});

test('includes description when provided', () => {
  const message = buildCommitMessage({
    type: 'feature',
    title: 'add dark mode',
    description: 'Added toggle in settings and theme switching logic'
  });

  assertIncludes(message, 'Added toggle in settings');
  assertIncludes(message, 'theme switching logic');
});

test('includes all components when provided', () => {
  const message = buildCommitMessage({
    type: 'feature',
    title: 'create WeatherData model',
    taskId: 'task_001',
    championId: 'champion-1',
    description: 'Created Codable struct with temperature, description, humidity properties'
  });

  assertIncludes(message, 'capy(feature): create WeatherData model');
  assertIncludes(message, 'Task: task_001');
  assertIncludes(message, 'Champion: champion-1');
  assertIncludes(message, 'Created Codable struct');
  assertIncludes(message, 'Co-Authored-By: Champion Capy');
});

test('uses custom co-author when provided', () => {
  const message = buildCommitMessage({
    type: 'feature',
    title: 'add feature',
    coAuthor: 'Custom Agent <custom@example.com>'
  });

  assertIncludes(message, 'Co-Authored-By: Custom Agent <custom@example.com>');
  assertNotIncludes(message, 'Champion Capy');
});

test('omits co-author when null', () => {
  const message = buildCommitMessage({
    type: 'feature',
    title: 'add feature',
    coAuthor: null
  });

  assertNotIncludes(message, 'Co-Authored-By');
});

test('throws error when title is missing', () => {
  let errorThrown = false;
  try {
    buildCommitMessage({ type: 'feature' });
  } catch (error) {
    errorThrown = true;
    assertIncludes(error.message, 'title is required');
  }
  assertEqual(errorThrown, true);
});

test('uses default type when not provided', () => {
  const message = buildCommitMessage({
    title: 'add feature'
  });

  assertIncludes(message, 'capy(feature): add feature');
});

// Commit Type Validation Tests
console.log('\n--- Commit Type Validation Tests ---');

test('validates feature type', () => {
  assertEqual(isValidCommitType('feature'), true);
});

test('validates refactor type', () => {
  assertEqual(isValidCommitType('refactor'), true);
});

test('validates fix type', () => {
  assertEqual(isValidCommitType('fix'), true);
});

test('validates test type', () => {
  assertEqual(isValidCommitType('test'), true);
});

test('validates setup type', () => {
  assertEqual(isValidCommitType('setup'), true);
});

test('validates docs type', () => {
  assertEqual(isValidCommitType('docs'), true);
});

test('validates style type', () => {
  assertEqual(isValidCommitType('style'), true);
});

test('validates chore type', () => {
  assertEqual(isValidCommitType('chore'), true);
});

test('rejects invalid type', () => {
  assertEqual(isValidCommitType('invalid'), false);
  assertEqual(isValidCommitType('unknown'), false);
  assertEqual(isValidCommitType(''), false);
});

// Commit Message Parsing Tests
console.log('\n--- Commit Message Parsing Tests ---');

test('parses basic commit message', () => {
  const message = 'capy(feature): add dark mode\n\nTask: task_001\nChampion: champion-1';
  const parsed = parseCommitMessage(message);

  assertEqual(parsed.type, 'feature');
  assertEqual(parsed.title, 'add dark mode');
  assertEqual(parsed.taskId, 'task_001');
  assertEqual(parsed.championId, 'champion-1');
});

test('parses commit without task ID', () => {
  const message = 'capy(feature): add feature\n\nChampion: champion-2';
  const parsed = parseCommitMessage(message);

  assertEqual(parsed.type, 'feature');
  assertEqual(parsed.title, 'add feature');
  assertEqual(parsed.taskId, null);
  assertEqual(parsed.championId, 'champion-2');
});

test('parses commit without champion ID', () => {
  const message = 'capy(refactor): refactor code\n\nTask: task_005';
  const parsed = parseCommitMessage(message);

  assertEqual(parsed.type, 'refactor');
  assertEqual(parsed.title, 'refactor code');
  assertEqual(parsed.taskId, 'task_005');
  assertEqual(parsed.championId, null);
});

test('parses commit with only type and title', () => {
  const message = 'capy(fix): fix bug';
  const parsed = parseCommitMessage(message);

  assertEqual(parsed.type, 'fix');
  assertEqual(parsed.title, 'fix bug');
  assertEqual(parsed.taskId, null);
  assertEqual(parsed.championId, null);
});

test('returns null for non-capy commit', () => {
  const message = 'Regular commit message';
  const parsed = parseCommitMessage(message);

  assertEqual(parsed, null);
});

test('returns null for malformed capy commit', () => {
  const message = 'capy: missing type';
  const parsed = parseCommitMessage(message);

  assertEqual(parsed, null);
});

test('parses commit with complex title', () => {
  const message = 'capy(feature): add WeatherData model with Codable support\n\nTask: task_001';
  const parsed = parseCommitMessage(message);

  assertEqual(parsed.type, 'feature');
  assertEqual(parsed.title, 'add WeatherData model with Codable support');
  assertEqual(parsed.taskId, 'task_001');
});

test('parses different commit types', () => {
  const types = ['feature', 'refactor', 'fix', 'test', 'setup', 'docs', 'style', 'chore'];

  types.forEach(type => {
    const message = `capy(${type}): ${type} something`;
    const parsed = parseCommitMessage(message);
    assertEqual(parsed.type, type, `Failed for type: ${type}`);
  });
});

// Commit Message Format Tests
console.log('\n--- Commit Message Format Tests ---');

test('formats message with proper structure', () => {
  const message = buildCommitMessage({
    type: 'feature',
    title: 'add feature',
    taskId: 'task_001',
    championId: 'champion-1',
    description: 'Description here'
  });

  const lines = message.split('\n');

  // First line: type and title
  assertIncludes(lines[0], 'capy(feature): add feature');

  // Empty line separator
  assertEqual(lines[1], '');

  // Body content
  assertIncludes(lines[2], 'Task: task_001');
  assertIncludes(lines[3], 'Champion: champion-1');
});

test('handles multi-line descriptions', () => {
  const message = buildCommitMessage({
    type: 'feature',
    title: 'add feature',
    description: 'Line 1\nLine 2\nLine 3'
  });

  assertIncludes(message, 'Line 1');
  assertIncludes(message, 'Line 2');
  assertIncludes(message, 'Line 3');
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
