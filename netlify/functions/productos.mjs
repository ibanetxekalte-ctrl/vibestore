import { onRequestGet } from '../../src/productos.js';

export default (request) => onRequestGet({ request, env: process.env });

export const config = { path: '/api/productos' };
