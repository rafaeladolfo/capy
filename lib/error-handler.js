/**
 * Error Handler
 * Manages error handling, retry logic, and user-friendly error messages
 */

/**
 * Error types
 */
export const ErrorType = {
  CLASSIFICATION: 'classification',
  TEMPLATE_NOT_FOUND: 'template_not_found',
  TEMPLATE_RENDER: 'template_render',
  STATE_FILE: 'state_file',
  AGENT_SPAWN: 'agent_spawn',
  AGENT_EXECUTION: 'agent_execution',
  GIT_OPERATION: 'git_operation',
  TASK_DEPENDENCY: 'task_dependency',
  TIMEOUT: 'timeout',
  UNKNOWN: 'unknown'
};

/**
 * CapyError class for structured error handling
 */
export class CapyError extends Error {
  constructor(type, message, details = {}) {
    super(message);
    this.name = 'CapyError';
    this.type = type;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }

  toJSON() {
    return {
      name: this.name,
      type: this.type,
      message: this.message,
      details: this.details,
      timestamp: this.timestamp
    };
  }
}

/**
 * Retry configuration
 */
const DEFAULT_RETRY_CONFIG = {
  maxAttempts: 3,
  delayMs: 1000,
  backoffMultiplier: 2,
  maxDelayMs: 10000
};

/**
 * Retry an async function with exponential backoff
 * @param {Function} fn - Async function to retry
 * @param {Object} config - Retry configuration
 * @returns {Promise} - Result of function
 */
export async function retryWithBackoff(fn, config = {}) {
  const {
    maxAttempts = DEFAULT_RETRY_CONFIG.maxAttempts,
    delayMs = DEFAULT_RETRY_CONFIG.delayMs,
    backoffMultiplier = DEFAULT_RETRY_CONFIG.backoffMultiplier,
    maxDelayMs = DEFAULT_RETRY_CONFIG.maxDelayMs,
    onRetry = null
  } = config;

  let lastError;
  let currentDelay = delayMs;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (attempt === maxAttempts) {
        throw lastError;
      }

      // Call retry callback if provided
      if (onRetry) {
        onRetry(attempt, maxAttempts, error);
      }

      // Wait before retry
      await new Promise(resolve => setTimeout(resolve, currentDelay));

      // Increase delay with backoff
      currentDelay = Math.min(currentDelay * backoffMultiplier, maxDelayMs);
    }
  }

  throw lastError;
}

/**
 * Get user-friendly error message
 * @param {Error|CapyError} error - Error object
 * @returns {string} - User-friendly message
 */
export function getUserFriendlyMessage(error) {
  if (error instanceof CapyError) {
    switch (error.type) {
      case ErrorType.CLASSIFICATION:
        return `Unable to classify your request: ${error.message}. Please provide more details about your project.`;

      case ErrorType.TEMPLATE_NOT_FOUND:
        return `Template not found: ${error.message}. This might be a configuration issue.`;

      case ErrorType.TEMPLATE_RENDER:
        return `Error rendering template: ${error.message}. Please check your clarification answers.`;

      case ErrorType.STATE_FILE:
        return `Error accessing state files: ${error.message}. The .capy directory may be corrupted.`;

      case ErrorType.AGENT_SPAWN:
        return `Unable to spawn agent: ${error.message}. Please try again.`;

      case ErrorType.AGENT_EXECUTION:
        return `Agent execution failed: ${error.message}. Check the logs for details.`;

      case ErrorType.GIT_OPERATION:
        return `Git operation failed: ${error.message}. Make sure your repository is properly configured.`;

      case ErrorType.TASK_DEPENDENCY:
        return `Task dependency error: ${error.message}. Some tasks may not be able to run yet.`;

      case ErrorType.TIMEOUT:
        return `Operation timed out: ${error.message}. The task may be taking longer than expected.`;

      default:
        return `An error occurred: ${error.message}`;
    }
  }

  // Generic error
  return `An unexpected error occurred: ${error.message}. Please try again.`;
}

/**
 * Log error to file
 * @param {Error|CapyError} error - Error object
 * @param {string} projectRoot - Project root directory
 */
export async function logError(error, projectRoot = process.cwd()) {
  const { promises: fs } = await import('fs');
  const path = await import('path');

  const logDir = path.join(projectRoot, '.capy');
  const logFile = path.join(logDir, 'errors.log');

  const entry = {
    timestamp: new Date().toISOString(),
    error: error instanceof CapyError ? error.toJSON() : {
      name: error.name,
      message: error.message,
      stack: error.stack
    }
  };

  const logLine = JSON.stringify(entry) + '\n';

  try {
    await fs.mkdir(logDir, { recursive: true });
    await fs.appendFile(logFile, logLine);
  } catch (err) {
    // Silent fail - don't throw on logging errors
    console.error('Failed to log error:', err);
  }
}

/**
 * Wrap async function with error handling
 * @param {Function} fn - Async function
 * @param {Object} options - Error handling options
 * @returns {Function} - Wrapped function
 */
export function withErrorHandling(fn, options = {}) {
  const {
    errorType = ErrorType.UNKNOWN,
    retry = false,
    retryConfig = {},
    logErrors = true,
    projectRoot = process.cwd()
  } = options;

  return async function(...args) {
    try {
      const execute = async () => await fn(...args);

      if (retry) {
        return await retryWithBackoff(execute, retryConfig);
      }

      return await execute();
    } catch (error) {
      // Convert to CapyError if not already
      const capyError = error instanceof CapyError
        ? error
        : new CapyError(errorType, error.message, { originalError: error });

      // Log error
      if (logErrors) {
        await logError(capyError, projectRoot);
      }

      throw capyError;
    }
  };
}

