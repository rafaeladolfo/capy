/**
 * Git Manager
 * Handles git operations for atomic commits and repository management
 */

import { execSync } from 'child_process';

/**
 * Check if current directory is a git repository
 * @param {string} projectRoot - Project root directory
 * @returns {boolean}
 */
export function isGitRepository(projectRoot = process.cwd()) {
  try {
    execSync('git rev-parse --git-dir', {
      cwd: projectRoot,
      stdio: 'pipe'
    });
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Initialize git repository if it doesn't exist
 * @param {string} projectRoot - Project root directory
 * @returns {boolean} - True if initialized, false if already exists
 */
export function initializeRepository(projectRoot = process.cwd()) {
  if (isGitRepository(projectRoot)) {
    return false;
  }

  execSync('git init', {
    cwd: projectRoot,
    stdio: 'pipe'
  });

  return true;
}

/**
 * Get current branch name
 * @param {string} projectRoot - Project root directory
 * @returns {string} - Branch name
 */
export function getCurrentBranch(projectRoot = process.cwd()) {
  try {
    const branch = execSync('git branch --show-current', {
      cwd: projectRoot,
      encoding: 'utf-8',
      stdio: 'pipe'
    }).trim();

    return branch || 'main';
  } catch (error) {
    return 'main';
  }
}

/**
 * Check if working directory is clean
 * @param {string} projectRoot - Project root directory
 * @returns {boolean}
 */
export function isWorkingDirectoryClean(projectRoot = process.cwd()) {
  try {
    const status = execSync('git status --porcelain', {
      cwd: projectRoot,
      encoding: 'utf-8',
      stdio: 'pipe'
    }).trim();

    return status === '';
  } catch (error) {
    return false;
  }
}

/**
 * Get list of modified files
 * @param {string} projectRoot - Project root directory
 * @returns {Array} - Array of file paths
 */
export function getModifiedFiles(projectRoot = process.cwd()) {
  try {
    const output = execSync('git status --porcelain', {
      cwd: projectRoot,
      encoding: 'utf-8',
      stdio: 'pipe'
    }).trim();

    if (!output) return [];

    return output.split('\n').map(line => {
      // Format: "XY filename" where XY is status code
      return line.substring(3).trim();
    });
  } catch (error) {
    return [];
  }
}

/**
 * Stage files for commit
 * @param {Array|string} files - File path(s) to stage
 * @param {string} projectRoot - Project root directory
 */
export function stageFiles(files, projectRoot = process.cwd()) {
  const fileList = Array.isArray(files) ? files : [files];

  if (fileList.length === 0) {
    throw new Error('No files to stage');
  }

  // Quote file paths to handle spaces
  const quotedFiles = fileList.map(f => `"${f}"`).join(' ');

  execSync(`git add ${quotedFiles}`, {
    cwd: projectRoot,
    stdio: 'pipe'
  });
}

/**
 * Build commit message in Capy format
 * @param {Object} options - Commit message options
 * @returns {string} - Formatted commit message
 */
export function buildCommitMessage(options) {
  const {
    type = 'feature',
    title,
    taskId = null,
    championId = null,
    description = null
  } = options;

  if (!title) {
    throw new Error('Commit title is required');
  }

  let message = `capy(${type}): ${title}`;

  // Add body
  const bodyParts = [];

  if (taskId) {
    bodyParts.push(`Task: ${taskId}`);
  }

  if (championId) {
    bodyParts.push(`Champion: ${championId}`);
  }

  if (description) {
    bodyParts.push('');
    bodyParts.push(description);
  }

  if (bodyParts.length > 0) {
    message += '\n\n' + bodyParts.join('\n');
  }

  return message;
}

/**
 * Create atomic commit
 * @param {Object} options - Commit options
 * @param {string} projectRoot - Project root directory
 * @returns {string} - Commit hash
 */
export function createCommit(options, projectRoot = process.cwd()) {
  const {
    files = [],
    type = 'feature',
    title,
    taskId = null,
    championId = null,
    description = null,
    skipHooks = false
  } = options;

  // Stage files
  if (files.length > 0) {
    stageFiles(files, projectRoot);
  }

  // Build commit message
  const message = buildCommitMessage({
    type,
    title,
    taskId,
    championId,
    description
  });

  // Create commit
  const noVerify = skipHooks ? '--no-verify' : '';

  try {
    execSync(`git commit ${noVerify} -m "${message.replace(/"/g, '\\"')}"`, {
      cwd: projectRoot,
      stdio: 'pipe'
    });
  } catch (error) {
    // If commit fails, try with heredoc approach for complex messages
    const escapedMessage = message.replace(/'/g, "'\\''");
    execSync(`git commit ${noVerify} -m '${escapedMessage}'`, {
      cwd: projectRoot,
      stdio: 'pipe'
    });
  }

  // Get commit hash
  return getLatestCommitHash(projectRoot);
}

/**
 * Get latest commit hash
 * @param {string} projectRoot - Project root directory
 * @param {boolean} short - Return short hash
 * @returns {string} - Commit hash
 */
export function getLatestCommitHash(projectRoot = process.cwd(), short = true) {
  const format = short ? '--short' : '';

  try {
    return execSync(`git rev-parse ${format} HEAD`, {
      cwd: projectRoot,
      encoding: 'utf-8',
      stdio: 'pipe'
    }).trim();
  } catch (error) {
    return '';
  }
}

/**
 * Get commit details
 * @param {string} commitHash - Commit hash
 * @param {string} projectRoot - Project root directory
 * @returns {Object} - Commit details
 */
export function getCommitDetails(commitHash, projectRoot = process.cwd()) {
  try {
    const message = execSync(`git log -1 --pretty=%B ${commitHash}`, {
      cwd: projectRoot,
      encoding: 'utf-8',
      stdio: 'pipe'
    }).trim();

    const author = execSync(`git log -1 --pretty=%an ${commitHash}`, {
      cwd: projectRoot,
      encoding: 'utf-8',
      stdio: 'pipe'
    }).trim();

    const date = execSync(`git log -1 --pretty=%ai ${commitHash}`, {
      cwd: projectRoot,
      encoding: 'utf-8',
      stdio: 'pipe'
    }).trim();

    const files = execSync(`git diff-tree --no-commit-id --name-only -r ${commitHash}`, {
      cwd: projectRoot,
      encoding: 'utf-8',
      stdio: 'pipe'
    }).trim().split('\n').filter(Boolean);

    return {
      hash: commitHash,
      message,
      author,
      date,
      files
    };
  } catch (error) {
    return null;
  }
}

/**
 * Create a new branch
 * @param {string} branchName - Branch name
 * @param {string} projectRoot - Project root directory
 * @param {boolean} checkout - Whether to checkout the branch
 */
export function createBranch(branchName, projectRoot = process.cwd(), checkout = true) {
  const checkoutFlag = checkout ? '-b' : '';

  execSync(`git ${checkout ? 'checkout' : 'branch'} ${checkoutFlag} ${branchName}`, {
    cwd: projectRoot,
    stdio: 'pipe'
  });
}

/**
 * Switch to a branch
 * @param {string} branchName - Branch name
 * @param {string} projectRoot - Project root directory
 */
export function switchBranch(branchName, projectRoot = process.cwd()) {
  execSync(`git checkout ${branchName}`, {
    cwd: projectRoot,
    stdio: 'pipe'
  });
}

/**
 * Get list of commits for current branch
 * @param {string} projectRoot - Project root directory
 * @param {number} limit - Maximum number of commits to return
 * @returns {Array} - Array of commit objects
 */
export function getRecentCommits(projectRoot = process.cwd(), limit = 10) {
  try {
    const output = execSync(`git log --oneline -n ${limit}`, {
      cwd: projectRoot,
      encoding: 'utf-8',
      stdio: 'pipe'
    }).trim();

    if (!output) return [];

    return output.split('\n').map(line => {
      const [hash, ...messageParts] = line.split(' ');
      return {
        hash,
        message: messageParts.join(' ')
      };
    });
  } catch (error) {
    return [];
  }
}

/**
 * Get commits by Capy (filter by commit prefix)
 * @param {string} projectRoot - Project root directory
 * @param {number} limit - Maximum number of commits
 * @returns {Array} - Array of Capy commit objects
 */
export function getCapyCommits(projectRoot = process.cwd(), limit = 50) {
  try {
    const output = execSync(`git log --oneline --grep="^capy(" -n ${limit}`, {
      cwd: projectRoot,
      encoding: 'utf-8',
      stdio: 'pipe'
    }).trim();

    if (!output) return [];

    return output.split('\n').map(line => {
      const [hash, ...messageParts] = line.split(' ');
      return {
        hash,
        message: messageParts.join(' ')
      };
    });
  } catch (error) {
    return [];
  }
}

/**
 * Rollback last commit (soft reset)
 * @param {string} projectRoot - Project root directory
 */
export function rollbackLastCommit(projectRoot = process.cwd()) {
  execSync('git reset --soft HEAD~1', {
    cwd: projectRoot,
    stdio: 'pipe'
  });
}

/**
 * Rollback to specific commit (soft reset)
 * @param {string} commitHash - Commit hash to reset to
 * @param {string} projectRoot - Project root directory
 */
export function rollbackToCommit(commitHash, projectRoot = process.cwd()) {
  execSync(`git reset --soft ${commitHash}`, {
    cwd: projectRoot,
    stdio: 'pipe'
  });
}

/**
 * Get diff for staged files
 * @param {string} projectRoot - Project root directory
 * @returns {string} - Diff output
 */
export function getStagedDiff(projectRoot = process.cwd()) {
  try {
    return execSync('git diff --cached', {
      cwd: projectRoot,
      encoding: 'utf-8',
      stdio: 'pipe'
    });
  } catch (error) {
    return '';
  }
}

/**
 * Get diff for unstaged files
 * @param {string} projectRoot - Project root directory
 * @returns {string} - Diff output
 */
export function getUnstagedDiff(projectRoot = process.cwd()) {
  try {
    return execSync('git diff', {
      cwd: projectRoot,
      encoding: 'utf-8',
      stdio: 'pipe'
    });
  } catch (error) {
    return '';
  }
}

/**
 * Validate commit type
 * @param {string} type - Commit type
 * @returns {boolean}
 */
export function isValidCommitType(type) {
  const validTypes = ['feature', 'refactor', 'fix', 'test', 'setup', 'docs', 'style', 'chore'];
  return validTypes.includes(type);
}

/**
 * Parse commit message to extract task info
 * @param {string} message - Commit message
 * @returns {Object} - Parsed info
 */
export function parseCommitMessage(message) {
  const lines = message.split('\n');
  const firstLine = lines[0];

  // Extract type and title
  const typeMatch = firstLine.match(/^capy\((\w+)\): (.+)$/);
  if (!typeMatch) {
    return null;
  }

  const [, type, title] = typeMatch;

  // Extract task ID
  const taskMatch = message.match(/Task: (\w+)/);
  const taskId = taskMatch ? taskMatch[1] : null;

  // Extract champion ID
  const championMatch = message.match(/Champion: ([\w-]+)/);
  const championId = championMatch ? championMatch[1] : null;

  return {
    type,
    title,
    taskId,
    championId
  };
}
