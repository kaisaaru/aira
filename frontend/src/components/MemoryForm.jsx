import { useState } from "react";
import { validateMemoryInput } from "../utils/memoryUtils";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";

export default function MemoryForm({
  onAddMemory,
  onEditMemory,
  onCancel,
  authToken = "",
  onUnauthorized,
  initialData = null,
  isEdit = false,
}) {
  const [category, setCategory] = useState(
    initialData?.category || "study",
  );
  const [importance, setImportance] = useState(
    initialData?.importance !== undefined
      ? initialData.importance
      : initialData?.priority === "Utama"
      ? 5
      : 4,
  );
  const [factText, setFactText] = useState(
    initialData?.factText || initialData?.fact || "",
  );
  const [error, setError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiDraftInfo, setAiDraftInfo] = useState(null);

  const handleAnalyzeWithAi = async () => {
    setError("");
    setAiDraftInfo(null);

    const trimmed = factText.trim();
    if (trimmed.length < 5) {
      setError("Tuliskan teks catatan minimal 5 karakter terlebih dahulu sebelum dianalisis AI.");
      return;
    }

    try {
      setIsAnalyzing(true);
      const res = await fetch(`${API_BASE_URL}/ai/analyze-memory`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ rawText: trimmed }),
      });

      if (res.status === 401) {
        onUnauthorized?.("Sesi JWT berakhir atau tidak valid. Silakan masuk kembali.");
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || `Layanan AI gagal merespons (HTTP ${res.status}).`;
        throw new Error(msg);
      }

      // Prinsip Human-in-the-Loop: hasil AI hanya mengisi form sebagai draf (belum disimpan ke DB)
      setCategory(data.category);
      setImportance(Number(data.importance));
      setFactText(data.factText);
      setAiDraftInfo({
        reason: data.reason,
        usedFallback: Boolean(data.usedFallback),
      });
    } catch (err) {
      setError(err.message || "Gagal menghubungi layanan AI.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const trimmedFact = factText.trim();
    const validation = validateMemoryInput({
      category,
      importance: Number(importance),
      factText: trimmedFact,
    });

    if (!validation.isValid) {
      setError(validation.error);
      return;
    }

    if (isEdit && onEditMemory) {
      onEditMemory(initialData.id, {
        category,
        importance: Number(importance),
        factText: trimmedFact,
      });
    } else if (onAddMemory) {
      onAddMemory({
        category,
        importance: Number(importance),
        factText: trimmedFact,
      });
    }

    if (!isEdit) {
      setFactText("");
      setAiDraftInfo(null);
    }
    setError("");
  };

  const handleFactChange = (e) => {
    setFactText(e.target.value);
    if (error) {
      setError("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="settings-form" id="add-memory-form">
      <fieldset>
        <legend>
          {isEdit ? `Ubah Catatan (${initialData?.id})` : "Tambah Catatan Baru"}
        </legend>

        <div className="form-group">
          <label htmlFor="new-mem-text">
            Informasi / Fakta Baru <span className="required-asterisk">*</span>
          </label>
          <textarea
            id="new-mem-text"
            name="fact"
            rows="2"
            value={factText}
            onChange={handleFactChange}
            placeholder="Tuliskan catatan bebas lalu klik 'Analisis Draf dengan AI' atau isi manual..."
            className={error ? "input-invalid" : ""}
          ></textarea>
          {!isEdit && authToken && (
            <div style={{ marginTop: "8px" }}>
              <button
                type="button"
                id="ai-analyze-memory-btn"
                className="back-link cursor-pointer"
                onClick={handleAnalyzeWithAi}
                disabled={isAnalyzing}
                title="Minta AI menyarankan kategori, prioritas, dan ringkasan draf"
              >
                {isAnalyzing ? "Menganalisis dengan AI..." : "Analisis Draf dengan AI"}
              </button>
            </div>
          )}
          {error && (
            <div
              id="new-mem-error"
              className="inline-error-text"
              style={{ display: "block" }}
            >
              {error}
            </div>
          )}
        </div>

        {aiDraftInfo && (
          <div
            id="ai-draft-banner"
            style={{
              background: "rgba(56, 189, 248, 0.1)",
              border: "1px solid rgba(56, 189, 248, 0.35)",
              borderRadius: "8px",
              padding: "10px 12px",
              marginBottom: "12px",
              fontSize: "0.82rem",
              color: "#e2e8f0",
            }}
          >
            <strong style={{ color: "#38bdf8" }}>
              Draf Saran AI {aiDraftInfo.usedFallback ? "(Fallback Aman)" : "(Siap Ditinjau)"}:
            </strong>{" "}
            {aiDraftInfo.reason}
            <div style={{ color: "#94a8b3", marginTop: "4px", fontSize: "0.76rem" }}>
              Human-in-the-Loop: data belum disimpan ke database. Tinjau draf di bawah lalu klik{" "}
              <strong>+ Simpan ke Memori</strong> untuk menyimpan.
            </div>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="new-mem-cat">Kategori Catatan:</label>
          <select
            id="new-mem-cat"
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="study">Aktivitas Kuliah (study)</option>
            <option value="identity">Identitas &amp; Profil (identity)</option>
            <option value="hobby">Hobi &amp; Minat (hobby)</option>
            <option value="preference">Preferensi Personal (preference)</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="new-mem-priority">Prioritas / Importance (1 - 5):</label>
          <select
            id="new-mem-priority"
            name="importance"
            value={importance}
            onChange={(e) => setImportance(e.target.value)}
          >
            <option value={5}>Utama (Skala 5)</option>
            <option value={4}>Penting (Skala 4)</option>
            <option value={3}>Sedang (Skala 3)</option>
            <option value={2}>Rendah (Skala 2)</option>
            <option value={1}>Info Tambahan (Skala 1)</option>
          </select>
        </div>

        <div className="flex items-center gap-3 mt-3">
          <button type="submit" className="save-btn">
            {isEdit ? "Simpan Perubahan" : "+ Simpan ke Memori"}
          </button>
          <button
            type="button"
            id="cancel-memory-form-btn"
            className="back-link cursor-pointer"
            onClick={onCancel}
          >
            Batal
          </button>
        </div>
      </fieldset>
    </form>
  );
}
