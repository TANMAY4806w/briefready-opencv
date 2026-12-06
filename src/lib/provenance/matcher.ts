export interface QuoteMatchResult {
  matched: boolean;
  startOffset: number | null;
  endOffset: number | null;
}

function normalizeChar(ch: string): string {
  if (ch === "\u201c" || ch === "\u201d") return '"';
  if (ch === "\u2018" || ch === "\u2019") return "'";
  if (ch === "\u2014" || ch === "\u2013") return "-";
  return ch;
}

function buildNormalizedWithMap(text: string): {
  normalized: string;
  indexMap: number[];
} {
  let normalized = "";
  const indexMap: number[] = [];
  let prevWasSpace = false;

  for (let i = 0; i < text.length; i++) {
    const rawCh = text[i];
    const isSpace = /\s/.test(rawCh);
    if (isSpace) {
      if (!prevWasSpace && normalized.length > 0) {
        normalized += " ";
        indexMap.push(i);
      }
      prevWasSpace = true;
    } else {
      normalized += normalizeChar(rawCh).toLowerCase();
      indexMap.push(i);
      prevWasSpace = false;
    }
  }

  return { normalized: normalized.trimEnd(), indexMap };
}

/**
 * Verifies that `quote` exists verbatim (Pass 1) or modulo smart-quotes/whitespace (Pass 2)
 * inside `rawText`, returning exact character offsets into `rawText`.
 */
export function verifyQuoteSpan(
  rawText: string,
  quote: string | null | undefined
): QuoteMatchResult {
  if (!rawText || !quote) {
    return { matched: false, startOffset: null, endOffset: null };
  }

  const trimmed = quote.trim();
  if (trimmed.length === 0) {
    return { matched: false, startOffset: null, endOffset: null };
  }

  // Pass 1a: Exact match
  const exactIdx = rawText.indexOf(trimmed);
  if (exactIdx !== -1) {
    return {
      matched: true,
      startOffset: exactIdx,
      endOffset: exactIdx + trimmed.length,
    };
  }

  // Pass 1b: Case-insensitive exact match
  const lowerIdx = rawText.toLowerCase().indexOf(trimmed.toLowerCase());
  if (lowerIdx !== -1) {
    return {
      matched: true,
      startOffset: lowerIdx,
      endOffset: lowerIdx + trimmed.length,
    };
  }

  // Pass 2: Normalized smart quotes + collapsed whitespace mapped back to rawText indices
  const { normalized: normRaw, indexMap } = buildNormalizedWithMap(rawText);
  const { normalized: normQuote } = buildNormalizedWithMap(trimmed);

  if (!normQuote) {
    return { matched: false, startOffset: null, endOffset: null };
  }

  const normIdx = normRaw.indexOf(normQuote);
  if (normIdx === -1) {
    return { matched: false, startOffset: null, endOffset: null };
  }

  const startOffset = indexMap[normIdx];
  const lastNormIdx = normIdx + normQuote.length - 1;
  const endOffset = (indexMap[lastNormIdx] ?? startOffset) + 1;

  return {
    matched: true,
    startOffset,
    endOffset,
  };
}
