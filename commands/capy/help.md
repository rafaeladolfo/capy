---
name: help
description: Show Capy documentation, commands, and examples
model: haiku
tools:
  - Read
---

# Capy Help - Documentation

Welcome to **Capy**, the prompt optimization system for Claude Code! 🦫

## Overview

Capy transforms your natural language requests into optimized prompts using:
- **Intelligent Classification** - Automatic platform, task type, and complexity detection
- **Adaptive Templates** - 3-tier format system (simple/medium/complex) for 25-30% token savings
- **Multi-Agent Orchestration** - Parallel execution with Lead Capy, Oracle Capy, Architect Capy, and Champion Capys
- **Git Integration** - Atomic commits with proper formatting

## Available Commands

### /capy-optimize
**Full workflow with orchestration**

```bash
/capy-optimize Build a minimalistic weather app for iOS
```

**What it does:**
1. Classifies your request
2. Asks clarifying questions (Oracle Capy)
3. Creates implementation plan (Architect Capy)
4. Executes tasks in parallel (Champion Capys)
5. Commits changes atomically to git

**Best for:**
- Medium to complex tasks (complexity 4+)
- When you want optimized prompts
- When requirements need clarification
- Multi-file implementations

**Time:** 5-15 minutes depending on complexity

---

### /capy-fast
**Fast execution without confirmations**

```bash
/capy-fast Add dark mode toggle to settings
```

**What it does:**
1. Classifies your request
2. Uses sensible defaults (no clarification)
3. Implements directly
4. Commits changes to git

**Best for:**
- Simple tasks (complexity 0-8)
- Clear requirements
- Fast iteration
- When you trust defaults

**Time:** 1-3 minutes

---

### /capy-analyze
**Analysis and recommendation only**

```bash
/capy-analyze Build a React dashboard with charts
```

**What it does:**
1. Analyzes your request
2. Shows platform, task type, complexity
3. Recommends format tier and workflow
4. Suggests next steps

**Best for:**
- Understanding task complexity
- Choosing between workflows
- Learning about format tiers
- Planning your approach

**Time:** Instant

---

### /capy-tokens
**Show token usage statistics and analytics**

```bash
/capy-tokens
```

**What it does:**
1. Shows overall token usage statistics
2. Breaks down by format tier and platform
3. Displays recent workflows
4. Validates 25-30% savings target

**Best for:**
- Tracking optimization effectiveness
- Validating token savings claims
- Understanding which formats work best
- Analyzing usage patterns

**Time:** Instant

---

### /capy-help
**Show this documentation**

```bash
/capy-help
```

---

## Format Tiers

Capy uses a 3-tier adaptive format system:

### Simple (Complexity 0-3)
**Natural Language**
- Straightforward narrative
- No XML structure
- **Token Savings:** 35%
- **Best for:** Single-file changes, clear requirements

**Example tasks:**
- Add a logout button
- Fix a typo
- Update a color

### Medium (Complexity 4-8)
**Hybrid Light**
- Natural language + strategic XML boundaries
- Tags for requirements, constraints, testing
- **Token Savings:** 28%
- **Best for:** Multi-file features, moderate complexity

**Example tasks:**
- Build a weather app
- Add authentication
- Create a dashboard

### Complex (Complexity 9+)
**Hybrid Structured**
- Full XML structure
- Deep nesting and organization
- **Token Savings:** 30%
- **Best for:** Architecture changes, migrations, large features

**Example tasks:**
- Migrate UIKit to SwiftUI
- Refactor entire authentication system
- Build multi-platform app

---

## Agent Roles

Capy uses 4 specialized agents:

### Lead Capy (Opus)
**The Orchestrator**
- Analyzes requests
- Spawns other agents
- Coordinates workflow
- Makes strategic decisions

### Oracle Capy (Sonnet)
**The Clarifier**
- Asks targeted questions
- Gathers requirements
- Generates optimized prompts
- Uses appropriate templates

### Architect Capy (Sonnet)
**The Strategist**
- Breaks down implementation
- Creates phase-based plans
- Identifies dependencies
- Writes executable meta-prompts

