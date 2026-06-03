# 💬 CometChat — Real-Time Chat Application

<div align="center">

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-4.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![CometChat](https://img.shields.io/badge/CometChat-SDK%20v4-7C3AED?style=for-the-badge&logo=chatbot&logoColor=white)
![License](https://img.shields.io/badge/License-Private-gray?style=for-the-badge)

**A modern, feature-rich real-time chat application built with React, TypeScript, and the CometChat JavaScript SDK.**  
Supports 1-on-1 messaging, group chats, media sharing, emoji picker, typing indicators, and real-time presence — all in a sleek dark UI.

</div>

---

## 📸 Features at a Glance

| Feature | Description |
|---|---|
| 🔐 **Authentication** | Login with any CometChat UID using quick-select chips or manual entry |
| 💬 **1-on-1 Messaging** | Real-time direct messages with delivery & read receipts |
| 👥 **Group Chat** | Join existing groups or create new ones with custom members |
| 🟢 **Presence Indicators** | Live online/offline status for users |
| ⌨️ **Typing Indicators** | See when someone is typing in real time |
| 🖼️ **Media Sharing** | Send and receive images with inline preview |
| 😊 **Emoji Picker** | 6-category emoji panel with one-click insert |
| 📅 **Date Separators** | Messages grouped by Today / Yesterday / Date |
| ✓✓ **Read Receipts** | Sent → Delivered → Read tick marks |
| 📱 **Responsive Design** | Mobile-friendly with adaptive layout |

---

## 🏗️ Project Architecture

```
assignment/
├── public/                        # Static public assets
├── src/
│   ├── App.tsx                    # Root component — auth state, CometChat session restore
│   ├── index.tsx                  # React entry point — mounts App in StrictMode
│   ├── index.css                  # Global design tokens & base styles
│   ├── cometchat-init.ts          # CometChat SDK initialised ONCE at module load
│   ├── cometchat.config.ts        # App ID, Auth Key, Region constants
│   └── components/
│       ├── LoginScreen/           # Split-panel login UI with quick-select users
│       ├── ChatShell/             # Layout shell: Sidebar + ChatWindow side-by-side
│       ├── Sidebar/               # User & group list, search, presence, create-group
│       ├── ChatWindow/            # Message history, header, join-group pane
│       ├── MessageBubble/         # Individual message bubble (text / image / file)
│       ├── MessageInput/          # Textarea, emoji picker, image upload, send button
│       ├── CreateGroupModal/      # Modal to create a public group & invite members
│       └── TypingIndicator/       # Animated "…" when remote user is typing
├── package.json
└── tsconfig.json
```

---

## ⚙️ Prerequisites

Before you begin, make sure you have the following installed:

- **Node.js** ≥ 16.x
- **npm** ≥ 8.x  *(comes bundled with Node.js)*
- A **CometChat** account with an active application — [sign up free](https://app.cometchat.com/)

---

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd assignment
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure CometChat credentials

Open `src/cometchat.config.ts` and replace the placeholder values with your own CometChat app credentials:

```ts
// src/cometchat.config.ts
export const COMETCHAT_CONSTANTS = {
  APP_ID:   "YOUR_APP_ID",      // ← from CometChat Dashboard
  AUTH_KEY: "YOUR_AUTH_KEY",    // ← from CometChat Dashboard
  REGION:   "IN",               // ← your app's region (e.g. "US", "EU", "IN")
};
```

> **Where to find these?**  
> Log in to [app.cometchat.com](https://app.cometchat.com) → Select your app → **API & Auth Keys** section.

### 4. Start the development server

```bash
npm start
```

The app will open automatically at **[http://localhost:3000](http://localhost:3000)**.

---

## 📦 Available Scripts

| Command | Description |
|---|---|
| `npm start` | Starts the local dev server with hot-reload at `localhost:3000` |
| `npm run build` | Creates an optimised production build in the `build/` folder |
| `npm test` | Runs the test suite in interactive watch mode |
| `npm run eject` | ⚠️ One-way: ejects Create React App config for full control |

---

## 🧩 Component Overview

### `App.tsx` — Root Orchestrator
- Awaits the singleton `cometChatReady` promise before rendering anything.
- Restores the previous session on page refresh via `CometChat.getLoggedinUser()`.
- Ensures three default groups (`General Chat`, `Random Discussions`, `Tech Support`) exist on first login.
- Routes the user to either `<LoginScreen>` or `<ChatShell>` based on auth state.

---

### `LoginScreen`
- **Split-panel layout**: branding/features on the left, login form on the right.
- Quick-select user chips for fast test logins.
- Logs in via `CometChat.login(uid, AUTH_KEY)`.
- Fully responsive — left panel hides on screens ≤ 768 px.

---

### `ChatShell`
- Thin layout shell that places `<Sidebar>` and `<ChatWindow>` side by side.
- Owns the `activeConversation` state and passes it down to both children.

---

### `Sidebar`
- **Tabs**: toggle between **Users** and **Groups**.
- **Live search** filters the visible list on every keystroke.
- **Presence**: real-time online/offline dots powered by `CometChat.UserListener`.
- **Group listener**: list updates automatically when the current user joins or is added to a group.
- Hosts the **Create Group** button that opens `<CreateGroupModal>`.

---

### `ChatWindow`
- Fetches the last **50 messages** when a conversation is selected.
- Registers a **single global `MessageListener`** on mount (via stable refs) — avoids duplicate listeners across re-renders.
- Handles: text messages, media messages, delivery receipts, read receipts, typing start/end.
- Groups messages by **date** with labelled separators (`Today`, `Yesterday`, or full date).
- Shows a **Join Group** prompt for groups the user has not yet joined.
- Tracks online/offline status of the other party in 1-on-1 chats via `CometChat.UserListener`.

---

### `MessageBubble`
- Renders **text**, **image** (clickable to open full-size), or **file/audio/video** (download link) messages.
- Shows sender avatar (initials fallback) for received messages.
- Displays **✓ sent**, **✓✓ delivered**, or **✓✓ read** receipts with distinct colours.

---

### `MessageInput`
- Auto-resizing `<textarea>` (max 120 px height).
- **`Enter`** sends; **`Shift + Enter`** inserts a newline.
- Fires `CometChat.startTyping` / `CometChat.endTyping` with a 2-second debounce.
- **Emoji picker**: 6 categories (Smileys, Gestures, Animals, Food, Symbols, Travel) with 30+ emojis each.
- **Image upload**: file picker triggers `CometChat.sendMediaMessage`.

---

### `CreateGroupModal`
- Modal dialog to name a new group and select members from the user list.
- Calls `CometChat.createGroupWithMembers()` to create & populate in one API call.
- On success, the new group is prepended to the sidebar list and auto-selected.

---

### `TypingIndicator`
- Renders an animated `…` bubble when `typingUsers` array is non-empty.
- Driven entirely by the listener in `ChatWindow` — no polling.

---

## 🎨 Design System

All visual tokens are defined as CSS custom properties in `src/index.css`:

| Token | Purpose |
|---|---|
| `--bg-primary` | Main app background |
| `--bg-secondary` | Sidebar / panel background |
| `--bg-input` | Input field background |
| `--accent` | Primary brand colour (`#6c63ff`) |
| `--accent-light` | Tinted accent background |
| `--text-primary / secondary / muted` | Typography hierarchy |
| `--border` | Subtle border colour |
| `--online / --offline` | Presence indicator colours |
| `--radius-sm / md / lg / full` | Border radius scale |
| `--transition` | Default ease timing |

---

## 🔐 CometChat SDK Initialisation

The SDK is initialised **once** at module load time — before any React component is constructed — in `cometchat-init.ts`. This exports a single `cometChatReady` promise that `App.tsx` awaits, guaranteeing no component ever calls `CometChat.init()` more than once, even in React 18 Strict Mode with its double-mount behaviour.

```
index.tsx
  └─► import "cometchat-init"     (triggers init() immediately)
  └─► import App
        └─► cometChatReady.then(...)  (awaits the same promise — never re-inits)
```

---

## 🛠️ Tech Stack

| Technology | Version | Role |
|---|---|---|
| **React** | 19 | UI framework |
| **TypeScript** | 4.9 | Type safety |
| **CometChat JS SDK** | 4.1.x | Real-time chat backend |
| **Create React App** | 5.0.1 | Build tooling & dev server |
| **Vanilla CSS** | — | Custom design system |

---

## 📋 Environment & Browser Support

**Production** browsers:
- \> 0.2% global usage, not dead, not Opera Mini

**Development** browsers:
- Last 1 version of Chrome, Firefox, and Safari

---

## 📂 Build for Production

```bash
npm run build
```

Output goes to the `build/` directory. The bundle is minified, tree-shaken, and filenames include content hashes for long-term caching. Deploy the `build/` folder to any static hosting service (Vercel, Netlify, Firebase Hosting, etc.).

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m "feat: add my feature"`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📄 License

This project is private. All rights reserved.

---

<div align="center">

Made with ❤️ using **React** + **CometChat**

</div>