/**
 * Check if error is recoverable
 * @param {Error|CapyError} error - Error object
 * @returns {boolean}
 */
export function isRecoverableError(error) {
  if (!(error instanceof CapyError)) {
    return false;
  }

  const recoverableTypes = [
    ErrorType.AGENT_SPAWN,
    ErrorType.TIMEOUT,
    ErrorType.STATE_FILE
  ];

  return recoverableTypes.includes(error.type);
}

/**
 * Get recovery suggestion
 * @param {CapyError} error - Error object
 * @returns {string|null} - Recovery suggestion
 */
export function getRecoverySuggestion(error) {
  if (!(error instanceof CapyError)) {
    return null;
  }

  switch (error.type) {
    case ErrorType.AGENT_SPAWN:
      return 'Try spawning the agent again. If the problem persists, check system resources.';

    case ErrorType.TIMEOUT:
      return 'The operation timed out. Try increasing the timeout or breaking the task into smaller pieces.';

    case ErrorType.STATE_FILE:
      return 'Try reinitializing the session with a fresh .capy directory.';

    case ErrorType.TASK_DEPENDENCY:
      return 'Check that all dependent tasks have completed successfully.';

    case ErrorType.GIT_OPERATION:
      return 'Verify your git configuration and ensure you have write permissions.';

    case ErrorType.TEMPLATE_NOT_FOUND:
      return 'Check that all templates are properly installed in the templates/ directory.';

    default:
      return null;
  }
}

/**
 * Create formatted error report
 * @param {Error|CapyError} error - Error object
 * @param {Object} context - Additional context
 * @returns {string} - Formatted error report
 */
export function formatErrorReport(error, context = {}) {
  const lines = [];

  lines.push('═══════════════════════════════════════');
  lines.push('CAPY ERROR REPORT');
  lines.push('═══════════════════════════════════════');
  lines.push('');

  if (error instanceof CapyError) {
    lines.push(`Type: ${error.type}`);
    lines.push(`Time: ${error.timestamp}`);
  } else {
    lines.push(`Type: ${error.name || 'Unknown'}`);
    lines.push(`Time: ${new Date().toISOString()}`);
  }

  lines.push('');
  lines.push('Message:');
  lines.push(`  ${error.message}`);
  lines.push('');

  // User-friendly message
  lines.push('What this means:');
  lines.push(`  ${getUserFriendlyMessage(error)}`);
  lines.push('');

  // Recovery suggestion
  const suggestion = getRecoverySuggestion(error);
  if (suggestion) {
    lines.push('What to do:');
    lines.push(`  ${suggestion}`);
    lines.push('');
  }

  // Context
  if (Object.keys(context).length > 0) {
    lines.push('Context:');
    Object.entries(context).forEach(([key, value]) => {
      lines.push(`  ${key}: ${JSON.stringify(value)}`);
    });
    lines.push('');
  }

  // Details
  if (error instanceof CapyError && Object.keys(error.details).length > 0) {
    lines.push('Details:');
    Object.entries(error.details).forEach(([key, value]) => {
      lines.push(`  ${key}: ${JSON.stringify(value)}`);
    });
    lines.push('');
  }

  lines.push('═══════════════════════════════════════');

  return lines.join('\n');
}

/**
 * Handle agent failure with retry logic
 * @param {string} agentType - Agent type that failed
 * @param {Error} error - Error that occurred
 * @param {Object} options - Options for handling
 * @returns {Promise<Object>} - Recovery action
 */
export async function handleAgentFailure(agentType, error, options = {}) {
  const {
    maxRetries = 2,
    projectRoot = process.cwd(),
    onRetry = null
  } = options;

  await logError(
    new CapyError(ErrorType.AGENT_EXECUTION, `${agentType} failed: ${error.message}`, {
      agentType,
      originalError: error.message
    }),
    projectRoot
  );

  // Determine if we should retry
  const shouldRetry = isRecoverableError(error) && maxRetries > 0;

  if (shouldRetry && onRetry) {
    onRetry(agentType, maxRetries);
  }

  return {
    shouldRetry,
    remainingRetries: maxRetries - 1,
    error: getUserFriendlyMessage(error),
    suggestion: getRecoverySuggestion(error)
  };
}

/**
 * Validate operation prerequisites
 * @param {Object} checks - Checks to perform
 * @throws {CapyError} - If validation fails
 */
export function validatePrerequisites(checks) {
  const {
    gitRepository = null,
    stateInitialized = null,
    tasksAvailable = null,
    projectRoot = null
  } = checks;

  if (gitRepository === false) {
    throw new CapyError(
      ErrorType.GIT_OPERATION,
      'Not a git repository',
      { check: 'gitRepository' }
    );
  }

  if (stateInitialized === false) {
    throw new CapyError(
      ErrorType.STATE_FILE,
      'Session not initialized',
      { check: 'stateInitialized' }
    );
  }

  if (tasksAvailable === false) {
    throw new CapyError(
      ErrorType.TASK_DEPENDENCY,
      'No tasks available',
      { check: 'tasksAvailable' }
    );
  }

  if (projectRoot === null || projectRoot === '') {
    throw new CapyError(
      ErrorType.UNKNOWN,
      'Project root not specified',
      { check: 'projectRoot' }
    );
  }
}
