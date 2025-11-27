import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/system-info': {
        target: 'http://localhost:5000', // Your Node.js backend
        changeOrigin: true,
      },
    },
  },
});