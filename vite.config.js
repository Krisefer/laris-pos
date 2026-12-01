import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createPrintMiddleware } from './server/printService.js';

function localPrintBridgePlugin() {
  const middleware = createPrintMiddleware();
  return {
    name: 'local-print-bridge',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig({
  plugins: [react(), localPrintBridgePlugin()],
});
