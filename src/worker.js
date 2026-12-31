import { onRequestGet } from './productos.js';

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === '/api/productos') return onRequestGet({ request, env });
    return env.ASSETS.fetch(request);
  }
};
