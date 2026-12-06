import { memo, useMemo } from "react";
import { calculateMemoryStats } from "../utils/memoryUtils";

const MemoryToolbar = memo(function MemoryToolbar({
  memories,
  selectedCategory,
  onCategoryChange,
  searchQuery = "",
  onSearchChange,
}) {
  const stats = useMemo(() => calculateMemoryStats(memories), [memories]);

  return (
    <div className="memory-toolbar">
      <div id="memory-stats-summary" className="text-sm text-cyan-300 font-medium">
        Total Memori: {stats.total} item &bull;{" "}
        <span style={{ color: "#38bdf8" }}>{stats.utama} Utama</span> &bull;{" "}
        <span style={{ color: "#2dd4bf" }}>{stats.penting} Penting</span> &bull;{" "}
        <span style={{ color: "#94a8b3" }}>{stats.sedang + stats.rendah} Lainnya</span>
      </div>

      <div className="memory-controls">
        {onSearchChange && (
          <div className="memory-control-item">
            <label htmlFor="search-memory-input" className="memory-control-label">
              Cari:
            </label>
            <input
              id="search-memory-input"
              type="search"
              className="memory-search-input"
              placeholder="Cari fakta atau ID..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        )}

        <div className="memory-control-item">
          <label htmlFor="filter-memory-category" className="memory-control-label">
            Kategori:
          </label>
          <select
            id="filter-memory-category"
            className="memory-category-select"
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            <option value="all">Semua Kategori</option>
            <option value="identity">Identitas &amp; Profil</option>
            <option value="hobby">Hobi &amp; Minat</option>
            <option value="study">Aktivitas Kuliah</option>
            <option value="preference">Preferensi Personal</option>
          </select>
        </div>
      </div>
    </div>
  );
});

export default MemoryToolbar;
