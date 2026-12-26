type Fields = Record<string, unknown>

// Log objects, not strings: Workers Logs indexes each field. Never pass tokens,
// cookies, request bodies or personal data.
const write = (level: 'info' | 'warn' | 'error', msg: string, fields: Fields = {}) =>
  console[level]({ level, msg, ...fields })

export const logger = {
  info: (msg: string, fields?: Fields) => write('info', msg, fields),
  warn: (msg: string, fields?: Fields) => write('warn', msg, fields),
  error: (msg: string, fields?: Fields) => write('error', msg, fields),
}
