import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
export default defineConfig(({mode}) => {
  const env=loadEnv(mode,fileURLToPath(new URL('..',import.meta.url)),'');
  const port=process.env.PORT||env.PORT||4000;
  return {
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy: { '/api': 'http://127.0.0.1:'+port } },
  build: { outDir: 'dist', emptyOutDir: true, rollupOptions: {output:{manualChunks:{charts:['recharts'],react:['react','react-dom/client']}}} }
  };
});
