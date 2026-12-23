// Shared math rendering helpers for the build-time pre-renderer and tests.
// Uses Plurimath's tree-shakeable subpath entry points.

import { parseAsciimath } from '@plurimath/plurimath/asciimath'
import { parseLatex, toLatex } from '@plurimath/plurimath/latex'
import { toMathml } from '@plurimath/plurimath/mathml'

export const MATH_CACHE_SCHEMA_VERSION = 2
export const MATH_RENDERER_VERSION = 2

/**
 * Render a parsed formula to inline MathML, block MathML, and LaTeX.
 * `displayStyle` is passed to Plurimath instead of patching the output.
 * `intent` attributes are rendered when the formula supports them; formulas
 * that Plurimath refuses to intentify fall back to plain rendering and the
 * failure is reported through `onDiagnostic`.
 */
export function renderNode(node, onDiagnostic) {
  const render = (displayStyle) => {
    try {
      return toMathml(node, { displayStyle, intent: true }).trim()
    } catch (error) {
      onDiagnostic?.({ message: error?.message ?? String(error), index: 0 })
      return toMathml(node, { displayStyle }).trim()
    }
  }
  return {
    inline: render(false),
    block: render(true),
    latex: toLatex(node).trim(),
  }
}

/**
 * Parse with an injected parser and render. The parser receives the
 * `onUnsupported` hook so deferred constructs are reported by the caller.
 */
export function renderWithParser(parser, input, onUnsupported, onDiagnostic) {
  return renderNode(parser(input, { onUnsupported }), onDiagnostic)
}

export function renderAsciiMath(input, onUnsupported, onDiagnostic) {
  return renderWithParser(parseAsciimath, input, onUnsupported, onDiagnostic)
}

export function renderLatexMath(input, onUnsupported, onDiagnostic) {
  return renderWithParser(parseLatex, input, onUnsupported, onDiagnostic)
}

export function isMathCacheCurrent(cache, expected) {
  return cache?.schemaVersion === MATH_CACHE_SCHEMA_VERSION
    && cache?.rendererVersion === MATH_RENDERER_VERSION
    && cache?.plurimathVersion === expected.plurimathVersion
    && cache?.sources?.quantities === expected.sources.quantities
    && cache?.sources?.math === expected.sources.math
}
