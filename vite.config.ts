import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Listen on the LAN so phones can reach the dev server when scanning the party QR code.
  server: { host: true },
});
