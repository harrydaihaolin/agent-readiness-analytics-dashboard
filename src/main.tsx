import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { App } from "./App";
import { ScanIndexProvider } from "./api/ScanIndexProvider";
import "./styles.css";

if (window.location.hash === "" || window.location.hash === "#") {
  window.location.hash = "/";
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <ScanIndexProvider>
        <App />
      </ScanIndexProvider>
    </HashRouter>
  </React.StrictMode>,
);
