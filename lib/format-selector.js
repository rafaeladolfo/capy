/**
 * Format Selector
 * Selects appropriate template based on classification results
 */

/**
 * Get template path based on classification
 * @param {Object} classification - Result from classifier.classify()
 * @returns {string} - Path to template file
 */
export function getTemplatePath(classification) {
  const { platforms, taskType, formatTier, multiPlatform } = classification;

  // Architecture and refactor tasks always use structured templates
  if (taskType === 'architecture') {
    return 'templates/architecture/structured.xml';
  }

  if (taskType === 'refactor' && formatTier === 'complex') {
    return 'templates/refactor/structured.xml';
  }

  // Multi-platform defaults to complex tier
  if (multiPlatform) {
    // Use the primary platform's complex template
    const primaryPlatform = platforms[0];
    return `templates/${primaryPlatform}/complex.xml`;
  }

  // Single platform - use platform + tier
  const platform = platforms[0];

  // Map format tier to file
  const tierToFile = {
    'simple': 'simple.md',
    'medium': 'medium.md',
    'complex': 'complex.xml'
  };

  const file = tierToFile[formatTier] || 'medium.md';

  return `templates/${platform}/${file}`;
}

/**
 * Get recommended template format description
 * @param {Object} classification - Result from classifier.classify()
 * @returns {Object} - Format recommendation details
 */
export function getFormatRecommendation(classification) {
  const { formatTier, complexity, taskType } = classification;

  const recommendations = {
    simple: {
      name: 'Natural Language',
      description: 'Straightforward narrative without XML structure',
      tokenSavings: '35%',
      bestFor: 'Simple, focused tasks with clear requirements',
      example: 'Plain text with clear instructions'
    },
    medium: {
      name: 'Hybrid Light',
      description: 'Natural language with strategic XML boundaries',
      tokenSavings: '28%',
      bestFor: 'Moderate complexity tasks needing some structure',
      example: 'Natural text with <requirements>, <constraints>, <testing> tags'
    },
    complex: {
      name: 'Hybrid Structured',
      description: 'Full XML structure with nested elements',
      tokenSavings: '30%',
      bestFor: 'Complex tasks requiring comprehensive organization',
      example: 'Complete XML document with deep nesting'
    }
  };

  const recommendation = recommendations[formatTier];

  return {
    ...recommendation,
    tier: formatTier,
    complexity,
    taskType,
    rationale: generateRationale(classification)
  };
}

/**
 * Generate rationale for format selection
 * @param {Object} classification
 * @returns {string}
 */
function generateRationale(classification) {
  const { complexity, taskType, multiPlatform, formatTier } = classification;

  const reasons = [];

  // Task type reasoning
  if (taskType === 'architecture') {
    reasons.push('Architecture tasks require comprehensive structure');
  } else if (taskType === 'refactor' && formatTier === 'complex') {
    reasons.push('Complex refactors need detailed migration plans');
  } else if (taskType === 'debug' && formatTier === 'simple') {
    reasons.push('Debug tasks are typically focused and straightforward');
  }

  // Complexity reasoning
  if (complexity <= 3) {
    reasons.push('Low complexity allows natural language');
  } else if (complexity <= 8) {
    reasons.push('Medium complexity benefits from strategic structure');
  } else {
    reasons.push('High complexity requires full structural organization');
  }

  // Multi-platform reasoning
  if (multiPlatform) {
    reasons.push('Multi-platform projects need detailed coordination');
  }

  return reasons.join('. ') + '.';
}

/**
 * Validate template exists
 * @param {string} templatePath - Path to template
 * @returns {boolean}
 */
export function templateExists(templatePath) {
  // This would check filesystem in production
  // For now, return true for known templates
  const knownTemplates = [
    'templates/ios/simple.md',
    'templates/ios/medium.md',
    'templates/ios/complex.xml',
    'templates/web/simple.md',
    'templates/web/medium.md',
    'templates/web/complex.xml',
    'templates/refactor/structured.xml',
    'templates/architecture/structured.xml'
  ];

  return knownTemplates.includes(templatePath);
}

/**
 * Get all available templates for a platform
 * @param {string} platform - Platform name (ios, web, etc.)
 * @returns {Array} - Array of template objects
 */
export function getAvailableTemplates(platform) {
  const templates = {
    ios: [
      { tier: 'simple', path: 'templates/ios/simple.md', format: 'markdown' },
      { tier: 'medium', path: 'templates/ios/medium.md', format: 'markdown' },
      { tier: 'complex', path: 'templates/ios/complex.xml', format: 'xml' }
    ],
    web: [
      { tier: 'simple', path: 'templates/web/simple.md', format: 'markdown' },
      { tier: 'medium', path: 'templates/web/medium.md', format: 'markdown' },
      { tier: 'complex', path: 'templates/web/complex.xml', format: 'xml' }
    ],
    refactor: [
      { tier: 'complex', path: 'templates/refactor/structured.xml', format: 'xml' }
    ],
    architecture: [
      { tier: 'complex', path: 'templates/architecture/structured.xml', format: 'xml' }
    ]
  };

  return templates[platform] || [];
}

/**
 * Determine template format (markdown vs xml)
 * @param {string} templatePath - Path to template
 * @returns {string} - 'markdown' or 'xml'
 */
export function getTemplateFormat(templatePath) {
  return templatePath.endsWith('.xml') ? 'xml' : 'markdown';
}
