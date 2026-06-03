import React, { useEffect, useState } from "react";
import { CometChat } from "@cometchat/chat-sdk-javascript";
import { COMETCHAT_CONSTANTS } from "./cometchat.config";
import LoginScreen from "./components/LoginScreen/LoginScreen";
import ChatShell from "./components/ChatShell/ChatShell";
import "./index.css";

export interface LoggedUser {
  uid: string;
  name: string;
  avatar?: string;
}

const App: React.FC = () => {
  const [initialized, setInitialized] = useState(false);
  const [currentUser, setCurrentUser] = useState<LoggedUser | null>(null);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    const appSetting = new CometChat.AppSettingsBuilder()
      .subscribePresenceForAllUsers()
      .setRegion(COMETCHAT_CONSTANTS.REGION)
      .autoEstablishSocketConnection(true)
      .build();

    CometChat.init(COMETCHAT_CONSTANTS.APP_ID, appSetting)
      .then(() => {
        setInitialized(true);
        // Check if already logged in
        CometChat.getLoggedinUser().then((user) => {
          if (user) {
            setCurrentUser({ uid: user.getUid(), name: user.getName(), avatar: user.getAvatar() });
          }
        });
      })
      .catch((err) => {
        setInitError("Failed to initialize CometChat: " + err.message);
      });
  }, []);

  const handleLogin = (user: LoggedUser) => setCurrentUser(user);
  const handleLogout = () => {
    CometChat.logout().then(() => setCurrentUser(null));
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
