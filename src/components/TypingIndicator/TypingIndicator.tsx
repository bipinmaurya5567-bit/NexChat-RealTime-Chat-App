import React from "react";
import "./TypingIndicator.css";

interface Props {
  typingUsers: string[];
}

const TypingIndicator: React.FC<Props> = ({ typingUsers }) => {
  if (typingUsers.length === 0) return null;

  const label =
    typingUsers.length === 1
      ? `${typingUsers[0]} is typing`
      : `${typingUsers.slice(0, 2).join(", ")} are typing`;

  return (
    <div className="typing-indicator">
      <div className="typing-dots">
        <span /><span /><span />
      </div>
      <span>{label}</span>
    </div>
  );
};

export default TypingIndicator;
