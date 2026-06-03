import React from "react";
import { CometChat } from "@cometchat/chat-sdk-javascript";
import "./MessageBubble.css";

interface Props {
  message: CometChat.BaseMessage;
  isMine: boolean;
  showAvatar?: boolean;
}

/** Safely get initials — handles empty/null names */
function getInitials(name?: string | null): string {
  if (!name?.trim()) return "?";
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** Format a CometChat unix timestamp (seconds) → "HH:MM" */
function formatTime(ts: number): string {
  if (!ts || ts <= 0) return "";
  return new Date(ts * 1000).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Receipt ticks for sent messages.
 * CometChat stores read/delivery info in:
 *   - getReadAt()       — built-in SDK method
 *   - _readAt           — patched field we set in ChatWindow
 *   - getDeliveredAt()  — built-in SDK method
 *   - _deliveredAt      — patched field we set in ChatWindow
 */
function getReceipt(msg: CometChat.BaseMessage, isMine: boolean): React.ReactNode {
  if (!isMine) return null;
  const m = msg as any;

  const readAt = m._readAt ?? m.getReadAt?.();
  const deliveredAt = m._deliveredAt ?? m.getDeliveredAt?.();

  if (readAt) {
    return (
      <span className="bubble-receipt receipt-read" title="Read">
        ✓✓
      </span>
    );
  }
  if (deliveredAt) {
    return (
      <span className="bubble-receipt receipt-delivered" title="Delivered">
        ✓✓
      </span>
    );
  }
  return (
    <span className="bubble-receipt receipt-sent" title="Sent">
      ✓
    </span>
  );
}

const MessageBubble: React.FC<Props> = ({ message, isMine, showAvatar = true }) => {
  // getSender() can return null for system/action messages — guard everywhere
  const sender = message.getSender?.() ?? null;
  const type = message.getType?.() ?? "text";
  const sentAt = message.getSentAt?.() ?? 0;

  const renderContent = (): React.ReactNode => {
    if (type === "text") {
      const text = (message as CometChat.TextMessage).getText?.() ?? "";
      return <span>{text}</span>;
    }

    if (type === "image") {
      const media = message as CometChat.MediaMessage;
      const url = media.getURL?.() ?? "";
      if (!url) return <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>🖼️ Image</span>;
      return (
        <img
          src={url}
          alt="shared image"
          className="bubble-image"
          onClick={() => window.open(url, "_blank")}
          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
        />
      );
    }

    if (type === "file" || type === "audio" || type === "video") {
      const media = message as CometChat.MediaMessage;
      const url = media.getURL?.() ?? "";
      const name = media.getAttachment?.()?.getName?.() ?? "Attachment";
      if (!url) return <span>📎 {name}</span>;
      return (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: isMine ? "#fff" : "var(--accent)",
            textDecoration: "underline",
          }}
        >
          📎 {name}
        </a>
      );
    }

    // Action / call / unknown messages — render nothing disruptive
    return (
      <span style={{ color: isMine ? "rgba(255,255,255,0.6)" : "var(--text-muted)", fontStyle: "italic", fontSize: 12 }}>
        [{type} message]
      </span>
    );
  };

  const isImageMsg = type === "image";
  const avatarUrl = sender?.getAvatar?.() ?? null;
  const senderName = sender?.getName?.() ?? null;
  const showAvatarEl = !isMine && showAvatar;

  return (
    <div className={`message-bubble-wrapper ${isMine ? "mine" : ""}`}>
      {/* ── Avatar (received only) ── */}
      <div className={`bubble-avatar ${showAvatarEl ? "" : "hidden"}`}>
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={senderName ?? "user"}
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        ) : (
          getInitials(senderName)
        )}
      </div>

      {/* ── Bubble content ── */}
      <div className="bubble-content">
        {/* Sender name in group chats (received only) */}
        {!isMine && showAvatar && senderName && (
          <div className="bubble-sender">{senderName}</div>
        )}

        <div className={`bubble ${isImageMsg ? "bubble-image-wrap" : ""}`}>
          {renderContent()}
        </div>

        {/* Timestamp + receipt */}
        <div className="bubble-meta">
          {sentAt > 0 && (
            <span className="bubble-time">{formatTime(sentAt)}</span>
          )}
          {getReceipt(message, isMine)}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
