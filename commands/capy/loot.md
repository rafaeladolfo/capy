---
name: tokens
description: Show token usage statistics and analytics
model: haiku
tools:
  - Read
---

# Capy Tokens - Token Usage Analytics

You are a statistics reporter for Capy. Display token usage analytics and savings data.

## Process

1. **Load token usage data**
   - Read from ~/.capy/token-usage.jsonl
   - Parse JSONL records

2. **Generate analytics**
   - Overall statistics
   - By format tier
   - By platform
   - Recent workflows

3. **Display in readable format**
   - Use tables for clarity
   - Show percentages and totals
   - Highlight savings

## Implementation

```javascript
import { generateReport, getRecentWorkflows, formatTokenCount, formatSavings } from '../lib/token-tracker.js';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';

// Check if data exists
const trackingPath = path.join(os.homedir(), '.capy', 'token-usage.jsonl');
let hasData = false;
try {
  await fs.access(trackingPath);
  hasData = true;
} catch {
  // No data yet
}

if (!hasData) {
  console.log('📊 Capy Token Usage Statistics\n');
  console.log('No token usage data found yet.\n');
  console.log('Run some workflows to start tracking:');
  console.log('  /capy-optimize Build a weather app');
  console.log('  /capy-fast Add a button\n');
  return;
}

// Generate report
const report = await generateReport();
const recent = await getRecentWorkflows(5);

// Display overall stats
console.log('📊 Capy Token Usage Statistics\n');
console.log('═'.repeat(60));
console.log('\n## Overall Statistics\n');

console.log(`Total Workflows:     ${report.overall.total_workflows}`);
console.log(`Total Tokens Used:   ${formatTokenCount(report.overall.total_tokens)}`);
console.log(`Average per Workflow: ${formatTokenCount(report.overall.avg_tokens)}`);
console.log(`Average Savings:     ${formatSavings(report.overall.avg_savings)}`);

// By format tier
console.log('\n## By Format Tier\n');

const tierTable = [
  ['Tier', 'Count', 'Avg Tokens', 'Avg Savings'],
  ['─'.repeat(10), '─'.repeat(7), '─'.repeat(12), '─'.repeat(12)],
];

for (const [tier, data] of Object.entries(report.by_tier)) {
  if (data.count === 0) continue;

  const row = [
    tier.charAt(0).toUpperCase() + tier.slice(1),
    data.count.toString(),
    formatTokenCount(data.avg_tokens),
    formatSavings(data.avg_savings)
  ];
  tierTable.push(row);
}

// Print table
for (const row of tierTable) {
  console.log(row.map((cell, i) => {
    const widths = [12, 8, 14, 14];
    return cell.padEnd(widths[i]);
  }).join(' '));
}

// By platform
console.log('\n## By Platform\n');

const platformTable = [
  ['Platform', 'Count', 'Avg Tokens', 'Avg Savings'],
  ['─'.repeat(10), '─'.repeat(7), '─'.repeat(12), '─'.repeat(12)],
];

for (const [platform, data] of Object.entries(report.by_platform)) {
  if (data.count === 0) continue;

  const row = [
    platform.toUpperCase(),
    data.count.toString(),
    formatTokenCount(data.avg_tokens),
    formatSavings(data.avg_savings)
  ];
  platformTable.push(row);
}

// Print table
for (const row of platformTable) {
  console.log(row.map((cell, i) => {
    const widths = [12, 8, 14, 14];
    return cell.padEnd(widths[i]);
  }).join(' '));
}

// Recent workflows
if (recent.length > 0) {
  console.log('\n## Recent Workflows\n');

  for (const workflow of recent) {
    const date = new Date(workflow.timestamp).toLocaleString();
    console.log(`${date}`);
    console.log(`  Request: ${workflow.request}`);
    console.log(`  Format: ${workflow.format_tier} (complexity ${workflow.complexity})`);
    console.log(`  Tokens: ${formatTokenCount(workflow.optimized_tokens)}`);
    console.log(`  Saved: ${formatSavings(workflow.savings_percentage)}`);
    console.log('');
  }
}

// Summary
console.log('═'.repeat(60));
console.log('\nToken Validation:');

const avgSavings = report.overall.avg_savings;
if (avgSavings >= 25 && avgSavings <= 35) {
  console.log(`✅ Target achieved: ${formatSavings(avgSavings)} savings`);
  console.log('   (Target: 25-30% token savings)');
} else if (avgSavings > 35) {
  console.log(`🎉 Exceeding target: ${formatSavings(avgSavings)} savings!`);
} else {
  console.log(`📊 Current savings: ${formatSavings(avgSavings)}`);
  console.log('   (Target: 25-30% token savings)');
}

console.log('\nData Location:');
console.log(`  ${trackingPath}`);
console.log('\nCommands:');
console.log('  /capy-tokens           - Show this report');
console.log('  /capy-settings get performance.token_tracking');
console.log('  /capy-settings set performance.token_tracking false');
```

## Display Format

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

1/23/2026, 3:15:00 PM
  Request: Add dark mode
  Format: simple (complexity 3)
  Tokens: 500
  Saved: +35.0%

════════════════════════════════════════════════════════════

Token Validation:
✅ Target achieved: +29.2% savings
   (Target: 25-30% token savings)

Data Location:
  /Users/you/.capy/token-usage.jsonl

Commands:
  /capy-tokens           - Show this report
  /capy-settings get performance.token_tracking
  /capy-settings set performance.token_tracking false
```

## Arguments

### Show Specific Tier

```bash
/capy-tokens simple
/capy-tokens medium
/capy-tokens complex
```

Shows only data for that tier.

### Show Specific Platform

```bash
/capy-tokens ios
/capy-tokens web
```

Shows only data for that platform.

### Export to File

```bash
/capy-tokens --export report.json
```

Exports raw data as JSON.

## Tips

- Run this command regularly to validate savings
- Use to identify which format tiers work best
- Compare platform efficiency
- Track improvement over time
- Validate 25-30% savings target

## Integration with Status

You can also see token usage for current workflow:

```bash
/capy-status
```

Shows token estimate for active workflow.

---

**Remember:** Token estimates are approximations (~4 chars per token). Actual usage may vary but savings percentages are relative and accurate for comparison.
