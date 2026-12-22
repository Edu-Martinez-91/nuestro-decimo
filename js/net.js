/* Acceso a datos. Con Supabase configurado usa el backend real; si no (desarrollo
   en local), un simulador en el navegador con las mismas reglas que el servidor. */
const sbConfigured = () => SUPA_URL !== 'TU_SUPABASE_URL' + '_AQUI' && SUPA_KEY !== 'TU_SUPABASE_ANON_KEY' + '_AQUI';

const RealNet = (() => {
  let sb = null;
  const BUCKET = 'nd-decimos';
  return {
    mock: false,
    async init() {
      sb = window.supabase.createClient(SUPA_URL, SUPA_KEY, {
        auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true, autoRefreshToken: true },
      });
    },
    async session() { const { data } = await sb.auth.getSession(); return data.session; },
    onAuth(cb) { sb.auth.onAuthStateChange((_e, s) => cb(s)); },
    async signIn() {
      // La invitación viaja en el hash, que el login de Google no conserva: se guarda antes.
      if (location.hash) sessionStorage.setItem('nd_hash', location.hash);
      await sb.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } },
      });
    },
    async signOut() { await sb.auth.signOut(); },
    async call(fn, args = {}) {
      const { data, error } = await sb.rpc(fn, args);
      if (error) throw new Error(error.message);
      return data;
    },
    async subirFoto(decimoId, blob) {
      const path = `${decimoId}/${Date.now()}.jpg`;
      const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: false });
      if (error) throw new Error(error.message);
      return path;
    },
    async urlFoto(path) {
      const { data } = await sb.storage.from(BUCKET).createSignedUrl(path, 3600);
      return data && data.signedUrl;
    },
    async borrarFoto(path) { await sb.storage.from(BUCKET).remove([path]); },
    // Avisa (push y correo) a quien se acaba de incluir en un décimo.
    async avisarInvitados(decimoId) {
      const { data, error } = await sb.functions.invoke('nd-resultados', { body: { accion: 'invitar', decimo_id: decimoId } });
      if (error) throw new Error(error.message);
      return data;
    },
    async pushPrueba() {
      const { data, error } = await sb.functions.invoke('nd-resultados', { body: { accion: 'prueba' } });
      if (error) throw new Error(error.message);
      return data;
    },
  };
})();

