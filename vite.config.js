import { readFile } from 'node:fs/promises';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [tailwindcss(), {
    name: 'local-portfolio-activity',
    configureServer(server) {
      server.middlewares.use('/activity.json', async (_request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.setHeader('Cache-Control', 'no-store');
        try {
          response.end(await readFile(new URL('./.activity.json', import.meta.url)));
        } catch {
          response.statusCode = 404;
          response.end('{}');
        }
      });
    },
  }],
});
