import React, { useState } from "react";
import { CometChat } from "@cometchat/chat-sdk-javascript";
import { COMETCHAT_CONSTANTS } from "../../cometchat.config";
import { LoggedUser } from "../../App";
import "./LoginScreen.css";

interface Props {
  onLogin: (user: LoggedUser) => void;
}

/**
 * Sanitize raw input into a valid CometChat UID.
 * UIDs must be lowercase alphanumeric + underscore/hyphen, max 100 chars.
 */
function sanitizeUID(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")       // spaces → underscore
    .replace(/[^a-z0-9_-]/g, "") // strip illegal chars
    .slice(0, 100);
}

/**
 * Extract a human-readable message from any CometChat error shape.
 * The SDK throws objects with .message, .details, or just strings.
 */
function extractError(err: any): string {
  if (!err) return "Unknown error";
  if (typeof err === "string") return err;
  return (
    err.message ??
    err.details ??
    err.error ??
    JSON.stringify(err)
  );
}

/**
 * Attempt to login. If the UID doesn't exist, create the user first, then login.
 * Returns the logged-in CometChat.User on success.
 */
async function loginOrCreate(uid: string, displayName: string): Promise<CometChat.User> {
  try {
    // ── Attempt 1: direct login ────────────────────────────────────────────
    return await CometChat.login(uid, COMETCHAT_CONSTANTS.AUTH_KEY);
  } catch (loginErr: any) {
    const code: string = loginErr?.code ?? loginErr?.message ?? "";
    const isNotFound =
      code === "ERR_UID_NOT_FOUND" ||
      code.includes("not found") ||
      code.includes("ERR_UID") ||
      // Some SDK versions return numeric codes
      loginErr?.status === 404;

    if (!isNotFound) {
      // Re-throw non-"user not found" errors (wrong auth key, network, etc.)
      throw loginErr;
    }

    // ── Attempt 2: create user, then login ─────────────────────────────────
    const newUser = new CometChat.User(uid);
    newUser.setName(displayName);

    try {
      await CometChat.createUser(newUser, COMETCHAT_CONSTANTS.AUTH_KEY);
    } catch (createErr: any) {
      // If user was created by a parallel call (race condition), ignore
      const createCode: string = createErr?.code ?? createErr?.message ?? "";
      if (!createCode.includes("already") && !createCode.includes("ERR_UID_ALREADY_EXISTS")) {
        throw createErr;
      }
    }

    // Login after creation (or after discovering it already exists)
    return await CometChat.login(uid, COMETCHAT_CONSTANTS.AUTH_KEY);
  }
}

const LoginScreen: React.FC<Props> = ({ onLogin }) => {
  const [uid, setUid] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    const sanitized = sanitizeUID(uid);
    if (!sanitized) {
      setError("Please enter a valid username (letters, numbers, _ or -).");
      return;
    }

    // Use the original trimmed input as the display name
    const displayName = uid.trim() || sanitized;

    setLoading(true);
    setError(null);

    try {
      const user = await loginOrCreate(sanitized, displayName);
      onLogin({
        uid: user.getUid(),
        name: user.getName(),
        avatar: user.getAvatar?.() ?? undefined,
      });
    } catch (err: any) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  };

  const tryUser = (name: string) => {
    setUid(name);
    setError(null);
  };

  const features = [
    { icon: "💬", label: "Real-time messaging" },
    { icon: "👥", label: "Group conversations" },
    { icon: "⌨️", label: "Typing indicators" },
    { icon: "✅", label: "Read receipts" },
    { icon: "🟢", label: "Online / offline status" },
    { icon: "🖼️", label: "Image sharing" },
  ];

  const quickUsers = ["superhero1", "superhero2", "superhero3", "superhero4"];

  return (
    <div className="login-root">
      {/* ── Left branding panel ── */}
      <div className="login-left">
        <div className="login-brand">
          <div className="login-logo">💬</div>
          <h1>NexChat</h1>
          <p>A modern real-time chat experience powered by CometChat</p>
          <div className="login-features">
            {features.map((f) => (
              <div className="feature-item" key={f.label}>
                <div className="feature-icon">{f.icon}</div>
                <span>{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="login-right">
        <div className="login-form-container">
          <h2>Welcome back 👋</h2>
          <p className="subtitle">Enter any username to start chatting instantly</p>

          {error && (
            <div className="login-error" role="alert">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleLogin} noValidate>
            <div className="form-group">
              <label htmlFor="chat-uid">Username</label>
              <input
                id="chat-uid"
                type="text"
                placeholder="e.g. superhero1"
                value={uid}
                onChange={(e) => { setUid(e.target.value); setError(null); }}
                autoFocus
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                disabled={loading}
              />
            </div>

            <button
              id="login-submit-btn"
              className="login-btn"
              type="submit"
              disabled={loading || !uid.trim()}
            >
              {loading ? <span className="btn-spinner" /> : "Start Chatting →"}
            </button>
          </form>

          {/* Quick-login chips */}
          <div className="quick-users">
            <span className="quick-label">Quick select:</span>
            {quickUsers.map((u) => (
              <button
                key={u}
                className={`quick-chip ${uid === u ? "active" : ""}`}
                onClick={() => tryUser(u)}
                disabled={loading}
                type="button"
              >
                {u}
              </button>
            ))}
          </div>

          <p className="login-hint">
            New user? Just enter any username — your account is created automatically.<br />
            Works in incognito mode too.
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
