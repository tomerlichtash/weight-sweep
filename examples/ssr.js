import { readFile } from 'node:fs/promises';

/** A Vite plugin: /ssr is the same page, its app rendered on the server first. */
export const ssr = () => ({
  name: 'ssr',
  configureServer(server) {
    server.middlewares.use('/ssr', async (_, res, next) => {
      try {
        const { render } = await server.ssrLoadModule('/src/server');
        const page = await readFile(`${server.config.root}/index.html`, 'utf8');
        const html = page.replace('<div id="app">', `<div id="app">${await render()}`);
        res.setHeader('Content-Type', 'text/html');
        res.end(await server.transformIndexHtml('/', html));
      } catch (e) {
        next(e);
      }
    });
  },
});
