import { memo } from "react";

const Navbar = memo(function Navbar({
  authUser = null,
  onLogout = null,
  activeView = "stage",
  onNavigate = null,
}) {
  return (
    <header className="navbar flex items-center justify-between">
      <div className="navbar-left flex items-center gap-3">
        <button
          type="button"
          className="logo"
          aria-label="Beranda AIRA"
          onClick={() => onNavigate?.("stage")}
          style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
        >
          <span className="logo-text">AIRA</span>
        </button>
      </div>

      <div className="navbar-actions flex items-center gap-3">
        {onNavigate && (
          <button
            type="button"
            className="back-link cursor-pointer"
            onClick={() =>
              onNavigate(activeView === "settings" ? "stage" : "settings")
            }
          >
            {activeView === "settings" ? "Stage" : "Settings"}
          </button>
        )}

        {authUser ? (
          <>
            <span
              className="text-xs px-2.5 py-1 rounded-full border bg-cyan-500/15 text-cyan-300 border-cyan-500/30"
              title={authUser.email}
            >
              {authUser.name}
            </span>
            <button
              type="button"
              className="back-link cursor-pointer"
              onClick={onLogout}
            >
              Keluar
            </button>
          </>
        ) : (
          onNavigate &&
          activeView !== "auth" && (
            <button
              type="button"
              className="airi-btn-amber"
              onClick={() => onNavigate("auth")}
            >
              Sign in
            </button>
          )
        )}
      </div>
    </header>
  );
});

export default Navbar;
