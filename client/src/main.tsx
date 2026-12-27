import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./site2.css";

import "./guides.css";
import "./reading.css";
import "./delivery.css";

const root = document.getElementById("root")!;
if (root.hasChildNodes()) hydrateRoot(root, <App />);
else createRoot(root).render(<App />);
document.documentElement.dataset.siteReady = "true";
