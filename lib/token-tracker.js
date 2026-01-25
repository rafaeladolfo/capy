/**
 * Token Usage Tracking and Benchmarking
 *
 * Tracks token usage across workflows and provides analytics.
 */

import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';

/**
 * Estimate token count (rough approximation)
 * Real implementation would use tiktoken or similar
 */
function estimateTokens(text) {
  if (!text) return 0;

  // Rough approximation: ~4 characters per token for English text
  // This varies significantly, but works for estimates
  return Math.ceil(text.length / 4);
}

/**
 * Get token tracking file path
 */
function getTokenTrackingPath() {
  return path.join(os.homedir(), '.capy', 'token-usage.jsonl');
}

/**
 * Record token usage for a workflow
 */
export async function recordTokenUsage(workflowId, data) {
  const record = {
    workflow_id: workflowId,
    timestamp: new Date().toISOString(),
    ...data
  };

  const trackingPath = getTokenTrackingPath();
  const trackingDir = path.dirname(trackingPath);

  // Ensure directory exists
  await fs.mkdir(trackingDir, { recursive: true });

  // Append to JSONL file
  await fs.appendFile(trackingPath, JSON.stringify(record) + '\n', 'utf-8');

  return record;
}

/**
 * Load all token usage records
 */
export async function loadTokenUsage() {
  const trackingPath = getTokenTrackingPath();

  try {
    const content = await fs.readFile(trackingPath, 'utf-8');
    const lines = content.trim().split('\n').filter(line => line);
    return lines.map(line => JSON.parse(line));
  } catch (error) {
    if (error.code === 'ENOENT') {
      return []; // No records yet
    }
    throw error;
  }
}

/**
 * Calculate token savings for a workflow
 */
export function calculateSavings(originalTokens, optimizedTokens) {
  if (!originalTokens || originalTokens === 0) {
    return {
      saved: 0,
      percentage: 0
    };
  }

  const saved = originalTokens - optimizedTokens;
  const percentage = (saved / originalTokens) * 100;

  return {
    saved,
    percentage: Math.round(percentage * 10) / 10 // Round to 1 decimal
  };
}

/**
 * Analyze token usage by format tier
 */
export async function analyzeByFormatTier() {
  const records = await loadTokenUsage();

  const byTier = {
    simple: { count: 0, total_tokens: 0, total_savings: 0 },
    medium: { count: 0, total_tokens: 0, total_savings: 0 },
    complex: { count: 0, total_tokens: 0, total_savings: 0 }
  };

  for (const record of records) {
    const tier = record.format_tier;
    if (!tier || !byTier[tier]) continue;

    byTier[tier].count++;
    byTier[tier].total_tokens += record.optimized_tokens || 0;
    if (record.savings_percentage) {
      byTier[tier].total_savings += record.savings_percentage;
    }
  }

  // Calculate averages
  const results = {};
  for (const [tier, data] of Object.entries(byTier)) {
    results[tier] = {
      count: data.count,
      total_tokens: data.total_tokens,
      avg_tokens: data.count > 0 ? Math.round(data.total_tokens / data.count) : 0,
      avg_savings: data.count > 0 ? Math.round((data.total_savings / data.count) * 10) / 10 : 0
    };
  }

  return results;
}

/**
 * Analyze token usage by platform
 */
export async function analyzeByPlatform() {
  const records = await loadTokenUsage();

  const byPlatform = {};

  for (const record of records) {
    const platform = record.platform || 'unknown';
    if (!byPlatform[platform]) {
      byPlatform[platform] = {
        count: 0,
        total_tokens: 0,
        total_savings: 0
      };
    }

    byPlatform[platform].count++;
    byPlatform[platform].total_tokens += record.optimized_tokens || 0;
    if (record.savings_percentage) {
      byPlatform[platform].total_savings += record.savings_percentage;
    }
  }

  // Calculate averages
  const results = {};
  for (const [platform, data] of Object.entries(byPlatform)) {
    results[platform] = {
      count: data.count,
      total_tokens: data.total_tokens,
      avg_tokens: data.count > 0 ? Math.round(data.total_tokens / data.count) : 0,
      avg_savings: data.count > 0 ? Math.round((data.total_savings / data.count) * 10) / 10 : 0
    };
  }

  return results;
}

/**
 * Get overall token usage statistics
 */
