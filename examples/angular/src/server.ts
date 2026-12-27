import { AngularAppEngine, createRequestHandler } from '@angular/ssr';

const engine = new AngularAppEngine();

export const reqHandler = createRequestHandler(async (request) => {
  const response = await engine.handle(request);
  return response ?? new Response('Not found', { status: 404 });
});
