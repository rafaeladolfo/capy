/**
 * Template Renderer
 * Renders templates with variable substitution (Mustache-like syntax)
 */

/**
 * Simple mustache-like template renderer
 * Supports: {{VAR}}, {{#ARRAY}}...{{/ARRAY}}, {{#OBJ.prop}}
 *
 * @param {string} template - Template string
 * @param {Object} data - Data object for substitution
 * @returns {string} - Rendered template
 */
export function render(template, data) {
  let result = template;

  // Handle conditional sections {{#VAR}}...{{/VAR}}
  result = renderSections(result, data);

  // Handle simple variable substitution {{VAR}}
  result = renderVariables(result, data);

  return result;
}

/**
 * Render conditional sections and loops
 * @param {string} template - Template string
 * @param {Object} data - Data object
 * @returns {string}
 */
function renderSections(template, data) {
  // Match {{#SECTION}}...{{/SECTION}}
  const sectionRegex = /\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g;

  return template.replace(sectionRegex, (match, key, content) => {
    const value = data[key];

    // If falsy, remove section
    if (!value) return '';

    // If array, repeat content for each item
    if (Array.isArray(value)) {
      return value.map(item => {
        // If item is object, render with item as context
        if (typeof item === 'object') {
          return render(content, { ...data, ...item });
        }
        // If primitive, make it available as {{.}}
        return render(content, { ...data, '.': item });
      }).join('');
    }

    // If object, render once with merged context
    if (typeof value === 'object') {
      return render(content, { ...data, ...value });
    }

    // If truthy primitive, render once
    return render(content, data);
  });
}

/**
 * Render simple variables
 * @param {string} template - Template string
 * @param {Object} data - Data object
 * @returns {string}
 */
function renderVariables(template, data) {
  // Match {{VAR}}
  const varRegex = /\{\{(\w+|\.\w*)\}\}/g;

  return template.replace(varRegex, (match, key) => {
    // Handle {{.}} for array items
    if (key === '.') {
      return data['.'] !== undefined ? String(data['.']) : match;
    }

    const value = data[key];
    return value !== undefined ? String(value) : match;
  });
}

/**
 * Render template from file (async)
 * @param {string} templatePath - Path to template file
 * @param {Object} data - Data object
 * @param {string} projectRoot - Project root directory
 * @returns {Promise<string>} - Rendered template
 */
export async function renderFile(templatePath, data, projectRoot = process.cwd()) {
  const { promises: fs } = await import('fs');
  const path = await import('path');

  const fullPath = path.join(projectRoot, templatePath);
  const template = await fs.readFile(fullPath, 'utf-8');

  return render(template, data);
}

/**
 * Build data object for template rendering
 * @param {Object} options - Options for building data
 * @returns {Object} - Data object ready for template rendering
 */
export function buildTemplateData(options) {
  const {
    request,
    clarifications = [],
    classification = {},
    additionalData = {}
  } = options;

  // Extract from classification
  const {
    platforms = [],
    taskType = 'feature',
    complexity = 0,
    formatTier = 'medium'
  } = classification;

  // Build requirements from clarifications
  const requirements = clarifications
    .filter(qa => qa.question.toLowerCase().includes('require') ||
                   qa.question.toLowerCase().includes('should'))
    .map(qa => qa.answer);

  // Build constraints from clarifications
  const constraints = clarifications
    .filter(qa => qa.question.toLowerCase().includes('constraint') ||
                   qa.question.toLowerCase().includes('limitation'))
    .map(qa => qa.answer);

  // Base data
  const data = {
    REQUEST: request,
    PLATFORM: platforms[0] || 'web',
    PLATFORMS: platforms.join(', '),
    TASK_TYPE: taskType,
    COMPLEXITY: complexity,
    FORMAT_TIER: formatTier,
    ADDITIONAL_REQUIREMENTS: requirements,
    CONSTRAINTS: constraints,
    ...additionalData
  };

  return data;
}

/**
 * Enhanced renderer with smart defaults
 * @param {string} template - Template string
 * @param {Object} options - Options with request, clarifications, etc.
 * @returns {string} - Rendered template
 */
export function renderPrompt(template, options) {
  const data = buildTemplateData(options);
  return render(template, data);
}

/**
 * Validate template syntax
 * @param {string} template - Template string
 * @returns {Object} - Validation result
 */
export function validateTemplate(template) {
  const errors = [];
  const warnings = [];

  // Check for unclosed sections
  const openSections = (template.match(/\{\{#\w+\}\}/g) || []).length;
  const closeSections = (template.match(/\{\{\/\w+\}\}/g) || []).length;

  if (openSections !== closeSections) {
    errors.push('Mismatched section tags: ' +
                `${openSections} opening, ${closeSections} closing`);
  }

  // Check for matching section names
  const sectionRegex = /\{\{#(\w+)\}\}[\s\S]*?\{\{\/(\w+)\}\}/g;
  let match;
  while ((match = sectionRegex.exec(template)) !== null) {
    const [, open, close] = match;
    if (open !== close) {
      errors.push(`Mismatched section names: {{#${open}}} vs {{/${close}}}`);
    }
  }

  // Check for common variable names
  const variables = template.match(/\{\{(\w+)\}\}/g) || [];
  const uniqueVars = [...new Set(variables)];

  if (uniqueVars.length === 0) {
    warnings.push('Template has no variables');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    variableCount: uniqueVars.length,
    sectionCount: openSections
  };
}

/**
 * Extract all variables from template
 * @param {string} template - Template string
 * @returns {Array} - Array of variable names
 */
export function extractVariables(template) {
  const varRegex = /\{\{(\w+)\}\}/g;
  const variables = [];
  let match;

  while ((match = varRegex.exec(template)) !== null) {
    variables.push(match[1]);
  }

  return [...new Set(variables)]; // Remove duplicates
}

/**
 * Extract all sections from template
 * @param {string} template - Template string
 * @returns {Array} - Array of section names
 */
export function extractSections(template) {
  const sectionRegex = /\{\{#(\w+)\}\}/g;
  const sections = [];
  let match;

  while ((match = sectionRegex.exec(template)) !== null) {
    sections.push(match[1]);
  }

  return [...new Set(sections)]; // Remove duplicates
}
