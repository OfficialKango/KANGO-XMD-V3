// KANGO-XMD production console filter.
// Keep the branded application lifecycle visible; suppress routine internals.
// Warnings and errors are deliberately never filtered.
'use strict';

const originalLog = console.log.bind(console);
const originalInfo = console.info.bind(console);
const originalDebug = console.debug.bind(console);
const originalWarn = console.warn.bind(console);
const originalError = console.error.bind(console);
const chalk = require('chalk');
// Force basic ANSI colors in non-TTY hosting-panel logs as well as terminals.
chalk.level = 1;

const noisyPrefixes = [
  /^\[KANGO-VV(?:-CAPTURE|-STORE)?\]/i,
  /^\[KANGO-AUTH\]/i,
  /^\[KANGO-SETTINGS\]/i,
  /^\[KANGO-DB\]/i,
  /^\[KANGO-DISPATCH\]/i,
  /^\[KANGO-STATUS(?:-SCHEDULER)?\]/i,
  /^\[STATUS(?:-SCHEDULER|-CACHE)?\]/i,
  /^\[POST-STATUS\]/i
];

const noisyMessages = [
  /syncing local database/i,
  /database created successfully/i,
  /sqlite ready:/i,
  /session .* loaded from/i,
  /session credentials imported/i,
  /raw message received/i,
  /incoming event missing message key fields/i,
  /status scheduler bound to current socket/i
];

function shouldSuppress(args) {
  const first = args.find(value => typeof value === 'string');
  if (!first) return true;
  const message = first.replace(/\u001b\[[0-9;]*m/g, '');
  if (noisyPrefixes.some(pattern => pattern.test(message)) ||
      noisyMessages.some(pattern => pattern.test(message))) return true;
  // Production console is intentionally KANGO-branded and concise.
  return !/KANGO-XMD|KANGO-CHANNEL/i.test(message);
}

function hasAnsi(value) {
  return typeof value === 'string' && /\u001b\[[0-9;]*m/.test(value);
}

console.log = (...args) => {
  if (shouldSuppress(args)) return;
  if (typeof args[0] === 'string' && /KANGO-XMD/i.test(args[0]) && !hasAnsi(args[0])) {
    return originalLog(chalk.cyan(args[0]), ...args.slice(1));
  }
  return originalLog(...args);
};
console.info = (...args) => {
  if (shouldSuppress(args)) return;
  if (typeof args[0] === 'string' && /KANGO-XMD/i.test(args[0]) && !hasAnsi(args[0])) {
    return originalInfo(chalk.cyan(args[0]), ...args.slice(1));
  }
  return originalInfo(...args);
};
console.warn = (...args) => {
  if (typeof args[0] === 'string' && !hasAnsi(args[0])) return originalWarn(chalk.yellow(args[0]), ...args.slice(1));
  return originalWarn(...args);
};
console.error = (...args) => {
  if (typeof args[0] === 'string' && !hasAnsi(args[0])) return originalError(chalk.red(args[0]), ...args.slice(1));
  return originalError(...args);
};
console.debug = () => {};

// Keep references available for deliberate diagnostics if needed.
global.KANGO_CONSOLE = Object.freeze({
  log: originalLog,
  info: originalInfo,
  debug: originalDebug,
  warn: originalWarn,
  error: originalError
});

module.exports = global.KANGO_CONSOLE;
