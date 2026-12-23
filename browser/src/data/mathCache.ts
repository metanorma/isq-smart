export function pickMathExpressions(
  cache: Readonly<Record<string, string>>,
  expressions: Iterable<string>,
): Record<string, string> {
  const picked: Record<string, string> = {}
  for (const expression of expressions) {
    const html = cache[expression]
    if (html) picked[expression] = html
  }
  return picked
}
