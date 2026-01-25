/**
 * Capy Classifier
 * Analyzes user requests to determine platform, task type, and complexity
 */

/**
 * Platform detection
 * @param {string} request - User's request text
 * @returns {string[]} - Array of platforms: ['ios'], ['web'], or ['ios', 'web']
 */
export function detectPlatform(request) {
  const lower = request.toLowerCase();
  const platforms = [];

  // iOS indicators
  const iosIndicators = [
    'ios', 'iphone', 'ipad', 'swift', 'swiftui', 'uikit',
    'xcode', 'cocoapods', 'spm', 'app store'
  ];

  // Web indicators
  const webIndicators = [
    'web', 'website', 'react', 'vue', 'angular', 'html',
    'css', 'javascript', 'node', 'express', 'nextjs', 'browser'
  ];

  const hasIos = iosIndicators.some(indicator => lower.includes(indicator));
  const hasWeb = webIndicators.some(indicator => lower.includes(indicator));

  if (hasIos) platforms.push('ios');
  if (hasWeb) platforms.push('web');

  // Default to web if no clear platform
  return platforms.length > 0 ? platforms : ['web'];
}

/**
 * Task type detection
 * @param {string} request - User's request text
 * @returns {string} - One of: 'feature', 'refactor', 'debug', 'architecture'
 */
export function detectTaskType(request) {
  const lower = request.toLowerCase();

  // Architecture indicators (highest priority)
  const architectureIndicators = [
    'architecture', 'design system', 'restructure',
    'complete overhaul', 'full rewrite'
  ];
  if (architectureIndicators.some(indicator => lower.includes(indicator))) {
    return 'architecture';
  }

  // Migrate is architecture when it's a major change
  if (lower.includes('migrate') && (
    lower.includes('entire') || lower.includes('app') ||
    lower.includes('system') || lower.includes('uikit') ||
    lower.includes('swiftui')
  )) {
    return 'architecture';
  }

  // Refactor indicators
  const refactorIndicators = [
    'refactor', 'reorganize', 'clean up', 'improve structure',
    'optimize', 'modularize'
  ];
  if (refactorIndicators.some(indicator => lower.includes(indicator))) {
    return 'refactor';
  }

  // Debug indicators
  const debugIndicators = [
    'fix', 'bug', 'error', 'issue', 'broken', 'not working',
    'debug', 'troubleshoot'
  ];
  if (debugIndicators.some(indicator => lower.includes(indicator))) {
    return 'debug';
  }

  // Default to feature
  return 'feature';
}

/**
 * Estimate number of implementation steps
 * @param {string} request - User's request text
 * @returns {number} - Estimated step count
 */
function estimateSteps(request) {
  const lower = request.toLowerCase();
  let steps = 1; // Base step

  // Count explicit features/components
  const featureWords = ['and', 'with', 'including', 'also'];
  featureWords.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'g');
    const matches = lower.match(regex);
    if (matches) steps += matches.length;
  });

  // Complex features add steps
  const complexFeatures = [
    'authentication', 'auth', 'login', 'database', 'api',
    'payment', 'notification', 'real-time', 'websocket',
    'charts', 'analytics', 'admin', 'dashboard'
  ];
  complexFeatures.forEach(feature => {
    if (lower.includes(feature)) steps++;
  });

  return Math.min(steps, 10); // Cap at 10
}

/**
 * Check if request involves multiple platforms
 * @param {string[]} platforms - Detected platforms
 * @returns {boolean}
 */
function multiPlatform(platforms) {
  return platforms.length > 1;
}

/**
 * Estimate number of files to be modified
 * @param {string} request - User's request text
 * @param {string} taskType - Detected task type
 * @returns {number} - Estimated file count
 */
