import React, { useEffect, useState, useRef, useCallback } from "react";
import { CometChat } from "@cometchat/chat-sdk-javascript";
import { LoggedUser } from "../../App";
import { ActiveConversation } from "../ChatShell/ChatShell";
import MessageBubble from "../MessageBubble/MessageBubble";
import MessageInput from "../MessageInput/MessageInput";
import TypingIndicator from "../TypingIndicator/TypingIndicator";
import "./ChatWindow.css";

interface Props {
  currentUser: LoggedUser;
  activeConversation: ActiveConversation | null;
}

function getInitials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

function formatDate(ts: number) {
  const d = new Date(ts * 1000);
  const today = new Date();
  const yesterday = new Date(); yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function isRelevant(msg: CometChat.BaseMessage, conv: ActiveConversation): boolean {
  if (conv.type === "group") {
    return msg.getReceiverId() === conv.id;
  }
  // For 1-on-1: message belongs to this conversation if the other party sent it
  // OR if we sent it to the other party (receiverId === conv.id)
  const senderUID = msg.getSender()?.getUid() ?? "";
  const receiverID = msg.getReceiverId() ?? "";
  return senderUID === conv.id || receiverID === conv.id;
}

const ChatWindow: React.FC<Props> = ({ currentUser, activeConversation }) => {
  const [messages, setMessages] = useState<CometChat.BaseMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [isOnline, setIsOnline] = useState(false);
  const [hasJoinedGroup, setHasJoinedGroup] = useState(true);
  const [joining, setJoining] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // ─── Stable refs ──────────────────────────────────────────────────────────
  // Keep a ref to the latest activeConversation so listener callbacks
  // always read the freshest value without needing to re-register.
  const activeConvRef = useRef<ActiveConversation | null>(activeConversation);
  const currentUserRef = useRef(currentUser);
  // Unique keys per component mount — never changes during the lifetime of this instance
  const msgListenerKey = useRef("chat-msg-" + Date.now() + "-" + Math.random());
  const presenceKey = useRef("chat-presence-" + Date.now() + "-" + Math.random());

  // Keep refs in sync with props on every render
  useEffect(() => { activeConvRef.current = activeConversation; }, [activeConversation]);
  useEffect(() => { currentUserRef.current = currentUser; }, [currentUser]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  }, []);

  // ─── Fetch message history whenever the conversation changes ───────────────
  useEffect(() => {
    if (!activeConversation) {
      setMessages([]);
      setHasJoinedGroup(true);
      return;
    }
    setMessages([]);
    setTypingUsers([]);
    setLoading(true);

    const loadChat = (id: string, isGroup: boolean) => {
      const req = isGroup
        ? new CometChat.MessagesRequestBuilder().setGUID(id).setLimit(50).build()
        : new CometChat.MessagesRequestBuilder().setUID(id).setLimit(50).build();

      req.fetchPrevious()
        .then((msgs) => {
          const safeMessages = Array.isArray(msgs) ? msgs : [];
          setMessages(safeMessages);
          if (safeMessages.length > 0) {
            CometChat.markAsRead(safeMessages[safeMessages.length - 1]).catch(() => {});
          }
        })
        .catch((err) => {
          console.warn("[ChatWindow] fetchPrevious error:", err);
        })
        .finally(() => {
          setLoading(false);
          scrollToBottom();
        });
    };

    if (activeConversation.type === "group") {
      CometChat.getGroup(activeConversation.id)
        .then((group) => {
          if ((group as any).hasJoined) {
            setHasJoinedGroup(true);
            loadChat(activeConversation.id, true);
          } else {
            setHasJoinedGroup(false);
            setLoading(false);
          }
        })
        .catch((err) => {
          console.warn("[ChatWindow] getGroup error:", err);
          // Fallback: try loading anyway
          setHasJoinedGroup(true);
          loadChat(activeConversation.id, true);
        });
    } else {
      setHasJoinedGroup(true);
      loadChat(activeConversation.id, false);
    }
  }, [activeConversation, scrollToBottom]);

  // ─── Register ONE global message listener on mount ────────────────────────
  // Callbacks read from refs so they always see the latest conversation
  // without the listener ever needing to be re-registered.
  useEffect(() => {
    const key = msgListenerKey.current;

    CometChat.addMessageListener(
      key,
      new CometChat.MessageListener({
        onTextMessageReceived: (msg: CometChat.TextMessage) => {
          const conv = activeConvRef.current;
          if (!conv || !isRelevant(msg, conv)) return;
          setMessages((prev) => {
            // Deduplicate: ignore if message id already exists
            if (prev.some((m) => m.getId() === msg.getId())) return prev;
            return [...prev, msg];
          });
          CometChat.markAsRead(msg).catch(() => {});
          scrollToBottom();
        },

        onMediaMessageReceived: (msg: CometChat.MediaMessage) => {
          const conv = activeConvRef.current;
          if (!conv || !isRelevant(msg, conv)) return;
          setMessages((prev) => {
            if (prev.some((m) => m.getId() === msg.getId())) return prev;
            return [...prev, msg];
          });
          CometChat.markAsRead(msg).catch(() => {});
          scrollToBottom();
        },

        onMessageDelivered: (receipt: CometChat.MessageReceipt) => {
          const msgId = parseInt(receipt.getMessageId());
          setMessages((prev) =>
            prev.map((m) => {
              if (m.getId() !== msgId) return m;
              // Attach deliveredAt by creating a patched copy
              const patched = Object.create(Object.getPrototypeOf(m));
              Object.assign(patched, m);
              (patched as any)._deliveredAt = receipt.getDeliveredAt();
              return patched;
            })
          );
        },

        onMessageRead: (receipt: CometChat.MessageReceipt) => {
          const msgId = parseInt(receipt.getMessageId());
          setMessages((prev) =>
            prev.map((m) => {
              if (m.getId() !== msgId) return m;
              const patched = Object.create(Object.getPrototypeOf(m));
              Object.assign(patched, m);
              (patched as any)._readAt = receipt.getReadAt();
              return patched;
            })
          );
        },

        onTypingStarted: (indicator: CometChat.TypingIndicator) => {
          const uid = indicator.getSender().getUid();
          if (uid === currentUserRef.current.uid) return;
          // Only show typing for the active conversation
          const conv = activeConvRef.current;
          if (!conv) return;
          const receiverId = indicator.getReceiverId();
          const isForThisConv =
            conv.type === "group"
              ? receiverId === conv.id
              : uid === conv.id;
          if (!isForThisConv) return;
          setTypingUsers((prev) => prev.includes(uid) ? prev : [...prev, uid]);
        },

        onTypingEnded: (indicator: CometChat.TypingIndicator) => {
          const uid = indicator.getSender().getUid();
          setTypingUsers((prev) => prev.filter((u) => u !== uid));
        },
      })
    );

    // Cleanup only when component unmounts
    return () => CometChat.removeMessageListener(key);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // ← Empty deps: register once, read fresh data via refs

  // ─── Presence listener for 1-on-1 (re-register when conversation changes) ──
  useEffect(() => {
    const pKey = presenceKey.current;
    if (!activeConversation || activeConversation.type !== "user") {
      setIsOnline(false);
      return;
    }
    CometChat.getUser(activeConversation.id)
      .then((u) => setIsOnline(u.getStatus() === "online"))
      .catch(() => {});

    CometChat.addUserListener(
      pKey,
      new CometChat.UserListener({
        onUserOnline: (u: CometChat.User) => {
          if (u.getUid() === activeConvRef.current?.id) setIsOnline(true);
        },
        onUserOffline: (u: CometChat.User) => {
          if (u.getUid() === activeConvRef.current?.id) setIsOnline(false);
        },
      })
    );
    return () => CometChat.removeUserListener(pKey);
  }, [activeConversation]);

  const handleSend = useCallback((msg: CometChat.BaseMessage) => {
    setMessages((prev) => {
      if (prev.some((m) => m.getId() === msg.getId())) return prev;
      return [...prev, msg];
    });
    scrollToBottom();
  }, [scrollToBottom]);

  const handleJoinGroup = async () => {
    if (!activeConversation || activeConversation.type !== "group") return;
    setJoining(true);
    try {
      await CometChat.joinGroup(activeConversation.id, CometChat.GROUP_TYPE.PUBLIC as any);
      setHasJoinedGroup(true);
      
      // Load group messages post-join
      setLoading(true);
      const req = new CometChat.MessagesRequestBuilder().setGUID(activeConversation.id).setLimit(50).build();
      const msgs = await req.fetchPrevious();
      const safeMessages = Array.isArray(msgs) ? msgs : [];
      setMessages(safeMessages);
      if (safeMessages.length > 0) {
        CometChat.markAsRead(safeMessages[safeMessages.length - 1]).catch(() => {});
      }
      scrollToBottom();
    } catch (e: any) {
      alert("Failed to join group: " + (e.message || e));
    } finally {
      setJoining(false);
      setLoading(false);
    }
  };

  if (!activeConversation) {
    return (
      <div className="chat-window">
        <div className="chat-empty">
          <span className="chat-empty-icon">💬</span>
          <h3>Select a conversation</h3>
          <p>Choose a user or group from the sidebar to start chatting</p>
        </div>
      </div>
    );
  }

  // Group messages by date for separators
  const grouped: Array<{ date: string; msgs: CometChat.BaseMessage[] }> = [];
  messages.forEach((msg) => {
    const d = formatDate(msg.getSentAt());
    if (grouped.length === 0 || grouped[grouped.length - 1].date !== d) {
      grouped.push({ date: d, msgs: [msg] });
    } else {
      grouped[grouped.length - 1].msgs.push(msg);
    }
  });

  return (
    <div className="chat-window">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-avatar">
          {activeConversation.avatar
            ? <img src={activeConversation.avatar} alt={activeConversation.name} />
            : activeConversation.type === "group"
              ? "👥"
              : getInitials(activeConversation.name)}
          {activeConversation.type === "user" && (
            <span
              style={{
                position: "absolute", bottom: 1, right: 1,
                width: 11, height: 11, borderRadius: "50%",
                border: "2px solid var(--bg-secondary)",
                background: isOnline ? "var(--online)" : "var(--offline)"
              }}
            />
          )}
        </div>
        <div className="chat-header-info">
          <div className="chat-header-name">{activeConversation.name}</div>
          <div className={`chat-header-sub ${isOnline && activeConversation.type === "user" ? "online" : ""}`}>
            {activeConversation.type === "group"
              ? "Group chat"
              : isOnline ? "● Online" : "○ Offline"}
          </div>
        </div>
      </div>

      {/* Conditionally render Join Group pane or normal Chat pane */}
      {!hasJoinedGroup ? (
        <div className="join-group-pane">
          <div className="join-group-card">
            <span className="join-group-icon">👥</span>
            <h3>Join Group</h3>
            <p>You are not a member of <strong>{activeConversation.name}</strong> yet. Join this public group to start reading and sending messages.</p>
            <button className="join-group-btn" onClick={handleJoinGroup} disabled={joining}>
              {joining ? <div className="btn-spinner" /> : "Join Group Now"}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Messages */}
          <div className="chat-messages">
            {loading && (
              <div className="chat-messages-loading">
                <div className="spinner" /><span>Loading messages…</span>
              </div>
            )}
            {grouped.map(({ date, msgs }) => (
              <React.Fragment key={date}>
                <div className="date-separator"><span>{date}</span></div>
                {msgs.map((msg) => (
                  <MessageBubble
                    key={msg.getId()}
                    message={msg}
                    isMine={msg.getSender()?.getUid() === currentUser.uid}
                  />
                ))}
              </React.Fragment>
            ))}
            <TypingIndicator typingUsers={typingUsers} />
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <MessageInput
            currentUser={currentUser}
            activeConversation={activeConversation}
            onMessageSent={handleSend}
          />
        </>
      )}
    </div>
  );
};

export default ChatWindow;
