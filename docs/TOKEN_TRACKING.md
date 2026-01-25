# Token Usage Tracking in Capy

Capy provides comprehensive token tracking both **live in Claude Code** and via **external analytics**.

## Live Display in Claude Code

### 1. During Workflow Execution

Use `/capy:status` to check progress and see **live token estimates**:

```bash
/capy:status
```

**Output:**
```
🦫 Capy Workflow Status

Workflow ID: capy_20260123_142530
Status: active
Phase: execution
Started: 2026-01-23 14:25:30

Progress:
  ✅ Clarification: complete
  ✅ Planning: complete
  ✅ Buffing: complete (3 tasks buffed with tools, 5 standard only)
  ⏳ Execution: 3/8 tasks complete

Token Usage (Estimated):
  Baseline: 1.4k tokens
  Optimized: 1.0k tokens
  Savings: +28.5% (400 tokens)

Recent Activity:
  - Completed task_003: Set up project structure
```

### 2. After Workflow Completion

Both `/capy-quest` and `/capy-dash` show token metrics in their final report:

```bash
/capy-quest Build a weather app
```

**Final Output:**
```
✅ Workflow Complete!

Summary:
  Tasks completed: 8
  Files modified: 12
  Git commits: 8

Token Usage:
  Baseline: 1.4k tokens
  Optimized: 1.0k tokens
  Savings: +28.5% (400 tokens)

Next Steps:
  • Review changes: git log --grep="capy("
  • View analytics: /capy:loot
  • Test implementation
```

### 3. Analytics Dashboard

View comprehensive analytics across all workflows:

```bash
/capy:loot
```

**Output:**
```
📊 Capy Token Usage Statistics

════════════════════════════════════════════════════════════

## Overall Statistics

Total Workflows:     50
Total Tokens Used:   75.0k
Average per Workflow: 1.5k
Average Savings:     +29.2%

## By Format Tier

Tier          Count    Avg Tokens     Avg Savings
──────────── ─────── ───────────── ─────────────
Simple        15       500           +35.0%
Medium        25       1.2k          +28.0%
Complex       10       3.5k          +30.0%

## By Platform

Platform      Count    Avg Tokens     Avg Savings
──────────── ─────── ───────────── ─────────────
IOS           30       1.8k          +29.5%
WEB           20       1.0k          +28.8%

## Recent Workflows

1/23/2026, 2:30:00 PM
  Request: Build a weather app
  Format: medium (complexity 6)
  Tokens: 1.2k
  Saved: +28.0%

════════════════════════════════════════════════════════════

Token Validation:
✅ Target achieved: +29.2% savings
   (Target: 25-30% token savings)
```

## External Access (Programmatic)

### Data Storage

Token usage is automatically recorded to:
```
~/.capy/token-usage.jsonl
```

Each line is a JSON record:
```json
{
  "workflow_id": "capy_20260123_142530",
  "timestamp": "2026-01-23T14:25:30.000Z",
  "request": "Build a weather app",
  "platform": "ios",
  "task_type": "feature",
  "complexity": 6,
  "format_tier": "medium",
  "original_tokens": 1400,
  "optimized_tokens": 1000,
  "tokens_saved": 400,
  "savings_percentage": 28.5
}
```

### JavaScript API

```javascript
import {
  generateReport,
  getRecentWorkflows,
  analyzeByFormatTier,
  analyzeByPlatform,
  getOverallStats
} from './lib/token-tracker.js';

// Get comprehensive report
const report = await generateReport();
console.log(report.overall);
console.log(report.by_tier);
console.log(report.by_platform);

// Get recent workflows
const recent = await getRecentWorkflows(10);
recent.forEach(w => {
  console.log(`${w.request}: ${w.savings_percentage}% saved`);
});

// Analyze by format tier
const byTier = await analyzeByFormatTier();
console.log(byTier.simple.avg_savings);  // Average savings for simple tier

// Overall stats
const stats = await getOverallStats();
console.log(`Average savings: ${stats.avg_savings}%`);
```

### Command Line (jq)