### Champion Capys (Haiku)
**The Executors**
- Execute tasks in parallel
- Focus on single responsibility
- Make atomic git commits
- Report results clearly

---

## Examples

### Example 1: Simple Task

```bash
/capy-fast Add a logout button to the settings screen
```

**Result:**
- Classification: Simple, complexity 3
- Execution: Direct implementation
- Files modified: 1-2
- Commits: 1
- Time: ~1 minute

---

### Example 2: Medium Task

```bash
/capy-optimize Build a minimalistic weather app for iOS
```

**Result:**
- Classification: Medium, complexity 6
- Clarification: 2-3 questions about iOS version, API, etc.
- Plan: 3-4 phases, 8-10 tasks
- Execution: Parallel champions
- Files modified: 5-8
- Commits: 8-10 atomic commits
- Time: ~10 minutes

---

### Example 3: Complex Task

```bash
/capy-optimize Migrate iOS app from UIKit to SwiftUI with authentication
```

**Result:**
- Classification: Complex, architecture, complexity 18
- Clarification: 4-5 detailed questions
- Plan: 5-7 phases, 20+ tasks
- Execution: Multiple parallel champions
- Files modified: 30+
- Commits: 20+ atomic commits
- Time: ~30 minutes

---

## How Classification Works

Capy analyzes your request to determine:

**Platform Detection:**
- Keywords: ios, iphone, swift, react, web, etc.
- Multiple platforms detected automatically

**Task Type:**
- **Feature** - Adding new functionality
- **Refactor** - Restructuring existing code
- **Debug** - Fixing issues
- **Architecture** - Large-scale changes

**Complexity Scoring (0-20+):**
- Base: 2 points
- Steps: 1.5 points each
- Multi-platform: +3
- Task type: feature +2, refactor +4, architecture +6
- Features: auth +2, database +2, real-time +3
- Keywords: "simple" -2, "minimalistic" -2

**Format Selection:**
- 0-3: Simple
- 4-8: Medium
- 9+: Complex

---

## Git Integration

All Capy commands create properly formatted commits:

**Commit Format:**
```
capy(type): descriptive title

Task: task_001
Champion: champion-1

Brief description of changes made.

Co-Authored-By: Champion Capy <capy@anthropic.com>
```

**Commit Types:**
- `feature` - New functionality
- `refactor` - Code restructuring
- `fix` - Bug fixes
- `test` - Test additions
- `setup` - Project setup
- `docs` - Documentation
- `style` - Formatting
- `chore` - Maintenance

**Example:**
```
capy(feature): add dark mode toggle

Task: task_003
Champion: champion-2

Added Toggle view in settings with AppStorage persistence.
Updated App.swift to apply preferredColorScheme based on setting.

Co-Authored-By: Champion Capy <capy@anthropic.com>
```

---

## State Management

Capy maintains state in `.capy/` directory:

```
.capy/
├── STATE.md              # Current workflow status
├── DECISIONS.md          # Lead Capy's decision log
├── CLARIFICATIONS.md     # Q&A from Oracle Capy
├── PROMPT.md             # Optimized prompt
├── PLAN.md               # Implementation plan
├── TASKS.md              # Task breakdown
├── RESULTS_task_*.md     # Champion results
└── errors.log            # Error log (if any)
```

**Persistent Context:**
- Session tracking across interruptions
- Resume capability
- Decision history
- Complete audit trail

---

## Workflow Comparison

| Feature | /capy-fast | /capy-optimize |
|---------|-------------|-----------------|
| **Speed** | ⚡ Fast (1-3 min) | 🐢 Thorough (5-30 min) |
| **Clarification** | ❌ No | ✅ Yes |
| **Planning** | ⚡ Mental | ✅ Formal |
| **Execution** | 👤 Single | 🤝 Parallel |
| **Best for** | Simple (0-8) | Medium+ (4+) |
| **Commits** | Few | Many atomic |
| **Token Usage** | Lower | Optimized |

---

## Tips & Best Practices

### Writing Good Requests

**✅ Good:**
- "Build a minimalistic weather app for iOS"
- "Add OAuth2 authentication to the API"
- "Refactor the database layer to use Prisma"

