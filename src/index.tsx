import React from "react";
import ReactDOM from "react-dom/client";
// Import cometchat-init FIRST so CometChat.init() is kicked off before
// any React component is constructed. No circular dependency — this file
// does not re-export anything; it just ensures the module executes early.
import "./cometchat-init";
import "./index.css";
import App from "./App";

const root = ReactDOM.createRoot(
  document.getElementById("root") as HTMLElement
);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
