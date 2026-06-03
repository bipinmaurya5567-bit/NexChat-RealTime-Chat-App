import React, { useState, useRef, useCallback, useEffect } from "react";
import { CometChat } from "@cometchat/chat-sdk-javascript";
import { LoggedUser } from "../../App";
import { ActiveConversation } from "../ChatShell/ChatShell";
import "./MessageInput.css";

interface Props {
  currentUser: LoggedUser;
  activeConversation: ActiveConversation;
  onMessageSent: (msg: CometChat.BaseMessage) => void;
}

// ── Emoji data ────────────────────────────────────────────
const EMOJI_CATEGORIES: { label: string; icon: string; emojis: string[] }[] = [
  {
    label: "Smileys",
    icon: "😊",
    emojis: ["😀","😁","😂","🤣","😃","😄","😅","😆","😉","😊","😋","😎","😍","🥰","😘",
              "😗","😙","😚","☺️","🙂","🤗","🤩","🤔","🤨","😐","😑","😶","🙄","😏","😣",
              "😥","😮","🤐","😯","😪","😫","🥱","😴","😌","😛","😜","😝","🤤","😒","😓"],
  },
  {
    label: "Gestures",
    icon: "👋",
    emojis: ["👍","👎","👌","🤌","✌️","🤞","🤟","🤘","🤙","👈","👉","👆","👇","☝️","👏",
              "🙌","🤲","🤝","🙏","✍️","💅","🤳","💪","🦾","🦿","🦵","🦶","👂","🦻","👃"],
  },
  {
    label: "Animals",
    icon: "🐶",
    emojis: ["🐶","🐱","🐭","🐹","🐰","🦊","🐻","🐼","🐨","🐯","🦁","🐮","🐷","🐸","🐵",
              "🐔","🐧","🐦","🦆","🦅","🦉","🦇","🐺","🐗","🐴","🦄","🐝","🐛","🦋","🐌"],
  },
  {
    label: "Food",
    icon: "🍕",
    emojis: ["🍕","🍔","🌮","🌯","🥗","🍜","🍣","🍱","🍛","🍲","🥘","🍝","🍢","🍡","🍧",
              "🍨","🍦","🥧","🧁","🍰","🎂","🍮","🍭","🍬","🍫","🍿","🍩","🍪","🌰","🥜"],
  },
  {
    label: "Symbols",
    icon: "❤️",
    emojis: ["❤️","🧡","💛","💚","💙","💜","🖤","🤍","🤎","💔","❤️‍🔥","❤️‍🩹","💕","💞","💓",
              "💗","💖","💘","💝","💟","☮️","✝️","☪️","🕉️","✡️","🔯","🕎","☯️","☦️","🛐"],
  },
  {
    label: "Travel",
    icon: "✈️",
    emojis: ["✈️","🚀","🛸","🚂","🚃","🚄","🚅","🚆","🚇","🚈","🚉","🚊","🚝","🚞","🚋",
              "🚌","🚍","🚎","🚐","🚑","🚒","🚓","🚔","🚕","🚖","🚗","🚘","🚙","🛻","🚚"],
  },
];

const MessageInput: React.FC<Props> = ({ currentUser, activeConversation, onMessageSent }) => {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [emojiCat, setEmojiCat] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingRef = useRef(false);

  const receiverType = activeConversation.type === "user"
    ? CometChat.RECEIVER_TYPE.USER
    : CometChat.RECEIVER_TYPE.GROUP;

  const startTyping = useCallback(() => {
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      const typingNotif = new CometChat.TypingIndicator(activeConversation.id, receiverType);
      CometChat.startTyping(typingNotif);
    }
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      const typingNotif = new CometChat.TypingIndicator(activeConversation.id, receiverType);
      CometChat.endTyping(typingNotif);
    }, 2000);
  }, [activeConversation.id, receiverType]);

  const stopTyping = useCallback(() => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (isTypingRef.current) {
      isTypingRef.current = false;
      const typingNotif = new CometChat.TypingIndicator(activeConversation.id, receiverType);
      CometChat.endTyping(typingNotif);
    }
  }, [activeConversation.id, receiverType]);

  // Stop typing when conversation changes
  useEffect(() => {
    return () => stopTyping();
  }, [activeConversation.id, stopTyping]);

  const autoResize = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 120) + "px";
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    autoResize();
    if (e.target.value.trim()) startTyping();
    else stopTyping();
  };

  const sendTextMessage = async () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    stopTyping();
    setText("");
    if (textareaRef.current) { textareaRef.current.style.height = "auto"; }

    const msg = new CometChat.TextMessage(activeConversation.id, trimmed, receiverType);
    try {
      const sent = await CometChat.sendMessage(msg);
      onMessageSent(sent);
    } catch (e) {
      // silent fail – can add toast
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendTextMessage();
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    setText((prev) => prev + emoji);
    textareaRef.current?.focus();
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setShowEmoji(false);

    const msg = new CometChat.MediaMessage(
      activeConversation.id,
      file,
      CometChat.MESSAGE_TYPE.IMAGE,
      receiverType
    );
    try {
      const sent = await CometChat.sendMediaMessage(msg);
      onMessageSent(sent);
    } catch (e) {
      // silent fail
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="message-input-area">
      {uploading && (
        <div className="upload-progress">
          <div className="spinner" />
          <span>Uploading image…</span>
        </div>
      )}
      <div className="message-input-row">
        {/* Emoji toggle */}
        <div className="emoji-picker-container">
          <button
            className={`input-action-btn ${showEmoji ? "active" : ""}`}
            onClick={() => setShowEmoji((v) => !v)}
            title="Emoji"
          >
            😊
          </button>
          {showEmoji && (
            <div className="emoji-picker">
              <div className="emoji-categories">
                {EMOJI_CATEGORIES.map((cat, i) => (
                  <button
                    key={cat.label}
                    className={`emoji-cat-btn ${emojiCat === i ? "active" : ""}`}
                    onClick={() => setEmojiCat(i)}
                    title={cat.label}
                  >
                    {cat.icon}
                  </button>
                ))}
              </div>
              <div className="emoji-grid">
                {EMOJI_CATEGORIES[emojiCat].emojis.map((em) => (
                  <button
                    key={em}
                    className="emoji-btn"
                    onClick={() => { handleEmojiSelect(em); setShowEmoji(false); }}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Image upload */}
        <button
          className="input-action-btn"
          onClick={() => fileRef.current?.click()}
          title="Share image"
          disabled={uploading}
        >
          🖼️
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          onChange={handleImageUpload}
        />

        {/* Text input */}
        <div className="input-wrapper">
          <textarea
            ref={textareaRef}
            className="message-textarea"
            placeholder="Type a message… (Enter to send, Shift+Enter for newline)"
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={sending}
          />
        </div>

        {/* Send button */}
        <button
          className="send-btn"
          onClick={sendTextMessage}
          disabled={!text.trim() || sending}
          title="Send"
        >
          {sending ? <span className="btn-spinner" style={{ width: 18, height: 18 }} /> : "➤"}
        </button>
      </div>
    </div>
  );
};

export default MessageInput;