function estimateFiles(request, taskType) {
  const lower = request.toLowerCase();
  let files = 2; // Base: usually 2+ files

  // Task type multipliers
  if (taskType === 'architecture') files = 10;
  else if (taskType === 'refactor') files = 7;
  else if (taskType === 'feature') files = 3;
  else if (taskType === 'debug') files = 1;

  // Adjust based on scope keywords
  if (lower.includes('full') || lower.includes('complete')) files += 5;
  if (lower.includes('simple') || lower.includes('basic')) files = Math.max(1, files - 2);
  if (lower.includes('minimalistic') || lower.includes('minimal')) files = Math.max(1, files - 3);

  return files;
}

/**
 * Calculate complexity score
 * @param {string} request - User's request text
 * @param {Object} context - Optional context object
 * @param {number} context.estimated_files - Pre-computed file estimate
 * @returns {number} - Complexity score (0-20+)
 */
export function calculateComplexity(request, context = {}) {
  let score = 0;

  const platforms = detectPlatform(request);
  const taskType = detectTaskType(request);
  const lower = request.toLowerCase();

  // Base score for any non-trivial task
  score = 2;

  // Steps contribute to complexity
  score += estimateSteps(request) * 1.5;

  // Multi-platform adds complexity
  if (multiPlatform(platforms)) score += 3;

  // Task type complexity
  if (taskType === 'architecture') score += 6;
  else if (taskType === 'refactor') score += 4;
  else if (taskType === 'debug') score -= 1; // Debug is usually simpler
  else if (taskType === 'feature') score += 2; // Features have baseline complexity

  // File count estimation (reduced weight)
  const fileCount = context?.estimated_files || estimateFiles(request, taskType);
  score += Math.min(fileCount * 0.5, 3);

  // Complex feature bonuses
  if (lower.includes('auth') || lower.includes('authentication')) score += 2;
  if (lower.includes('database') || lower.includes('db')) score += 2;
  if (lower.includes('api')) score += 1;
  if (lower.includes('real-time') || lower.includes('websocket')) score += 3;
  if (lower.includes('payment')) score += 3;
  if (lower.includes('notification')) score += 1;

  // App/weather/dashboard keywords add complexity
  if (lower.includes('app') && !lower.includes('simple button')) score += 1;
  if (lower.includes('weather')) score += 1;
  if (lower.includes('dashboard')) score += 2;

  // Simplicity keywords reduce score (but not as much)
  if (lower.includes('simple') || lower.includes('basic')) score = Math.max(1, score - 2);
  if (lower.includes('minimalistic') || lower.includes('minimal')) score = Math.max(1, score - 2);
  if (lower.includes('quick') || lower.includes('small')) score = Math.max(1, score - 1);

  // Very simple tasks (just a button, toggle, etc.)
  if (lower.match(/\b(button|toggle|label)\b/) && (lower.includes('add a') || lower.includes('add the'))) {
    score = Math.max(1, score - 4);
  }

  // Single-file refactors are simpler
  if (taskType === 'refactor' && lower.match(/\b(layer|module|class|component)\b/)) {
    score = Math.max(4, score - 2); // Keep in medium range
  }

  return Math.round(score);
}

/**
 * Select format tier based on complexity
 * @param {number} complexity - Complexity score
 * @returns {string} - One of: 'simple', 'medium', 'complex'
 */
export function selectFormatTier(complexity) {
  if (complexity <= 3) return 'simple';
  if (complexity <= 8) return 'medium';
  return 'complex';
}

/**
 * Main classification function
 * @param {string} request - User's request text
 * @param {Object} context - Optional context
 * @returns {Object} - Classification result
 */
export function classify(request, context = {}) {
  const platforms = detectPlatform(request);
  const taskType = detectTaskType(request);
  const complexity = calculateComplexity(request, context);
  const formatTier = selectFormatTier(complexity);

  return {
    platforms,
    taskType,
    complexity,
    formatTier,
    multiPlatform: platforms.length > 1,
    estimatedSteps: estimateSteps(request),
    estimatedFiles: estimateFiles(request, taskType)
  };
}