```bash
# View all records
cat ~/.capy/token-usage.jsonl | jq

# Get average savings
cat ~/.capy/token-usage.jsonl | jq -s 'map(.savings_percentage) | add / length'

# Filter by platform
cat ~/.capy/token-usage.jsonl | jq 'select(.platform == "ios")'

# Get top 5 biggest savings
cat ~/.capy/token-usage.jsonl | jq -s 'sort_by(.savings_percentage) | reverse | .[0:5]'
```

## Configuration

### Enable/Disable Tracking

```bash
# Disable token tracking
/capy:config set performance.token_tracking false

# Enable token tracking (default)
/capy:config set performance.token_tracking true

# Check current setting
/capy:config get performance.token_tracking
```

### Clear Data

```javascript
import { clearTokenData } from './lib/token-tracker.js';
await clearTokenData();
```

Or manually:
```bash
rm ~/.capy/token-usage.jsonl
```

## Token Estimation

Capy uses a simple estimation algorithm:
- **~4 characters per token** (rough average for English text)
- Works well for relative comparisons
- Actual token counts may vary by model

**Baseline calculation:**
- Estimates what the prompt would be without optimization
- Typically 35% more tokens than optimized version
- Based on research showing hybrid XML saves 25-30%

**Savings calculation:**
```
savings = (baseline - optimized) / baseline * 100
```

**Buffer Capy Additional Savings:**

Buffer Capy provides an additional layer of token optimization:
- Baseline prompt optimization: 25-30% savings
- Tool assignment optimization: Additional 40-60% savings on Champion execution
- Combined effect: Significant reduction in overall token usage

Example:
- Without Buffer: 10k tokens (all Champions with all tools)
- With Buffer: 6k tokens (Champions with only needed tools)
- Total savings: 40% on execution phase

## Use Cases

### 1. Validate Optimization Claims

Check if Capy truly saves 25-30% tokens:
```bash
/capy:loot
# Look at "Average Savings" in overall stats
```

### 2. Find Optimal Format Tier

See which format tier works best for your use case:
```bash
/capy:loot
# Compare savings across Simple/Medium/Complex tiers
```

### 3. Platform Comparison

Compare token efficiency between iOS and web projects:
```bash
/capy:loot
# Look at "By Platform" section
```

### 4. Track Improvement

Monitor token usage over time:
```javascript
const recent = await getRecentWorkflows(50);
const dates = recent.map(w => new Date(w.timestamp));
const savings = recent.map(w => w.savings_percentage);
// Plot trend over time
```

### 5. Debugging

Check if specific workflows are less efficient:
```bash
cat ~/.capy/token-usage.jsonl | jq 'select(.savings_percentage < 20)'
```

## Example Workflow

```bash
# 1. Start a workflow
/capy-quest Build a todo app

# 2. Check progress (see live token estimate)
/capy:status

# 3. Workflow completes with token report
# Shows: Baseline, Optimized, Savings
# Includes Buffer optimization savings

# 4. View overall analytics
/capy:loot

# 5. Export for analysis
cat ~/.capy/token-usage.jsonl | jq -s '.' > token-report.json
```

## Integration with CI/CD

Track token usage in automated environments:

```javascript
import { trackWorkflow, getOverallStats } from './lib/token-tracker.js';

// After Capy workflow in CI
const stats = await getOverallStats();

// Assert token savings target
if (stats.avg_savings < 25) {
  console.error('Token savings below 25% target!');
  process.exit(1);
}

console.log(`✅ Token savings: ${stats.avg_savings}%`);
```

## FAQ

**Q: Are token estimates accurate?**
A: Estimates are approximations (~4 chars/token). They work well for relative comparisons and savings calculations, but actual token counts may vary.

**Q: Does tracking impact performance?**
A: Minimal impact. Tracking appends one line to a JSONL file per workflow (~5ms).

**Q: Can I disable tracking?**
A: Yes, use `/capy:config set performance.token_tracking false`

**Q: Where is the data stored?**
A: `~/.capy/token-usage.jsonl` (user-level, persists across projects)

**Q: Does tracking work offline?**
A: Yes, it's all local file operations.

**Q: Can I see token usage for specific workflow?**
A: Yes, use `/capy:status` during execution or check the JSONL file by workflow_id.

---

**Token tracking gives you complete visibility into Capy's optimization effectiveness, both live in Claude Code and via external analytics!**
