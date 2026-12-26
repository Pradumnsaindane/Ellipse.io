/** Translate the positional placeholders and insert-ignore form used by the
 * SQLite adapter to PostgreSQL while leaving SQL literals and comments alone.
 */
export function toPostgresSql(sql: string): string {
  let index = 0
  let quote: "'" | '"' | null = null
  let lineComment = false
  let blockComment = false
  let result = ''

  for (let i = 0; i < sql.length; i += 1) {
    const char = sql[i]!
    const next = sql[i + 1]
    if (lineComment) {
      result += char
      if (char === '\n') lineComment = false
    } else if (blockComment) {
      result += char
      if (char === '*' && next === '/') {
        result += sql[++i]!
        blockComment = false
      }
    } else if (quote) {
      result += char
      if (char === quote && next === quote) {
        result += sql[++i]!
        continue
      }
      if (char === quote) quote = null
    } else if (char === '-' && next === '-') {
      result += `${char}${sql[++i]!}`
      lineComment = true
    } else if (char === '/' && next === '*') {
      result += `${char}${sql[++i]!}`
      blockComment = true
    } else if (char === "'" || char === '"') {
      result += char
      quote = char
    } else if (char === '?') {
      result += `$${++index}`
    } else {
      result += char
    }
  }

  if (/^\s*INSERT\s+OR\s+IGNORE\s+INTO\b/i.test(result)) {
    result = result.replace(/INSERT\s+OR\s+IGNORE\s+INTO/i, 'INSERT INTO')
    if (!/\bON\s+CONFLICT\b/i.test(result)) {
      result = result.replace(/;\s*$/, '') + ' ON CONFLICT DO NOTHING'
    }
  }

  return result
}