**❌ Less Good:**
- "Make an app" (too vague)
- "Fix it" (no context)
- "Do everything" (too broad)

### Choosing the Right Command

**Use /capy-analyze when:**
- Unsure about complexity
- Want to see recommendations
- Learning how Capy works

**Use /capy-fast when:**
- Task is clear and simple
- You trust defaults
- Speed is priority

**Use /capy-optimize when:**
- Task is medium to complex
- Requirements need clarification
- You want optimal results

### Working with Results

**After execution:**
1. Review `.capy/` directory for full context
2. Check git log for commit history
3. Test the implementation
4. Read RESULTS files for details

**If something's wrong:**
- Check `.capy/errors.log` for issues
- Use git to review/rollback changes
- Re-run with /capy-optimize for better guidance

---

## Installation

Capy is installed in `.claude/skills/capy/`:

**Global Installation:**
```bash
npx capy --global
```

**Local Installation:**
```bash
npx capy --local
```

**Uninstall:**
```bash
npx capy uninstall
```

**Update:**
```bash
npx capy --force
```

---

## Troubleshooting

### Command not found

**Issue:** `/capy-optimize` not recognized

**Solution:**
1. Reinstall: `npx capy --force`
2. Check: `.claude/skills/capy/commands/` exists
3. Restart Claude Code

### Classification seems wrong

**Issue:** Capy misclassified your request

**Solution:**
1. Use `/capy-analyze` to see reasoning
2. Add more specific keywords to your request
3. Specify platform explicitly (e.g., "for iOS")

### Task too complex for quick

**Issue:** `/capy-fast` warns about complexity

**Solution:**
- Use `/capy-optimize` instead for better results
- Or proceed anyway (confirm when prompted)

### Agents not spawning

**Issue:** Workflow hangs during agent spawn

**Solution:**
1. Check `.capy/STATE.md` for current phase
2. Look for errors in `.capy/errors.log`
3. Verify libraries are installed correctly

---

## More Information

**Documentation:**
- README: `.claude/skills/capy/README.md`
- Implementation Status: `.claude/skills/capy/IMPLEMENTATION_STATUS.md`

**Source Code:**
- Libraries: `.claude/skills/capy/lib/`
- Agents: `.claude/skills/capy/workflows/`
- Templates: `.claude/skills/capy/templates/`

**Examples:**
```bash
node .claude/skills/capy/examples/classification-demo.js
node .claude/skills/capy/examples/simple-workflow.js
```

**Repository:**
https://github.com/your-repo/capy

---

## Quick Reference Card

```
╔═══════════════════════════════════════════════════════════╗
║                 CAPY QUICK REFERENCE                      ║
╠═══════════════════════════════════════════════════════════╣
║ Core Workflows:                                           ║
║   /capy-optimize [request]   Full workflow               ║
║   /capy-fast [request]       Fast execution              ║
║   /capy-analyze [request]    Analysis only               ║
║                                                           ║
║ Workflow Management:                                      ║
║   /capy-status                Check progress              ║
║   /capy-continue                Resume interrupted          ║
║   /capy-cancel                 Cancel workflow             ║
║                                                           ║
║ Configuration & Analytics:                                ║
║   /capy-settings                Manage settings             ║
║   /capy-tokens                 Token analytics             ║
║   /capy-help                  This help                   ║
║                                                           ║
║ Format Tiers:                                            ║
║   Simple (0-3)    Natural language      35% savings      ║
║   Medium (4-8)    Hybrid light          28% savings      ║
║   Complex (9+)    Hybrid structured     30% savings      ║
║                                                           ║
║ Token Tracking:                                          ║
║   Live display in /capy-status and workflow completion   ║
║   Analytics via /capy-tokens                              ║
║   Saved to ~/.capy/token-usage.jsonl                     ║
║                                                           ║
║ State Directory: .capy/                                  ║
╚═══════════════════════════════════════════════════════════╝
```

---

**Happy optimizing with Capy! 🦫✨**

For more help, visit: https://github.com/your-repo/capy
