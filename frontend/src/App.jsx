import { useState, useEffect, useCallback, useMemo, lazy, Suspense } from "react";
import Navbar from "./components/Navbar";
import AuthPanel from "./components/AuthPanel";
import MemoryToolbar from "./components/MemoryToolbar";
import MemoryTable from "./components/MemoryTable";
import MemoryForm from "./components/MemoryForm";
import ToastContainer from "./components/ToastContainer";
import { useDebounce } from "./hooks/useDebounce";
import { filterMemories } from "./utils/memoryUtils";
import { API_MEMORIES_URL } from "./config/api";

const CompanionWisdom = lazy(() => import("./components/CompanionWisdom"));
const Live2DStage = lazy(() => import("./components/Live2DStage"));
const PAGE_SIZE = 5;

const INITIAL_MEMORIES = [
  {
    id: "MEM-01",
    category: "Identitas",
    fact: "Nama pengguna adalah Kaisar.",
    priority: "Utama",
    createdAt: "2026-10-11 14:00",
  },
  {
    id: "MEM-02",
    category: "Minat",
    fact: "Menyukai serial detektif dan membaca komik.",
    priority: "Sedang",
    createdAt: "2026-10-11 14:05",
  },
  {
    id: "MEM-03",
    category: "Kuliah",
    fact: "Sedang mengerjakan tugas praktikum pemrograman web Telkom University.",
    priority: "Penting",
    createdAt: "2026-10-11 14:10",
  },
];
const AUTH_TOKEN_KEY = "aira_jwt_token";
const AUTH_USER_KEY = "aira_auth_user";

