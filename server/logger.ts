import { config } from './config.ts'

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

const priorities: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
}

const minimum = priorities[config.logLevel]

/**
 * Small structured logger. Production emits newline-delimited JSON so log
 * shippers can index fields without parsing prose. Development stays readable.
 */
export function log(
  level: LogLevel,
  message: string,
  fields: Record<string, unknown> = {},
): void {
  if (priorities[level] < minimum) return

  const entry = {
    time: new Date().toISOString(),
    level,
    message,
    ...fields,
  }

  const line = config.isProduction
    ? JSON.stringify(entry)
    : `${entry.time} ${level.toUpperCase().padEnd(5)} ${message}${
        Object.keys(fields).length > 0 ? ` ${JSON.stringify(fields)}` : ''
      }`

  if (level === 'error') {
    console.error(line)
  } else if (level === 'warn') {
    console.warn(line)
  } else {
    console.log(line)
  }
}
