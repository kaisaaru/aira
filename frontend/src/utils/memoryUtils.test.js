import { describe, it, expect } from "vitest";
import {
  validateMemoryInput,
  filterMemories,
  calculateMemoryStats,
} from "./memoryUtils";

describe("validateMemoryInput", () => {
  it("meloloskan input yang valid (happy path)", () => {
    // Arrange
    const input = {
      category: "study",
      factText: "Sedang mengerjakan tugas testing Vitest.",
      importance: 5,
    };

    // Act
    const result = validateMemoryInput(input);

    // Assert
    expect(result).toEqual({ isValid: true, error: "" });
  });

  it("menolak fakta kosong atau hanya spasi (edge case)", () => {
    // Arrange
    const input = {
      category: "identity",
      factText: "     ",
      importance: 4,
    };

    // Act
    const result = validateMemoryInput(input);

    // Assert
    expect(result.isValid).toBe(false);
    expect(result.error).toContain("wajib diisi");
  });

  it("menolak fakta kurang dari 5 karakter (invalid input)", () => {
    // Arrange
    const input = {
      category: "hobby",
      factText: "Halo",
      importance: 3,
    };

    // Act
    const result = validateMemoryInput(input);

    // Assert
    expect(result.isValid).toBe(false);
    expect(result.error).toContain("minimal 5 karakter");
  });

  it("menolak kategori yang tidak terdaftar (invalid input)", () => {
    // Arrange
    const input = {
      category: "random",
      factText: "Catatan dengan kategori tidak valid.",
      importance: 3,
    };

    // Act
    const result = validateMemoryInput(input);

    // Assert
    expect(result.isValid).toBe(false);
    expect(result.error).toContain("Kategori harus salah satu");
  });

  it("menolak nilai importance di luar rentang 1 sampai 5 (edge/invalid)", () => {
    // Arrange
    const input = {
      category: "preference",
      factText: "Menyukai tema warna gelap.",
      importance: 6,
    };

    // Act
    const result = validateMemoryInput(input);

    // Assert
    expect(result.isValid).toBe(false);
    expect(result.error).toContain("1 sampai 5");
  });
});

describe("filterMemories", () => {
  const sampleMemories = [
    {
      id: "MEM-01",
      category: "identity",
      factText: "Nama pengguna adalah Kaisar.",
      importance: 5,
    },
    {
      id: "MEM-02",
      category: "study",
      factText: "Mengerjakan praktikum NestJS dan React.",
      importance: 4,
    },
    {
      id: "MEM-03",
      category: "hobby",
      factText: "Menyukai anime Detective Conan.",
      importance: 3,
    },
  ];

  it("menyaring berdasarkan kategori dan alias bahasa Indonesia (happy path)", () => {
    // Arrange
    const targetCategory = "kuliah";

    // Act
    const result = filterMemories(sampleMemories, targetCategory, "");

    // Assert
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("MEM-02");
  });

  it("menyaring berdasarkan kata kunci pencarian secara case-insensitive (happy path)", () => {
    // Arrange
    const query = "CONAN";

    // Act
    const result = filterMemories(sampleMemories, "all", query);

    // Assert
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("MEM-03");
  });

  it("mengembalikan array kosong jika input bukan array (invalid input)", () => {
    // Arrange
    const invalidInput = null;

    // Act
    const result = filterMemories(invalidInput, "all", "kaisar");

    // Assert
    expect(result).toEqual([]);
  });

  it("tidak memutasi array sumber saat menyaring data (edge case)", () => {
    // Arrange
    const copyBefore = [...sampleMemories];

    // Act
    const result = filterMemories(sampleMemories, "identity", "");

    // Assert
    expect(result).toHaveLength(1);
    expect(sampleMemories).toEqual(copyBefore);
  });
});

describe("calculateMemoryStats", () => {
  it("menghitung ringkasan statistik berdasarkan skala importance (happy path)", () => {
    // Arrange
    const list = [
      { id: "MEM-01", importance: 5 },
      { id: "MEM-02", importance: 5 },
      { id: "MEM-03", importance: 4 },
      { id: "MEM-04", importance: 3 },
      { id: "MEM-05", importance: 1 },
    ];

    // Act
    const stats = calculateMemoryStats(list);

    // Assert
    expect(stats).toEqual({
      total: 5,
      utama: 2,
      penting: 1,
      sedang: 1,
      rendah: 1,
    });
  });

  it("mendukung fallback label priority saat field importance tidak ada (edge case)", () => {
    // Arrange
    const legacyList = [
      { id: "MEM-01", priority: "Utama" },
      { id: "MEM-02", priority: "Penting" },
      { id: "MEM-03", priority: "Sedang" },
    ];

    // Act
    const stats = calculateMemoryStats(legacyList);

    // Assert
    expect(stats).toEqual({
      total: 3,
      utama: 1,
      penting: 1,
      sedang: 1,
      rendah: 0,
    });
  });

  it("mengembalikan seluruh nilai 0 saat input kosong atau bukan array (invalid input)", () => {
    // Arrange
    const invalidInput = undefined;

    // Act
    const stats = calculateMemoryStats(invalidInput);

    // Assert
    expect(stats).toEqual({
      total: 0,
      utama: 0,
      penting: 0,
      sedang: 0,
      rendah: 0,
    });
  });
});