export async function getOverallStats() {
  const records = await loadTokenUsage();

  if (records.length === 0) {
    return {
      total_workflows: 0,
      total_tokens: 0,
      avg_tokens: 0,
      avg_savings: 0,
      total_savings_percentage: 0
    };
  }

  let totalTokens = 0;
  let totalSavings = 0;
  let recordsWithSavings = 0;

  for (const record of records) {
    totalTokens += record.optimized_tokens || 0;
    if (record.savings_percentage !== undefined) {
      totalSavings += record.savings_percentage;
      recordsWithSavings++;
    }
  }

  return {
    total_workflows: records.length,
    total_tokens: totalTokens,
    avg_tokens: Math.round(totalTokens / records.length),
    avg_savings: recordsWithSavings > 0
      ? Math.round((totalSavings / recordsWithSavings) * 10) / 10
      : 0,
    total_savings_percentage: recordsWithSavings > 0
      ? Math.round((totalSavings / recordsWithSavings) * 10) / 10
      : 0
  };
}

/**
 * Generate token usage report
 */
export async function generateReport() {
  const overall = await getOverallStats();
  const byTier = await analyzeByFormatTier();
  const byPlatform = await analyzeByPlatform();

  return {
    overall,
    by_tier: byTier,
    by_platform: byPlatform,
    generated_at: new Date().toISOString()
  };
}

/**
 * Track workflow token usage
 */
export async function trackWorkflow(workflow) {
  const {
    workflowId,
    request,
    classification,
    prompt,
    originalPrompt
  } = workflow;

  // Estimate tokens
  const optimizedTokens = estimateTokens(prompt);
  const originalTokens = originalPrompt
    ? estimateTokens(originalPrompt)
    : Math.round(optimizedTokens * 1.35); // Estimate 35% more for baseline

  const savings = calculateSavings(originalTokens, optimizedTokens);

  const data = {
    request,
    platform: classification?.platforms?.[0] || 'unknown',
    task_type: classification?.taskType || 'unknown',
    complexity: classification?.complexity || 0,
    format_tier: classification?.formatTier || 'unknown',
    original_tokens: originalTokens,
    optimized_tokens: optimizedTokens,
    tokens_saved: savings.saved,
    savings_percentage: savings.percentage
  };

  await recordTokenUsage(workflowId, data);

  return {
    ...data,
    workflow_id: workflowId
  };
}

/**
 * Clear token tracking data
 */
export async function clearTokenData() {
  const trackingPath = getTokenTrackingPath();

  try {
    await fs.unlink(trackingPath);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') {
      return true; // Already deleted
    }
    throw error;
  }
}

/**
 * Export recent workflows
 */
export async function getRecentWorkflows(limit = 10) {
  const records = await loadTokenUsage();
  return records.slice(-limit).reverse(); // Most recent first
}

/**
 * Get token usage for specific workflow
 */
export async function getWorkflowTokens(workflowId) {
  const records = await loadTokenUsage();
  return records.find(r => r.workflow_id === workflowId);
}

/**
 * Format token count for display
 */
export function formatTokenCount(count) {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}k`;
  }
  return count.toString();
}

/**
 * Format savings for display
 */
export function formatSavings(percentage) {
  const sign = percentage >= 0 ? '+' : '';
  return `${sign}${percentage.toFixed(1)}%`;
}

/**
 * Benchmark format tiers
 *
 * Compare token usage across different format tiers for similar requests
 */
export async function benchmarkFormatTiers(testCases) {
  const results = [];

  for (const testCase of testCases) {
    const { request, simple, medium, complex } = testCase;

    const simpleTokens = estimateTokens(simple);
    const mediumTokens = estimateTokens(medium);
    const complexTokens = estimateTokens(complex);

    // Compare against complex (most verbose)
    const simpleSavings = calculateSavings(complexTokens, simpleTokens);
    const mediumSavings = calculateSavings(complexTokens, mediumTokens);

    results.push({
      request,
      tokens: {
        simple: simpleTokens,
        medium: mediumTokens,
        complex: complexTokens
      },
      savings: {
        simple_vs_complex: simpleSavings.percentage,
        medium_vs_complex: mediumSavings.percentage
      }
    });
  }

  // Calculate overall averages
  const avgSimpleSavings = results.reduce((sum, r) => sum + r.savings.simple_vs_complex, 0) / results.length;
  const avgMediumSavings = results.reduce((sum, r) => sum + r.savings.medium_vs_complex, 0) / results.length;

  return {
    test_cases: results,
    averages: {
      simple_vs_complex: Math.round(avgSimpleSavings * 10) / 10,
      medium_vs_complex: Math.round(avgMediumSavings * 10) / 10
    }
  };
}

/**
 * Export for testing
 */
export const __testing__ = {
  estimateTokens,
  getTokenTrackingPath
};
