/**
 * Integration Tests - Full Workflow
 * Tests the complete flow: classify → select template → render
 * Run with: node tests/integration/workflow.test.js
 */

import { classify } from '../../lib/classifier.js';
import { getTemplatePath, getFormatRecommendation } from '../../lib/format-selector.js';
import { renderPrompt } from '../../lib/template-renderer.js';
import { initializeSession, writePrompt, cleanupCapyDir } from '../../lib/state-manager.js';
import { promises as fs } from 'fs';
import path from 'path';

// Simple test framework
let passed = 0;
let failed = 0;

function test(name, fn) {
  return new Promise((resolve) => {
    fn()
      .then(() => {
        console.log(`✅ ${name}`);
        passed++;
        resolve();
      })
      .catch((error) => {
        console.log(`❌ ${name}`);
        console.log(`   ${error.message}`);
        failed++;
        resolve();
      });
  });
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

// Integration Tests
console.log('\n--- Workflow Integration Tests ---');

await test('complete workflow: simple iOS feature', async () => {
  // Step 1: Classify request
  const request = 'Add a dark mode toggle to the iOS settings screen';
  const classification = classify(request);

  assertEqual(classification.formatTier, 'simple');
  assertIncludes(classification.platforms, 'ios');

  // Step 2: Select template
  const templatePath = getTemplatePath(classification);
  assertEqual(templatePath, 'templates/ios/simple.md');

  // Step 3: Get recommendation
  const recommendation = getFormatRecommendation(classification);
  assertEqual(recommendation.tier, 'simple');
  assertIncludes(recommendation.rationale, 'Low complexity');
});

await test('complete workflow: medium iOS feature', async () => {
  // Step 1: Classify
  const request = 'Build a minimalistic weather app for iOS';
  const classification = classify(request);

  assertEqual(classification.formatTier, 'medium');

  // Step 2: Select template
  const templatePath = getTemplatePath(classification);
  assertEqual(templatePath, 'templates/ios/medium.md');

  // Step 3: Render with data
  const mockTemplate = `# {{REQUEST}}

Platform: {{PLATFORM}}
Complexity: {{COMPLEXITY}}

<requirements>
{{#ADDITIONAL_REQUIREMENTS}}
- {{.}}
{{/ADDITIONAL_REQUIREMENTS}}
</requirements>`;

  const rendered = renderPrompt(mockTemplate, {
    request,
    classification,
    clarifications: [
      { question: 'What requirements?', answer: 'iOS 17+' }
    ]
  });

  assertIncludes(rendered, 'Build a minimalistic weather app for iOS');
  assertIncludes(rendered, 'Platform: ios');
  assertIncludes(rendered, '- iOS 17+');
});

await test('complete workflow: complex architecture task', async () => {
  const request = 'Migrate entire iOS app from UIKit to SwiftUI with authentication';
  const classification = classify(request);

  assertEqual(classification.taskType, 'architecture');
  assertEqual(classification.formatTier, 'complex');

  const templatePath = getTemplatePath(classification);
  assertEqual(templatePath, 'templates/architecture/structured.xml');

  const recommendation = getFormatRecommendation(classification);
  assertIncludes(recommendation.rationale, 'Architecture');
  assertIncludes(recommendation.rationale, 'High complexity');
});

await test('complete workflow: web feature', async () => {
  const request = 'Build a simple React weather widget';
  const classification = classify(request);

  assertIncludes(classification.platforms, 'web');
  // Should be medium or simple
  assertEqual(classification.formatTier === 'medium' || classification.formatTier === 'simple', true);

  const templatePath = getTemplatePath(classification);
  assertIncludes(templatePath, 'templates/web/');
});

await test('complete workflow: refactor task', async () => {
  const request = 'Refactor the authentication layer to use OAuth2';
  const classification = classify(request);

  assertEqual(classification.taskType, 'refactor');

  const templatePath = getTemplatePath(classification);

  // Should use refactor template if complex
  if (classification.formatTier === 'complex') {
    assertEqual(templatePath, 'templates/refactor/structured.xml');
  }
});

await test('complete workflow: multi-platform feature', async () => {
  const request = 'Build iOS app and web dashboard with real-time sync';
  const classification = classify(request);

  assertEqual(classification.multiPlatform, true);
  assertEqual(classification.platforms.length, 2);

  const templatePath = getTemplatePath(classification);
  // Multi-platform should use complex template
  assertIncludes(templatePath, 'complex.xml');

  const recommendation = getFormatRecommendation(classification);
  assertIncludes(recommendation.rationale, 'Multi-platform');
});

// State Management Integration Tests
console.log('\n--- State Management Integration Tests ---');

const testProjectRoot = '/tmp/capy-test-' + Date.now();

await test('initialize and manage session state', async () => {
  // Create test directory
  await fs.mkdir(testProjectRoot, { recursive: true });

  try {
    // Initialize session
    const classification = classify('Build a weather app');
    const sessionId = await initializeSession(testProjectRoot, {
      request: 'Build a weather app',
      platforms: classification.platforms,
      taskType: classification.taskType,
      complexity: classification.complexity,
      formatTier: classification.formatTier
    });

    // Verify session created
    assertEqual(typeof sessionId, 'string');

    // Verify STATE.md exists
    const stateFile = path.join(testProjectRoot, '.capy', 'STATE.md');
    const exists = await fs.access(stateFile).then(() => true).catch(() => false);
    assertEqual(exists, true);

    // Verify content
    const content = await fs.readFile(stateFile, 'utf-8');
    assertIncludes(content, 'Build a weather app');
    assertIncludes(content, 'Session ID');
  } finally {
    // Cleanup
    await cleanupCapyDir(testProjectRoot);
    await fs.rm(testProjectRoot, { recursive: true, force: true });
  }
});

await test('write and read prompt file', async () => {
  await fs.mkdir(testProjectRoot, { recursive: true });

  try {
    // Initialize
    const classification = classify('Build an app');
    await initializeSession(testProjectRoot, {
      request: 'Build an app',
      ...classification
    });

    // Write prompt
    const promptContent = 'This is the optimized prompt';
    await writePrompt(promptContent, {
      formatTier: 'medium',
      complexity: 6
    }, testProjectRoot);

    // Verify file exists
    const promptFile = path.join(testProjectRoot, '.capy', 'PROMPT.md');
    const content = await fs.readFile(promptFile, 'utf-8');

    assertIncludes(content, 'This is the optimized prompt');
    assertIncludes(content, '**Format Tier:** medium');
    assertIncludes(content, '**Complexity:** 6');
  } finally {
    await cleanupCapyDir(testProjectRoot);
    await fs.rm(testProjectRoot, { recursive: true, force: true });
  }
});

// End-to-End Scenario Tests
console.log('\n--- End-to-End Scenario Tests ---');

await test('E2E: Simple button addition', async () => {
  const request = 'Add a logout button to the settings screen';

  // 1. Classify
  const classification = classify(request);
  assertEqual(classification.formatTier, 'simple');
  assertEqual(classification.complexity <= 3, true);

  // 2. Select template
  const templatePath = getTemplatePath(classification);
  assertIncludes(templatePath, 'simple.md');

  // 3. Get recommendation
  const rec = getFormatRecommendation(classification);
  assertEqual(rec.name, 'Natural Language');
});

await test('E2E: Medium weather app', async () => {
  const request = 'Build a minimalistic weather app for iOS with OpenWeatherMap';

  // 1. Classify
  const classification = classify(request);
  assertEqual(classification.formatTier, 'medium');
  assertEqual(classification.complexity >= 4 && classification.complexity <= 8, true);

  // 2. Select template
  const templatePath = getTemplatePath(classification);
  assertEqual(templatePath, 'templates/ios/medium.md');

  // 3. Get recommendation
  const rec = getFormatRecommendation(classification);
  assertEqual(rec.name, 'Hybrid Light');
  assertEqual(rec.tokenSavings, '28%');

  // 4. Simulate rendering
  const mockTemplate = 'Build {{REQUEST}} for {{PLATFORM}}';
  const rendered = renderPrompt(mockTemplate, { request, classification });
  assertIncludes(rendered, 'weather app');
  assertIncludes(rendered, 'ios');
});

await test('E2E: Complex architecture migration', async () => {
  const request = 'Migrate iOS app from UIKit to SwiftUI, add authentication and database layer';

  // 1. Classify
  const classification = classify(request);
  assertEqual(classification.taskType, 'architecture');
  assertEqual(classification.formatTier, 'complex');
  assertEqual(classification.complexity > 8, true);

  // 2. Select template
  const templatePath = getTemplatePath(classification);
  assertEqual(templatePath, 'templates/architecture/structured.xml');

  // 3. Get recommendation
  const rec = getFormatRecommendation(classification);
  assertEqual(rec.name, 'Hybrid Structured');
  assertIncludes(rec.rationale, 'Architecture');
  assertIncludes(rec.rationale, 'High complexity');
});

// Summary
console.log('\n--- Test Summary ---');
console.log(`✅ Passed: ${passed}`);
console.log(`❌ Failed: ${failed}`);
console.log(`📊 Total: ${passed + failed}`);

if (failed === 0) {
  console.log('\n🎉 All integration tests passed!');
  process.exit(0);
} else {
  console.log(`\n⚠️  ${failed} test(s) failed`);
  process.exit(1);
}