export default function App() {
  // State autentikasi JWT
  const [authToken, setAuthToken] = useState(
    () => localStorage.getItem(AUTH_TOKEN_KEY) || "",
  );
  const [authUser, setAuthUser] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTH_USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Default "/" langsung menampilkan Panggung Live2D Hiyori (tidak wajib login)
  const [activeView, setActiveView] = useState("stage");
  const [settingsSearch, setSettingsSearch] = useState("");
  const [openSettingId, setOpenSettingId] = useState("memory");
  const [memories, setMemories] = useState(INITIAL_MEMORIES);
  const [isLoadingMemories, setIsLoadingMemories] = useState(true);
  const [backendStatus, setBackendStatus] = useState("connecting");
  const [filterCategory, setFilterCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Debounce pencarian agar tidak memfilter di setiap ketikan tombol
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Handler: Tampilkan Toast Baru (Bertumpuk ke bawah, toast lama di atas)
  const showToast = useCallback((message, type = "save") => {
    const id = `${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const handleDismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleAuthSuccess = (token, user) => {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    setAuthToken(token);
    setAuthUser(user);
    setActiveView("stage");
    showToast(`Selamat datang, ${user?.name || "Pengguna"}! JWT aktif.`, "save");
  };

  const handleLogout = useCallback(
    (reason) => {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
      setAuthToken("");
      setAuthUser(null);
      setMemories([]);
      setBackendStatus("connecting");
      showToast(
        typeof reason === "string" ? reason : "Anda telah keluar dari sesi AIRA.",
        "delete",
      );
    },
    [showToast],
  );

  // GET: Memuat semua data memori dari backend NestJS (dengan Bearer token)
  const fetchMemories = useCallback(async () => {
    if (!authToken) {
      setIsLoadingMemories(false);
      return;
    }

    try {
      setIsLoadingMemories(true);
      const res = await fetch(API_MEMORIES_URL, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (res.status === 401) {
        handleLogout("Sesi JWT berakhir atau tidak valid. Silakan masuk kembali.");
        return;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: Gagal memuat data dari server NestJS.`);
      }
      const data = await res.json();
      setMemories(data);
      setBackendStatus("connected");
    } catch (err) {
      console.warn("Backend NestJS offline atau tidak terjangkau:", err);
      setBackendStatus("offline");
      // Fallback lokal jika backend belum berjalan
      const saved = localStorage.getItem("aira_memories_week6");
      if (saved) {
        setMemories(JSON.parse(saved));
      } else {
        setMemories(INITIAL_MEMORIES);
      }
    } finally {
      setIsLoadingMemories(false);
    }
  }, [authToken, handleLogout]);

  useEffect(() => {
    fetchMemories();
  }, [fetchMemories]);

  // POST: Menambah Catatan Baru ke Backend NestJS
  const handleAddMemory = async (input) => {
    const categoryMap = {
      Identitas: "identity",
      Minat: "hobby",
      Kuliah: "study",
      Preferensi: "preference",
    };
    const category = categoryMap[input.category] || input.category || "study";
    const factText = input.factText || input.fact;
    const importance =
      input.importance !== undefined
        ? Number(input.importance)
        : input.priority === "Utama"
        ? 5
        : input.priority === "Penting"
        ? 4
        : 3;

    try {
      const res = await fetch(API_MEMORIES_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ category, factText, importance }),
      });

      if (res.status === 401) {
        handleLogout("Sesi JWT berakhir atau tidak valid. Silakan masuk kembali.");
        return;
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const msg = Array.isArray(errData.message)
          ? errData.message.join(", ")
          : errData.message || "Gagal menambah data ke backend.";
        throw new Error(msg);
      }

      const created = await res.json();
      setMemories((prev) => [...prev, created]);
      setIsFormOpen(false);
      showToast(`Catatan memori ${created.id} berhasil ditambahkan ke backend!`, "save");
    } catch (err) {
      console.error("Gagal menambah memori:", err);
      showToast(err.message, "delete");
    }
  };

  // PATCH: Mengubah Data Memori di Backend NestJS
  const handleEditMemory = async (id, updatedFields) => {
    try {
      const res = await fetch(`${API_MEMORIES_URL}/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(updatedFields),
      });

      if (res.status === 401) {
        handleLogout("Sesi JWT berakhir atau tidak valid. Silakan masuk kembali.");
        return;
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const msg = Array.isArray(errData.message)
          ? errData.message.join(", ")
          : errData.message || "Gagal mengubah data di backend.";
        throw new Error(msg);
      }

      const updated = await res.json();
      setMemories((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      );
      setEditTarget(null);
      showToast(`Catatan memori ${id} berhasil diperbarui di backend!`, "save");
    } catch (err) {
      console.error("Gagal memperbarui memori:", err);
      showToast(err.message, "delete");
    }
  };

  // DELETE: Menghapus Data Memori dari Backend NestJS
  const openDeleteModal = useCallback((id) => {
    setDeleteTargetId(id);
  }, []);

  const handleEditRequest = useCallback((item) => {
    setEditTarget(item);
  }, []);

  const handleCategoryChange = useCallback((nextCategory) => {
    setFilterCategory(nextCategory);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleSearchChange = useCallback((nextQuery) => {
    setSearchQuery(nextQuery);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleLoadMore = useCallback(() => {
    setVisibleCount((prev) => prev + PAGE_SIZE);
  }, []);

  const handleResetPagination = useCallback(() => {
    setVisibleCount(PAGE_SIZE);
  }, []);

  const cancelDelete = () => {
    setDeleteTargetId(null);
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    const target = deleteTargetId;

    try {
      const res = await fetch(`${API_MEMORIES_URL}/${target}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (res.status === 401) {
        handleLogout("Sesi JWT berakhir atau tidak valid. Silakan masuk kembali.");
        return;
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Gagal menghapus data dari backend.");
      }

      setMemories((prev) => prev.filter((item) => item.id !== target));
      setDeleteTargetId(null);
      showToast(`Catatan memori ${target} telah dihapus dari backend.`, "delete");
    } catch (err) {
      console.error("Gagal menghapus memori:", err);
      showToast(err.message, "delete");
    }
  };

  // Handler: Sinkronkan / Refetch Ulang Data dari Backend
  const handleRefreshBackend = () => {
    fetchMemories();
    showToast("Memperbarui data dari backend NestJS...", "save");
  };

  // Handler: Uji Empty State
  const handleClearAll = () => {
    setMemories([]);
    showToast("Data memori dikosongkan (Uji Empty State).", "delete");
  };

  // Filter Kategori & Pencarian dengan useMemo (mencegah komputasi ulang berlebihan)
  const filteredMemories = useMemo(
    () => filterMemories(memories, filterCategory, debouncedSearch),
    [memories, filterCategory, debouncedSearch],
  );
  const handleToggleSetting = (id) => {
    setOpenSettingId((prev) => (prev === id ? null : id));
  };

  const settingQuery = settingsSearch.trim().toLowerCase();
  const matchesSetting = (keywords) =>
    !settingQuery || keywords.toLowerCase().includes(settingQuery);

  return (
    <div>
      {/* Floating Stacked Toast Notifications (Identik Week 5 & Bertumpuk) */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />

      {/* Modal Konfirmasi Hapus Memori (Identik Week 5) */}
      {deleteTargetId && (
        <div
          id="delete-modal"
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div className="modal-card">
            <div className="modal-header">
              <span className="modal-icon-badge">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 6h18"></path>
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                  <line x1="10" y1="11" x2="10" y2="17"></line>
                  <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
              </span>
              <h3 id="modal-title" className="modal-title">
                Hapus Catatan Memori?
              </h3>
            </div>
            <p id="modal-desc" className="modal-description">
              Catatan memori{" "}
              <strong id="modal-mem-id" className="text-sky-300">
                {deleteTargetId}
              </strong>{" "}
              akan dihapus permanen dari ingatan AIRA. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                id="modal-cancel-btn"
                className="modal-btn-cancel"
                onClick={cancelDelete}
              >
                Batal
              </button>
              <button
                type="button"
                id="modal-confirm-delete-btn"
                className="modal-btn-delete"
                onClick={confirmDelete}
              >
                Ya, Hapus Catatan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ubah Memori (Week 9 - Integrasi PATCH Backend NestJS) */}
      {editTarget && (
        <div
          id="edit-modal"
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-modal-title"
        >
          <div className="modal-card max-w-lg">
            <div className="modal-header">
              <span className="modal-icon-badge">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </span>
              <h3 id="edit-modal-title" className="modal-title">
                Ubah Catatan Memori ({editTarget.id})
              </h3>
            </div>
            <p className="modal-description mb-3">
              Perbarui data memori pada server backend NestJS (metode HTTP PATCH).
            </p>
            <MemoryForm
              initialData={editTarget}
              isEdit={true}
              onEditMemory={handleEditMemory}
              onCancel={() => setEditTarget(null)}
            />
          </div>
        </div>
      )}
      {/* Komponen 1: Navbar (Sticky di Atas) */}
      <Navbar
        authUser={authUser}
        onLogout={() => handleLogout()}
        activeView={activeView}
        onNavigate={setActiveView}
      />

      {activeView === "auth" ? (
        <AuthPanel onAuthSuccess={handleAuthSuccess} showToast={showToast} />
      ) : activeView === "stage" ? (
        <Suspense
          fallback={
            <main className="settings-container max-w-4xl mx-auto">
              <section className="settings-card">
                <p style={{ color: "#94a8b3", fontSize: "0.88rem" }}>
                  Memuat Panggung Live2D AIRA...
                </p>
              </section>
            </main>
          }
        >
          <Live2DStage
            authUser={authUser}
            authToken={authToken}
            memoryCount={authToken ? memories.length : 0}
            onGoSettings={() => setActiveView("settings")}
            onOpenAuth={() => setActiveView("auth")}
            onUnauthorized={handleLogout}
          />
        </Suspense>
      ) : (
      /* Halaman Settings Bergaya AIRI (Accordion Rapi + Search Settings) */
      <main className="settings-container airi-settings-page max-w-4xl mx-auto flex flex-col gap-5">
        <div className="settings-title-bar flex items-center gap-3">
          <button
            type="button"
            className="back-arrow"
            title="Kembali ke Panggung Live2D"
            onClick={() => setActiveView("stage")}
            style={{ background: "none", border: "none", cursor: "pointer" }}
          >
            &lsaquo;
          </button>
          <h1>Settings</h1>
        </div>

        <div className="airi-settings-search-box">
          <svg
            className="airi-search-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            className="airi-settings-search-input"
            placeholder="Search settings"
            value={settingsSearch}
            onChange={(e) => setSettingsSearch(e.target.value)}
          />
        </div>

        {/* Daftar Modul Pengaturan Bergaya AIRI */}
        <div className="settings-list flex flex-col gap-3">
          {/* 1. Memory (Catatan Memori + AI Draft Human-in-the-Loop) */}
          {matchesSetting("memory catatan memori ai vault") && (
          <section className="airi-setting-item" id="memory-settings" aria-labelledby="heading-memory">
            <button
              type="button"
              className="airi-setting-row-btn"
              onClick={() => handleToggleSetting("memory")}
              aria-expanded={openSettingId === "memory"}
            >
              <div className="card-text">
                <div className="flex items-center gap-3">
                  <h2 id="heading-memory">Memory</h2>
                  {authToken && (
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full border font-medium ${
                        backendStatus === "connected"
                          ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                          : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                      }`}
                    >
                      {backendStatus === "connected"
                        ? "● Backend Live"
                        : "○ Connecting"}
                    </span>
                  )}
                </div>
                <p>Where memories get stored, organized, and analyzed with AI</p>
              </div>
              <span className="airi-setting-chevron">
                {openSettingId === "memory" ? "−" : "+"}
              </span>
            </button>

            {openSettingId === "memory" && (
            <div className="airi-setting-body">
              {!authToken ? (
                <div className="airi-signin-prompt" style={{ margin: 0 }}>
                  <div className="airi-signin-prompt-title">
                    <span className="airi-signin-icon">!</span>
                    <span>Sign in required</span>
                  </div>
                  <p className="airi-signin-prompt-desc">
                    Endpoint Catatan Memori dan Analisis AI diproteksi JWT. Silakan masuk terlebih dahulu untuk mengelola memori.
                  </p>
                  <div className="airi-signin-prompt-actions">
                    <button
                      type="button"
                      className="airi-btn-amber"
                      onClick={() => setActiveView("auth")}
                    >
                      Sign in
                    </button>
                  </div>
                </div>
              ) : (
              <>
                <div className="flex items-center justify-end mb-3">
                  <button
                    type="button"
                    id="toggle-memory-form-btn"
                    className="back-link cursor-pointer hover:bg-cyan-500/20"
                    title="Buka form input memori"
                    onClick={() => setIsFormOpen(!isFormOpen)}
                  >
                    {isFormOpen ? "Tutup Formulir" : "+ Tambah Catatan"}
                  </button>
                </div>

                <MemoryToolbar
                  memories={memories}
                  selectedCategory={filterCategory}
                  onCategoryChange={handleCategoryChange}
                  searchQuery={searchQuery}
                  onSearchChange={handleSearchChange}
                />

                <MemoryTable
                  memories={memories}
                  filteredMemories={filteredMemories}
                  visibleCount={visibleCount}
                  pageSize={PAGE_SIZE}
                  onLoadMore={handleLoadMore}
                  onResetPagination={handleResetPagination}
                  isLoading={isLoadingMemories}
                  onDeleteRequest={openDeleteModal}
                  onEditRequest={handleEditRequest}
                />

                {isFormOpen && (
                  <MemoryForm
                    authToken={authToken}
                    onUnauthorized={handleLogout}
                    onAddMemory={handleAddMemory}
                    onCancel={() => setIsFormOpen(false)}
                  />
                )}

                <div className="memory-test-actions">
                  <button
                    type="button"
                    onClick={handleClearAll}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#94a8b3",
                      cursor: "pointer",
                      textDecoration: "underline",
                      fontSize: "0.8rem",
                      fontFamily: "inherit",
                    }}
                  >
                    Uji Empty State (Kosongkan Data)
                  </button>
                  <span style={{ color: "rgba(148, 168, 179, 0.4)" }}>&bull;</span>
                  <button
                    type="button"
                    onClick={handleRefreshBackend}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#38bdf8",
                      cursor: "pointer",
                      textDecoration: "underline",
                      fontSize: "0.8rem",
                      fontFamily: "inherit",
                    }}
                  >
                    Sinkronkan dengan Backend NestJS (GET)
                  </button>
                </div>
              </>
              )}
            </div>
            )}
          </section>
          )}

          {/* 2. Characters */}
          {matchesSetting("characters profil karakter persona nama") && (
          <section className="airi-setting-item" id="card-settings" aria-labelledby="heading-card">
            <button
              type="button"
              className="airi-setting-row-btn"
              onClick={() => handleToggleSetting("characters")}
              aria-expanded={openSettingId === "characters"}
            >
              <div className="card-text">
                <h2 id="heading-card">Characters</h2>
                <p>Manage your characters, greeting, and persona description</p>
              </div>
              <span className="airi-setting-chevron">
                {openSettingId === "characters" ? "−" : "+"}
              </span>
            </button>

            {openSettingId === "characters" && (
            <div className="airi-setting-body">
              <form action="#" onSubmit={(e) => { e.preventDefault(); showToast("Profil karakter berhasil disimpan!"); }} className="settings-form">
                <div className="form-group">
                  <label htmlFor="char-name">Nama Karakter:</label>
                  <input type="text" id="char-name" name="name" defaultValue="AIRA" required />
                </div>
                <div className="form-group">
                  <label htmlFor="char-greeting">Sapaan Pertama:</label>
                  <textarea
                    id="char-greeting"
                    name="greeting"
                    rows="2"
                    defaultValue="Halo! Selamat datang di AIRA. Hari ini kamu lagi fokus ngerjain tugas apa nih?"
                  ></textarea>
                </div>
                <div className="form-group">
                  <label htmlFor="char-prompt">Deskripsi Sifat &amp; Gaya Bahasa:</label>
                  <textarea
                    id="char-prompt"
                    name="system_prompt"
                    rows="3"
                    defaultValue="AIRA adalah karakter pendamping virtual yang ramah, santun, dan suportif. Menggunakan bahasa Indonesia yang komunikatif dan santai untuk menemani sesi belajar."
                  ></textarea>
                </div>
                <button type="submit" className="save-btn">
                  Simpan Profil Karakter
                </button>
              </form>
            </div>
            )}
          </section>
          )}

          {/* 3. Modules (Wawasan & Kutipan Eksternal) */}
          {matchesSetting("modules kutipan wawasan quotes api") && (
          <section className="airi-setting-item" id="modules-settings" aria-labelledby="heading-modules">
            <button
              type="button"
              className="airi-setting-row-btn"
              onClick={() => handleToggleSetting("modules")}
              aria-expanded={openSettingId === "modules"}
            >
              <div className="card-text">
                <h2 id="heading-modules">Modules</h2>
                <p>Companion wisdom quotes API and auxiliary modules</p>
              </div>
              <span className="airi-setting-chevron">
                {openSettingId === "modules" ? "−" : "+"}
              </span>
            </button>

            {openSettingId === "modules" && (
            <div className="airi-setting-body">
              <Suspense
                fallback={
                  <p style={{ color: "#94a8b3", fontSize: "0.88rem" }}>
                    Memuat modul kutipan eksternal...
                  </p>
                }
              >
                <CompanionWisdom onSaveToMemory={handleAddMemory} showToast={showToast} />
              </Suspense>
            </div>
            )}
          </section>
          )}

          {/* 6. Scenes & Appearance */}
          {matchesSetting("scenes tampilan preferensi animasi suara") && (
          <section className="airi-setting-item" id="system-settings" aria-labelledby="heading-system">
            <button
              type="button"
              className="airi-setting-row-btn"
              onClick={() => handleToggleSetting("scenes")}
              aria-expanded={openSettingId === "scenes"}
            >
              <div className="card-text">
                <h2 id="heading-system">Scenes</h2>
                <p>Customize the virtual environment, animations, and sound effects</p>
              </div>
              <span className="airi-setting-chevron">
                {openSettingId === "scenes" ? "−" : "+"}
              </span>
            </button>

            {openSettingId === "scenes" && (
            <div className="airi-setting-body">
              <form action="#" onSubmit={(e) => { e.preventDefault(); showToast("Preferensi tampilan disimpan!"); }} className="settings-form">
                <div className="form-group checkbox-group">
                  <input type="checkbox" id="auto-blink" name="auto_blink" defaultChecked />
                  <label htmlFor="auto-blink">Aktifkan efek animasi halus pada panggung</label>
                </div>
                <div className="form-group checkbox-group">
                  <input type="checkbox" id="sound-effect" name="sound_effect" defaultChecked />
                  <label htmlFor="sound-effect">Bunyikan nada ringan saat pesan terkirim</label>
                </div>
                <button type="submit" className="save-btn">
                  Simpan Preferensi
                </button>
              </form>
            </div>
            )}
          </section>
          )}
        </div>
      </main>
      )}
    </div>
  );
}
