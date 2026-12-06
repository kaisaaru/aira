export const VALID = ['low', 'medium', 'high'] as const;

export type Priority = (typeof VALID)[number];

export function normalizePriority(value: unknown): Priority {
    // 1. Jika bukan string, kembalikan 'medium'
    if (typeof value !== 'string') {
        return 'medium';
    }

    // 2. Hapus spasi di awal/akhir dan ubah menjadi huruf kecil
    const normalized = value.trim().toLowerCase();

    // 3. Periksa apakah nilainya termasuk prioritas valid
    if (VALID.includes(normalized as Priority)) {
        return normalized as Priority;
    }

    // 4. Jika tidak valid, kembalikan 'medium'
    return 'medium';
}

export interface SuggestedPriority {
    priority: Priority;
    reason: string;
}

export function parseAiPriority(data: any): SuggestedPriority {
    // 1. Ambil teks jawaban model AI
    const content = data?.choices?.[0]?.message?.content;

    if (typeof content !== 'string') {
        throw new Error('Respons AI kosong');
    }

    // 2. Ubah teks JSON menjadi objek
    let parsed: any;

    try {
        parsed = JSON.parse(content);
    } catch {
        throw new Error('Respons AI tidak valid');
    }

    // 3. Ambil dan normalisasi reason
    const reason =
        typeof parsed?.reason === 'string'
            ? parsed.reason.trim().slice(0, 200)
            : '';

    return {
        priority: normalizePriority(parsed?.priority),
        reason: reason || 'Tidak ada alasan',
    };
}
