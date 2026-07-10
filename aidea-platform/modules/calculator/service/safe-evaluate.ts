/**
 * Dependency-free, sandboxed arithmetic expression evaluator for calculator formulas.
 * Supports: + - * / ^ (power), unary minus, parentheses, numeric literals, variable
 * references, and Math.min(...)/Math.max(...) calls. Deliberately does NOT use eval()
 * or the Function() constructor — every seeded calculator_templates.formula_json
 * expression (e.g. "((annualBenefit * projectDurationYears - totalInvestment) /
 * totalInvestment) * 100") is a pure math expression over known variable names, so a
 * small recursive-descent parser is sufficient and safe.
 */
type Token =
  | { kind: 'num'; value: number }
  | { kind: 'ident'; value: string }
  | { kind: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { kind: 'lparen' }
  | { kind: 'rparen' }
  | { kind: 'comma' };

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i]!;
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let j = i + 1;
      while (j < expr.length && /[0-9.]/.test(expr[j]!)) j += 1;
      const value = Number(expr.slice(i, j));
      if (Number.isNaN(value)) throw new Error(`Invalid number literal at ${i}`);
      tokens.push({ kind: 'num', value });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < expr.length && /[A-Za-z0-9_.]/.test(expr[j]!)) j += 1;
      tokens.push({ kind: 'ident', value: expr.slice(i, j) });
      i = j;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ kind: 'op', value: ch });
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ kind: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'rparen' });
      i += 1;
      continue;
    }
    if (ch === ',') {
      tokens.push({ kind: 'comma' });
      i += 1;
      continue;
    }
    throw new Error(`Unexpected character "${ch}" at position ${i}`);
  }
  return tokens;
}

class Parser {
  private pos = 0;

  constructor(
    private readonly tokens: Token[],
    private readonly vars: Record<string, number>,
  ) {}

  parse(): number {
    const value = this.parseExpr();
    if (this.pos < this.tokens.length) {
      throw new Error(`Unexpected trailing token at ${this.pos}`);
    }
    return value;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private parseExpr(): number {
    let value = this.parseTerm();
    for (;;) {
      const tok = this.peek();
      if (tok?.kind === 'op' && (tok.value === '+' || tok.value === '-')) {
        this.pos += 1;
        const rhs = this.parseTerm();
        value = tok.value === '+' ? value + rhs : value - rhs;
      } else {
        break;
      }
    }
    return value;
  }

  private parseTerm(): number {
    let value = this.parsePower();
    for (;;) {
      const tok = this.peek();
      if (tok?.kind === 'op' && (tok.value === '*' || tok.value === '/')) {
        this.pos += 1;
        const rhs = this.parsePower();
        value = tok.value === '*' ? value * rhs : value / rhs;
      } else {
        break;
      }
    }
    return value;
  }

  private parsePower(): number {
    const base = this.parseUnary();
    const tok = this.peek();
    if (tok?.kind === 'op' && tok.value === '^') {
      this.pos += 1;
      const exponent = this.parsePower(); // right-associative
      return Math.pow(base, exponent);
    }
    return base;
  }

  private parseUnary(): number {
    const tok = this.peek();
    if (tok?.kind === 'op' && tok.value === '-') {
      this.pos += 1;
      return -this.parseUnary();
    }
    if (tok?.kind === 'op' && tok.value === '+') {
      this.pos += 1;
      return this.parseUnary();
    }
    return this.parsePrimary();
  }

  private parsePrimary(): number {
    const tok = this.peek();
    if (!tok) throw new Error('Unexpected end of expression');

    if (tok.kind === 'num') {
      this.pos += 1;
      return tok.value;
    }

    if (tok.kind === 'lparen') {
      this.pos += 1;
      const value = this.parseExpr();
      const close = this.peek();
      if (close?.kind !== 'rparen') throw new Error('Expected closing parenthesis');
      this.pos += 1;
      return value;
    }

    if (tok.kind === 'ident') {
      this.pos += 1;
      const next = this.peek();
      if (next?.kind === 'lparen') {
        this.pos += 1;
        const args: number[] = [];
        if (this.peek()?.kind !== 'rparen') {
          args.push(this.parseExpr());
          while (this.peek()?.kind === 'comma') {
            this.pos += 1;
            args.push(this.parseExpr());
          }
        }
        const close = this.peek();
        if (close?.kind !== 'rparen') throw new Error('Expected closing parenthesis after function args');
        this.pos += 1;
        return this.callFunction(tok.value, args);
      }
      if (!(tok.value in this.vars)) {
        throw new Error(`Unknown variable: ${tok.value}`);
      }
      return this.vars[tok.value]!;
    }

    throw new Error(`Unexpected token at ${this.pos}`);
  }

  private callFunction(name: string, args: number[]): number {
    if (name === 'Math.min') return Math.min(...args);
    if (name === 'Math.max') return Math.max(...args);
    throw new Error(`Unknown function: ${name}`);
  }
}

/**
 * Evaluates a math expression against a set of known variables. Never throws to the
 * caller — returns 0 and logs a warning on any parse/evaluation failure, matching the
 * "never invented, never crashes the workflow" contract calculator callers depend on.
 */
export function safeEvaluate(expr: string, vars: Record<string, number>): number {
  try {
    const tokens = tokenize(expr);
    const result = new Parser(tokens, vars).parse();
    return Number.isFinite(result) ? result : 0;
  } catch (err) {
    console.warn(`Calculator formula evaluation failed for "${expr}":`, err);
    return 0;
  }
}
