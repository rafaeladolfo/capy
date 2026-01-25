#!/usr/bin/env node

/**
 * Capy Installation Script
 * Installs Capy commands and workflows to Claude Code
 */

import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import os from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, '..');

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  blue: '\x1b[34m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function header(message) {
  console.log('');
  log('═'.repeat(60), 'cyan');
  log(message, 'bright');
  log('═'.repeat(60), 'cyan');
  console.log('');
}

function success(message) {
  log(`✅ ${message}`, 'green');
}

function info(message) {
  log(`ℹ️  ${message}`, 'blue');
}

function warn(message) {
  log(`⚠️  ${message}`, 'yellow');
}

/**
 * Prompt user for input
 */
async function prompt(question, defaultValue = '') {
  const readline = await import('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    const suffix = defaultValue ? ` (${defaultValue})` : '';
    rl.question(`${question}${suffix}: `, (answer) => {
      rl.close();
      resolve(answer.trim() || defaultValue);
    });
  });
}

/**
 * Check if directory exists
 */
async function dirExists(dir) {
  try {
    const stat = await fs.stat(dir);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

/**
 * Copy directory recursively
 */
async function copyDir(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      await copyDir(srcPath, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

/**
 * Count files in directory
 */
async function countFiles(dir) {
  let count = 0;

  async function walk(directory) {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else {
        count++;
      }
    }
  }

  await walk(dir);
  return count;
}

/**
 * Main installation function
 */
async function install(options = {}) {
  header('🦫 Capy Installation');

  const { global, local, force } = options;

  // Determine installation location
  let installGlobal = global;
  let installLocal = local;

  if (!global && !local) {
    log('Where would you like to install Capy?', 'cyan');
    log('  1. Global  (~/.claude/skills/capy) - Available in all projects', 'blue');
    log('  2. Local   (./.claude/skills/capy) - Only in current project', 'blue');
    console.log('');

    const choice = await prompt('Enter choice [1/2]', '1');
    installGlobal = choice === '1';
    installLocal = choice === '2';
  }

  const targetBase = installGlobal
    ? path.join(os.homedir(), '.claude')
    : path.join(process.cwd(), '.claude');

  const skillsDir = path.join(targetBase, 'skills');

  info(`Installation target: ${skillsDir}`);
  console.log('');

  // Remove old capy installations (both individual skills and shared lib)
  try {
    const skillFiles = await fs.readdir(skillsDir);
    let hasExisting = false;

    for (const file of skillFiles) {
      if (file.startsWith('capy-') || file === 'capy' || file === 'capy-lib') {
        hasExisting = true;
        break;
      }
    }

    if (hasExisting && !force) {
      warn('Capy is already installed.');
      const overwrite = await prompt('Overwrite existing installation? [y/N]', 'n');
      if (overwrite.toLowerCase() !== 'y') {
        log('Installation cancelled.', 'yellow');
        return;
      }
    }

    if (hasExisting) {
      info('Removing existing installation...');
      for (const file of skillFiles) {
        if (file.startsWith('capy-') || file === 'capy' || file === 'capy-lib') {
          await fs.rm(path.join(skillsDir, file), { recursive: true, force: true });
        }
      }
    }
  } catch {
    // Skills directory might not exist yet
  }

  // Create base directories
  await fs.mkdir(skillsDir, { recursive: true });
  success('Created skills directory');

  // Install commands as individual skill directories with SKILL.md
  // Per Claude Code requirements: each skill is a directory with SKILL.md file
  // Skill names can only contain lowercase letters, numbers, and hyphens
  info('Installing commands...');
  const commandsSrc = path.join(projectRoot, 'commands', 'capy');

  if (await dirExists(commandsSrc)) {
    const commandFiles = await fs.readdir(commandsSrc);
    let commandCount = 0;
    for (const file of commandFiles) {
      if (file.endsWith('.md')) {
        const name = file.replace('.md', '');
        const skillName = `capy-${name}`; // e.g., "capy-help"
        const skillDir = path.join(skillsDir, skillName);
        const src = path.join(commandsSrc, file);
        const dest = path.join(skillDir, 'SKILL.md'); // Must be named SKILL.md

        // Create skill directory
        await fs.mkdir(skillDir, { recursive: true });

        // Read file, update name field and import paths
        let content = await fs.readFile(src, 'utf-8');

        // Update skill name to use hyphens
        content = content.replace(/^name: .*$/m, `name: ${skillName}`);

        // Update ALL references to capy/ paths to capy-lib/
        // This handles imports, file paths, and documentation references
        content = content.replace(/from ['"]\.\.\/lib\//g, "from '../capy-lib/lib/");
        content = content.replace(/from ['"]\.\.\/workflows\//g, "from '../capy-lib/workflows/");
        content = content.replace(/from ['"]\.\.\/templates\//g, "from '../capy-lib/templates/");
        content = content.replace(/\.\.\/\.\.\/lib\//g, "../capy-lib/lib/");
        content = content.replace(/\.\.\/\.\.\/workflows\//g, "../capy-lib/workflows/");
        content = content.replace(/\.\.\/\.\.\/templates\//g, "../capy-lib/templates/");

        // Update absolute-style paths (with or without ~)
        // Note: Keep some documentation references to .claude/skills/capy/
        // but update functional paths to capy-lib
        content = content.replace(/\.claude\/skills\/capy\/lib\//g, ".claude/skills/capy-lib/lib/");
        content = content.replace(/\.claude\/skills\/capy\/workflows\//g, ".claude/skills/capy-lib/workflows/");
        content = content.replace(/\.claude\/skills\/capy\/templates\//g, ".claude/skills/capy-lib/templates/");
        content = content.replace(/\.claude\/skills\/capy\/examples\//g, ".claude/skills/capy-lib/examples/");
        content = content.replace(/\.claude\/skills\/capy\/commands\//g, ".claude/skills/capy-*/");
        content = content.replace(/~\/\.claude\/skills\/capy\/lib\//g, "~/.claude/skills/capy-lib/lib/");
        content = content.replace(/~\/\.claude\/skills\/capy\/workflows\//g, "~/.claude/skills/capy-lib/workflows/");
        content = content.replace(/~\/\.claude\/skills\/capy\/templates\//g, "~/.claude/skills/capy-lib/templates/");

        await fs.writeFile(dest, content, 'utf-8');
        commandCount++;
      }
    }
    success(`Installed ${commandCount} command(s)`);
  } else {
    warn('Commands directory not found, skipping');
  }

  // Create shared library directory for supporting files
  const sharedDir = path.join(skillsDir, 'capy-lib');
  await fs.mkdir(sharedDir, { recursive: true });

  // Copy agents as workflows
  info('Installing workflows...');
  const agentsSrc = path.join(projectRoot, 'agents');
  const workflowsDest = path.join(sharedDir, 'workflows');

  if (await dirExists(agentsSrc)) {
    await copyDir(agentsSrc, workflowsDest);
    const workflowCount = await countFiles(workflowsDest);
    success(`Installed ${workflowCount} workflow(s)`);
  } else {
    warn('Agents directory not found, skipping');
  }

  // Copy templates
  info('Installing templates...');
  const templatesSrc = path.join(projectRoot, 'templates');
  const templatesDest = path.join(sharedDir, 'templates');

  if (await dirExists(templatesSrc)) {
    await copyDir(templatesSrc, templatesDest);
    const templateCount = await countFiles(templatesDest);
    success(`Installed ${templateCount} template(s)`);
  } else {
    warn('Templates directory not found, skipping');
  }

  // Copy libraries
  info('Installing libraries...');
  const libSrc = path.join(projectRoot, 'lib');
  const libDest = path.join(sharedDir, 'lib');

  if (await dirExists(libSrc)) {
    await copyDir(libSrc, libDest);
    const libCount = await countFiles(libDest);
    success(`Installed ${libCount} library file(s)`);
  } else {
    warn('Library directory not found, skipping');
  }

  // Create package.json for node_modules resolution
  info('Creating package.json...');
  const packageJson = {
    name: 'capy-skills',
    version: '0.1.0',
    type: 'module',
    private: true
  };
  await fs.writeFile(
    path.join(sharedDir, 'package.json'),
    JSON.stringify(packageJson, null, 2)
  );
  success('Created package.json');

  console.log('');
  header('✨ Installation Complete!');

  log('Capy has been installed successfully.', 'green');
  console.log('');
  log('Available Commands (9):', 'bright');
  log('  Core Workflows:', 'cyan');
  log('    /capy-optimize   - Transform request with full workflow', 'blue');
  log('    /capy-fast       - Quick transformation without confirmations', 'blue');
  log('    /capy-analyze    - Classify request and recommend format', 'blue');
  console.log('');
  log('  Workflow Management:', 'cyan');
  log('    /capy-status     - Check current workflow progress', 'blue');
  log('    /capy-continue   - Resume interrupted workflow', 'blue');
  log('    /capy-cancel     - Cancel and cleanup workflow', 'blue');
  console.log('');
  log('  Configuration & Analytics:', 'cyan');
  log('    /capy-settings   - View and modify settings', 'blue');
  log('    /capy-tokens     - Token usage analytics', 'blue');
  log('    /capy-help       - Show help and documentation', 'blue');
  console.log('');
  log('Example Usage:', 'bright');
  log('  /capy-optimize Build a minimalistic weather app for iOS', 'cyan');
  log('  /capy-status     # Check progress + token usage', 'cyan');
  log('  /capy-tokens     # View analytics', 'cyan');
  log('  /capy-settings set workflow.parallel_minions 5', 'cyan');
  console.log('');
  log('Documentation:', 'bright');
  log('  https://github.com/your-repo/capy', 'blue');
  console.log('');
}

/**
 * Uninstall function
 */
async function uninstall(options = {}) {
  header('🦫 Capy Uninstallation');

  const { global, local } = options;

  // Determine installation location
  let uninstallGlobal = global;
  let uninstallLocal = local;

  if (!global && !local) {
    log('Which installation would you like to remove?', 'cyan');
    log('  1. Global  (~/.claude/skills/capy)', 'blue');
    log('  2. Local   (./.claude/skills/capy)', 'blue');
    log('  3. Both', 'blue');
    console.log('');

    const choice = await prompt('Enter choice [1/2/3]', '1');
    uninstallGlobal = choice === '1' || choice === '3';
    uninstallLocal = choice === '2' || choice === '3';
  }

  const locations = [];
  if (uninstallGlobal) {
    locations.push(path.join(os.homedir(), '.claude', 'skills', 'capy'));
  }
  if (uninstallLocal) {
    locations.push(path.join(process.cwd(), '.claude', 'skills', 'capy'));
  }

  for (const location of locations) {
    if (await dirExists(location)) {
      info(`Removing ${location}...`);
      await fs.rm(location, { recursive: true, force: true });
      success(`Removed ${location}`);
    } else {
      warn(`Not found: ${location}`);
    }
  }

  console.log('');
  success('Uninstallation complete!');
  console.log('');
}

/**
 * Show version
 */
function showVersion() {
  const packageJsonPath = path.join(projectRoot, 'package.json');
  try {
    const packageJson = JSON.parse(require('fs').readFileSync(packageJsonPath, 'utf-8'));
    log(`Capy v${packageJson.version}`, 'bright');
  } catch {
    log('Capy v0.1.0', 'bright');
  }
}

/**
 * Show help
 */
function showHelp() {
  log('Usage: npx capy [command] [options]', 'bright');
  console.log('');
  log('Commands:', 'bright');
  log('  install      Install Capy to Claude Code (default)', 'blue');
  log('  uninstall    Remove Capy from Claude Code', 'blue');
  log('  version      Show version information', 'blue');
  log('  help         Show this help message', 'blue');
  console.log('');
  log('Options:', 'bright');
  log('  --global     Install globally (~/.claude)', 'blue');
  log('  --local      Install locally (./.claude)', 'blue');
  log('  --force      Overwrite existing installation', 'blue');
  console.log('');
  log('Examples:', 'bright');
  log('  npx capy                    # Interactive installation', 'cyan');
  log('  npx capy --global           # Install globally', 'cyan');
  log('  npx capy --local            # Install locally', 'cyan');
  log('  npx capy uninstall          # Remove installation', 'cyan');
  console.log('');
}

// Parse command line arguments
const args = process.argv.slice(2);
const command = args.find(arg => !arg.startsWith('--')) || 'install';
const options = {
  global: args.includes('--global'),
  local: args.includes('--local'),
  force: args.includes('--force')
};

// Execute command
(async () => {
  try {
    switch (command) {
      case 'install':
        await install(options);
        break;
      case 'uninstall':
        await uninstall(options);
        break;
      case 'version':
        showVersion();
        break;
      case 'help':
        showHelp();
        break;
      default:
        log(`Unknown command: ${command}`, 'yellow');
        showHelp();
        process.exit(1);
    }
  } catch (error) {
    console.error('');
    log('Error during installation:', 'yellow');
    console.error(error.message);
    console.error('');
    process.exit(1);
  }
})();
