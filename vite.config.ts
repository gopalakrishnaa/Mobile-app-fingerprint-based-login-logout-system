import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { geminiProxyPlugin } from './server/apiProxy';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');

  // Make the Gemini key available to the server-side proxy via process.env
  // (loadEnv only populates the Vite env object, not process.env)
  if (env.GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  }

  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    plugins: [react(), geminiProxyPlugin()],
    // No longer exposing the API key to the client bundle
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    }
  };
});
