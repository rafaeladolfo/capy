/**
 * Simple Workflow Example
 * Demonstrates basic usage of the Capy orchestrator
 *
 * Run with: node examples/simple-workflow.js
 */

import { orchestrateWorkflow } from '../lib/orchestrator.js';
import { classify } from '../lib/classifier.js';
import { getTemplatePath, getFormatRecommendation } from '../lib/format-selector.js';

async function main() {
  console.log('╔═══════════════════════════════════════════╗');
  console.log('║  Capy - Simple Workflow Example          ║');
  console.log('╚═══════════════════════════════════════════╝');
  console.log('');

  // Example 1: Classification Only
  console.log('Example 1: Request Classification');
  console.log('─────────────────────────────────────');

  const request1 = 'Build a minimalistic weather app for iOS';
  console.log(`Request: "${request1}"`);
  console.log('');

  const classification = classify(request1);
  console.log('Classification Result:');
  console.log(`  Platform:    ${classification.platforms.join(', ')}`);
  console.log(`  Task Type:   ${classification.taskType}`);
  console.log(`  Complexity:  ${classification.complexity}`);
  console.log(`  Format Tier: ${classification.formatTier}`);
  console.log('');

  const recommendation = getFormatRecommendation(classification);
  console.log(`Recommendation: ${recommendation.name}`);
  console.log(`  Token Savings: ${recommendation.tokenSavings}`);
  console.log(`  Rationale: ${recommendation.rationale}`);
  console.log('');

  const templatePath = getTemplatePath(classification);
  console.log(`Template: ${templatePath}`);
  console.log('');
  console.log('');

  // Example 2: Full Workflow (Simulated)
  console.log('Example 2: Full Workflow (Simulated)');
  console.log('─────────────────────────────────────');

  const request2 = 'Add dark mode toggle to iOS settings';
  console.log(`Request: "${request2}"`);
  console.log('');

  try {
    const result = await orchestrateWorkflow(request2, {
      projectRoot: '/tmp/capy-demo-' + Date.now(),
      dryRun: true // Don't actually execute tasks
    });

    console.log('Result:');
    console.log(`  Session ID: ${result.sessionId}`);
    console.log(`  Classification: ${JSON.stringify(result.classification, null, 2)}`);
    console.log('');

  } catch (error) {
    console.error('Error:', error.message);
  }

  console.log('╔═══════════════════════════════════════════╗');
  console.log('║  Examples Complete!                       ║');
  console.log('╚═══════════════════════════════════════════╝');
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { main };
