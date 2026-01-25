/**
 * Classifier Unit Tests
 * Run with: node tests/unit/classifier.test.js
 */

import {
  detectPlatform,
  detectTaskType,
  calculateComplexity,
  selectFormatTier,
  classify
} from '../../lib/classifier.js';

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
  const actualStr = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);
  if (actualStr !== expectedStr) {
    throw new Error(`Expected ${expectedStr}, got ${actualStr}. ${message}`);
  }
}

function assertIncludes(array, value, message = '') {
  if (!array.includes(value)) {
    throw new Error(`Expected ${JSON.stringify(array)} to include ${value}. ${message}`);
  }
}

function assertRange(value, min, max, message = '') {
  if (value < min || value > max) {
    throw new Error(`Expected ${value} to be between ${min} and ${max}. ${message}`);
  }
}

// Platform Detection Tests
console.log('\n--- Platform Detection Tests ---');

test('detects iOS platform', () => {
  const result = detectPlatform('Build an iOS weather app');
  assertIncludes(result, 'ios');
});

test('detects web platform', () => {
  const result = detectPlatform('Create a React website');
  assertIncludes(result, 'web');
});

test('detects multi-platform', () => {
  const result = detectPlatform('Build an iOS app and web dashboard');
  assertEqual(result.length, 2, 'Should detect both platforms');
  assertIncludes(result, 'ios');
  assertIncludes(result, 'web');
});

test('defaults to web when unclear', () => {
  const result = detectPlatform('Make a minimalistic app');
  assertIncludes(result, 'web');
});

// Task Type Detection Tests
console.log('\n--- Task Type Detection Tests ---');

test('detects feature task', () => {
  const result = detectTaskType('Add dark mode to the app');
  assertEqual(result, 'feature');
});

test('detects refactor task', () => {
  const result = detectTaskType('Refactor the authentication system');
  assertEqual(result, 'refactor');
});

test('detects debug task', () => {
  const result = detectTaskType('Fix the login bug');
  assertEqual(result, 'debug');
});

test('detects architecture task', () => {
  const result = detectTaskType('Migrate to new architecture');
  assertEqual(result, 'architecture');
});

// Complexity Calculation Tests
console.log('\n--- Complexity Calculation Tests ---');

test('calculates low complexity for simple tasks', () => {
  const complexity = calculateComplexity('Add a simple button');
  assertRange(complexity, 0, 3, 'Simple tasks should have complexity 0-3');
});

test('calculates medium complexity for moderate tasks', () => {
  const complexity = calculateComplexity('Build a minimalistic weather app for iOS');
  assertRange(complexity, 4, 8, 'Medium tasks should have complexity 4-8');
});

test('calculates high complexity for complex tasks', () => {
  const complexity = calculateComplexity('Migrate entire app from UIKit to SwiftUI with authentication and database');
  assertRange(complexity, 9, 30, 'Complex tasks should have complexity 9+');
});

test('increases complexity for auth features', () => {
  const withoutAuth = calculateComplexity('Build a simple app');
  const withAuth = calculateComplexity('Build a simple app with authentication');
  assertEqual(withAuth > withoutAuth, true, 'Auth should increase complexity');
});

test('increases complexity for multi-platform', () => {
  const singlePlatform = calculateComplexity('Build an iOS app');
  const multiPlatform = calculateComplexity('Build an iOS and web app');
  assertEqual(multiPlatform > singlePlatform, true, 'Multi-platform should increase complexity');
});

test('reduces complexity for minimalistic keywords', () => {
  const normal = calculateComplexity('Build a weather app');
  const minimal = calculateComplexity('Build a minimalistic weather app');
  assertEqual(minimal < normal, true, 'Minimalistic should reduce complexity');
});

// Format Tier Selection Tests
console.log('\n--- Format Tier Selection Tests ---');

test('selects simple tier for low complexity', () => {
  assertEqual(selectFormatTier(2), 'simple');
});

test('selects medium tier for moderate complexity', () => {
  assertEqual(selectFormatTier(6), 'medium');
});

test('selects complex tier for high complexity', () => {
  assertEqual(selectFormatTier(12), 'complex');
});

test('tier boundaries are correct', () => {
  assertEqual(selectFormatTier(3), 'simple', 'Boundary at 3');
  assertEqual(selectFormatTier(4), 'medium', 'Boundary at 4');
  assertEqual(selectFormatTier(8), 'medium', 'Boundary at 8');
  assertEqual(selectFormatTier(9), 'complex', 'Boundary at 9');
});

// Full Classification Tests
console.log('\n--- Full Classification Tests ---');

test('classifies simple iOS feature correctly', () => {
  const result = classify('Add a simple dark mode toggle to iOS settings');
  assertIncludes(result.platforms, 'ios');
  assertEqual(result.taskType, 'feature');
  assertEqual(result.formatTier, 'simple');
  assertEqual(result.multiPlatform, false);
});

test('classifies medium web feature correctly', () => {
  const result = classify('Build a minimalistic weather app using React');
  assertIncludes(result.platforms, 'web');
  assertEqual(result.taskType, 'feature');
  assertEqual(result.formatTier, 'medium');
});

test('classifies complex architecture task correctly', () => {
  const result = classify('Migrate entire iOS app from UIKit to SwiftUI with authentication');
  assertIncludes(result.platforms, 'ios');
  assertEqual(result.taskType, 'architecture');
  assertEqual(result.formatTier, 'complex');
});

test('classifies multi-platform feature', () => {
  const result = classify('Build iOS app and web dashboard with real-time sync');
  assertEqual(result.platforms.length, 2);
  assertEqual(result.multiPlatform, true);
  assertEqual(result.formatTier, 'complex', 'Multi-platform should be complex');
});

test('includes estimated steps and files', () => {
  const result = classify('Build a weather app with auth and notifications');
  assertEqual(result.estimatedSteps > 0, true, 'Should estimate steps');
  assertEqual(result.estimatedFiles > 0, true, 'Should estimate files');
});

// Real-World Examples
console.log('\n--- Real-World Examples ---');

test('Example 1: Simple button', () => {
  const result = classify('Add a logout button to the settings screen');
  assertEqual(result.formatTier, 'simple');
  assertRange(result.complexity, 0, 4);
});

test('Example 2: Medium weather app', () => {
  const result = classify('build a minimalistic weather app for iOS');
  assertEqual(result.formatTier, 'medium');
  assertRange(result.complexity, 4, 9);
});

test('Example 3: Complex migration', () => {
  const result = classify('Migrate authentication system to OAuth2 with refresh tokens');
  assertEqual(result.formatTier, 'complex');
  assertRange(result.complexity, 8, 20);
});

test('Example 4: Refactor task', () => {
  const result = classify('Refactor the networking layer to use async/await');
  assertEqual(result.taskType, 'refactor');
  assertRange(result.complexity, 4, 10);
});

test('Example 5: Debug task', () => {
  const result = classify('Fix the crash when loading images');
  assertEqual(result.taskType, 'debug');
  assertEqual(result.formatTier, 'simple');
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
