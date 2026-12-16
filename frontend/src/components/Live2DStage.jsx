import { useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "../config/api";

const HIYORI_MODEL_URL =
  import.meta.env.VITE_LIVE2D_MODEL_URL ||
  "https://cdn.jsdelivr.net/gh/Live2D/CubismWebSamples@develop/Samples/Resources/Hiyori/Hiyori.model3.json";

const FALLBACK_HARU_URL =
  "https://cdn.jsdelivr.net/gh/guansss/pixi-live2d-display/test/assets/haru/haru_greeter_t03.model3.json";

export default function Live2DStage({
  authUser = null,
  authToken = "",
  memoryCount = 0,
  onGoSettings,
  onOpenAuth,
  onUnauthorized,
}) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const modelRef = useRef(null);
  const chatEndRef = useRef(null);

  const [status, setStatus] = useState("loading");
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState(() =>
    authUser
      ? [
          {
            id: "welcome",
            role: "aira",
            text: `Halo ${authUser.name}! Aku AIRA. Saat ini aku mengingat ${memoryCount} catatan memori di database. Ada yang mau kamu ceritakan hari ini?`,
          },
        ]
      : [],
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    let cancelled = false;
    let app = null;

    const positionModel = (model, width, height, naturalWidth, naturalHeight) => {
      const isDesktop = width >= 900;
      const availableWidth = isDesktop ? Math.max(width - 420, 320) : width;
      const scaleByHeight = (height / naturalHeight) * (isDesktop ? 1.75 : 1.45);
      const scaleByWidth = (availableWidth / naturalWidth) * 1.45;
      const scale = Math.min(scaleByHeight, scaleByWidth);

      model.scale.set(scale);
      model.anchor.set(0.5, 0.5);
      model.position.set(
        isDesktop ? availableWidth * 0.5 : width * 0.5,
        height * (isDesktop ? 0.9 : 0.88),
      );
    };

    async function initLive2D() {
      try {
        if (!window.Live2DCubismCore) {
          throw new Error("Live2D Cubism Core belum termuat.");
        }
        if (!canvasRef.current || !stageRef.current) return;

        const PIXI = await import("pixi.js");
        window.PIXI = PIXI;
        const { Live2DModel } = await import("pixi-live2d-display/cubism4");

        if (cancelled || !canvasRef.current || !stageRef.current) return;

        const width = stageRef.current.clientWidth || window.innerWidth;
        const height = stageRef.current.clientHeight || window.innerHeight - 58;

        app = new PIXI.Application({
          view: canvasRef.current,
          width,
          height,
          transparent: true,
          backgroundAlpha: 0,
          antialias: true,
          autoDensity: true,
          resolution: Math.min(window.devicePixelRatio || 1, 2),
          resizeTo: stageRef.current,
        });

        let model;
        try {
          model = await Live2DModel.from(HIYORI_MODEL_URL, { autoInteract: true });
        } catch {
          model = await Live2DModel.from(FALLBACK_HARU_URL, { autoInteract: true });
        }

        if (cancelled) {
          model.destroy();
          return;
        }

        modelRef.current = model;
        const naturalWidth = model.width || 1000;
        const naturalHeight = model.height || 1000;
        positionModel(model, width, height, naturalWidth, naturalHeight);
        app.stage.addChild(model);
        setStatus("ready");

        const handleResize = () => {
          if (!stageRef.current || !modelRef.current) return;
          positionModel(
            modelRef.current,
            stageRef.current.clientWidth,
            stageRef.current.clientHeight,
            naturalWidth,
            naturalHeight,
          );
        };
        window.addEventListener("resize", handleResize);
        app._airaResizeHandler = handleResize;
      } catch (err) {
        if (cancelled) return;
        console.warn("Live2D fallback ke gambar pratinjau:", err);
        setStatus("fallback");
      }
    }

    initLive2D();

    return () => {
      cancelled = true;
      modelRef.current = null;
      if (app) {
        if (app._airaResizeHandler) {
          window.removeEventListener("resize", app._airaResizeHandler);
        }
        app.destroy(false, { children: true, texture: true, baseTexture: true });
      }
    };
  }, []);

  const triggerMotion = () => {
    if (modelRef.current && typeof modelRef.current.motion === "function") {
      try {
        modelRef.current.motion("TapBody");
      } catch {
        // Abaikan jika grup motion berbeda
      }
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!authUser || !authToken) {
      onOpenAuth?.();
      return;
    }

    const trimmed = inputText.trim();
    if (!trimmed || isTyping) return;

    const userMsg = { id: `u-${Date.now()}`, role: "user", text: trimmed };
    const historyPayload = messages
      .filter((m) => m.role === "user" || m.role === "aira")
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setIsTyping(true);

    try {
      const res = await fetch(`${API_BASE_URL}/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
        }),
      });

      if (res.status === 401) {
        onUnauthorized?.("Sesi JWT berakhir atau tidak valid. Silakan masuk kembali.");
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || `Gagal mendapatkan balasan AI (HTTP ${res.status}).`;
        throw new Error(msg);
      }

      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now() + 1}`, role: "aira", text: data.reply },
      ]);
      triggerMotion();
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now() + 1}`,
          role: "aira",
          text: `Maaf, terjadi kendala AI: ${err.message}`,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="airi-stage-wrapper" ref={stageRef}>
      {/* Gelombang teal khas AIRI di bagian atas panggung */}
      <svg
        className="airi-top-wave"
        viewBox="0 0 1440 48"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,0 L1440,0 L1440,22 C1360,44 1280,4 1200,24 C1120,44 1040,4 960,24 C880,44 800,4 720,24 C640,44 560,4 480,24 C400,44 320,4 240,24 C160,44 80,4 0,24 Z"
          fill="#0b3b49"
        />
      </svg>

      {/* Canvas Fullscreen Live2D */}
      <canvas
        ref={canvasRef}
        className="airi-live2d-canvas"
        onClick={triggerMotion}
        style={{ display: status === "fallback" ? "none" : "block" }}
      />

      {status === "loading" && (
        <div className="airi-stage-loading">Memuat model Live2D Hiyori...</div>
      )}

      {status === "fallback" && (
        <img
          src="/images/hiyori-preview.png"
          alt="AIRA Hiyori"
          className="airi-fallback-avatar"
          onClick={triggerMotion}
        />
      )}

      {/* Panel Chat Mengambang di Kanan (Ala AIRI) */}
      <aside className="airi-chat-panel" aria-label="Obrolan AIRA">
        <div className="airi-chat-header">
          <div className="flex items-center gap-2">
            <span className="airi-chat-title">New chat</span>
            <span className="airi-status-pill">
              {status === "ready" ? "Live2D" : "Preview"}
            </span>
          </div>
          <button
            type="button"
            className="airi-settings-shortcut"
            onClick={onGoSettings}
            title="Buka halaman Settings AIRA"
          >
            Settings{authUser ? ` (${memoryCount})` : ""}
          </button>
        </div>

        <div className="airi-chat-messages">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`airi-chat-bubble ${
                msg.role === "user" ? "airi-bubble-user" : "airi-bubble-aira"
              }`}
            >
              {msg.text}
            </div>
          ))}
          {isTyping && (
            <div className="airi-chat-bubble airi-bubble-aira airi-typing-bubble">
              <span className="airi-typing-dot"></span>
              <span className="airi-typing-dot"></span>
              <span className="airi-typing-dot"></span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Banner Sign in to start chatting (persis gaya AIRI saat belum login) */}
        {!authUser && (
          <div className="airi-signin-prompt">
            <div className="airi-signin-prompt-title">
              <span className="airi-signin-icon">!</span>
              <span>Sign in to start chatting</span>
            </div>
            <p className="airi-signin-prompt-desc">
              Masuk dengan akun JWT Anda untuk mulai mengobrol, mengelola Memory Vault PostgreSQL, dan menggunakan fitur Analisis AI.
            </p>
            <div className="airi-signin-prompt-actions">
              <button
                type="button"
                className="airi-btn-amber"
                onClick={onOpenAuth}
              >
                Sign in
              </button>
              <button
                type="button"
                className="airi-btn-ghost"
                onClick={onGoSettings}
              >
                Open settings
              </button>
            </div>
          </div>
        )}

        <form className="airi-chat-input-bar" onSubmit={handleSend}>
          <input
            type="text"
            className="airi-chat-input"
            placeholder={
              !authUser
                ? "Sign in to start chatting..."
                : isTyping
                ? "AIRA sedang mengetik..."
                : "Say something..."
            }
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={!authUser || isTyping}
          />
          <button
            type="submit"
            className="airi-chat-send-btn"
            aria-label="Kirim pesan"
            title={authUser ? "Kirim pesan" : "Masuk terlebih dahulu"}
            disabled={!authUser || isTyping}
          >
            &uarr;
          </button>
        </form>
      </aside>
    </div>
  );
}
