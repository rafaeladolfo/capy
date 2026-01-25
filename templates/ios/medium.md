# iOS Implementation - Medium Complexity

{{REQUEST}}

<requirements>
- Platform: iOS {{IOS_VERSION}}+
- Language: Swift
- UI Framework: {{UI_FRAMEWORK}}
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

**Third-Party Dependencies:**
{{#DEPENDENCIES}}
- {{.}}
{{/DEPENDENCIES}}
</technical_details>

## File Structure

```
{{PROJECT_NAME}}/
├── Models/
│   {{#MODEL_FILES}}
│   ├── {{.}}
│   {{/MODEL_FILES}}
├── Views/
│   {{#VIEW_FILES}}
│   ├── {{.}}
│   {{/VIEW_FILES}}
├── ViewModels/
│   {{#VIEWMODEL_FILES}}
│   ├── {{.}}
│   {{/VIEWMODEL_FILES}}
├── Services/
│   {{#SERVICE_FILES}}
│   ├── {{.}}
│   {{/SERVICE_FILES}}
└── Utilities/
    {{#UTILITY_FILES}}
    ├── {{.}}
    {{/UTILITY_FILES}}
```

<testing>
**Unit Tests:**
{{#UNIT_TESTS}}
- {{.}}
{{/UNIT_TESTS}}

**UI Tests:**
{{#UI_TESTS}}
- {{.}}
{{/UI_TESTS}}
</testing>

## Success Criteria

{{#SUCCESS_CRITERIA}}
- {{.}}
{{/SUCCESS_CRITERIA}}

---

**Notes:**
{{ADDITIONAL_NOTES}}
