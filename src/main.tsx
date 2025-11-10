/**
 * NextPOS - Sistema de Punto de Venta Completo
 * Â© 2025 Mauricio Vargas. Todos los derechos reservados.
 * Desarrollado por Mauricio Vargas
 */

import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { initializeProductionConfig } from "./config/productionConfig";

// Inicializar configuraciÃ³n de producciÃ³n
initializeProductionConfig();

createRoot(document.getElementById("root")!).render(<App />);
