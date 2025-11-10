import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isElectronWeb = mode === "electron-web";
  
  return {
    server: {
      host: "::",
      port: 5173,
    },
    plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    base: "./",
    build: {
      outDir: isElectronWeb ? "dist-electron" : "dist",
      emptyOutDir: true,
      rollupOptions: isElectronWeb ? {
        // Configuración específica para Electron
        external: [
          // Excluir módulos que no son necesarios para la web
          'fs',
          'path',
          'crypto',
          'stream',
          'util',
          'os',
          'events',
          'buffer',
          'querystring',
          'url',
          'http',
          'https',
          'assert',
          'tty',
          'net',
          'better-sqlite3',
          'escpos',
          'escpos-network',
          'escpos-usb',
          'quagga' // Escáner de códigos de barras eliminado
        ]
      } : undefined
    },
    define: isElectronWeb ? {
      // Variables específicas para Electron
      'process.env.ELECTRON_WEB': JSON.stringify('true'),
      'process.env.NODE_ENV': JSON.stringify(mode)
    } : undefined
  };
});
