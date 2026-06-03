import React, { useState } from "react";
import { LoggedUser } from "../../App";
import Sidebar from "../Sidebar/Sidebar";
import ChatWindow from "../ChatWindow/ChatWindow";
import "./ChatShell.css";

export type ConversationType = "user" | "group";

export interface ActiveConversation {
  id: string;
  name: string;
  avatar?: string;
  type: ConversationType;
}

interface Props {
  currentUser: LoggedUser;
  onLogout: () => void;
}

const ChatShell: React.FC<Props> = ({ currentUser, onLogout }) => {
  const [activeConversation, setActiveConversation] = useState<ActiveConversation | null>(null);

  return (
    <div className="chat-shell">
      <Sidebar
        currentUser={currentUser}
        onLogout={onLogout}
        activeConversation={activeConversation}
        onSelectConversation={setActiveConversation}
      />
      <ChatWindow
        currentUser={currentUser}
        activeConversation={activeConversation}
      />
    </div>
  );
};

export default ChatShell;
