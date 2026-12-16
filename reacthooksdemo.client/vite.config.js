import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/ReactHooksDemo/',
  plugins: [react()],
 
  server: {
    proxy: {
      '/api': {
        target: 'https://reacthooksdemo.onrender.com',
        changeOrigin: true,
      },
    },
  },
});
