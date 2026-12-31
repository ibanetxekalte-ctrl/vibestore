// Variables en Cloudflare: AW_PRODUCTS_URL (dirección del feed o endpoint) y AW_TOKEN (secreto)
export async function onRequestGet({ env }) {
  const responder = (datos, status = 200) => Response.json(datos, { status, headers: { 'Cache-Control': status === 200 ? 'public, max-age=600' : 'no-store' } });
  if (!env.AW_PRODUCTS_URL || !env.AW_TOKEN) return responder({ error: 'Falta configurar AW_PRODUCTS_URL o AW_TOKEN en Cloudflare.' }, 500);
  try {
    const r = await fetch(env.AW_PRODUCTS_URL, { headers: { Authorization: `Bearer ${env.AW_TOKEN}`, Accept: 'application/json, text/csv' } });
    if (!r.ok) return responder({ error: `AW ha respondido con el error ${r.status}.` }, 502);
    const texto = (await r.text()).trim();
    let filas;
    if (texto.startsWith('{') || texto.startsWith('[')) {
      const j = JSON.parse(texto);
      filas = [j, j.data, j.products, j.items, j.data?.data].find(Array.isArray) || [];
    } else filas = leerCSV(texto);
    // Solo se envía al navegador lo necesario: nunca precios de coste
    const productos = filas.map(f => {
      const c = Object.fromEntries(Object.entries(f).map(([k, v]) => [k.toLowerCase().replace(/[^a-z]/g, ''), v]));
      let img = c.imageurl || c.image || c.mainimage || c.images;
      if (Array.isArray(img)) img = img[0];
      if (img && typeof img === 'object') img = img.url || img.original || img.src;
      return {
        nombre: String(c.name || c.title || c.productname || c.unitname || ''),
        descripcion: String(c.description || c.webpagedescription || '').replace(/<[^>]*>/g, ' ').slice(0, 600),
        imagen: String(img || '').split(/[ ,]+/)[0],
        categoria: String(c.categoryname || c.category || c.familyname || c.family || c.departmentname || '')
      };
    }).filter(p => p.nombre);
    if (!productos.length) return responder({ error: 'La respuesta de AW no tiene el formato esperado.', campos: Object.keys(filas[0] || {}) }, 502);
    return responder({ productos });
  } catch {
    return responder({ error: 'No se han podido leer los productos de AW.' }, 502);
  }
}

function leerCSV(t) {
  const filas = [[]]; let campo = '', comillas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comillas) { if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else comillas = false; } else campo += c; }
    else if (c === '"') comillas = true;
    else if (c === ',') { filas.at(-1).push(campo); campo = ''; }
    else if (c === '\n') { filas.at(-1).push(campo.replace(/\r$/, '')); campo = ''; filas.push([]); }
    else campo += c;
  }
  filas.at(-1).push(campo);
  const [cab, ...resto] = filas;
  return resto.map(f => Object.fromEntries(cab.map((k, i) => [k, f[i] || ''])));
}
