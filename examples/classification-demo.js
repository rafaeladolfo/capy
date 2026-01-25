/**
 * Classification Demo
 * Demonstrates the classifier and format selector
 *
 * Run with: node examples/classification-demo.js
 */

import { classify } from '../lib/classifier.js';
import { getTemplatePath, getFormatRecommendation } from '../lib/format-selector.js';

const examples = [
  'Add a logout button to the settings screen',
  'Build a minimalistic weather app for iOS',
  'Migrate entire iOS app from UIKit to SwiftUI with authentication',
  'Build React dashboard with charts and real-time data',
  'Refactor the authentication layer to use OAuth2',
  'Fix the crash when loading images',
  'Build iOS app and web dashboard with real-time sync'
];

console.log('╔═══════════════════════════════════════════════════════════╗');
console.log('║     Capy Classification Demo                              ║');
console.log('╚═══════════════════════════════════════════════════════════╝');
console.log('');

examples.forEach((request, index) => {
  console.log(`Example ${index + 1}: "${request}"`);
  console.log('─'.repeat(60));

  const result = classify(request);
  const recommendation = getFormatRecommendation(result);
  const templatePath = getTemplatePath(result);

  console.log(`Platform:        ${result.platforms.join(', ')}`);
  console.log(`Task Type:       ${result.taskType}`);
  console.log(`Complexity:      ${result.complexity}/20`);
  console.log(`Format Tier:     ${result.formatTier}`);
  console.log(`Multi-Platform:  ${result.multiPlatform ? 'Yes' : 'No'}`);
  console.log('');
  console.log(`Recommendation:  ${recommendation.name}`);
  console.log(`Token Savings:   ${recommendation.tokenSavings}`);
  console.log(`Template:        ${templatePath}`);
  console.log('');
  console.log(`Rationale: ${recommendation.rationale}`);
  console.log('');
  console.log('');
});

console.log('╔═══════════════════════════════════════════════════════════╗');
console.log('║     Classification Complete!                              ║');
console.log('╚═══════════════════════════════════════════════════════════╝');
