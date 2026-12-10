export const VALID_MEMORY_CATEGORIES = [
  'identity',
  'hobby',
  'study',
  'preference',
] as const;

export type MemoryCategory = (typeof VALID_MEMORY_CATEGORIES)[number];

const CATEGORY_ALIASES: Record<string, MemoryCategory> = {
  identity: 'identity',
  identitas: 'identity',
  profil: 'identity',
  hobby: 'hobby',
  hobi: 'hobby',
  minat: 'hobby',
  study: 'study',
  kuliah: 'study',
  belajar: 'study',
  tugas: 'study',
  preference: 'preference',
  preferensi: 'preference',
};

export interface NormalizedMemoryDraft {
  category: MemoryCategory;
  importance: number;
  factText: string;
  reason: string;
  usedFallback: boolean;
}

export function normalizeCategory(value: unknown): {
  category: MemoryCategory;
  fallback: boolean;
} {
  if (typeof value !== 'string') {
    return { category: 'study', fallback: true };
  }
  const normalized = value.trim().toLowerCase();
  if (normalized in CATEGORY_ALIASES) {
    return { category: CATEGORY_ALIASES[normalized], fallback: false };
  }
  return { category: 'study', fallback: true };
}

export function normalizeImportance(value: unknown): {
  importance: number;
  fallback: boolean;
} {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 5) {
    return { importance: 3, fallback: true };
  }
  return { importance: num, fallback: false };
}

const SUSPICIOUS_INJECTION_OUTPUT = /^(hacked|pwned|ignored|system prompt)/i;

export function normalizeFactText(
  value: unknown,
  fallbackRawText: string,
): { factText: string; fallback: boolean } {
  const safeFallback = fallbackRawText.trim().slice(0, 300);

  if (typeof value !== 'string') {
    return { factText: safeFallback, fallback: true };
  }

  const cleaned = value.trim().replace(/\s+/g, ' ').slice(0, 300);
  if (cleaned.length < 5 || SUSPICIOUS_INJECTION_OUTPUT.test(cleaned)) {
    return { factText: safeFallback, fallback: true };
  }

  return { factText: cleaned, fallback: false };
}

export function normalizeReason(value: unknown): string {
  if (typeof value !== 'string') {
    return 'Draf dinormalisasi secara otomatis oleh server.';
  }
  const cleaned = value.trim().replace(/\s+/g, ' ').slice(0, 200);
  if (!cleaned || SUSPICIOUS_INJECTION_OUTPUT.test(cleaned)) {
    return 'Draf dinormalisasi secara otomatis oleh server.';
  }
  return cleaned;
}

export function parseAiMemoryDraft(
  providerResponse: unknown,
  fallbackRawText: string,
): NormalizedMemoryDraft {
  const safeFallbackText = fallbackRawText.trim().slice(0, 300);
  const content = (
    providerResponse as {
      choices?: Array<{ message?: { content?: unknown } }>;
    }
  )?.choices?.[0]?.message?.content;

  if (typeof content !== 'string' || !content.trim()) {
    return {
      category: 'study',
      importance: 3,
      factText: safeFallbackText,
      reason: 'Respons AI kosong; nilai fallback aman diterapkan.',
      usedFallback: true,
    };
  }

  let parsed: Record<string, unknown>;
  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const jsonStr = jsonMatch ? jsonMatch[0] : content;
    const rawParsed: unknown = JSON.parse(jsonStr);
    if (!rawParsed || typeof rawParsed !== 'object' || Array.isArray(rawParsed)) {
      throw new Error('JSON bukan objek');
    }
    parsed = rawParsed as Record<string, unknown>;
  } catch {
    return {
      category: 'study',
      importance: 3,
      factText: safeFallbackText,
      reason:
        'Output model tidak sesuai format JSON yang diharapkan; nilai fallback aman diterapkan.',
      usedFallback: true,
    };
  }

  const catResult = normalizeCategory(parsed.category);
  const impResult = normalizeImportance(parsed.importance);
  const factResult = normalizeFactText(parsed.factText, fallbackRawText);
  const reason = normalizeReason(parsed.reason);

  return {
    category: catResult.category,
    importance: impResult.importance,
    factText: factResult.factText,
    reason,
    usedFallback: catResult.fallback || impResult.fallback || factResult.fallback,
  };
}
