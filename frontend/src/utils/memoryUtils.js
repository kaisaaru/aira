export const VALID_CATEGORIES = ["identity", "hobby", "study", "preference"];

const CATEGORY_ALIAS_GROUPS = {
  identity: ["identity", "identitas"],
  identitas: ["identity", "identitas"],
  hobby: ["hobby", "minat"],
  minat: ["hobby", "minat"],
  study: ["study", "kuliah"],
  kuliah: ["study", "kuliah"],
  preference: ["preference", "preferensi"],
  preferensi: ["preference", "preferensi"],
};

/**
 * Kontrak validateMemoryInput:
 * - Seharusnya: mengembalikan { isValid: true, error: "" } saat factText >= 5 karakter (setelah trim),
 *   category termasuk VALID_CATEGORIES, dan importance berupa bilangan bulat 1-5.
 * - Tidak seharusnya: meloloskan input kosong/spasi, teks < 5 karakter, kategori tidak dikenal,
 *   atau importance di luar rentang 1-5 / bukan bilangan bulat.
 */
export function validateMemoryInput(input) {
  if (!input || typeof input !== "object") {
    return { isValid: false, error: "Data memori tidak valid." };
  }

  const trimmedFact =
    typeof input.factText === "string" ? input.factText.trim() : "";
  if (!trimmedFact) {
    return { isValid: false, error: "Fakta memori wajib diisi." };
  }
  if (trimmedFact.length < 5) {
    return {
      isValid: false,
      error: "Fakta memori minimal 5 karakter (aturan validasi DTO).",
    };
  }

  const category =
    typeof input.category === "string"
      ? input.category.trim().toLowerCase()
      : "";
  if (!VALID_CATEGORIES.includes(category)) {
    return {
      isValid: false,
      error:
        "Kategori harus salah satu dari: identity, hobby, study, preference.",
    };
  }

  const numImportance = Number(input.importance);
  if (
    !Number.isInteger(numImportance) ||
    numImportance < 1 ||
    numImportance > 5
  ) {
    return {
      isValid: false,
      error: "Prioritas (importance) harus berupa bilangan bulat antara 1 sampai 5.",
    };
  }

  return { isValid: true, error: "" };
}

/**
 * Kontrak filterMemories:
 * - Seharusnya: menyaring array memori berdasarkan kategori (mendukung alias ID/EN)
 *   dan kata kunci pencarian (case-insensitive pada factText/fact dan id) tanpa memutasi array asli.
 * - Tidak seharusnya: crash pada input non-array/kosong atau memutasi array input.
 */
export function filterMemories(memories, category = "all", searchQuery = "") {
  if (!Array.isArray(memories)) {
    return [];
  }

  const normalizedCategory =
    typeof category === "string" ? category.trim().toLowerCase() : "all";
  const normalizedQuery =
    typeof searchQuery === "string" ? searchQuery.trim().toLowerCase() : "";

  return memories.filter((item) => {
    if (!item || typeof item !== "object") return false;

    if (normalizedCategory && normalizedCategory !== "all") {
      const itemCat = (item.category || "").toLowerCase();
      const allowedGroup = CATEGORY_ALIAS_GROUPS[normalizedCategory];
      const matchesCategory = allowedGroup
        ? allowedGroup.includes(itemCat)
        : itemCat === normalizedCategory;

      if (!matchesCategory) return false;
    }

    if (normalizedQuery) {
      const text = (item.factText || item.fact || "").toLowerCase();
      const id = (item.id || "").toLowerCase();
      return text.includes(normalizedQuery) || id.includes(normalizedQuery);
    }

    return true;
  });
}

/**
 * Kontrak calculateMemoryStats:
 * - Seharusnya: menghitung jumlah total, utama (5), penting (4), sedang (3), dan rendah (<= 2)
 *   berdasarkan field importance (dengan fallback priority).
 * - Tidak seharusnya: menghasilkan NaN atau crash ketika memories kosong/null/bukan array.
 */
export function calculateMemoryStats(memories) {
  const stats = {
    total: 0,
    utama: 0,
    penting: 0,
    sedang: 0,
    rendah: 0,
  };

  if (!Array.isArray(memories)) {
    return stats;
  }

  for (const item of memories) {
    if (!item || typeof item !== "object") continue;

    stats.total += 1;

    let level;
    if (item.importance !== undefined && item.importance !== null) {
      level = Number(item.importance);
    } else if (item.priority === "Utama") {
      level = 5;
    } else if (item.priority === "Penting") {
      level = 4;
    } else {
      level = 3;
    }

    if (Number.isNaN(level)) {
      stats.sedang += 1;
    } else if (level >= 5) {
      stats.utama += 1;
    } else if (level === 4) {
      stats.penting += 1;
    } else if (level === 3) {
      stats.sedang += 1;
    } else {
      stats.rendah += 1;
    }
  }

  return stats;
}