/* Simulador local: ?as=<nombre> elige el usuario; ?premios=1 simula resultados. */
const MockNet = (() => {
  const KEY = 'nd_mock_db';
  const params = new URLSearchParams(location.search);
  const uid = () => sessionStorage.getItem('nd_mock_as') || params.get('as');
  const now = () => new Date().toISOString();
  const id = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
  const hoy = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
  const ventaEst = a => { const d = new Date(Date.UTC(a, 5, 28)); d.setUTCDate(28 + (8 - (d.getUTCDay() || 7)) % 7); return d.toISOString().slice(0, 10); };
  const venta = (a, db) => (db && db.sorteos[a] && db.sorteos[a].fecha_venta) || ventaEst(a);
  const temporada = () => { const h = hoy(), y = +h.slice(0, 4); return h >= venta(y, load()) ? y : y - 1; };
  const caducidad = a => { const d = new Date(Date.UTC(a + 1, 2, 22)); if (d.getUTCDay() === 0) d.setUTCDate(23); return d.toISOString().slice(0, 10); };
  const abierto = (a, db) => { const s = db.sorteos[a]; return hoy() >= venta(a, db) && hoy() <= (s ? s.fecha_caducidad : caducidad(a)); };
  const fresh = () => ({ sorteos: {}, premios: {}, perfiles: {}, decimos: [], parts: [], push: [], coments: [], cid: 1 });
  const load = () => { try { return { ...fresh(), ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; } catch (e) { return fresh(); } };
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));
  const need = () => { const u = uid(); if (!u) throw new Error('sin_sesion'); return u; };
  const asegurar = (d, a) => { if (!d.sorteos[a]) d.sorteos[a] = { anio: a, fecha_sorteo: `${a}-12-22`, fecha_caducidad: caducidad(a), fecha_venta: ventaEst(a), venta_confirmada: false, precio_decimo_cent: 2000, estado: 0, resumen: null, actualizado_at: null }; };
  const miembro = (d, dec, u) => dec.creado_por === u || d.parts.some(p => p.decimo_id === dec.id && p.user_id === u && p.estado === 'aceptado');
  // La persona detrás de un participante: su cuenta, el amigo invitado o la cuenta con ese correo.
  const persona = (d, p) => p.user_id || p.invitado_id || (p.email && Object.keys(d.perfiles).find(k => (d.perfiles[k].email || '') === p.email)) || null;
  const sonAmigos = (d, a, b) => !!a && !!b && a !== b && miembros(d).some(z => z.user_id === a && miembros(d).some(w => w.decimo_id === z.decimo_id && w.user_id === b));
  const json = (d, dec, u) => ({
    ...dec, mio: dec.creado_por === u,
    creador: (d.perfiles[dec.creado_por] || {}).nombre,
    premio_billete: (d.premios[dec.anio] || {})[dec.numero] || null,
    participantes: d.parts.filter(p => p.decimo_id === dec.id).sort((a, b) => a.orden - b.orden).map(p => ({
      id: p.id, nombre: p.nombre, email: dec.creado_por === u || p.user_id === u ? p.email : null,
      importe_cent: p.importe_cent, reparto_num: p.reparto_num ?? p.importe_cent, es_custodio: p.es_custodio, estado: p.estado, aceptado_at: p.aceptado_at, compromiso_at: p.compromiso_at,
      es_yo: !!u && p.user_id === u, con_cuenta: !!p.user_id, amigo: !!p.invitado_id, avatar: null, token: dec.creado_por === u ? p.token : null,
      clave: dec.creado_por === u ? (persona(d, p) || (p.email ? 'e:' + p.email.trim().toLowerCase() : null)) : null,
    })),
    comentarios: !u ? [] : d.coments.filter(c => c.decimo_id === dec.id).map(c => ({ id: c.id, texto: c.texto, creado_at: c.creado_at, es_mio: c.user_id === u, autor: (d.perfiles[c.user_id] || {}).nombre || 'Alguien', avatar: null })),
  });
  // Miembros de cada décimo: quien lo apunta y quien confirma su parte.
  const miembros = d => { const m = []; d.decimos.forEach(x => m.push({ decimo_id: x.id, anio: x.anio, user_id: x.creado_por })); d.parts.forEach(p => { if (p.user_id) { const x = d.decimos.find(y => y.id === p.decimo_id); if (x && !m.some(z => z.decimo_id === x.id && z.user_id === p.user_id)) m.push({ decimo_id: x.id, anio: x.anio, user_id: p.user_id }); } }); return m; };
  const compro = (d, u, x) => { if (!x.comprado_por) return false; const c = x.comprado_por.trim().toLowerCase(); return ((d.perfiles[u] || {}).nombre || '').trim().toLowerCase() === c || d.parts.some(p => p.decimo_id === x.id && p.user_id === u && p.nombre.trim().toLowerCase() === c); };
  const moda = arr => { const c = {}; arr.forEach(v => c[v] = (c[v] || 0) + 1); const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return k === undefined ? null : +k; };
  const cifras = (d, u, anio) => {
    const j = d.parts.filter(p => p.user_id === u && p.estado === 'aceptado' && (p.reparto_num ?? p.importe_cent) > 0).map(p => ({ p, x: d.decimos.find(y => y.id === p.decimo_id) })).filter(o => o.x);
    return { decimos_anio: j.filter(o => o.x.anio === anio).length, decimos_total: j.length, anios: new Set(j.map(o => o.x.anio)).size, premiados: j.filter(o => (d.premios[o.x.anio] || {})[o.x.numero]).length, custodio: j.filter(o => o.p.es_custodio).length, terminacion: moda(j.map(o => o.x.numero % 10)), desde: j.length ? Math.min(...j.map(o => o.x.anio)) : null, rentabilidad: (() => {
      let g = 0, n = 0;
      j.filter(o => (d.sorteos[o.x.anio] || {}).estado >= 2).forEach(({ p, x }) => {
        const den = x.reparto_den || x.jugado_cent, num = p.reparto_num ?? p.importe_cent, f = x.jugado_cent * num / den / ((d.sorteos[x.anio] || {}).precio_decimo_cent || 2000);
        g += x.jugado_cent * num / den / 100;
        const b = (d.premios[x.anio] || {})[x.numero]; if (b) { const br = b / 10 * f; n += br - Math.max(0, br - 40000 * f) * 0.2; }
      });
      return g > 0 ? Math.round(100 * n / g) : null;
    })() };
  };
  const API = {
    nd_estado() {
      const u = need(), d = load();
      const email = `${u.toLowerCase()}@ejemplo.com`;
      if (!d.perfiles[u]) d.perfiles[u] = { nombre: u[0].toUpperCase() + u.slice(1), email, avatar: null };
      const a = Number(hoy().slice(0, 4));
      asegurar(d, a); if (abierto(a - 1, d)) asegurar(d, a - 1);
      save(d);
      const mios = d.decimos.filter(x => miembro(d, x, u));
      return {
        me: { id: u, ...d.perfiles[u] }, hoy: hoy(), ahora: now(),
        sorteos: Object.values(d.sorteos).filter(s => abierto(s.anio, d) || (s.anio === a && hoy() < venta(s.anio, d)) || mios.some(x => x.anio === s.anio)).map(s => ({ ...s, fecha_venta: venta(s.anio, d), venta_confirmada: !!s.venta_confirmada, abierto: abierto(s.anio, d), proxima: hoy() < venta(s.anio, d) })).sort((x, y) => y.anio - x.anio),
        decimos: mios.map(x => json(d, x, u)),
        amigos: [...new Set(miembros(d).filter(z => z.user_id === u).map(z => z.decimo_id))].flatMap(id => miembros(d).filter(z => z.decimo_id === id && z.user_id !== u).map(z => z.user_id)).filter((v, i, a) => a.indexOf(v) === i).map(id => ({ id, nombre: (d.perfiles[id] || {}).nombre || 'Sin nombre', avatar: null })),
        invitaciones: d.parts.filter(p => p.estado === 'pendiente' && (p.user_id === u || (!p.user_id && (p.invitado_id === u || (p.email || '') === email)))).filter(p => { const x = d.decimos.find(y => y.id === p.decimo_id); return x && x.creado_por !== u && !miembro(d, x, u); }).map(p => ({ token: p.token, reconfirmar: p.user_id === u, decimo: json(d, d.decimos.find(y => y.id === p.decimo_id), null) })),
        contactos: [...new Map(d.parts.filter(p => p.user_id !== u && mios.some(x => x.id === p.decimo_id)).map(p => [p.nombre.toLowerCase(), { nombre: p.nombre, email: p.email, amigo_id: sonAmigos(d, u, persona(d, p)) ? persona(d, p) : null }])).values()],
      };
    },
    nd_perfil_nombre({ p_nombre }) { const u = need(), d = load(); d.perfiles[u].nombre = p_nombre.trim().slice(0, 60); save(d); },
    nd_decimo_guardar({ p }) {
      const u = need(), d = load();
      let dec = p.id ? d.decimos.find(x => x.id === p.id) : null;
      if (p.id && !dec) throw new Error('no_existe');
      if (dec && dec.creado_por !== u) throw new Error('solo_creador');
      if (!dec) { asegurar(d, p.anio); if (!abierto(p.anio, d)) throw new Error('anio_cerrado'); }
      const parts = p.participantes || [];
      if (!parts.length) throw new Error('sin_participantes');
      const jugado = p.jugado_cent || 2000, den = p.reparto_den || jugado;
      const numDe = x => x.reparto_num ?? Math.floor((x.importe_cent || 0) * den / jugado);
      if (parts.reduce((s, x) => s + numDe(x), 0) > den) throw new Error('reparto_excede');
      const viejoDen = dec ? (dec.reparto_den || dec.jugado_cent) : den;
      const campos = { numero: +p.numero, serie: p.serie || null, fraccion: p.fraccion || null, formato: p.formato, jugado_cent: jugado, reparto_den: den, administracion: p.administracion || null, codigo: p.codigo || null, comprado_por: p.comprado_por || null, actualizado_at: now() };
      if ('foto_path' in p) campos.foto_path = p.foto_path || null;
      if (!dec) { dec = { id: id(), anio: p.anio, creado_por: u, creado_at: now(), cobrado_at: null, foto_path: null }; d.decimos.push(dec); }
      Object.assign(dec, campos);
      const keep = [];
      parts.forEach((x, i) => {
        let prev = x.id && d.parts.find(q => q.id === x.id && q.decimo_id === dec.id);
        const am = x.amigo_id && !x.es_yo && sonAmigos(d, u, x.amigo_id) ? x.amigo_id : null;
        if (!prev) {
          prev = { id: id(), invitado_id: am, decimo_id: dec.id, nombre: x.nombre.trim(), email: (x.email || '').trim().toLowerCase() || null, user_id: x.es_yo ? u : null, reparto_num: numDe(x), importe_cent: Math.floor(jugado * numDe(x) / den + 1e-6), es_custodio: !!x.es_custodio, estado: x.es_yo ? 'aceptado' : 'pendiente', token: id().replace(/-/g, ''), aceptado_at: x.es_yo ? now() : null, compromiso_at: x.es_yo && x.es_custodio ? now() : null, orden: i };
          d.parts.push(prev);
        } else {
          const cambia = prev.reparto_num * den !== numDe(x) * viejoDen || prev.es_custodio !== !!x.es_custodio;
          prev.nombre = x.nombre.trim(); if (!prev.user_id) { prev.email = (x.email || '').trim().toLowerCase() || null; prev.invitado_id = am || prev.invitado_id; }
          if (prev.user_id === u) { prev.estado = 'aceptado'; if (x.es_custodio && !prev.compromiso_at) prev.compromiso_at = now(); }
          else if (cambia && prev.estado === 'aceptado') { prev.estado = 'pendiente'; prev.aceptado_at = null; prev.compromiso_at = null; }
          if (!x.es_custodio) prev.compromiso_at = null;
          prev.reparto_num = numDe(x); prev.importe_cent = Math.floor(jugado * numDe(x) / den + 1e-6); prev.es_custodio = !!x.es_custodio; prev.orden = i;
        }
        keep.push(prev.id);
      });
      d.parts = d.parts.filter(q => q.decimo_id !== dec.id || keep.includes(q.id));
      const ps = d.parts.filter(q => q.decimo_id === dec.id).map(q => persona(d, q)).filter(Boolean);
      if (new Set(ps).size < ps.length) throw new Error('persona_repetida');
      save(d); return json(d, dec, u);
    },
    nd_decimo_borrar({ p_id }) { const u = need(), d = load(); const x = d.decimos.find(y => y.id === p_id); if (!x || x.creado_por !== u) throw new Error('solo_creador'); d.decimos = d.decimos.filter(y => y.id !== p_id); d.parts = d.parts.filter(q => q.decimo_id !== p_id); save(d); },
    nd_decimo_cobrado({ p_id, p_cobrado }) { const u = need(), d = load(); const x = d.decimos.find(y => y.id === p_id); if (!x || !miembro(d, x, u)) throw new Error('sin_acceso'); x.cobrado_at = p_cobrado ? hoy() : null; save(d); },
    nd_invitacion_ver({ p_token }) {
      const u = need(), d = load(); const p = d.parts.find(q => q.token === p_token); if (!p) throw new Error('invitacion_no_existe');
      const x = d.decimos.find(y => y.id === p.decimo_id);
      return { token: p_token, participante_id: p.id, estado: p.estado, reconfirmar: p.user_id === u && p.estado === 'pendiente', es_mia: p.user_id === u && p.estado === 'aceptado', ocupada: !!p.user_id && p.user_id !== u, ya_miembro: miembro(d, x, u) && p.user_id !== u, decimo: json(d, x, null) };
    },
    nd_invitacion_responder({ p_token, p_acepto }) {
      const u = need(), d = load(); const p = d.parts.find(q => q.token === p_token); if (!p) throw new Error('invitacion_no_existe');
      if (p.user_id && p.user_id !== u) throw new Error('invitacion_ocupada');
      if (p_acepto) { if (d.parts.some(q => q.decimo_id === p.decimo_id && q.user_id === u && q.id !== p.id)) throw new Error('ya_participas'); Object.assign(p, { user_id: u, estado: 'aceptado', aceptado_at: now(), compromiso_at: p.es_custodio ? now() : null, email: p.email || ((d.perfiles[u] || {}).email || null) }); }
      else Object.assign(p, { user_id: null, estado: 'rechazado', aceptado_at: null, compromiso_at: null });
      save(d);
    },
    nd_decimo_salir({ p_id }) { const u = need(), d = load(); d.parts.filter(q => q.decimo_id === p_id && q.user_id === u).forEach(q => Object.assign(q, { user_id: null, estado: 'rechazado', aceptado_at: null, compromiso_at: null })); save(d); },
    nd_push_guardar() {}, nd_push_borrar() {},
    nd_comentar({ p_decimo, p_texto }) { const u = need(), d = load(); const x = d.decimos.find(y => y.id === p_decimo); if (!x || !miembro(d, x, u)) throw new Error('sin_acceso'); if (!p_texto.trim()) throw new Error('comentario_vacio'); d.coments.push({ id: d.cid++, decimo_id: p_decimo, user_id: u, texto: p_texto.trim().slice(0, 1000), creado_at: now() }); save(d); return json(d, x, u); },
    nd_comentario_borrar({ p_id }) { const u = need(), d = load(); const n = d.coments.length; d.coments = d.coments.filter(c => !(c.id === p_id && c.user_id === u)); if (n === d.coments.length) throw new Error('sin_acceso'); save(d); },
    nd_amigos() {
      const u = need(), d = load(), m = miembros(d), mios = m.filter(z => z.user_id === u).map(z => z.decimo_id), r = {};
      m.filter(z => z.user_id !== u && mios.includes(z.decimo_id)).forEach(z => { const a = r[z.user_id] || (r[z.user_id] = { id: z.user_id, nombre: (d.perfiles[z.user_id] || {}).nombre || 'Sin nombre', avatar: null, juntos: 0, ultimo: 0, primero: 9999 }); a.juntos++; a.ultimo = Math.max(a.ultimo, z.anio); a.primero = Math.min(a.primero, z.anio); const x = d.decimos.find(y => y.id === z.decimo_id); a.compre_yo = (a.compre_yo || 0) + (compro(d, u, x) ? 1 : 0); a.compro_amiga = (a.compro_amiga || 0) + (compro(d, z.user_id, x) ? 1 : 0); if (z.anio === temporada()) { a.juntos_act = (a.juntos_act || 0) + 1; a.compre_yo_act = (a.compre_yo_act || 0) + (compro(d, u, x) ? 1 : 0); a.compro_amiga_act = (a.compro_amiga_act || 0) + (compro(d, z.user_id, x) ? 1 : 0); } });
      return Object.values(r).sort((a, b) => b.ultimo - a.ultimo || b.juntos - a.juntos);
    },
    nd_amigo({ p_amigo, p_anio }) {
      const u = need(), d = load(), m = miembros(d);
      const comun = [...new Set(m.filter(z => z.user_id === u).map(z => z.decimo_id))].filter(id => m.some(z => z.decimo_id === id && z.user_id === p_amigo));
      if (!comun.length || p_amigo === u) throw new Error('no_amigos');
      const cd = comun.map(id => d.decimos.find(x => x.id === id)).map(x => ({ ...x, importe_billete: (d.premios[x.anio] || {})[x.numero] || null }));
      const guarda = w => cd.filter(x => d.parts.some(p => p.decimo_id === x.id && p.es_custodio && p.user_id === w)).length;
      const rep = (() => { const c = {}; cd.forEach(x => c[x.numero] = (c[x.numero] || 0) + 1); const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return k && c[k] > 1 ? { numero: +k, veces: c[k] } : null; })();
      return {
        amigo: { id: p_amigo, nombre: (d.perfiles[p_amigo] || {}).nombre || 'Sin nombre', avatar: null }, anio: p_anio,
        yo: cifras(d, u, p_anio), amiga: cifras(d, p_amigo, p_anio),
        juntos: { total: cd.length, compre_yo: cd.filter(x => compro(d, u, x)).length, compro_amiga: cd.filter(x => compro(d, p_amigo, x)).length, total_act: cd.filter(x => x.anio === temporada()).length, compre_yo_act: cd.filter(x => x.anio === temporada() && compro(d, u, x)).length, compro_amiga_act: cd.filter(x => x.anio === temporada() && compro(d, p_amigo, x)).length, anio: cd.filter(x => x.anio === p_anio).length, anios: new Set(cd.map(x => x.anio)).size, desde: Math.min(...cd.map(x => x.anio)), premiados: cd.filter(x => x.importe_billete).length, premio: cd.filter(x => x.importe_billete).reduce((t, x) => t + x.importe_billete / 10 * x.jugado_cent / 2000, 0), terminacion: moda(cd.map(x => x.numero % 10)), repetido: rep, guarda_yo: guarda(u), guarda_amiga: guarda(p_amigo), ultimos: cd.sort((a, b) => b.anio - a.anio).slice(0, 12).map(x => ({ id: x.id, anio: x.anio, numero: x.numero, premio_billete: x.importe_billete })) },
      };
    },
  };
  return {
    mock: true,
    async init() {
      if (params.get('as')) sessionStorage.setItem('nd_mock_as', params.get('as'));
    },
    async session() { return uid() ? { user: { id: uid() } } : null; },
    onAuth() {},
    async signIn() { sessionStorage.setItem('nd_mock_as', 'eduardo'); location.reload(); },
    async signOut() { sessionStorage.removeItem('nd_mock_as'); },
    async call(fn, args = {}) { if (!API[fn]) throw new Error('fn ' + fn); return JSON.parse(JSON.stringify(API[fn](args) ?? null)); },
    async subirFoto(_id, blob) { return await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); }); },
    async urlFoto(path) { return path; },
    async borrarFoto() {},
    async pushPrueba() { return { enviados: 0 }; },
    async avisarInvitados() { return { enviados: 0 }; },
    // Solo para pruebas: carga resultados en el simulador.
    _premios(anio, estado, resumen, lista) { const d = load(); asegurar(d, anio); Object.assign(d.sorteos[anio], { estado, resumen, actualizado_at: now() }); d.premios[anio] = lista; save(d); },
    _db: load, _save: save,
  };
})();

const Net = sbConfigured() ? RealNet : MockNet;
