/**
 * Format Selector Unit Tests
 * Run with: node tests/unit/format-selector.test.js
 */

import {
  getTemplatePath,
  getFormatRecommendation,
  templateExists,
  getAvailableTemplates,
  getTemplateFormat
} from '../../lib/format-selector.js';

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

function assertIncludes(str, substring, message = '') {
  if (!str.includes(substring)) {
    throw new Error(`Expected "${str}" to include "${substring}". ${message}`);
  }
}

// Template Path Selection Tests
console.log('\n--- Template Path Selection Tests ---');

test('selects iOS simple template', () => {
  const classification = {
    platforms: ['ios'],
    taskType: 'feature',
    formatTier: 'simple',
    multiPlatform: false
  };
  const path = getTemplatePath(classification);
  assertEqual(path, 'templates/ios/simple.md');
});

test('selects iOS medium template', () => {
  const classification = {
    platforms: ['ios'],
    taskType: 'feature',
    formatTier: 'medium',
    multiPlatform: false
  };
  const path = getTemplatePath(classification);
  assertEqual(path, 'templates/ios/medium.md');
});

test('selects iOS complex template', () => {
  const classification = {
    platforms: ['ios'],
    taskType: 'feature',
    formatTier: 'complex',
    multiPlatform: false
  };
  const path = getTemplatePath(classification);
  assertEqual(path, 'templates/ios/complex.xml');
});

test('selects web templates correctly', () => {
  const classification = {
    platforms: ['web'],
    taskType: 'feature',
    formatTier: 'medium',
    multiPlatform: false
  };
  const path = getTemplatePath(classification);
  assertEqual(path, 'templates/web/medium.md');
});

test('selects architecture template for architecture tasks', () => {
  const classification = {
    platforms: ['ios'],
    taskType: 'architecture',
    formatTier: 'complex',
    multiPlatform: false
  };
  const path = getTemplatePath(classification);
  assertEqual(path, 'templates/architecture/structured.xml');
});

test('selects refactor template for complex refactors', () => {
  const classification = {
    platforms: ['ios'],
    taskType: 'refactor',
    formatTier: 'complex',
    multiPlatform: false
  };
  const path = getTemplatePath(classification);
  assertEqual(path, 'templates/refactor/structured.xml');
});

test('selects complex template for multi-platform', () => {
  const classification = {
    platforms: ['ios', 'web'],
    taskType: 'feature',
    formatTier: 'medium',
    multiPlatform: true
  };
  const path = getTemplatePath(classification);
  assertEqual(path, 'templates/ios/complex.xml');
});

// Format Recommendation Tests
console.log('\n--- Format Recommendation Tests ---');

test('provides recommendation for simple tier', () => {
  const classification = {
    platforms: ['ios'],
    taskType: 'feature',
    formatTier: 'simple',
    complexity: 2
  };
  const rec = getFormatRecommendation(classification);
  assertEqual(rec.tier, 'simple');
  assertEqual(rec.name, 'Natural Language');
  assertIncludes(rec.rationale, 'Low complexity');
});

test('provides recommendation for medium tier', () => {
  const classification = {
    platforms: ['ios'],
    taskType: 'feature',
    formatTier: 'medium',
    complexity: 6
  };
  const rec = getFormatRecommendation(classification);
  assertEqual(rec.tier, 'medium');
  assertEqual(rec.tokenSavings, '28%');
});

test('provides recommendation for complex tier', () => {
  const classification = {
    platforms: ['ios'],
    taskType: 'feature',
    formatTier: 'complex',
    complexity: 12
  };
  const rec = getFormatRecommendation(classification);
  assertEqual(rec.tier, 'complex');
  assertIncludes(rec.rationale, 'High complexity');
});

test('includes architecture rationale', () => {
  const classification = {
    platforms: ['ios'],
    taskType: 'architecture',
    formatTier: 'complex',
    complexity: 15
  };
  const rec = getFormatRecommendation(classification);
  assertIncludes(rec.rationale, 'Architecture');
});

test('includes multi-platform rationale', () => {
  const classification = {
    platforms: ['ios', 'web'],
    taskType: 'feature',
    formatTier: 'complex',
    complexity: 10,
    multiPlatform: true
  };
  const rec = getFormatRecommendation(classification);
  assertIncludes(rec.rationale, 'Multi-platform');
});

// Template Validation Tests
console.log('\n--- Template Validation Tests ---');

test('validates known templates exist', () => {
  assertEqual(templateExists('templates/ios/simple.md'), true);
  assertEqual(templateExists('templates/ios/medium.md'), true);
  assertEqual(templateExists('templates/ios/complex.xml'), true);
  assertEqual(templateExists('templates/web/simple.md'), true);
  assertEqual(templateExists('templates/web/medium.md'), true);
  assertEqual(templateExists('templates/web/complex.xml'), true);
  assertEqual(templateExists('templates/refactor/structured.xml'), true);
  assertEqual(templateExists('templates/architecture/structured.xml'), true);
});

test('returns false for unknown templates', () => {
  assertEqual(templateExists('templates/unknown/file.md'), false);
  assertEqual(templateExists('templates/ios/nonexistent.md'), false);
});

// Available Templates Tests
console.log('\n--- Available Templates Tests ---');

test('lists iOS templates', () => {
  const templates = getAvailableTemplates('ios');
  assertEqual(templates.length, 3);
  assertEqual(templates[0].tier, 'simple');
  assertEqual(templates[1].tier, 'medium');
  assertEqual(templates[2].tier, 'complex');
});

test('lists web templates', () => {
  const templates = getAvailableTemplates('web');
  assertEqual(templates.length, 3);
});

test('lists refactor templates', () => {
  const templates = getAvailableTemplates('refactor');
  assertEqual(templates.length, 1);
  assertEqual(templates[0].format, 'xml');
});

test('lists architecture templates', () => {
  const templates = getAvailableTemplates('architecture');
  assertEqual(templates.length, 1);
});

test('returns empty array for unknown platform', () => {
  const templates = getAvailableTemplates('unknown');
  assertEqual(templates.length, 0);
});

// Template Format Tests
console.log('\n--- Template Format Tests ---');

test('detects markdown format', () => {
  assertEqual(getTemplateFormat('templates/ios/simple.md'), 'markdown');
  assertEqual(getTemplateFormat('templates/web/medium.md'), 'markdown');
});

test('detects XML format', () => {
  assertEqual(getTemplateFormat('templates/ios/complex.xml'), 'xml');
  assertEqual(getTemplateFormat('templates/architecture/structured.xml'), 'xml');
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
