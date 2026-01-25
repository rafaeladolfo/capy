/**
 * Template Renderer Unit Tests
 * Run with: node tests/unit/template-renderer.test.js
 */

import {
  render,
  buildTemplateData,
  renderPrompt,
  validateTemplate,
  extractVariables,
  extractSections
} from '../../lib/template-renderer.js';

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

function assertArrayEqual(actual, expected, message = '') {
  const actualStr = JSON.stringify(actual.sort());
  const expectedStr = JSON.stringify(expected.sort());
  if (actualStr !== expectedStr) {
    throw new Error(`Expected ${expectedStr}, got ${actualStr}. ${message}`);
  }
}

// Simple Variable Rendering Tests
console.log('\n--- Simple Variable Rendering Tests ---');

test('renders simple variable', () => {
  const template = 'Hello {{NAME}}!';
  const data = { NAME: 'World' };
  const result = render(template, data);
  assertEqual(result, 'Hello World!');
});

test('renders multiple variables', () => {
  const template = '{{GREETING}} {{NAME}}, you have {{COUNT}} messages.';
  const data = { GREETING: 'Hello', NAME: 'Alice', COUNT: 5 };
  const result = render(template, data);
  assertEqual(result, 'Hello Alice, you have 5 messages.');
});

test('leaves undefined variables unchanged', () => {
  const template = 'Hello {{NAME}}, {{UNKNOWN}}!';
  const data = { NAME: 'Bob' };
  const result = render(template, data);
  assertEqual(result, 'Hello Bob, {{UNKNOWN}}!');
});

test('handles numeric variables', () => {
  const template = 'Complexity: {{COMPLEXITY}}';
  const data = { COMPLEXITY: 42 };
  const result = render(template, data);
  assertEqual(result, 'Complexity: 42');
});

// Array Section Rendering Tests
console.log('\n--- Array Section Rendering Tests ---');

test('renders array section with primitives', () => {
  const template = 'Items: {{#ITEMS}}{{.}}, {{/ITEMS}}done';
  const data = { ITEMS: ['apple', 'banana', 'cherry'] };
  const result = render(template, data);
  assertEqual(result, 'Items: apple, banana, cherry, done');
});

test('renders array section with objects', () => {
  const template = '{{#USERS}}- {{name}} ({{age}})\n{{/USERS}}';
  const data = {
    USERS: [
      { name: 'Alice', age: 30 },
      { name: 'Bob', age: 25 }
    ]
  };
  const result = render(template, data);
  assertIncludes(result, '- Alice (30)');
  assertIncludes(result, '- Bob (25)');
});

test('renders empty array as empty string', () => {
  const template = 'List: {{#ITEMS}}{{.}}{{/ITEMS}}End';
  const data = { ITEMS: [] };
  const result = render(template, data);
  assertEqual(result, 'List: End');
});

test('handles nested arrays', () => {
  const template = '{{#SECTIONS}}Section: {{title}}\n{{#items}}- {{.}}\n{{/items}}{{/SECTIONS}}';
  const data = {
    SECTIONS: [
      { title: 'Fruits', items: ['apple', 'banana'] },
      { title: 'Veggies', items: ['carrot'] }
    ]
  };
  const result = render(template, data);
  assertIncludes(result, 'Section: Fruits');
  assertIncludes(result, '- apple');
  assertIncludes(result, 'Section: Veggies');
  assertIncludes(result, '- carrot');
});

// Conditional Section Tests
console.log('\n--- Conditional Section Tests ---');

test('renders section when value is truthy', () => {
  const template = '{{#SHOW}}This is visible{{/SHOW}}';
  const data = { SHOW: true };
  const result = render(template, data);
  assertEqual(result, 'This is visible');
});

test('hides section when value is falsy', () => {
  const template = 'Start {{#SHOW}}Hidden{{/SHOW}} End';
  const data = { SHOW: false };
  const result = render(template, data);
  assertEqual(result, 'Start  End');
});

test('hides section when value is undefined', () => {
  const template = 'Start {{#MISSING}}Hidden{{/MISSING}} End';
  const data = {};
  const result = render(template, data);
  assertEqual(result, 'Start  End');
});

// Template Data Building Tests
console.log('\n--- Template Data Building Tests ---');

test('builds basic template data', () => {
  const options = {
    request: 'Build a weather app',
    classification: {
      platforms: ['ios'],
      taskType: 'feature',
      complexity: 6,
      formatTier: 'medium'
    }
  };
  const data = buildTemplateData(options);
  assertEqual(data.REQUEST, 'Build a weather app');
  assertEqual(data.PLATFORM, 'ios');
  assertEqual(data.TASK_TYPE, 'feature');
  assertEqual(data.COMPLEXITY, 6);
});

test('extracts requirements from clarifications', () => {
  const options = {
    request: 'Build an app',
    clarifications: [
      { question: 'What should it require?', answer: 'iOS 17+' },
      { question: 'Other requirement?', answer: 'Dark mode' }
    ]
  };
  const data = buildTemplateData(options);
  assertEqual(data.ADDITIONAL_REQUIREMENTS.length, 2);
  assertIncludes(data.ADDITIONAL_REQUIREMENTS.join(' '), 'iOS 17+');
});

