# Workflow Structure & File Flow - Capy CLI

Complete guide to how the Capy CLI prompt optimization system works internally, showing which files are involved at each phase of the workflow.

## Table of Contents

- [Overview](#overview)
- [Entry Points](#entry-points)
- [Workflow Phases](#workflow-phases)
- [File-by-File Breakdown](#file-by-file-breakdown)
- [State Files](#state-files)
- [Flow Diagrams](#flow-diagrams)

---

## Overview

Capy CLI is a multi-agent prompt optimization system that runs as a Claude Code skill. It uses a **flat-hierarchy multi-agent pattern** where Lead Capy orchestrates all other agents directly (no nested spawning).

### Architecture Pattern

```
User Request → Classification → Clarification → Planning → Buffing → Execution → Results
     ↓              ↓                ↓             ↓           ↓          ↓           ↓
  /capy-*      classifier      oracle-capy   architect-capy buffer-capy champion-capy
```

### Key Constraint

**Flat Hierarchy Only**: Lead Capy spawns ALL agents directly using the Task tool. Champion Capys cannot spawn other agents.

---

## Entry Points

### 1. Claude Code Slash Commands

**Files:** `commands/capy/*.md`

Capy provides 10 slash commands that users invoke in Claude Code:

| Command | File | Purpose |
|---------|------|---------|
| `/capy-quest` | `commands/capy/quest.md` | Full multi-agent workflow (clarify → plan → buff → execute) |
| `/capy-reforge` | `commands/capy/reforge.md` | Prompt enhancement only (no execution) |
| `/capy-dash` | `commands/capy/dash.md` | Fast execution (auto-approve) |
| `/capy-identify` | `commands/capy/identify.md` | Analysis only |
| `/capy-buff` | `commands/capy/buff.md` | Tool assignment analysis |
| `/capy-status` | `commands/capy/status.md` | Show workflow progress |
| `/capy-resume` | `commands/capy/resume.md` | Resume interrupted workflow |
| `/capy-flee` | `commands/capy/flee.md` | Cancel workflow |
| `/capy-config` | `commands/capy/config.md` | View/modify settings |
| `/capy-loot` | `commands/capy/loot.md` | Token analytics |

**How Commands Work:**

When a user types `/capy-quest Build a weather app`, Claude Code:
1. Loads `commands/capy/quest.md` as the prompt
2. Passes user's message as context
3. Executes the agent workflow defined in the command file

**Command Differences:**
- **`/capy-quest`**: Full workflow with clarification, planning, buffing, and execution
- **`/capy-reforge`**: Prompt enhancement only (generates optimized prompt, no code execution)
- **`/capy-dash`**: Fast quest mode with auto-approval of all decisions

---

## Workflow Phases

### Phase 0: Command Invocation

**Primary File:** `commands/capy/quest.md`

**User Action:**
```bash
/capy-quest Build a minimalistic weather app for iOS
```

**What Happens:**
1. Claude Code loads `quest.md` as system prompt
2. User's request becomes context
3. Lead Capy agent instructions are activated
4. Workflow orchestration begins

**Command File Structure:**
```markdown
# /capy-quest Command

You are Lead Capy, the orchestrator...

## Your Workflow

1. Classify the request
2. Spawn Oracle Capy for clarification
3. Spawn Architect Capy for planning
4. Spawn Champion Capys for execution
5. Track progress and report results

## Critical Rules
- Flat hierarchy only
- Use Task tool to spawn agents
- Write all state to .capy/ directory
...
```

---

### Phase 1: Classification

**Primary File:** `lib/classifier.js`

**Purpose:** Analyze the user's request to determine:
- Platform (iOS, web, multi-platform)
- Task type (feature, refactor, debug, architecture)
- Complexity score (0-20 scale)
- Format tier (simple, medium, complex)
- Resource estimates (steps, files)

**Function:** `classify(userRequest)`

**Flow:**
```
User Request
  ↓
lib/classifier.js:classify()
  ↓
Keyword analysis + pattern matching
  ↓
Calculate complexity score
  ↓
Select format tier (simple/medium/complex)
  ↓
Return ClassificationResult
```

**Classification Logic:**

```javascript
// lib/classifier.js
export function classify(userRequest) {
  const platforms = detectPlatforms(userRequest);
  const taskType = detectTaskType(userRequest);
  const scopeScore = calculateScopeScore(userRequest);
  const complexity = calculateComplexity(scopeScore, platforms, taskType);
  const formatTier = selectFormatTier(complexity);

  return {
    platforms,           // ['ios'] | ['web'] | ['ios', 'web']
    taskType,            // 'feature' | 'refactor' | 'debug' | 'architecture'
    complexity,          // 0-20 scale
    formatTier,          // 'simple' | 'medium' | 'complex'
    multiPlatform,       // boolean
    estimatedSteps,      // number
    estimatedFiles       // number
  };
}
```

**Complexity Scoring:**
- 0-3: Simple (single file, straightforward)
- 4-8: Medium (multiple files, moderate logic)
- 9+: Complex (architecture changes, multi-platform)

**Output Example:**
```javascript
{
  platforms: ['ios'],
  taskType: 'feature',
  complexity: 6,
  formatTier: 'medium',
  multiPlatform: false,
  estimatedSteps: 3,
  estimatedFiles: 3
}
```

**State Files Created:**
- `.capy/STATE.md` - Session initialized with classification

**Invoked by:** Lead Capy in `commands/capy/reforge.md`

---

### Phase 2: Clarification

**Primary File:** `agents/oracle-capy.md`

**Purpose:** Ask intelligent questions to clarify ambiguous requirements and generate an optimized prompt

**Agent Role:** Oracle Capy (Sonnet)

**Spawned by:** Lead Capy using Task tool

**Flow:**
```
Lead Capy spawns Oracle Capy
  ↓
agents/oracle-capy.md instructions loaded
  ↓
Oracle Capy analyzes classification
  ↓
Generate 2-5 questions based on complexity
  ↓
Present questions to user
  ↓
Collect answers
  ↓
Generate optimized prompt using template
  ↓
Write to .capy/CLARIFICATIONS.md
  ↓
Write to .capy/PROMPT.md
  ↓
Return to Lead Capy
```

**Question Generation Logic:**

```markdown
# From agents/oracle-capy.md

Based on complexity score:
- 0-3: Skip clarification (obvious requirements)
- 4-6: Ask 2-3 questions
- 7-9: Ask 3-4 questions
- 10+: Ask 4-5 questions

Focus areas:
- Technical constraints (versions, frameworks)
- Architecture decisions (patterns, structure)
- User experience requirements
- Testing strategy
```

**Template Selection:**

Oracle Capy selects the template based on format tier:

```javascript
// lib/format-selector.js
export function getTemplatePath(classification) {
  const { platforms, formatTier } = classification;
  const platform = platforms[0] || 'web';

  return `templates/${platform}/${formatTier}.md`;
}
```

**Template Rendering:**

```javascript
// lib/template-renderer.js
export function renderPrompt(templateContent, data) {
  // Replace {{variable}} placeholders
  // Conditionals: {{#if complexity > 5}}...{{/if}}
  // Loops: {{#each clarifications}}...{{/each}}
  return renderedPrompt;
}
```

**State Files Created:**
- `.capy/CLARIFICATIONS.md` - Q&A log
- `.capy/PROMPT.md` - Optimized prompt with template
- `.capy/STATE.md` - Updated with clarification phase complete

**Example Output:**

```markdown
# .capy/CLARIFICATIONS.md

## Questions & Answers

**Q1:** Which iOS version should be the minimum target?
**A1:** iOS 17.0+

**Q2:** What weather API should be used?
**A2:** OpenWeatherMap API

**Q3:** Should the app support location search or just current location?
**A3:** Current location only for MVP
```

```markdown
# .capy/PROMPT.md

Build a minimalistic weather app for iOS 17+ using SwiftUI.

<requirements>
- Target iOS 17.0+ minimum
- Use OpenWeatherMap API for weather data
- Show current weather and 5-day forecast
- Support current location only (no search)
</requirements>

<constraints>
- Minimalistic UI design
- Handle API errors gracefully
- Cache data for offline viewing
</constraints>

Implementation approach:
1. Set up OpenWeatherMap API integration
2. Create weather data models
3. Build current weather view component
4. Build 5-day forecast view component
5. Add location services

<testing>
- Unit tests for API service
- Unit tests for data models
- UI tests for main flows
- Test error handling
</testing>
```

---

### Phase 3: Planning

**Primary File:** `agents/architect-capy.md`

**Purpose:** Break down the optimized prompt into atomic, executable tasks with clear dependencies

**Agent Role:** Architect Capy (Sonnet)

**Spawned by:** Lead Capy using Task tool

**Flow:**
```
Lead Capy spawns Architect Capy
  ↓
agents/architect-capy.md instructions loaded
  ↓
Read .capy/PROMPT.md (optimized prompt)
  ↓
Read .capy/STATE.md (classification data)
  ↓
Analyze scope and complexity
  ↓
Create phased implementation plan
  ↓
Break down into atomic tasks
  ↓
Define dependencies between tasks
  ↓
Generate meta-prompt for each task
  ↓
Write .capy/PLAN.md
  ↓
Write .capy/TASKS.md
  ↓
Return to Lead Capy
```

**Task Breakdown Rules:**

```markdown
# From agents/architect-capy.md

## Task Atomicity

Each task must be:
1. **Independent**: Can run in parallel unless explicit dependency
2. **Atomic**: Single commit, single purpose
3. **Testable**: Clear success criteria
4. **Executable**: Champion Capy can complete without clarification

## Dependency Management

Tasks can depend on:
- Previous phase completion
- Specific file creation
- Setup/configuration tasks

Use dependency arrays:
task_002.dependencies = ['task_001']
```

**Meta-Prompt Generation:**

Each task gets a meta-prompt in the format tier selected by classification:

```markdown
# Simple tier (complexity 0-3)
task_001.metaPrompt = "Create WeatherService.swift with OpenWeatherMap API integration. Handle JSON parsing and error cases."

# Medium tier (complexity 4-8)
task_002.metaPrompt = `
Build the current weather view component.

<requirements>
- Display temperature, conditions, humidity
- Use SF Symbols for weather icons
- Handle loading and error states
</requirements>

<implementation>
1. Create CurrentWeatherView.swift
2. Add WeatherViewModel for state
3. Connect to WeatherService
</implementation>
`

# Complex tier (complexity 9+)
task_003.metaPrompt = `
<task>
  <objective>Implement 5-day forecast component</objective>
  <requirements>
    <requirement>Daily high/low temperatures</requirement>
    <requirement>Weather conditions per day</requirement>
  </requirements>
  <dependencies>
    <file>WeatherService.swift</file>
    <file>WeatherModels.swift</file>
  </dependencies>
</task>
`
```

**State Files Created:**
- `.capy/PLAN.md` - High-level implementation plan
- `.capy/TASKS.md` - Detailed task breakdown with meta-prompts
- `.capy/STATE.md` - Updated with planning phase complete

**Example PLAN.md:**

```markdown
# Implementation Plan

## Overview
Build a weather app with current conditions and 5-day forecast using OpenWeatherMap API.

## Phases

### Phase 1: Foundation (Tasks 1-2)
- task_001: API integration and data models
- task_002: Project structure and dependencies

### Phase 2: Features (Tasks 3-5)
- task_003: Current weather view
- task_004: 5-day forecast view
- task_005: Location services integration

### Phase 3: Polish (Tasks 6-7)
- task_006: Error handling and offline mode
- task_007: UI refinements and testing

## Success Criteria
- [ ] App displays current weather
- [ ] 5-day forecast shows correctly
- [ ] Handles API errors gracefully
- [ ] All tests passing
```

**Example TASKS.md:**

```markdown
# Task Breakdown

## task_001: API Integration

**Meta-Prompt:**
```
Create WeatherService.swift with OpenWeatherMap API integration.

<requirements>
- Async/await for API calls
- JSON decoding with Codable
- Error handling for network issues
</requirements>

<implementation>
1. Create WeatherService.swift
2. Add API endpoint methods
3. Implement data models
4. Add error types
</implementation>

<testing>
- Unit tests for API parsing
- Mock API responses
</testing>
```

**Dependencies:** None
**Estimated Complexity:** 3
**Format Tier:** medium

---

## task_002: Current Weather View

**Meta-Prompt:**
[... similar structure ...]

**Dependencies:** ['task_001']
**Estimated Complexity:** 2
**Format Tier:** simple
```

---

### Phase 4: Tool Buffing

**Primary File:** `agents/buffer-capy.md`

**Purpose:** Discover available MCP servers and assign optimal tools to each task for maximum performance

**Agent Role:** Buffer Capy (Sonnet)

**Spawned by:** Lead Capy using Task tool

**Flow:**
```
Lead Capy spawns Buffer Capy
  ↓
agents/buffer-capy.md instructions loaded
  ↓
Buffer Capy discovers MCP servers
  ↓
Read .capy/TASKS.md (task breakdown)
  ↓
Read .capy/STATE.md (format tier)
  ↓
For each task, analyze tool requirements:
  - Design work → Figma MCP
  - API integration → Slack/GitHub MCP
  - Database operations → Postgres MCP
  - Standard development → Built-in tools only
  ↓
Generate buffing instructions per task
  ↓
Write .capy/BUFFS.md
  ↓
Return to Lead Capy
```

**Tool Discovery Logic:**

```markdown
# From agents/buffer-capy.md

## Discovery Process

1. **Scan Configuration Files:**
   - ~/.claude/config.json
   - ~/.config/claude/config.json
   - ./claude_code_config.json
   - ./.claude/config.json

2. **Extract MCP Servers:**
   - Server name (e.g., "figma", "github")
   - Command and args
   - Environment variables
   - Enabled/disabled status

3. **Categorize Tools:**
   - DESIGN: Figma, Sketch, Adobe
   - API: Slack, GitHub, GitLab, Jira
   - DATABASE: Postgres, MySQL, MongoDB
   - FILE: Filesystem, Git, Docker
   - TESTING: Playwright, Selenium
   - AI: OpenAI, Anthropic
   - WEB: Fetch, HTTP, Browser
   - PRODUCTIVITY: Notion, Calendar
```

**Task Analysis:**

Buffer Capy analyzes each task to determine required tools:

```javascript
// lib/task-analyzer.js
export function analyzeTask(task, availableTools) {
  const taskText = `${task.title} ${task.description}`.toLowerCase();

  // Check for design keywords
  const needsDesignTools = /\b(design|figma|sketch|ui|mockup)\b/i.test(taskText);

  // Check for API keywords
  const needsAPITools = /\b(api|integrate|slack|github|webhook)\b/i.test(taskText);

  // Check for database keywords
  const needsDatabaseTools = /\b(database|db|query|schema)\b/i.test(taskText);

  // Generate recommendations
  const recommendations = recommendToolsForTask(taskText, availableTools);

  return {
    taskId: task.id,
    recommendedTools: recommendations,
    requiresExternalTools: recommendations.length > 0,
    standardToolsOnly: recommendations.length === 0
  };
}
```

**Buff Generation:**

For each task, Buffer Capy generates format-appropriate buffing instructions:

```markdown
# Format-aware buff generation

## Simple Format (Natural Language)
**task_001: Design Login Screen**
**Required Tools:**
- **figma** (figma-mcp): Task mentions "Figma" and involves design work
- Use Figma MCP server to import design specs and export assets

## Medium Format (Hybrid Light)
### task_001: Design Login Screen
<tools>
  <required>
    <tool name="figma" server="figma-mcp">
      <reason>Task involves importing Figma designs</reason>
      <relevance>10</relevance>
    </tool>
  </required>
</tools>

## Complex Format (Hybrid Structured)
<task_buffs id="task_001">
  <tool_requirements>
    <external_tools>
      <tool>
        <name>figma</name>
        <server>figma-mcp</server>
        <relevance_score>10</relevance_score>
      </tool>
    </external_tools>
  </tool_requirements>
</task_buffs>
```

**State Files Created:**
- `.capy/BUFFS.md` - Complete tool assignments for all tasks
- `.capy/STATE.md` - Updated with buffing phase complete

**Example BUFFS.md:**

```markdown
# Tool Assignments (Buffs)

**Generated:** 2026-01-25T12:53:00Z

## Available Tools Summary
- **Total MCP Servers:** 3
- **Enabled Servers:** 3
- **Total Tools:** 8
- **Categories:** DESIGN, API, DATABASE

---

## Task Tool Assignments

### task_001: Design Login Screen
**Tool Requirements:**
- **figma** (figma-mcp)
  - Relevance: 10
  - Reasons: Task mentions "Figma"; Design work detected

**Buffed Instructions:**
Use the Figma MCP server to access design files and export assets for implementation.

---

### task_002: Implement Authentication Logic
**Tool Requirements:** Standard tools only
**Reasoning:** This task can be completed with built-in file operations and shell commands.

---

### task_003: Connect to Slack API
**Tool Requirements:**
- **slack** (slack-mcp)
  - Relevance: 10
  - Reasons: Task mentions "Slack"; API integration detected
```

**Performance Benefits:**

```markdown
# Optimization Results

WITHOUT Buffer Capy:
- All Champions loaded with all tools
- Heavy token overhead (40-60% waste)
- Slow tool loading
- Unclear requirements

WITH Buffer Capy:
- Champions get only needed tools
- Minimal token overhead
- Fast, targeted loading
- Explicit requirements

Token Savings: 40-60%
Speed Improvement: ~2x faster
```

---

### Phase 5: Parallel Execution

**Primary File:** `agents/champion-capy.md`

**Purpose:** Execute tasks in parallel using multiple Champion Capy agents with optimized tool assignments

**Agent Role:** Champion Capy (Haiku)

**Spawned by:** Lead Capy using Task tool (multiple in parallel)

**Flow:**
```
Lead Capy reads .capy/TASKS.md
  ↓
Lead Capy reads .capy/BUFFS.md (NEW - tool assignments)
  ↓
Identify tasks with no dependencies (ready to execute)
  ↓
Spawn N Champion Capys in parallel (single message, multiple Task calls)
  ↓
For each Champion Capy:
  agents/champion-capy.md instructions loaded
  ↓
  Read assigned task meta-prompt
  ↓
  Read buff instructions (tool assignments)
  ↓
  Execute implementation with assigned tools
    - Read relevant files
    - Create/modify files
    - Run tests
    - Fix issues
  ↓
  Create atomic git commit
  ↓
  Write RESULTS_task_XXX.md
  ↓
  Return to Lead Capy
  ↓
Lead Capy updates STATE.md
  ↓
Check for newly unblocked tasks
  ↓
Spawn more Champion Capys if tasks available
  ↓
Repeat until all tasks complete
```

**Parallel Execution Logic:**

```markdown
# From agents/lead-capy.md

## Spawning Champions

1. Read TASKS.md to get all tasks
2. Read BUFFS.md to get tool assignments (NEW)
3. Filter for ready tasks (no pending dependencies)
4. Determine optimal spawn count:
   - Min: 1
   - Max: config.workflow.parallel_champions (default: 5)
   - Actual: min(ready_tasks.length, max_parallel)
5. Create spawn configs for each Champion (including buff instructions)
6. **CRITICAL:** Use single message with multiple Task tool calls

Example spawning 3 Champions with buffs:
- Champion-1: task_001 + Figma tools
- Champion-2: task_002 + standard tools only
- Champion-3: task_003 + Slack tools

All spawned in ONE message with THREE Task calls, each with appropriate tool assignments.
```

**Champion Capy Workflow:**

```markdown
# From agents/champion-capy.md

## Your Mission

You are Champion-1, assigned to task_001.

1. **Read Task Meta-Prompt**
   - Use Read tool: `.capy/TASKS.md`
   - Find your task section
   - Parse requirements and implementation steps

2. **Execute Implementation**
   - Use Read tool to understand existing code
   - Use Write tool to create new files
   - Use Edit tool to modify existing files
   - Follow the meta-prompt exactly

3. **Test & Fix**
   - Run tests using Bash tool
   - Fix any failures
   - Ensure all success criteria met

4. **Commit Atomically**
   - Stage only files related to this task
   - Commit with format: `capy(type): description`
   - Include task ID in commit body

5. **Report Results**
   - Write `.capy/RESULTS_task_001.md`
   - Include files modified, tests passed, commit hash
   - Note any issues or warnings
```

**Git Commit Format:**

```bash
# lib/git-manager.js
export function buildCommitMessage(options) {
  const { type, title, taskId, championId, description } = options;

  let message = `capy(${type}): ${title}`;

  if (taskId || championId || description) {
    message += '\n\n';
    if (taskId) message += `Task: ${taskId}\n`;
    if (championId) message += `Champion: ${championId}\n`;
    if (description) message += `\n${description}`;
  }

  return message;
}
```

**Example Commit:**
```
capy(feature): implement weather API service

Task: task_001
Champion: Champion-1

Created WeatherService with async API calls and error handling.
Includes unit tests for JSON parsing.
```

**State Files Created/Updated:**
- `.capy/RESULTS_task_001.md` - Task execution report
- `.capy/RESULTS_task_002.md` - Task execution report
- `.capy/STATE.md` - Updated with task completion status

**Example RESULTS File:**

```markdown
# Task 001 Results

**Champion:** Champion-1
**Status:** Completed
**Duration:** 3m 42s
**Commit:** abc1234

## Files Modified
- WeatherService.swift (created)
- WeatherModels.swift (created)
- WeatherServiceTests.swift (created)

## Tests Passed
✅ testFetchCurrentWeather
✅ testFetchForecast
✅ testErrorHandling
✅ testJSONParsing

## Summary
Successfully implemented OpenWeatherMap API integration with async/await.
All error cases handled gracefully.
100% test coverage on service layer.
```

---

### Phase 6: Completion

**Primary File:** `commands/capy/quest.md` (Lead Capy)

**Purpose:** Aggregate results, update final state, report to user

**Flow:**
```
All tasks completed
  ↓
Lead Capy reads all RESULTS_*.md files
  ↓
Aggregate metrics:
  - Total tasks completed
  - Total files modified
  - Total commits created
  - Total duration
  - Token usage
  ↓
Update STATE.md (status: completed)
  ↓
Generate summary report
  ↓
Display to user
```

**Final STATE.md:**

```markdown
# Workflow State

**Status:** completed
**Session ID:** capy_20260124_143022
**Started:** 2026-01-24T14:30:22Z
**Completed:** 2026-01-24T14:45:18Z
**Duration:** 14m 56s

## Classification
- Request: "Build a minimalistic weather app for iOS"
- Platforms: ios
- Task Type: feature
- Complexity: 6/20 (Medium)
- Format Tier: medium

## Progress
- Total Tasks: 7
- Completed: 7
- Failed: 0

## Results
- Files Modified: 12
- Git Commits: 7
- Tests Passed: 23
- Token Usage: 12,450 tokens

## Agent Status
- Lead Capy: completed
- Oracle Capy: completed (2 questions)
- Architect Capy: completed (7 tasks created)
- Champion-1: completed (task_001, task_003)
- Champion-2: completed (task_002, task_004)
- Champion-3: completed (task_005, task_006)
- Champion-4: completed (task_007)

## Commits
- abc1234: capy(feature): implement weather API service
- def5678: capy(feature): create current weather view
- ghi9012: capy(setup): initialize project structure
- jkl3456: capy(feature): add 5-day forecast view
- mno7890: capy(feature): integrate location services
- pqr1234: capy(fix): handle API error cases
- stu5678: capy(style): polish UI and add tests
```

---

## File-by-File Breakdown

### Commands (Entry Points)

| File | Purpose | Spawns |
|------|---------|--------|
| `commands/capy/quest.md` | Full workflow orchestration | Lead Capy logic embedded |
| `commands/capy/reforge.md` | Prompt enhancement only | Oracle Capy only |
| `commands/capy/dash.md` | Fast mode (auto-approve) | Same as quest |
| `commands/capy/identify.md` | Classification only | None |
| `commands/capy/buff.md` | Tool assignment analysis | None (standalone) |
| `commands/capy/status.md` | Display progress | None (reads state) |
| `commands/capy/resume.md` | Resume workflow | Lead Capy logic |
| `commands/capy/flee.md` | Cancel and cleanup | None |
| `commands/capy/config.md` | Settings management | None |
| `commands/capy/loot.md` | Token analytics | None |

### Agents (Spawnable Workers)

| File | Agent | Model | Spawned By | Purpose |
|------|-------|-------|------------|---------|
| `agents/lead-capy.md` | Lead Capy | Opus | N/A (embedded in commands) | Orchestration |
| `agents/oracle-capy.md` | Oracle Capy | Sonnet | Lead Capy | Clarification |
| `agents/architect-capy.md` | Architect Capy | Sonnet | Lead Capy | Planning |
| `agents/buffer-capy.md` | Buffer Capy | Sonnet | Lead Capy | Tool assignment |
| `agents/champion-capy.md` | Champion Capy | Haiku | Lead Capy | Execution (parallel) |

### Core Libraries

| File | Purpose | Used By |
|------|---------|---------|
| `lib/classifier.js` | Request classification | Lead Capy, /capy-identify |
| `lib/format-selector.js` | Template selection | Oracle Capy, Architect Capy |
| `lib/template-renderer.js` | Template rendering | Oracle Capy |
| `lib/tool-discovery.js` | MCP server discovery | Buffer Capy, /capy-buff |
| `lib/task-analyzer.js` | Task tool requirement analysis | Buffer Capy |
| `lib/state-manager.js` | .capy/ file I/O | All agents |
| `lib/git-manager.js` | Git commit formatting | Champion Capys |
| `lib/config-manager.js` | Settings management | All agents |
| `lib/token-tracker.js` | Token analytics | All agents, /capy-loot |

### Templates

| File | Tier | Complexity | Token Savings |
|------|------|------------|---------------|
| `templates/ios/simple.md` | Simple | 0-3 | 35% |
| `templates/ios/medium.md` | Medium | 4-8 | 28% |
| `templates/ios/complex.xml` | Complex | 9+ | 30% |
| `templates/web/simple.md` | Simple | 0-3 | 35% |
| `templates/web/medium.md` | Medium | 4-8 | 28% |
| `templates/web/complex.xml` | Complex | 9+ | 30% |

### State Files (Runtime)

| File | Phase | Content |
|------|-------|---------|
| `.capy/STATE.md` | All | Session status, metrics |
| `.capy/CLARIFICATIONS.md` | Phase 2 | Q&A log |
| `.capy/PROMPT.md` | Phase 2 | Optimized prompt |
| `.capy/PLAN.md` | Phase 3 | Implementation plan |
| `.capy/TASKS.md` | Phase 3 | Task breakdown |
| `.capy/BUFFS.md` | Phase 4 | Tool assignments for Champions |
| `.capy/RESULTS_task_*.md` | Phase 5 | Task execution reports |
| `.capy/DECISIONS.md` | All | AI decision log |

---

## Flow Diagrams

### Complete Workflow Flow

```
┌─────────────────┐
│  User Request   │
│ /capy-quest     │
│  Build todo app │
└────────┬────────┘
         ↓
┌────────────────────────────────────────────┐
│   commands/capy/quest.md                   │
│   (Lead Capy instructions loaded)          │
└────────┬───────────────────────────────────┘
         ↓
╔════════════════════════════════════════════╗
║  PHASE 1: Classification                   ║
║  lib/classifier.js:classify()              ║
║  → Platform, Complexity, Format Tier       ║
╚════════┬═══════════════════════════════════╝
         ↓
         Initialize .capy/STATE.md
         ↓
╔════════════════════════════════════════════╗
║  PHASE 2: Clarification                    ║
║  Lead Capy spawns Oracle Capy              ║
║  (Task tool: agents/oracle-capy.md)        ║
║                                            ║
║  Oracle Capy:                              ║
║  1. Generate 2-5 questions                 ║
║  2. Collect user answers                   ║
║  3. Select template (format tier)          ║
║  4. Render optimized prompt                ║
║  5. Write .capy/CLARIFICATIONS.md          ║
║  6. Write .capy/PROMPT.md                  ║
╚════════┬═══════════════════════════════════╝
         ↓
╔════════════════════════════════════════════╗
║  PHASE 3: Planning                         ║
║  Lead Capy spawns Architect Capy           ║
║  (Task tool: agents/architect-capy.md)     ║
║                                            ║
║  Architect Capy:                           ║
║  1. Read .capy/PROMPT.md                   ║
║  2. Analyze scope and complexity           ║
║  3. Create phased plan                     ║
║  4. Break down into atomic tasks           ║
║  5. Generate meta-prompts                  ║
║  6. Write .capy/PLAN.md                    ║
║  7. Write .capy/TASKS.md                   ║
╚════════┬═══════════════════════════════════╝
         ↓
╔════════════════════════════════════════════╗
║  PHASE 4: Tool Buffing                     ║
║  Lead Capy spawns Buffer Capy              ║
║  (Task tool: agents/buffer-capy.md)        ║
║                                            ║
║  Buffer Capy:                              ║
║  1. Discover available MCP servers         ║
║  2. Read .capy/TASKS.md                    ║
║  3. Analyze each task for tool needs       ║
║  4. Match tasks to tools                   ║
║  5. Generate buffing instructions          ║
║  6. Write .capy/BUFFS.md                   ║
║                                            ║
║  Tool Optimization:                        ║
║  - Design tasks → Figma MCP                ║
║  - API tasks → Slack/GitHub MCP            ║
║  - DB tasks → Postgres MCP                 ║
║  - Logic tasks → Standard tools only       ║
║                                            ║
║  Result: 40-60% token savings              ║
╚════════┬═══════════════════════════════════╝
         ↓
╔════════════════════════════════════════════╗
║  PHASE 5: Parallel Execution               ║
║  Lead Capy spawns Champion Capys           ║
║  (Single message, multiple Task calls)     ║
║                                            ║
║  ┌──────────────┐  ┌──────────────┐       ║
║  │ Champion-1   │  │ Champion-2   │       ║
║  │ task_001     │  │ task_002     │       ║
║  │ + Figma buff │  │ + Std tools  │       ║
║  │              │  │              │       ║
║  │ 1. Read task │  │ 1. Read task │       ║
║  │ 2. Read buff │  │ 2. Read buff │       ║
║  │ 3. Implement │  │ 3. Implement │       ║
║  │ 4. Test      │  │ 4. Test      │       ║
║  │ 5. Commit    │  │ 5. Commit    │       ║
║  │ 6. Report    │  │ 6. Report    │       ║
║  └──────┬───────┘  └──────┬───────┘       ║
║         ↓                  ↓               ║
║  RESULTS_task_001.md                       ║
║  RESULTS_task_002.md                       ║
║                                            ║
║  Lead Capy checks for unblocked tasks      ║
║  Spawns more Champions if needed           ║
║  Repeats until all tasks complete          ║
╚════════┬═══════════════════════════════════╝
         ↓
╔════════════════════════════════════════════╗
║  PHASE 6: Completion                       ║
║  Lead Capy:                                ║
║  1. Read all RESULTS_*.md                  ║
║  2. Aggregate metrics                      ║
║  3. Update STATE.md (completed)            ║
║  4. Generate summary report                ║
║  5. Display to user                        ║
╚════════════════════════════════════════════╝
```

### Agent Spawning Flow (Flat Hierarchy)

```
┌────────────────────────────────────────┐
│  Lead Capy                             │
│  (Embedded in command file)            │
└────────┬───────────────────────────────┘
         │
         ├─────────────────────────────────┐
         │                                 │
         ↓                                 ↓
┌─────────────────┐   ┌─────────────────┐ │
│  Oracle Capy    │   │ Architect Capy  │ │
│  (Task tool)    │   │ (Task tool)     │ │
└─────────────────┘   └────────┬────────┘ │
                               │          │
                               ↓          │
                      ┌─────────────────┐ │
                      │  Buffer Capy    │ │
                      │  (Task tool)    │ │
                      └────────┬────────┘ │
         │                     │          │
         │ (Sequential, waits for each to complete)
         │                     │          │
         └─────────────────────┴──────────┘
                               ↓
         ┌──────────────────────────────┐
         │  Champion Capys (Parallel)   │
         │  (Single message, N Tasks)   │
         ├──────────────────────────────┤
         │  Champion-1  Champion-2  ... │
         │  task_001    task_002        │
         │  + Figma     + Std tools     │
         └──────────────────────────────┘

CRITICAL: No nested spawning!
Champion Capys CANNOT spawn other agents.
Buffer Capy assigns tools, doesn't spawn Champions.
```

### State File Timeline

```
Time  Agent            Action                    State File
─────────────────────────────────────────────────────────────
00:00 User             /capy-quest request
00:01 Lead Capy        Initialize session        STATE.md (created)
00:02 Lead Capy        Classify request          STATE.md (classification)
00:03 Oracle Capy      Ask questions
00:05 Oracle Capy      Generate prompt           CLARIFICATIONS.md
                                                 PROMPT.md
00:07 Architect Capy   Create plan               PLAN.md
                                                 TASKS.md
00:09 Buffer Capy      Discover MCP tools
00:10 Buffer Capy      Analyze tasks             BUFFS.md
00:12 Champion-1       Execute task_001 (Figma)
00:14 Champion-1       Commit changes            git commit abc123
00:15 Champion-1       Write results             RESULTS_task_001.md
00:13 Champion-2       Execute task_002 (std)
00:16 Champion-2       Commit changes            git commit def456
00:17 Champion-2       Write results             RESULTS_task_002.md
00:18 Lead Capy        Update state              STATE.md (tasks complete)
00:19 Lead Capy        Final summary             STATE.md (completed)
```

---

## State Management Deep Dive

### lib/state-manager.js

All agents use this library to read/write state files.

**Key Functions:**

```javascript
// Initialize new session
export async function initializeSession(projectRoot, classification) {
  const sessionId = `capy_${Date.now()}`;
  const capyDir = path.join(projectRoot, '.capy');

  await fs.mkdir(capyDir, { recursive: true });

  const state = {
    status: 'in_progress',
    sessionId,
    started: new Date().toISOString(),
    classification,
    progress: { total: 0, completed: 0 },
    agents: {}
  };

  await writeState(state);
  return sessionId;
}

// Write clarifications
export async function writeClarifications(qaPairs) {
  const content = `# Clarifications\n\n` +
    qaPairs.map(({ question, answer }) =>
      `**Q:** ${question}\n**A:** ${answer}\n`
    ).join('\n');

  await fs.writeFile('.capy/CLARIFICATIONS.md', content);
}

// Write optimized prompt
export async function writePrompt(prompt, metadata) {
  const content = `# Optimized Prompt\n\n` +
    `Format Tier: ${metadata.formatTier}\n` +
    `Complexity: ${metadata.complexity}/20\n\n` +
    prompt;

  await fs.writeFile('.capy/PROMPT.md', content);
}

// Write implementation plan
export async function writePlan(plan) {
  const content = `# Implementation Plan\n\n` +
    `## Overview\n${plan.overview}\n\n` +
    `## Phases\n` +
    plan.phases.map(p => `### ${p.name}\n${p.description}`).join('\n');

  await fs.writeFile('.capy/PLAN.md', content);
}

// Write task breakdown
export async function writeTasks(tasks) {
  const content = `# Task Breakdown\n\n` +
    tasks.map(task =>
      `## ${task.id}: ${task.title}\n\n` +
      `**Meta-Prompt:**\n\`\`\`\n${task.metaPrompt}\n\`\`\`\n\n` +
      `**Dependencies:** ${task.dependencies.join(', ') || 'None'}\n` +
      `**Complexity:** ${task.complexity}\n`
    ).join('\n');

  await fs.writeFile('.capy/TASKS.md', content);
}

// Write task result
export async function writeResult(taskId, result) {
  const content = `# Task ${taskId} Results\n\n` +
    `**Status:** ${result.status}\n` +
    `**Champion:** ${result.championId}\n` +
    `**Duration:** ${result.duration}\n\n` +
    `## Files Modified\n` +
    result.filesModified.map(f => `- ${f}`).join('\n') +
    `\n\n## Summary\n${result.summary}`;

  await fs.writeFile(`.capy/RESULTS_${taskId}.md`, content);
}
```

---

## Configuration System

### lib/config-manager.js

Manages user and project-level configuration with cascading defaults.

**Configuration Hierarchy:**

```
1. Default config (hardcoded in lib/config-manager.js)
   ↓
2. User config (~/.capy/config.json)
   ↓
3. Project config (.capy/config.json)
```

**Key Settings:**

```javascript
const DEFAULT_CONFIG = {
  agents: {
    lead: { model: 'opus-4.5' },
    oracle: { model: 'sonnet-4.5' },
    architect: { model: 'sonnet-4.5' },
    champions: { model: 'haiku-4.5' }
  },
  workflow: {
    parallel_champions: 5,  // Max concurrent workers
    auto_commit: false,     // Auto-commit after each task
    retry_failed: true      // Retry failed tasks once
  },
  git: {
    commit_prefix: 'capy',
    require_clean_workspace: false
  }
};
```

**Usage:**

```bash
# View config
/capy:config

# Get specific value
/capy:config get workflow.parallel_champions

# Set value (project-level)
/capy:config set workflow.parallel_champions 10

# Set value (user-level)
/capy:config set agents.champions.model sonnet --global
```

---

## Token Tracking System

### lib/token-tracker.js

Tracks token usage across workflows for analytics and optimization.

**Tracking Logic:**

```javascript
// Track single workflow
export async function trackWorkflow(data) {
  const { workflowId, request, classification, prompt, originalPrompt } = data;

  const tokenData = {
    timestamp: Date.now(),
    workflowId,
    request_length: request.length,
    prompt_length: prompt.length,
    original_length: originalPrompt?.length || 0,
    tier: classification.formatTier,
    complexity: classification.complexity,
    platform: classification.platforms[0],
    savings: calculateSavings(prompt, originalPrompt)
  };

  await appendToDatabase(tokenData);
}

// Generate analytics report
export async function generateReport() {
  const allData = await loadDatabase();

  return {
    overall: {
      total_workflows: allData.length,
      avg_savings: calculateAverage(allData, 'savings'),
      total_tokens_saved: calculateSum(allData, 'savings')
    },
    by_tier: {
      simple: aggregateByTier(allData, 'simple'),
      medium: aggregateByTier(allData, 'medium'),
      complex: aggregateByTier(allData, 'complex')
    },
    by_platform: {
      ios: aggregateByPlatform(allData, 'ios'),
      web: aggregateByPlatform(allData, 'web')
    }
  };
}
```

**Usage:**

```bash
/capy:loot
```

**Output:**

```markdown
# Token Usage Analytics

## Overall Statistics
- Total Workflows: 47
- Average Savings: 29.3%
- Total Tokens Saved: 142,850

## By Format Tier
**Simple (35% target):**
- Workflows: 18
- Actual Savings: 36.2%
- Performance: +1.2% vs target

**Medium (28% target):**
- Workflows: 21
- Actual Savings: 27.8%
- Performance: -0.2% vs target

**Complex (30% target):**
- Workflows: 8
- Actual Savings: 31.4%
- Performance: +1.4% vs target

## By Platform
**iOS:** 29 workflows, 30.1% avg savings
**Web:** 18 workflows, 28.2% avg savings
```

---

## Key Takeaways

### Multi-Agent Coordination
1. **Lead Capy** embedded in command files orchestrates everything
2. **Flat hierarchy** - Lead spawns all agents directly (no nesting)
3. **Parallel execution** - Champions run concurrently for speed
4. **State-based communication** - Agents read/write `.capy/*.md` files
5. **Tool optimization** - Buffer Capy assigns tools per task (40-60% savings)

### Classification → Template Selection
1. **Classifier** analyzes request → complexity score
2. **Format tier** selected based on complexity (simple/medium/complex)
3. **Template** chosen from `templates/{platform}/{tier}.md`
4. **Token savings** vary by tier (35%/28%/30%)

### Tool Assignment (Buffer Capy)
1. **Discovery** - Scans for available MCP servers in config files
2. **Analysis** - Determines which tools each task needs
3. **Optimization** - Champions get only necessary tools
4. **Performance** - 40-60% token savings, 2x faster execution

### Task Execution
1. **Atomic tasks** - Each Champion executes one task
2. **Dependencies** - Tasks wait for prerequisites
3. **Tool buffs** - Each Champion receives appropriate tool assignments
4. **Parallel spawning** - Multiple Champions in single message
5. **Git commits** - Each task = one atomic commit

### State Persistence
1. **`.capy/` directory** - All workflow state
2. **STATE.md** - Central status tracking
3. **BUFFS.md** - Tool assignments for Champions
4. **RESULTS_*.md** - Individual task outputs
5. **Git-friendly** - Markdown for easy diffs

---

## Related Documentation

- **[Installation Guide](../README.md#installation)** - Setup and getting started
- **[Commands Reference](commands/)** - All 8 slash commands
- **[Agent Prompts](agents/)** - Agent instruction files
- **[Token Tracking](../README.md#token-tracking)** - Analytics and optimization

---

Built with 🦫 for Claude Code
