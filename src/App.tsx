import React, { useEffect, useState } from "react";
import { CometChat } from "@cometchat/chat-sdk-javascript";
import LoginScreen from "./components/LoginScreen/LoginScreen";
import ChatShell from "./components/ChatShell/ChatShell";
// cometChatReady lives in a dedicated module — no circular dependency.
import { cometChatReady } from "./cometchat-init";
import "./index.css";

export interface LoggedUser {
  uid: string;
  name: string;
  avatar?: string;
}

const defaultGroups = [
  { guid: "group_general", name: "General Chat" },
  { guid: "group_random", name: "Random Discussions" },
  { guid: "group_tech_support", name: "Tech Support" },
];

const ensureDefaultGroups = async () => {
  for (const g of defaultGroups) {
    const group = new CometChat.Group(g.guid, g.name, CometChat.GROUP_TYPE.PUBLIC, "");
    try {
      await CometChat.createGroup(group);
      console.log(`Default group ${g.name} created successfully.`);
    } catch (err: any) {
      console.log(`Default group ${g.name} already exists or failed:`, err?.message || err);
    }
  }
};

const App: React.FC = () => {
  const [initialized, setInitialized] = useState(false);
  const [currentUser, setCurrentUser] = useState<LoggedUser | null>(null);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    // Wait for the single module-level init promise (never calls init() again)
    cometChatReady
      .then(() => {
        // Restore session if one exists
        return CometChat.getLoggedinUser()
          .then((user) => {
            if (user) {
              console.log("[CometChat] Restored session for:", user.getUid());
              setCurrentUser({ uid: user.getUid(), name: user.getName(), avatar: user.getAvatar() });
              ensureDefaultGroups();
            } else {
              console.log("[CometChat] No active session.");
            }
          })
          .catch((err) => {
            console.log("[CometChat] Session check error (safe to ignore):", err);
          });
      })
      .then(() => {
        setInitialized(true);
      })
      .catch((err) => {
        console.error("[CometChat] Initialization failed:", err);
        setInitError("Failed to initialize CometChat: " + (err?.message ?? String(err)));
      });
  }, []); // runs once — StrictMode double-mount is harmless since cometChatReady is the same promise

  const handleLogin = (user: LoggedUser) => {
    setCurrentUser(user);
    ensureDefaultGroups();
  };

  const handleLogout = () => {
    CometChat.logout()
      .then(() => {
        localStorage.clear();
        sessionStorage.clear();
        setCurrentUser(null);
      })
      .catch((err) => {
        console.error("[CometChat] Logout failed:", err);
        localStorage.clear();
        sessionStorage.clear();
        setCurrentUser(null);
      });
  };

  if (initError) {
    return (
      <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", color:"#ef4444", flexDirection:"column", gap:12 }}>
        <span style={{ fontSize:32 }}>⚠️</span>
        <p>{initError}</p>
      </div>
    );
  }

  if (!initialized) {
    return (
      <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", flexDirection:"column", gap:16 }}>
        <div className="spinner" />
        <p style={{ color:"var(--text-secondary)" }}>Initializing CometChat…</p>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return <ChatShell currentUser={currentUser} onLogout={handleLogout} />;
};

export default App;
