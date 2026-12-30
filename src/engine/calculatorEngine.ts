export type AngleMode = 'DEG' | 'RAD';

export function getUnclosedParenCount(expr: string): number {
  let count = 0;
  for (const ch of expr) {
    if (ch === '(') count++;
    if (ch === ')') count = Math.max(0, count - 1);
  }
  return count;
}

export function formatExpressionWithCommas(expr: string): string {
  return expr.replace(/\d+(\.\d+)?/g, (num) => {
    const [intPart, decPart] = num.split('.');
    const formatted = Number(intPart).toLocaleString('en-IN');
    return decPart !== undefined ? formatted + '.' + decPart : formatted;
  });
}

export function toggleSignInExpression(expr: string): string {
  if (!expr) return '-';
  if (expr.startsWith('-(') && expr.endsWith(')')) return expr.slice(2, -1);
  if (expr.startsWith('-')) return expr.slice(1);
  return '-(' + expr + ')';
}

export function evaluateExpression(
  expr: string,
  angleMode: AngleMode = 'DEG',
  ans: number = 0
): number {
  if (!expr || !expr.trim()) return 0;

  let s = expr
    .replace(/,/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'Math.PI')
    .replace(/√/g, 'sqrt')
    .replace(/\^/g, '**')
    .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')
    .replace(/\bAns\b/g, String(ans))
    .replace(/\be\b/g, 'Math.E');

  s += ')'.repeat(getUnclosedParenCount(s));

  const toRad = (x: number) => angleMode === 'DEG' ? x * Math.PI / 180 : x;
  const fromRad = (x: number) => angleMode === 'DEG' ? x * 180 / Math.PI : x;

  const sin = (x: number) => Math.sin(toRad(x));
  const cos = (x: number) => Math.cos(toRad(x));
  const tan = (x: number) => Math.tan(toRad(x));
  const asin = (x: number) => fromRad(Math.asin(x));
  const acos = (x: number) => fromRad(Math.acos(x));
  const atan = (x: number) => fromRad(Math.atan(x));
  const ln = (x: number) => Math.log(x);
  const log = (x: number) => Math.log10(x);
  const sqrt = (x: number) => Math.sqrt(x);
  const cbrt = (x: number) => Math.cbrt(x);
  const abs = (x: number) => Math.abs(x);

  if (!/^[0-9+\-*/().\s*a-zA-Z]+$/.test(s)) throw new Error('Invalid expression');

  const result = Function(
    'sin','cos','tan','asin','acos','atan','ln','log','sqrt','cbrt','abs',
    '"use strict"; return (' + s + ');'
  )(sin, cos, tan, asin, acos, atan, ln, log, sqrt, cbrt, abs);

  if (typeof result !== 'number' || !isFinite(result)) throw new Error('Invalid result');
  return Math.round(result * 1e12) / 1e12;
}

export default evaluateExpression;
