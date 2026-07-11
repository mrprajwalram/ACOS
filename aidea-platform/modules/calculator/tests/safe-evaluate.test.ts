import { describe, expect, it } from 'vitest';

import { safeEvaluate } from '@/modules/calculator/service/safe-evaluate';

describe('safe-evaluate', () => {
  it('evaluates basic arithmetic', () => {
    expect(safeEvaluate('2 + 3 * 4', {})).toBe(14);
  });

  it('respects operator precedence and parentheses', () => {
    expect(safeEvaluate('(2 + 3) * 4', {})).toBe(20);
  });

  it('supports unary minus', () => {
    expect(safeEvaluate('-5 + 10', {})).toBe(5);
  });

  it('supports variable references', () => {
    expect(safeEvaluate('x * y', { x: 6, y: 7 })).toBe(42);
  });

  it('supports Math.min and Math.max', () => {
    expect(safeEvaluate('Math.min(3, 7)', {})).toBe(3);
    expect(safeEvaluate('Math.max(3, 7)', {})).toBe(7);
  });

  it('supports the power operator', () => {
    expect(safeEvaluate('2 ^ 3', {})).toBe(8);
  });

  it('never uses eval() or Function() — malicious-looking expressions return 0, not execute', () => {
    // No injection vector exists: the parser only recognizes +-*/^, parens, numeric
    // literals, known variable identifiers, and Math.min/Math.max — anything else
    // (unknown identifiers, arbitrary function calls, JS syntax) fails to parse and the
    // catch-all in safeEvaluate returns 0 rather than throwing to the caller.
    expect(safeEvaluate('require("child_process").exec("ls")', {})).toBe(0);
    expect(safeEvaluate('process.exit(1)', {})).toBe(0);
    expect(safeEvaluate('__proto__.constructor("return 1")()', {})).toBe(0);
    expect(safeEvaluate('globalThis', {})).toBe(0);
  });

  it('returns 0 on unknown variable references instead of throwing', () => {
    expect(safeEvaluate('unknownVar + 1', {})).toBe(0);
  });

  it('returns 0 on malformed expressions instead of throwing', () => {
    expect(safeEvaluate('(((', {})).toBe(0);
    expect(safeEvaluate('1 +', {})).toBe(0);
  });
});
