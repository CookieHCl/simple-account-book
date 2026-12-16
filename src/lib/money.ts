const MAX_DIGITS = 15; // stays well inside Number.MAX_SAFE_INTEGER

const grouping = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 0 });

/** 1234567 → "1,234,567", -5000 → "-5,000" */
export function formatMoney(n: number): string {
  return grouping.format(n === 0 ? 0 : n);
}

/**
 * About how wide formatMoney(n) renders, in `ch` (one digit's width). Commas and
 * the minus sign are narrower than a digit, so each counts as 0.6.
 */
export function moneyWidthCh(n: number): number {
  const text = formatMoney(n);
  const digits = text.replace(/\D/g, '').length;
  return digits + (text.length - digits) * 0.6;
}

/** Signed form for deltas: +5,000 / -5,000 */
export function formatDelta(n: number): string {
  return (n > 0 ? '+' : '') + formatMoney(n);
}

/** What a money input shows for a value; 0 shows as empty so the placeholder appears. */
export function formatInputValue(n: number): string {
  return n === 0 ? '' : formatMoney(n);
}

function groupDigits(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export interface NormalizedInput {
  text: string;
  value: number;
  caret: number;
}

/**
 * Re-formats whatever the user typed into "-1,234,567" form and keeps the caret
 * after the same digit it was after. Every "-" typed toggles the sign, so typing
 * "-" anywhere (even at the end) flips a positive amount to negative and back.
 */
export function normalizeInput(raw: string, caret: number): NormalizedInput {
  const negative = (raw.match(/[-−]/g)?.length ?? 0) % 2 === 1;
  const allDigits = raw.replace(/\D/g, '');
  let digitsBefore = raw.slice(0, caret).replace(/\D/g, '').length;

  let digits = allDigits.replace(/^0+(?=\d)/, '');
  digitsBefore = Math.max(0, digitsBefore - (allDigits.length - digits.length));
  digits = digits.slice(0, MAX_DIGITS);
  digitsBefore = Math.min(digitsBefore, digits.length);

  const prefix = negative ? '-' : '';
  const grouped = groupDigits(digits);
  const text = prefix + grouped;

  let pos = prefix.length;
  for (let i = 0, seen = 0; i < grouped.length && seen < digitsBefore; i++) {
    if (grouped[i] !== ',') seen++;
    pos = prefix.length + i + 1;
  }

  const magnitude = digits ? Number(digits) : 0;
  const value = magnitude === 0 ? 0 : negative ? -magnitude : magnitude;
  return { text, value, caret: pos };
}

/** Parses the text of a money input back to a number (0 for empty or "-"). */
export function parseInput(text: string): number {
  return normalizeInput(text, text.length).value;
}
