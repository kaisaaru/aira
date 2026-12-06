import { memo } from "react";
import MemoryRow from "./MemoryRow";

const MemoryTable = memo(function MemoryTable({
  memories,
  filteredMemories,
  visibleCount = 5,
  pageSize = 5,
  onLoadMore,
  onResetPagination,
  isLoading = false,
  onDeleteRequest,
  onEditRequest,
}) {
  const visibleMemories = filteredMemories.slice(0, visibleCount);
  const hasMore = filteredMemories.length > visibleCount;
  const canCollapse = visibleCount > pageSize && filteredMemories.length > pageSize;

  return (
    <div className="table-responsive">
      <table className="settings-table w-full text-left">
        <thead>
          <tr>
            <th scope="col">Kode</th>
            <th scope="col">Kategori</th>
            <th scope="col">Fakta yang Diingat</th>
            <th scope="col">Prioritas</th>
            <th scope="col">Aksi</th>
          </tr>
        </thead>
        <tbody id="memory-table-body">
          {isLoading && memories.length === 0 ? (
            <tr>
              <td
                colSpan="5"
                style={{
                  textAlign: "center",
                  color: "#38bdf8",
                  padding: "24px",
                  fontSize: "0.88rem",
                }}
              >
                Memuat data memori dari backend NestJS...
              </td>
            </tr>
          ) : memories.length === 0 ? (
            <tr>
              <td
                colSpan="5"
                style={{
                  textAlign: "center",
                  color: "#94a8b3",
                  padding: "24px",
                  fontSize: "0.88rem",
                }}
              >
                Belum ada data catatan memori. Tambahkan catatan baru melalui formulir di atas.
              </td>
            </tr>
          ) : filteredMemories.length === 0 ? (
            <tr>
              <td
                colSpan="5"
                style={{
                  textAlign: "center",
                  color: "#94a8b3",
                  padding: "24px",
                  fontSize: "0.85rem",
                }}
              >
                Tidak ada catatan memori yang sesuai dengan filter atau pencarian.
              </td>
            </tr>
          ) : (
            visibleMemories.map((item) => (
              <MemoryRow
                key={item.id}
                memory={item}
                onDeleteRequest={onDeleteRequest}
                onEditRequest={onEditRequest}
              />
            ))
          )}
        </tbody>
      </table>

      {filteredMemories.length > pageSize && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 px-1 text-xs text-slate-300">
          <span>
            Menampilkan {visibleMemories.length} dari {filteredMemories.length} catatan memori
          </span>
          <div className="flex items-center gap-2">
            {hasMore && onLoadMore && (
              <button
                type="button"
                className="back-link cursor-pointer"
                onClick={onLoadMore}
              >
                Muat Lebih Banyak (+{Math.min(pageSize, filteredMemories.length - visibleMemories.length)})
              </button>
            )}
            {canCollapse && onResetPagination && (
              <button
                type="button"
                className="back-link cursor-pointer"
                onClick={onResetPagination}
              >
                Tampilkan Ringkas
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

export default MemoryTable;
