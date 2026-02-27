/**
 * Configuration Management
 *
 * Handles user and project-level configuration for Capy.
 *
 * Hierarchy:
 * 1. Project config (.capy/config.json) - highest priority
 * 2. User config (~/.capy/config.json) - fallback
 * 3. Default config (hardcoded) - final fallback
 */

import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';

/**
 * Backward-compatible key mapping: old names -> new names
 */
const AGENT_KEY_MAP = {
  chief: 'lead-capy',
  talking: 'oracle-capy',
  planner: 'architect-capy',
  minions: 'champion-capy'
};

const AGENT_KEY_REVERSE_MAP = Object.fromEntries(
  Object.entries(AGENT_KEY_MAP).map(([k, v]) => [v, k])
);

/**
 * Default configuration
 */
const DEFAULT_CONFIG = {
  agents: {
    'lead-capy': {
      model: 'opus',
      tools: ['Read', 'Write', 'Task', 'Bash', 'Grep', 'Glob']
    },
    'oracle-capy': {
      model: 'haiku',
      tools: ['Read', 'Write', 'AskUserQuestion']
    },
    'architect-capy': {
      model: 'sonnet',
      tools: ['Read', 'Write', 'Glob', 'Grep']
    },
    'champion-capy': {
      model: 'haiku',
      mode: 'acceptEdits',
      tools: ['Read', 'Write', 'Edit', 'Bash']
    }
  },
  workflow: {
    auto_commit: false,
    preview_mode: 'smart', // 'always', 'smart', 'never'
    parallel_minions: 10, // max concurrent minions
    min_minions: 1,
    max_minions: 10,
    git_enabled: true,
    state_tracking: true
  },
  templates: {
    simple_threshold: 3,
    medium_threshold: 8,
    custom_templates_dir: null // Optional custom templates directory
  },
  performance: {
    cache_classifications: true,
    cache_templates: true,
    cache_ttl: 3600, // 1 hour in seconds
    token_tracking: true
  },
  logging: {
    level: 'info', // 'debug', 'info', 'warn', 'error'
    routing_log: true,
    debug_log: false,
    performance_metrics: true
  },
  ui: {
    show_progress: true,
    show_token_usage: true,
    show_agent_names: true,
    colored_output: true
  }
};

/**
 * Get user config path
 */
function getUserConfigPath() {
  return path.join(os.homedir(), '.capy', 'config.json');
}

/**
 * Get project config path
 */
function getProjectConfigPath(cwd = process.cwd()) {
  return path.join(cwd, '.capy', 'config.json');
}

/**
 * Load configuration from file
 */
async function loadConfigFile(filePath) {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null; // File doesn't exist
    }
    throw new Error(`Failed to load config from ${filePath}: ${error.message}`);
  }
}

/**
 * Deep merge two objects
 */
function deepMerge(target, source) {
  const result = { ...target };

  for (const key in source) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      result[key] = deepMerge(target[key] || {}, source[key]);
    } else {
      result[key] = source[key];
    }
  }

  return result;
}

/**
 * Load merged configuration
 *
 * Priority: project config > user config > defaults
 */
export async function loadConfig(cwd = process.cwd()) {
  let config = { ...DEFAULT_CONFIG };

  // Load user config
  const userConfigPath = getUserConfigPath();
  const userConfig = await loadConfigFile(userConfigPath);
  if (userConfig) {
    config = deepMerge(config, normalizeAgentKeys(userConfig));
  }

  // Load project config (highest priority)
  const projectConfigPath = getProjectConfigPath(cwd);
  const projectConfig = await loadConfigFile(projectConfigPath);
  if (projectConfig) {
    config = deepMerge(config, normalizeAgentKeys(projectConfig));
  }

  return config;
}

/**
 * Normalize old agent key names to new names
 * Supports backward compatibility: chief->lead-capy, talking->oracle-capy, etc.
 */
function normalizeAgentKeys(config) {
  if (!config?.agents) return config;

  const normalized = { ...config, agents: { ...config.agents } };

  for (const [oldKey, newKey] of Object.entries(AGENT_KEY_MAP)) {
    if (normalized.agents[oldKey] && !normalized.agents[newKey]) {
      normalized.agents[newKey] = normalized.agents[oldKey];
      delete normalized.agents[oldKey];
    }
  }

  return normalized;
}

/**
 * Save user configuration
 */
export async function saveUserConfig(config) {
  const configPath = getUserConfigPath();
  const configDir = path.dirname(configPath);

  // Ensure directory exists
  await fs.mkdir(configDir, { recursive: true });

  // Write config
  await fs.writeFile(configPath, JSON.stringify(config, null, 2), 'utf-8');

  return configPath;
}

/**
 * Save project configuration
 */
