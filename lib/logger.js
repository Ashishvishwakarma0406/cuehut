// lib/logger.js
/**
 * Simple, reliable logger for Next.js
 * Avoids pino-pretty worker thread issues in Next.js environment
 */

const isDev = process.env.NODE_ENV === 'development';

// Format timestamp for logs
function getTimestamp() {
    return new Date().toISOString();
}

// Format log entry
function formatLog(level, ...args) {
    const timestamp = getTimestamp();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
    return [prefix, ...args];
}

// Create logger object with standard methods
const logger = {
    info: (...args) => {
        if (isDev) {
            console.log(...formatLog('info', ...args));
        }
    },

    warn: (...args) => {
        console.warn(...formatLog('warn', ...args));
    },

    error: (...args) => {
        console.error(...formatLog('error', ...args));
    },

    debug: (...args) => {
        if (isDev) {
            console.debug(...formatLog('debug', ...args));
        }
    },
};

export default logger;
