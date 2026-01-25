/**
 * Unit Tests for Token Tracker
 */

import {
  calculateSavings,
  formatTokenCount,
  formatSavings,
  benchmarkFormatTiers,
  __testing__
} from '../../lib/token-tracker.js';

const { estimateTokens } = __testing__;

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

function assertClose(actual, expected, tolerance, message) {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(message || `Expected ${expected} ± ${tolerance}, got ${actual}`);
  }
}

function assertTrue(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

console.log('Running Token Tracker Tests...\n');

// Test: estimateTokens returns reasonable count
test('estimateTokens returns reasonable count', () => {
  const text = 'Hello world';
  const tokens = estimateTokens(text);

  // "Hello world" is roughly 2-3 tokens
  assertTrue(tokens >= 2 && tokens <= 4, `Expected 2-4, got ${tokens}`);
});

// Test: estimateTokens handles empty string
test('estimateTokens handles empty string', () => {
  assertEquals(estimateTokens(''), 0);
});

// Test: estimateTokens handles null/undefined
test('estimateTokens handles null/undefined', () => {
  assertEquals(estimateTokens(null), 0);
  assertEquals(estimateTokens(undefined), 0);
});

// Test: estimateTokens scales roughly with text length
test('estimateTokens scales roughly with text length', () => {
  const short = 'Hello';
  const medium = 'Hello world this is a test';
  const long = 'Hello world this is a test ' + 'with much more content '.repeat(10);

  const shortTokens = estimateTokens(short);
  const mediumTokens = estimateTokens(medium);
  const longTokens = estimateTokens(long);

  assertTrue(shortTokens < mediumTokens, 'Short < medium');
  assertTrue(mediumTokens < longTokens, 'Medium < long');
});

// Test: calculateSavings with positive savings
test('calculateSavings with positive savings', () => {
  const result = calculateSavings(100, 70);

  assertEquals(result.saved, 30);
  assertEquals(result.percentage, 30.0);
});

// Test: calculateSavings with negative savings (increase)
test('calculateSavings with negative savings (increase)', () => {
  const result = calculateSavings(100, 120);

  assertEquals(result.saved, -20);
  assertEquals(result.percentage, -20.0);
});

// Test: calculateSavings with zero original
test('calculateSavings with zero original', () => {
  const result = calculateSavings(0, 50);

  assertEquals(result.saved, 0);
  assertEquals(result.percentage, 0);
});

// Test: calculateSavings with null original
test('calculateSavings with null original', () => {
  const result = calculateSavings(null, 50);

  assertEquals(result.saved, 0);
  assertEquals(result.percentage, 0);
});

// Test: calculateSavings with same values
test('calculateSavings with same values', () => {
  const result = calculateSavings(100, 100);

  assertEquals(result.saved, 0);
  assertEquals(result.percentage, 0);
});

// Test: calculateSavings rounds percentage
test('calculateSavings rounds percentage', () => {
  const result = calculateSavings(100, 66);

  assertEquals(result.saved, 34);
  assertEquals(result.percentage, 34.0);
});

// Test: calculateSavings handles decimals
test('calculateSavings handles decimals', () => {
  const result = calculateSavings(100, 66.6);

  assertClose(result.saved, 33.4, 0.01);
  assertClose(result.percentage, 33.4, 0.1);
});

// Test: formatTokenCount formats under 1000
test('formatTokenCount formats under 1000', () => {
  assertEquals(formatTokenCount(500), '500');
  assertEquals(formatTokenCount(999), '999');
});

// Test: formatTokenCount formats over 1000
test('formatTokenCount formats over 1000', () => {
  assertEquals(formatTokenCount(1000), '1.0k');
  assertEquals(formatTokenCount(1500), '1.5k');
  assertEquals(formatTokenCount(10000), '10.0k');
});

// Test: formatTokenCount handles zero
test('formatTokenCount handles zero', () => {
  assertEquals(formatTokenCount(0), '0');
});

// Test: formatSavings formats positive percentage
test('formatSavings formats positive percentage', () => {
  assertEquals(formatSavings(25.0), '+25.0%');
  assertEquals(formatSavings(30.5), '+30.5%');
});

// Test: formatSavings formats negative percentage
test('formatSavings formats negative percentage', () => {
  assertEquals(formatSavings(-10.0), '-10.0%');
  assertEquals(formatSavings(-5.3), '-5.3%');
});

// Test: formatSavings formats zero
test('formatSavings formats zero', () => {
  assertEquals(formatSavings(0), '+0.0%');
});

// Test: benchmarkFormatTiers calculates averages
test('benchmarkFormatTiers calculates averages', async () => {
  const testCases = [
    {
      request: 'Add a button',
      simple: 'Add a button to settings',
      medium: 'Add a button to settings\n\n<requirements>\n- Button style\n</requirements>',
      complex: '<prompt>\n  <requirements>\n    <requirement>Button</requirement>\n  </requirements>\n</prompt>'
    },
    {
      request: 'Build app',
      simple: 'Build a weather app',
      medium: 'Build a weather app\n\n<requirements>\n- iOS 17+\n- Weather API\n</requirements>',
      complex: '<prompt>\n  <context>\n    <platform>iOS</platform>\n  </context>\n  <requirements>\n    <requirement>Weather API</requirement>\n  </requirements>\n</prompt>'
    }
  ];

  const result = await benchmarkFormatTiers(testCases);

  assertEquals(result.test_cases.length, 2);
  assertTrue(result.averages.simple_vs_complex > 0, 'Simple saves vs complex');
  assertTrue(result.averages.medium_vs_complex > 0, 'Medium saves vs complex');
});

// Test: benchmarkFormatTiers includes all test cases
test('benchmarkFormatTiers includes all test cases', async () => {
  const testCases = [
    {
      request: 'Test 1',
      simple: 'Simple text',
      medium: 'Medium text with more content',
      complex: 'Complex text with even more content and structure'
    },
    {
      request: 'Test 2',
      simple: 'Another simple',
      medium: 'Another medium',
      complex: 'Another complex'
    },
    {
      request: 'Test 3',
      simple: 'Third simple',
      medium: 'Third medium',
      complex: 'Third complex'
    }
  ];

  const result = await benchmarkFormatTiers(testCases);

  assertEquals(result.test_cases.length, 3);

  for (let i = 0; i < 3; i++) {
    assertEquals(result.test_cases[i].request, testCases[i].request);
    assertTrue(result.test_cases[i].tokens.simple > 0);
    assertTrue(result.test_cases[i].tokens.medium > 0);
    assertTrue(result.test_cases[i].tokens.complex > 0);
  }
});

// Test: benchmarkFormatTiers shows simple < medium < complex tokens
test('benchmarkFormatTiers shows simple < medium < complex tokens', async () => {
  const testCases = [
    {
      request: 'Test',
      simple: 'Short',
      medium: 'Medium length text',
      complex: 'Complex and much longer text with lots of content'
    }
  ];

  const result = await benchmarkFormatTiers(testCases);
  const tokens = result.test_cases[0].tokens;

  assertTrue(tokens.simple < tokens.medium, 'Simple < medium');
  assertTrue(tokens.medium < tokens.complex, 'Medium < complex');
});

// Test: benchmarkFormatTiers calculates savings correctly
test('benchmarkFormatTiers calculates savings correctly', async () => {
  const testCases = [
    {
      request: 'Test',
      simple: 'A',        // 1 token (approx)
      medium: 'AA',       // 2 tokens (approx)
      complex: 'AAAA'     // 4 tokens (approx)
    }
  ];

  const result = await benchmarkFormatTiers(testCases);
  const savings = result.test_cases[0].savings;

  // Simple vs complex: (4-1)/4 = 75%
  assertClose(savings.simple_vs_complex, 75, 10, 'Simple saves ~75%');

  // Medium vs complex: (4-2)/4 = 50%
  assertClose(savings.medium_vs_complex, 50, 10, 'Medium saves ~50%');
});

// Test: benchmarkFormatTiers handles empty test cases
test('benchmarkFormatTiers handles empty test cases', async () => {
  const result = await benchmarkFormatTiers([]);

  assertEquals(result.test_cases.length, 0);
  assertTrue(isNaN(result.averages.simple_vs_complex), 'Average is NaN for empty set');
  assertTrue(isNaN(result.averages.medium_vs_complex), 'Average is NaN for empty set');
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
