# Web Implementation - Medium Complexity

{{REQUEST}}

<requirements>
- Framework: {{FRAMEWORK}}
- Browser Support: {{BROWSER_SUPPORT}}
{{#ADDITIONAL_REQUIREMENTS}}
- {{.}}
{{/ADDITIONAL_REQUIREMENTS}}
</requirements>

<constraints>
{{#CONSTRAINTS}}
- {{.}}
{{/CONSTRAINTS}}
</constraints>

## Implementation Approach

{{IMPLEMENTATION_STEPS}}

<technical_details>
**Architecture:**
{{ARCHITECTURE_PATTERN}}

**Key Components:**
{{#COMPONENTS}}
- {{.}}
{{/COMPONENTS}}

**Dependencies:**
{{#DEPENDENCIES}}
- {{.}}
{{/DEPENDENCIES}}
</technical_details>

## File Structure

```
{{PROJECT_NAME}}/
├── src/
│   ├── components/
│   │   {{#COMPONENT_FILES}}
│   │   ├── {{.}}
│   │   {{/COMPONENT_FILES}}
│   ├── hooks/ (or services/)
│   │   {{#HOOK_FILES}}
│   │   ├── {{.}}
│   │   {{/HOOK_FILES}}
│   ├── utils/
│   │   {{#UTILITY_FILES}}
│   │   ├── {{.}}
│   │   {{/UTILITY_FILES}}
│   └── styles/
│       {{#STYLE_FILES}}
│       ├── {{.}}
│       {{/STYLE_FILES}}
└── tests/
    {{#TEST_FILES}}
    ├── {{.}}
    {{/TEST_FILES}}
```

<testing>
**Unit Tests:**
{{#UNIT_TESTS}}
- {{.}}
{{/UNIT_TESTS}}

**Integration Tests:**
{{#INTEGRATION_TESTS}}
- {{.}}
{{/INTEGRATION_TESTS}}
</testing>

## Success Criteria

{{#SUCCESS_CRITERIA}}
- {{.}}
{{/SUCCESS_CRITERIA}}

---

**Notes:**
{{ADDITIONAL_NOTES}}