test('extracts constraints from clarifications', () => {
  const options = {
    request: 'Build an app',
    clarifications: [
      { question: 'Any constraints?', answer: 'Must work offline' },
      { question: 'Limitations?', answer: 'No third-party libraries' }
    ]
  };
  const data = buildTemplateData(options);
  assertEqual(data.CONSTRAINTS.length, 2);
});

test('merges additional data', () => {
  const options = {
    request: 'Build an app',
    additionalData: {
      CUSTOM_FIELD: 'Custom Value',
      ANOTHER_FIELD: 123
    }
  };
  const data = buildTemplateData(options);
  assertEqual(data.CUSTOM_FIELD, 'Custom Value');
  assertEqual(data.ANOTHER_FIELD, 123);
});

// Render Prompt Tests
console.log('\n--- Render Prompt Tests ---');

test('renders prompt with built data', () => {
  const template = 'Build {{REQUEST}} for {{PLATFORM}}';
  const options = {
    request: 'a weather app',
    classification: {
      platforms: ['ios'],
      taskType: 'feature'
    }
  };
  const result = renderPrompt(template, options);
  assertEqual(result, 'Build a weather app for ios');
});

// Template Validation Tests
console.log('\n--- Template Validation Tests ---');

test('validates correct template', () => {
  const template = 'Hello {{NAME}}! {{#ITEMS}}{{.}}{{/ITEMS}}';
  const validation = validateTemplate(template);
  assertEqual(validation.valid, true);
  assertEqual(validation.errors.length, 0);
});

test('detects unclosed sections', () => {
  const template = '{{#SECTION}}Content';
  const validation = validateTemplate(template);
  assertEqual(validation.valid, false);
  assertEqual(validation.errors.length > 0, true);
  assertIncludes(validation.errors[0], 'Mismatched');
});

test('detects mismatched section names', () => {
  const template = '{{#OPEN}}Content{{/CLOSE}}';
  const validation = validateTemplate(template);
  assertEqual(validation.valid, false);
  assertIncludes(validation.errors[0], 'Mismatched section names');
});

test('warns about templates with no variables', () => {
  const template = 'Just plain text';
  const validation = validateTemplate(template);
  assertEqual(validation.valid, true);
  assertEqual(validation.warnings.length > 0, true);
});

test('counts variables and sections correctly', () => {
  const template = '{{VAR1}} {{VAR2}} {{#SECTION}}{{VAR3}}{{/SECTION}}';
  const validation = validateTemplate(template);
  assertEqual(validation.variableCount, 3);
  assertEqual(validation.sectionCount, 1);
});

// Variable Extraction Tests
console.log('\n--- Variable Extraction Tests ---');

test('extracts variables from template', () => {
  const template = 'Hello {{NAME}}, you have {{COUNT}} messages and {{COUNT}} alerts.';
  const variables = extractVariables(template);
  assertArrayEqual(variables, ['NAME', 'COUNT']);
});

test('extracts no variables from plain text', () => {
  const template = 'Just plain text';
  const variables = extractVariables(template);
  assertEqual(variables.length, 0);
});

// Section Extraction Tests
console.log('\n--- Section Extraction Tests ---');

test('extracts sections from template', () => {
  const template = '{{#SECTION1}}...{{/SECTION1}} {{#SECTION2}}...{{/SECTION2}}';
  const sections = extractSections(template);
  assertArrayEqual(sections, ['SECTION1', 'SECTION2']);
});

test('extracts duplicate sections only once', () => {
  const template = '{{#ITEMS}}...{{/ITEMS}} {{#ITEMS}}...{{/ITEMS}}';
  const sections = extractSections(template);
  assertArrayEqual(sections, ['ITEMS']);
});

test('extracts no sections from variable-only template', () => {
  const template = '{{VAR1}} {{VAR2}}';
  const sections = extractSections(template);
  assertEqual(sections.length, 0);
});

// Integration Tests
console.log('\n--- Integration Tests ---');

test('renders realistic iOS template snippet', () => {
  const template = `# iOS Implementation

{{REQUEST}}

<requirements>
{{#ADDITIONAL_REQUIREMENTS}}
- {{.}}
{{/ADDITIONAL_REQUIREMENTS}}
</requirements>

<constraints>
{{#CONSTRAINTS}}
- {{.}}
{{/CONSTRAINTS}}
</constraints>

Platform: {{PLATFORM}}
Complexity: {{COMPLEXITY}}`;

  const options = {
    request: 'Build a weather app',
    classification: {
      platforms: ['ios'],
      complexity: 6
    },
    clarifications: [
      { question: 'Requirement?', answer: 'iOS 17+' },
      { question: 'Constraint?', answer: 'Minimalistic design' }
    ]
  };

  const result = renderPrompt(template, options);

  assertIncludes(result, 'Build a weather app');
  assertIncludes(result, '- iOS 17+');
  assertIncludes(result, '- Minimalistic design');
  assertIncludes(result, 'Platform: ios');
  assertIncludes(result, 'Complexity: 6');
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
