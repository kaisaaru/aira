import { useState, useEffect, useCallback } from "react";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
const API_TASKS_URL = `${API_BASE_URL}/tasks`;

const PRIORITY_STYLES = {
  high: { label: "Tinggi (high)", color: "#f43f5e", fontWeight: 600 },
  medium: { label: "Sedang (medium)", color: "#38bdf8", fontWeight: 500 },
  low: { label: "Rendah (low)", color: "#2dd4bf", fontWeight: 500 },
};

export default function TaskSection({ authToken, onUnauthorized, showToast }) {
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchTasks = useCallback(async () => {
    if (!authToken) return;
    try {
      setIsLoading(true);
      const res = await fetch(API_TASKS_URL, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        onUnauthorized?.("Sesi JWT berakhir. Silakan masuk kembali.");
        return;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: Gagal memuat daftar task.`);
      }
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      console.warn("Gagal memuat tasks:", err);
    } finally {
      setIsLoading(false);
    }
  }, [authToken, onUnauthorized]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setError("Judul task minimal 3 karakter.");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch(API_TASKS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: trimmedTitle,
          description: description.trim() || undefined,
          priority,
        }),
      });

      if (res.status === 401) {
        onUnauthorized?.("Sesi JWT berakhir. Silakan masuk kembali.");
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "Gagal menambah task.";
        throw new Error(msg);
      }

      setTasks((prev) => [data, ...prev]);
      setTitle("");
      setDescription("");
      setPriority("medium");
      showToast?.(`Task "${data.title}" berhasil ditambahkan!`, "save");
    } catch (err) {
      setError(err.message);
      showToast?.(err.message, "delete");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`${API_TASKS_URL}/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        onUnauthorized?.("Sesi JWT berakhir. Silakan masuk kembali.");
        return;
      }
      if (!res.ok) {
        throw new Error("Gagal menghapus task.");
      }
      setTasks((prev) => prev.filter((t) => t.id !== id));
      showToast?.("Task berhasil dihapus.", "delete");
    } catch (err) {
      showToast?.(err.message, "delete");
    }
  };

  return (
    <section className="settings-card" id="task-settings" aria-labelledby="heading-tasks">
      <div className="card-summary">
        <div className="card-text">
          <h2 id="heading-tasks">Daftar Task AIRA</h2>
          <p>Tambah dan kelola task harian (judul, deskripsi, prioritas) yang terhubung ke PostgreSQL.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="settings-form" id="add-task-form">
        <div className="form-group">
          <label htmlFor="task-title">
            Judul Task <span className="required-asterisk">*</span>
          </label>
          <input
            type="text"
            id="task-title"
            name="title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError("");
            }}
            placeholder="Contoh: Selesaikan laporan jurnal praktikum web"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="task-description">Deskripsi (Opsional):</label>
          <textarea
            id="task-description"
            name="description"
            rows="2"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detail singkat atau deadline task..."
          ></textarea>
        </div>

        <div className="form-group">
          <label htmlFor="task-priority">Prioritas:</label>
          <select
            id="task-priority"
            name="priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="low">Rendah (low)</option>
            <option value="medium">Sedang (medium)</option>
            <option value="high">Tinggi (high)</option>
          </select>
        </div>

        {error && (
          <div className="inline-error-text" style={{ display: "block" }}>
            {error}
          </div>
        )}

        <button type="submit" className="save-btn cursor-pointer" disabled={isSubmitting}>
          {isSubmitting ? "Menyimpan..." : "+ Tambah Task"}
        </button>
      </form>

      <div className="table-responsive" style={{ marginTop: "16px" }}>
        <table className="settings-table w-full text-left">
          <thead>
            <tr>
              <th scope="col">Judul</th>
              <th scope="col">Deskripsi</th>
              <th scope="col">Prioritas</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan="4" style={{ textAlign: "center", color: "#38bdf8", padding: "18px" }}>
                  Memuat daftar task...
                </td>
              </tr>
            ) : tasks.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ textAlign: "center", color: "#94a8b3", padding: "18px" }}>
                  Belum ada task. Tambahkan task baru melalui formulir di atas.
                </td>
              </tr>
            ) : (
              tasks.map((task) => {
                const badge = PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium;
                return (
                  <tr key={task.id}>
                    <td>{task.title}</td>
                    <td>{task.description || "-"}</td>
                    <td>
                      <span style={{ color: badge.color, fontWeight: badge.fontWeight }}>
                        {badge.label}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleDelete(task.id)}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#f43f5e",
                          cursor: "pointer",
                          textDecoration: "underline",
                          fontSize: "0.85rem",
                        }}
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
