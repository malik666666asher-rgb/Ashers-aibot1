/**
 * Safe recursive-descent math expression evaluator (no eval or Function).
 * Supports +, -, *, /, %, ^, parentheses, unary minus, constants (pi, e),
 * and common scientific functions (sqrt, sin, cos, tan, log, ln, abs).
 */

type Token =
  | { type: 'num'; value: number }
  | { type: 'op'; value: string }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'ident'; value: string };

function tokenize(expr: string): Token[] {
  const s = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/\s+/g, '');

  const tokens: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        numStr += s[i++];
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) throw new Error('Invalid number');
      tokens.push({ type: 'num', value: val });
    } else if (/[a-zA-Z]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z]/.test(s[i])) {
        id += s[i++].toLowerCase();
      }
      tokens.push({ type: 'ident', value: id });
    } else if ('+-*/%^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
    } else if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i += 1;
    } else {
      throw new Error(`Unexpected character: ${ch}`);
    }
  }
  return tokens;
}

export function evaluateExpression(rawExpr: string): { ok: true; value: number; formatted: string } | { ok: false; error: string } {
  const trimmed = rawExpr.trim();
  if (!trimmed) return { ok: false, error: 'Enter an expression' };

  try {
    const tokens = tokenize(trimmed);
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    const parseExpression = (): number => {
      let left = parseTerm();
      while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[+-]$/)) {
        const op = (consume() as { value: string }).value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseTerm = (): number => {
      let left = parsePower();
      while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[*/%]$/)) {
        const op = (consume() as { value: string }).value;
        const right = parsePower();
        if ((op === '/' || op === '%') && right === 0) throw new Error('Cannot divide by zero');
        left = op === '*' ? left * right : op === '/' ? left / right : left % right;
      }
      return left;
    };

    const parsePower = (): number => {
      let base = parseUnary();
      if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
        consume();
        const exp = parsePower();
        base = Math.pow(base, exp);
      }
      return base;
    };

    const parseUnary = (): number => {
      if (peek()?.type === 'op') {
        const op = (peek() as { value: string }).value;
        if (op === '+' || op === '-') {
          consume();
          const val = parseUnary();
          return op === '-' ? -val : val;
        }
      }
      return parsePrimary();
    };

    const parsePrimary = (): number => {
      const tok = peek();
      if (!tok) throw new Error('Incomplete expression');

      if (tok.type === 'num') {
        consume();
        return tok.value;
      }

      if (tok.type === 'paren' && tok.value === '(') {
        consume();
        const val = parseExpression();
        const close = consume();
        if (!close || close.type !== 'paren' || close.value !== ')') {
          throw new Error('Missing closing parenthesis');
        }
        return val;
      }

      if (tok.type === 'ident') {
        consume();
        if (tok.value === 'pi') return Math.PI;
        if (tok.value === 'e') return Math.E;

        const open = consume();
        if (!open || open.type !== 'paren' || open.value !== '(') {
          throw new Error(`Expected "(" after ${tok.value}`);
        }
        const arg = parseExpression();
        const close = consume();
        if (!close || close.type !== 'paren' || close.value !== ')') {
          throw new Error('Missing closing parenthesis');
        }

        switch (tok.value) {
          case 'sqrt':
            if (arg < 0) throw new Error('Square root of negative number');
            return Math.sqrt(arg);
          case 'sin':
            return Math.sin((arg * Math.PI) / 180);
          case 'cos':
            return Math.cos((arg * Math.PI) / 180);
          case 'tan':
            return Math.tan((arg * Math.PI) / 180);
          case 'log':
            if (arg <= 0) throw new Error('Logarithm requires positive value');
            return Math.log10(arg);
          case 'ln':
            if (arg <= 0) throw new Error('Natural log requires positive value');
            return Math.log(arg);
          case 'abs':
            return Math.abs(arg);
          default:
            throw new Error(`Unknown function: ${tok.value}`);
        }
      }

      throw new Error('Invalid syntax');
    };

    const result = parseExpression();
    if (pos !== tokens.length) {
      throw new Error('Unexpected trailing input');
    }
    if (!Number.isFinite(result)) {
      throw new Error('Result is not finite');
    }

    const rounded = Math.abs(result) < 1e-12 ? 0 : Number(result.toPrecision(12));
    const formatted =
      Math.abs(rounded) >= 1e12 || (Math.abs(rounded) > 0 && Math.abs(rounded) < 1e-7)
        ? rounded.toExponential(6)
        : String(rounded);

    return { ok: true, value: rounded, formatted };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid expression' };
  }
}
