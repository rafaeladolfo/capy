⚠️ **EXPERIMENTAL PROJECT - USE AT YOUR OWN RISK**

This tool is highly experimental and can consume significant token usage through its multi-agent architecture. Each workflow spawns multiple AI agents that run in parallel, which can result in substantial API costs. Do not use this tool in production environments or if you don't fully understand the token consumption implications. Monitor your usage carefully and set appropriate rate limits.

---

*Let Capy byte the way for you* 🦫

# 🦫 Capy - Multi-Agent Workflow

*An experimental multi-agent workflow system inspired by [Gastown](https://github.com/steveyegge/gastown)*

A multi-agent workflow that transforms natural language requests into optimized AI prompts using a capybara-themed flat-hierarchy architecture.

## Overview

Capy is a dual-mode system for AI-powered development:

- **🔨 Reforge Mode** (`/capy-reforge`): Transform simple requests into elaborated XML meta-prompts
- **🗡️ Quest Mode** (`/capy-quest`): Full multi-agent workflow that delivers working code

Both modes use an adaptive 3-tier hybrid XML approach that balances clarity with token efficiency (25-30% savings). The Quest workflow orchestrates multiple AI agents (Lead, Oracle, Architect, Buffer, Champions) to go from idea to implementation.

### Core Workflow (`/capy-quest`)

The diagram below shows the complete Quest workflow - from user request to working implementation:

```mermaid
graph TD
    A[User Request<br/>/capy-quest Build a weather app] --> B[Lead Capy - Opus<br/>Orchestrator]

    B --> C[Phase 1: Classification<br/>lib/classifier.js]
    C --> D{Complexity<br/>Analysis}
    D -->|0-3| E1[Simple Tier<br/>35% savings]
    D -->|4-8| E2[Medium Tier<br/>28% savings]
    D -->|9+| E3[Complex Tier<br/>30% savings]

    E1 --> F[Phase 2: Clarification<br/>Oracle Capy - Sonnet]
    E2 --> F
    E3 --> F

    F --> G[Generate Questions<br/>2-5 based on complexity]
    G --> H[User Answers]
    H --> I[Optimized Prompt<br/>.capy/PROMPT.md]

    I --> J[Phase 3: Planning<br/>Architect Capy - Sonnet]
    J --> K[Task Breakdown<br/>.capy/TASKS.md]
    K --> L[Define Dependencies<br/>Create Meta-Prompts]

    L --> M[Phase 4: Buffing<br/>Buffer Capy - Sonnet]
    M --> N[Tool Discovery<br/>Analyze Tasks]
    N --> O[Tool Assignments<br/>.capy/BUFFS.md]

    O --> P[Phase 5: Execution<br/>Champion Capys - Haiku]
    P --> Q[Parallel Workers]

    Q --> R1[Champion-1<br/>task_001 + buff]
    Q --> R2[Champion-2<br/>task_002 + buff]
    Q --> R3[Champion-3<br/>task_003 + buff]
    Q --> R4[Champion-N<br/>task_N + buff]

    R1 --> S1[Read + Write + Test<br/>with assigned tools]
    R2 --> S2[Read + Write + Test<br/>with assigned tools]
    R3 --> S3[Read + Write + Test<br/>with assigned tools]
    R4 --> S4[Read + Write + Test<br/>with assigned tools]

    S1 --> T1[Git Commit<br/>capy: ...]
    S2 --> T2[Git Commit<br/>capy: ...]
    S3 --> T3[Git Commit<br/>capy: ...]
    S4 --> T4[Git Commit<br/>capy: ...]

    T1 --> U[Phase 6: Completion<br/>Lead Capy]
    T2 --> U
    T3 --> U
    T4 --> U

    U --> V[Aggregate Results<br/>.capy/STATE.md]
    V --> W[✅ Completed Implementation]

    style A fill:#e1f5ff
    style B fill:#fff4e1
    style F fill:#ffe1f5
    style J fill:#f5e1ff
    style M fill:#ffe1e1
    style P fill:#e1ffe1
    style U fill:#fff4e1
    style W fill:#d4edda
```

## Two Modes of Operation

### 🔨 Reforge Mode (`/capy-reforge`)

**Purpose:** Transform simple requests into elaborated XML meta-prompts

**What it does:**
- Classifies your request
- Asks clarification questions (if needed)
- Generates fully elaborated XML-tagged meta-prompt
- Returns the enhanced prompt (NO code execution)

**Use when:**
- You want a detailed prompt to use with any AI tool
- You need requirements documented before starting
- You're working outside Claude Code
- You want to review/edit the prompt before execution

**Example:**
```bash
Input:  /capy-reforge create an app that tracks daily water intake
Output: Full XML meta-prompt with requirements, architecture, testing, etc.
```

### 🗡️ Quest Mode (`/capy-quest`)

**Purpose:** Full multi-agent workflow from request to working code

**What it does:**
- Everything Reforge does, PLUS:
- Creates implementation plan
- Spawns Champion Capys to execute tasks in parallel
- Writes actual code, runs tests
- Creates atomic git commits
- Delivers working implementation

**Use when:**
- You want Capy to implement the solution
- You trust the multi-agent workflow
- You're ready for code generation
- You want hands-off execution

**Example:**
```bash
Input:  /capy-quest Build a minimalistic weather app for iOS
Output: Working iOS app with commits, tests, documentation
```

### 🏃 Dash Mode (`/capy-dash`)

Fast quest mode with auto-approval of all decisions.

---

## Key Features

### 🎯 Intelligent Classification
- **Platform Detection**: iOS, web, or multi-platform
- **Task Type Recognition**: Feature, refactor, debug, or architecture
- **Complexity Scoring**: Automatic assessment of task complexity
- **Format Selection**: Picks optimal template tier for token efficiency

### 📝 Adaptive Templates
- **Simple (0-3 complexity)**: Natural language (35% token savings)
- **Medium (4-8 complexity)**: Hybrid light with strategic XML boundaries (28% savings)
- **Complex (9+ complexity)**: Full hybrid structured XML (30% savings)

### 🤝 Multi-Agent Collaboration
- **Lead Capy**: Orchestrates the entire workflow
- **Oracle Capy**: Asks clarifying questions and generates optimized prompts
- **Architect Capy**: Breaks down implementation into atomic tasks
- **Buffer Capy**: Discovers MCP tools and assigns them optimally to Champions
- **Champion Capys**: Execute tasks in parallel with assigned tools and atomic commits

## Project Structure

```
capy/
├── lib/
│   ├── classifier.js         # Classification engine
│   ├── state-manager.js      # State file operations
│   ├── tool-discovery.js     # MCP server discovery
│   └── task-analyzer.js      # Task tool requirement analysis
├── agents/
│   ├── lead-capy.md          # Orchestrator (Opus)
│   ├── oracle-capy.md        # Clarification specialist (Sonnet)
│   ├── architect-capy.md     # Planning specialist (Sonnet)
│   ├── buffer-capy.md        # Tool assignment specialist (Sonnet)
│   └── champion-capy.md      # Execution workers (Haiku)
├── templates/
│   ├── ios/
│   │   ├── simple.md         # Natural language
│   │   ├── medium.md         # Hybrid light
│   │   └── complex.xml       # Hybrid structured
│   └── web/
│       ├── simple.md
│       └── medium.md
├── commands/
│   └── capy/                 # Slash commands
└── docs/
    └── WORKFLOW_STRUCTURE.md # Complete workflow documentation
```

## Installation

### Prerequisites
- Node.js 18+
- Claude Code

### Quick Install

```bash
# Global installation (recommended)
npx capy --global

# Local installation (project-specific)
npx capy --local

# Update existing installation
npx capy --force
```

### Verify Installation

```bash
# In Claude Code, commands should be available:
/capy-help               # Show documentation
/capy-reforge [request]  # Transform simple request into XML meta-prompt (no execution)
/capy-quest [request]    # Full workflow: clarify → plan → execute (RPG quest mode)
/capy-dash [request]     # Fast quest mode without confirmations
/capy-identify [request] # Analyze complexity and format tier
/capy-buff [task_file]   # Analyze and assign MCP tools to tasks
/capy-status             # Check current workflow progress (with token usage)
/capy-resume             # Resume interrupted workflow
/capy-flee               # Cancel and clean up workflow
/capy-config             # View and modify settings
/capy-loot               # View token usage analytics
```

### Development Setup

```bash
# Clone the repository
git clone <repository-url>
cd capy

# Run tests
npm test

# Run examples
node examples/classification-demo.js
```

## Usage

### Via Claude Code (Recommended)

```bash
# Reforge: Transform simple request into XML meta-prompt (no execution)
/capy-reforge create an app that tracks daily water intake
# → Returns elaborated XML-tagged prompt you can use anywhere

# Quest: Full workflow with clarification, planning, and execution
/capy-quest Build a minimalistic weather app for iOS
# → Complete implementation with git commits

# Dash: Fast quest mode without confirmations
/capy-dash Add dark mode toggle to settings
# → Quick execution with sensible defaults

# Identify: Analyze complexity and get recommendations
/capy-identify Build a React dashboard with charts
# → Shows complexity score, format tier, token savings

# Status: Check current workflow progress
/capy-status
# → Live progress with token usage metrics

# Resume: Continue interrupted workflow
/capy-resume
# → Picks up where you left off

# Buff: Analyze and assign MCP tools to tasks
/capy-buff .capy/TASKS.md
# → Discovers MCP servers and assigns optimal tools to each task

/capy-buff --discover
# → Shows all available MCP tools

/capy-buff "Design a login screen using Figma"
# → Analyzes single task and recommends tools

# Flee: Cancel and clean up current workflow
/capy-flee
# → Aborts quest and cleans up .capy directory

# Config: View and modify settings
/capy-config set workflow.parallel_champions 5
/capy-config get agents.lead.model

# Loot: View token usage analytics
/capy-loot
# → Collected statistics and efficiency metrics

# Help: Show documentation
/capy-help
```

## Documentation

- **[Workflow Structure](docs/WORKFLOW_STRUCTURE.md)** - Complete file-by-file flow through all workflow phases
- **[Token Tracking](docs/TOKEN_TRACKING.md)** - Token usage analytics and optimization

### Programmatic API

```javascript
import { classify } from './lib/classifier.js';

const result = classify('Build a minimalistic weather app for iOS');

console.log(result);
// {
//   platforms: ['ios'],
//   taskType: 'feature',
//   complexity: 6,
//   formatTier: 'medium',
//   multiPlatform: false,
//   estimatedSteps: 3,
//   estimatedFiles: 3
// }
```

### Configuration

```javascript
import { loadConfig, setUserConfigValue } from './lib/config-manager.js';

// Load merged configuration
const config = await loadConfig();

// Set user-level configuration
await setUserConfigValue('agents.champions.model', 'sonnet');
await setUserConfigValue('workflow.parallel_champions', 5);

// Via command line
/capy-config set logging.level debug
/capy-config get workflow.auto_commit
```

**Configuration Files:**
- User: `~/.capy/config.json` - Global settings
- Project: `.capy/config.json` - Project-specific overrides

**Key Settings:**
- `workflow.parallel_champions`: Number of parallel execution workers (default: 5)
- `workflow.auto_commit`: Auto-commit after completion (default: false)
- `agents.lead.model`: Lead Capy model (default: opus-4.5)
- `agents.oracle.model`: Oracle Capy model (default: sonnet-4.5)
- `agents.architect.model`: Architect Capy model (default: sonnet-4.5)
- `agents.champions.model`: Champion Capys model (default: haiku-4.5)

### State Management

```javascript
import {
  initializeSession,
  writePrompt,
  writePlan,
  writeTasks,
  writeResult
} from './lib/state-manager.js';

// Initialize a new session
const sessionId = await initializeSession(process.cwd(), {
  request: 'Build a weather app',
  platforms: ['ios'],
  taskType: 'feature',
  complexity: 6,
  formatTier: 'medium'
});

// Write optimized prompt
await writePrompt('...prompt content...', {
  formatTier: 'medium',
  complexity: 6
});

// Write implementation plan
await writePlan({
  overview: '...',
  phases: [...],
  successCriteria: [...]
});
```

### Token Tracking

```javascript
import { generateReport, trackWorkflow } from './lib/token-tracker.js';

// Track workflow token usage
await trackWorkflow({
  workflowId: 'capy_20260123_142530',
  request: 'Build weather app',
  classification: { complexity: 6, formatTier: 'medium' },
  prompt: '...',
  originalPrompt: '...'
});

// Generate analytics report
const report = await generateReport();
// {
//   overall: { total_workflows: 50, avg_savings: 29.2% },
//   by_tier: { simple: {...}, medium: {...}, complex: {...} },
//   by_platform: { ios: {...}, web: {...} }
// }
```

## Agent Architecture

### Flat Hierarchy Constraint

**Critical**: Lead Capy spawns ALL agents directly. No nested spawning.

```
Lead Capy (Opus)
    ├─→ Oracle Capy (Sonnet)
    ├─→ Architect Capy (Sonnet)
    ├─→ Buffer Capy (Sonnet)
    └─→ Champion Capys (Haiku × N)
```

### State Communication

Agents communicate via `.capy/` directory files:

```
.capy/
├── STATE.md              # Current session state
├── DECISIONS.md          # Lead Capy's decision log
├── CLARIFICATIONS.md     # Q&A from Oracle Capy
├── PROMPT.md             # Optimized prompt
├── PLAN.md               # Implementation plan
├── TASKS.md              # Task breakdown
├── BUFFS.md              # Tool assignments for Champions
└── RESULTS_task_*.md     # Champion outputs
```

## Format Tiers

### Simple (Natural Language)

Best for straightforward tasks (0-3 complexity):

```markdown
Add a dark mode toggle to the iOS settings screen.

Target: iOS 17+ using SwiftUI

Add a Toggle view in the settings that switches between light and dark color schemes.
```

### Medium (Hybrid Light)

Best for moderate tasks (4-8 complexity):

```markdown
Build a minimalistic weather app for iOS 17+ using SwiftUI.

<requirements>
- Target iOS 17.0+
- Use OpenWeatherMap API
- Show current weather and 5-day forecast
</requirements>

<constraints>
- Minimalistic UI design
- Handle API errors gracefully
</constraints>

Implementation approach:
1. Set up API integration
2. Create data models
3. Build weather views
...

<testing>
- Unit tests for API service
- UI tests for main flows
</testing>
```

### Complex (Hybrid Structured)

Best for complex tasks (9+ complexity):

```xml
<prompt>
  <context>
    <platform>iOS</platform>
    <target_version>17.0</target_version>
  </context>

  <requirements>
    <requirement priority="high">...</requirement>
  </requirements>

  <architecture>
    <components>
      <component>...</component>
    </components>
  </architecture>

  <implementation>
    <phases>...</phases>
  </implementation>
</prompt>
```

## Development

### Running Tests

```bash
# Run classifier tests
npm run test:classifier

# Run all tests
npm test

# Run benchmarks
npm run benchmark:tokens
```

### Test Results

```bash
$ npm test

# Unit Tests
Classifier:        28/28 ✅
Format Selector:   21/21 ✅
Template Renderer: 27/27 ✅
Agent Spawner:     20/20 ✅
Git Manager:       28/28 ✅
Config Manager:    18/18 ✅
Token Tracker:     22/22 ✅

# Integration Tests
Workflow:          11/11 ✅

Total: 175/175 tests passing (100%)

🎉 All tests passed!
```

## Design Decisions

### Why Flat Hierarchy?
- Claude Code limitation: subagents can't spawn subagents
- Simpler mental model and easier debugging
- Clear responsibility boundaries

### Why Markdown State Files?
- Claude reads markdown natively
- Human-readable for debugging
- Git-friendly diffs
- Easy to template

### Why 3 Tiers?
Research shows:
- Simple tasks benefit from pure natural language
- Medium tasks benefit from strategic XML boundaries
- Complex tasks need full structure
- Tier thresholds at 3 and 8 optimize token savings

### Tool Optimization (Buffer Capy)

**Problem:** Traditional approaches give all Champions access to all tools, resulting in:
- Heavy token overhead (40-60% waste)
- Slower execution (loading unnecessary tools)
- Unclear tool requirements
- Difficult debugging

**Solution:** Buffer Capy analyzes each task and assigns only the tools it needs:

```
Design Task    → Buffed with Figma MCP
API Task       → Buffed with Slack/GitHub MCP
Database Task  → Buffed with Postgres MCP
Logic Task     → Standard tools only (Read, Write, Bash)
```

**Benefits:**
- 40-60% token savings by avoiding unnecessary tool loading
- 2x faster execution with targeted tool sets
- Clear tool requirements for each task
- Easier debugging and troubleshooting

**How It Works:**

1. **Discovery:** Buffer Capy scans `~/.claude/config.json` for MCP servers
2. **Analysis:** Each task is analyzed for tool requirements (design, API, database, etc.)
3. **Assignment:** Tasks are buffed with appropriate tool instructions
4. **Execution:** Champions receive only the tools they need

**Example BUFFS.md:**

```markdown
### task_001: Design Login Screen
**Tool Requirements:**
- figma (figma-mcp)
  - Relevance: 10
  - Reasons: Task mentions "Figma"; Design work detected

### task_002: Implement Auth Logic
**Tool Requirements:** Standard tools only
**Reasoning:** File operations and logic only
```

### Model Selection

| Agent | Model | Rationale |
|-------|-------|-----------|
| Lead Capy | Opus 4.5 | Complex orchestration, strategic decisions |
| Oracle Capy | Sonnet 4.5 | Fast clarification, balanced capabilities |
| Buffer Capy | Sonnet 4.5 | Tool analysis and assignment optimization |
| Architect Capy | Sonnet 4.5 | Task breakdown, planning complexity |
| Champion Capys | Haiku 4.5 | Focused execution, low cost, parallelizable |

## Success Metrics (Target)

**Quality:**
- 95%+ platform/task detection accuracy ✅ (100% in current tests)
- 80%+ transformations produce working code
- 25-30% token savings vs full XML
- 4.5+ user satisfaction

**Performance:**
- <2 minutes average transformation time
- 3-5x faster with parallel champions
- <100ms state file operations

## Contributing

Contributions welcome for:
- Additional templates (other platforms, languages)
- Enhanced classifier accuracy
- Bug fixes and optimizations
- Documentation improvements

## License

MIT

---

Built with 🦫 by the Capy team