export async function saveProjectConfig(config, cwd = process.cwd()) {
  const configPath = getProjectConfigPath(cwd);
  const configDir = path.dirname(configPath);

  // Ensure directory exists
  await fs.mkdir(configDir, { recursive: true });

  // Write config
  await fs.writeFile(configPath, JSON.stringify(config, null, 2), 'utf-8');

  return configPath;
}

/**
 * Get default configuration
 */
export function getDefaultConfig() {
  return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
}

/**
 * Validate configuration
 */
export function validateConfig(config) {
  const errors = [];

  // Validate agent models
  const validModels = ['opus', 'sonnet', 'haiku'];
  for (const [agent, settings] of Object.entries(config.agents || {})) {
    if (!validModels.includes(settings.model)) {
      errors.push(`Invalid model "${settings.model}" for agent "${agent}". Valid: ${validModels.join(', ')}`);
    }
  }

  // Validate preview mode
  const validPreviewModes = ['always', 'smart', 'never'];
  if (config.workflow?.preview_mode && !validPreviewModes.includes(config.workflow.preview_mode)) {
    errors.push(`Invalid preview_mode "${config.workflow.preview_mode}". Valid: ${validPreviewModes.join(', ')}`);
  }

  // Validate minion counts
  if (config.workflow?.min_minions < 1) {
    errors.push('min_minions must be at least 1');
  }
  if (config.workflow?.max_minions > 20) {
    errors.push('max_minions cannot exceed 20 (performance constraint)');
  }
  if (config.workflow?.min_minions > config.workflow?.max_minions) {
    errors.push('min_minions cannot be greater than max_minions');
  }

  // Validate thresholds
  if (config.templates?.simple_threshold >= config.templates?.medium_threshold) {
    errors.push('simple_threshold must be less than medium_threshold');
  }

  // Validate logging level
  const validLogLevels = ['debug', 'info', 'warn', 'error'];
  if (config.logging?.level && !validLogLevels.includes(config.logging.level)) {
    errors.push(`Invalid log level "${config.logging.level}". Valid: ${validLogLevels.join(', ')}`);
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Get specific configuration value
 */
export async function getConfigValue(key, cwd = process.cwd()) {
  const config = await loadConfig(cwd);

  // Support dot notation (e.g., 'agents.chief.model')
  const parts = key.split('.');
  let value = config;
  for (const part of parts) {
    value = value?.[part];
    if (value === undefined) break;
  }

  return value;
}

/**
 * Set specific configuration value (user config)
 */
export async function setUserConfigValue(key, value) {
  const config = await loadConfigFile(getUserConfigPath()) || {};

  // Support dot notation
  const parts = key.split('.');
  let target = config;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (!target[part] || typeof target[part] !== 'object') {
      target[part] = {};
    }
    target = target[part];
  }
  target[parts[parts.length - 1]] = value;

  // Validate before saving
  const validation = validateConfig(config);
  if (!validation.valid) {
    throw new Error(`Invalid configuration: ${validation.errors.join(', ')}`);
  }

  await saveUserConfig(config);
  return config;
}

/**
 * Set specific configuration value (project config)
 */
export async function setProjectConfigValue(key, value, cwd = process.cwd()) {
  const config = await loadConfigFile(getProjectConfigPath(cwd)) || {};

  // Support dot notation
  const parts = key.split('.');
  let target = config;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (!target[part] || typeof target[part] !== 'object') {
      target[part] = {};
    }
    target = target[part];
  }
  target[parts[parts.length - 1]] = value;

  // Validate before saving
  const validation = validateConfig(config);
  if (!validation.valid) {
    throw new Error(`Invalid configuration: ${validation.errors.join(', ')}`);
  }

  await saveProjectConfig(config, cwd);
  return config;
}

/**
 * Initialize user configuration with defaults
 */
export async function initUserConfig() {
  const configPath = getUserConfigPath();
  const configDir = path.dirname(configPath);

  // Create directory
  await fs.mkdir(configDir, { recursive: true });

  // Write default config
  await fs.writeFile(configPath, JSON.stringify(DEFAULT_CONFIG, null, 2), 'utf-8');

  return configPath;
}

/**
 * Reset configuration to defaults
 */
export async function resetConfig(scope = 'user') {
  if (scope === 'user') {
    await saveUserConfig(DEFAULT_CONFIG);
    return getUserConfigPath();
  } else if (scope === 'project') {
    await saveProjectConfig(DEFAULT_CONFIG);
    return getProjectConfigPath();
  } else {
    throw new Error(`Invalid scope "${scope}". Valid: user, project`);
  }
}

/**
 * Export for testing
 */
export const __testing__ = {
  DEFAULT_CONFIG,
  getUserConfigPath,
  getProjectConfigPath,
  deepMerge,
  AGENT_KEY_MAP,
  normalizeAgentKeys
};
