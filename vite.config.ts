import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { renderResumeHtml } from './world/resumeHtml';

// Serves (dev) and emits (build) the static quick-read résumé at /resume/.
function resumePage(): Plugin {
  return {
    name: 'resume-page',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        if (url !== '/resume' && url !== '/resume/' && url !== '/resume/index.html') return next();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(renderResumeHtml());
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'resume/index.html', source: renderResumeHtml() });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), resumePage()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
});
