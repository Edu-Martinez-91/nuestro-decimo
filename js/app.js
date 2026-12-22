/* Nuestro décimo — interfaz. */
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(5, '0');
const vibra = () => navigator.vibrate && navigator.vibrate(8);
// Los importes se truncan a céntimos, nunca se redondean hacia arriba (un tercio de 20 € es 6,66 €).
const trunc2 = e => Math.floor(Math.abs(e) * 100 + 1e-6) / 100 * Math.sign(e || 1);
const fmtEur = (e, dec) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: dec ?? (Math.round(trunc2(e) * 100) % 100 ? 2 : 0), maximumFractionDigits: 2, roundingMode: 'trunc' }).format(trunc2(e)).replace(/\s€/g, '\u00a0€');
const cent = c => fmtEur(c / 100);
const fecha = (d, año = true) => new Date(d + (d.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', ...(año ? { year: 'numeric' } : {}) }).replace('.', '');
const fechaHora = d => new Date(d).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const manana = d => new Date(Date.parse(d + 'T12:00:00Z') + 86400000).toISOString().slice(0, 10);
const dias = (de, a) => Math.round((Date.parse(a + 'T12:00:00Z') - Date.parse(de + 'T12:00:00Z')) / 86400000);
const inicial = n => (String(n || '?').trim()[0] || '?').toUpperCase();
// Nombre de pila, respetando los compuestos habituales («María José», «Juan Carlos»).
const SEGUNDOS = new Set('luisa jose josé carmen dolores teresa isabel pilar angeles ángeles jesus jesús antonio carlos manuel luis miguel maria maría elena victoria rosa cristina mar paz eugenia francisco javier ignacio angel ángel ramon ramón alberto andres andrés'.split(' '));
const pila = n => { const t = String(n || '').trim().split(/\s+/); return t.length >= 3 && SEGUNDOS.has(t[1].toLowerCase()) ? t[0] + ' ' + t[1] : t[0]; };
const nombres = arr => arr.length <= 1 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' y ' + arr[arr.length - 1];
const FORMATOS = { fisico: 'Décimo físico', electronico: 'Décimo online', participacion: 'Participación' };
const ERRORES = {
  anio_cerrado: 'Ya no se pueden apuntar décimos de ese sorteo: el plazo de cobro ha terminado.',
  reparto_excede: 'Entre todos jugáis más de lo que vale el décimo.',
  sin_participantes: 'Añade al menos a una persona que juegue.',
  numero_invalido: 'El número tiene que tener 5 cifras.',
  invitacion_no_existe: 'Esta invitación ya no existe. Puede que el décimo se haya borrado.',
  invitacion_ocupada: 'Otra cuenta ya ha confirmado esta participación.',
  ya_participas: 'Ya participas en este décimo con tu cuenta.',
  persona_repetida: 'Esa persona ya está en este décimo (quizá con otro nombre).',
  solo_creador: 'Solo quien apuntó el décimo puede cambiarlo.',
  electronico_sin_custodio: 'Un décimo online no tiene custodio.',
  sin_sesion: 'Tu sesión ha caducado. Vuelve a entrar.',
};
const errTxt = e => { const m = String(e && e.message || e); const k = Object.keys(ERRORES).find(k => m.includes(k)); return k ? ERRORES[k] : 'No se ha podido completar. Inténtalo de nuevo.'; };

const I = {
  mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  reloj: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  campana: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
  arroba: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="3.6"/><path d="M15.6 8.5v5.2c0 1.6 1 2.6 2.4 2.6 1.6 0 2.5-1.6 2.5-4.3A8.5 8.5 0 1 0 16 19.6"/></svg>',
  compartir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5 5.3 16A8 8 0 1 1 8 18.7Z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.5 7 7.5 6 7.5-6"/></svg>',
  copiar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/></svg>',
  foto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5Z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  enviar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  boleto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V14a2 2 0 0 0 0-4Z"/><path d="M14 6v12" stroke-dasharray="2 2.5"/></svg>',
  gente: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 6M17 13.8a5.5 5.5 0 0 1 3.5 5.2"/></svg>',
  trofeo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4.5h8v5a4 4 0 0 1-8 0Z"/><path d="M8 6.5H5a3 3 0 0 0 3 4M16 6.5h3a3 3 0 0 1-3 4M12 13.5V17M8.5 20h7"/></svg>',
};

function logo(anim = false, size = 30) {
  const st = 'fill="none" stroke="url(#ndoro)" stroke-linecap="round" stroke-linejoin="round"';
  return `<svg viewBox="0 0 512 512" width="${size}" height="${size}" class="${anim ? 'anim' : ''}" aria-hidden="true">
  <defs><linearGradient id="ndoro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD75E"/><stop offset="1" stop-color="#F2A900"/></linearGradient></defs>
  <g class="varillas" opacity=".55"><ellipse cx="256" cy="232" rx="44" ry="148" ${st} stroke-width="9"/><ellipse cx="256" cy="232" rx="101" ry="148" ${st} stroke-width="9"/></g>
  ${anim ? `<g class="bolas" fill="url(#ndoro)"><circle cx="194" cy="324" r="17"/><circle cx="232" cy="340" r="17"/><circle cx="272" cy="336" r="17"/><circle cx="310" cy="322" r="17"/><circle cx="216" cy="302" r="15"/><circle cx="258" cy="306" r="15"/><circle cx="294" cy="294" r="15"/></g>` : ''}
  <path class="anillo" d="M399.6,267.8 A148,148 0 1 0 320.9,365.0" ${st} stroke-width="26"/>
  <g class="letra"><circle cx="244" cy="232" r="60" ${st} stroke-width="26"/><path d="M304,176 L304,254 C304,302 381.6,311.8 399.6,267.8" ${st} stroke-width="26"/></g>
  <g class="soporte"><path d="M108,232 H84 M404,232 H428 M84,232 L58,450 M428,232 L454,450 M36,450 H476" ${st} stroke-width="20"/><circle cx="84" cy="232" r="15" fill="url(#ndoro)"/><circle cx="428" cy="232" r="15" fill="url(#ndoro)"/><path d="M428,232 L450,186 L474,186" ${st} stroke-width="15"/><circle cx="478" cy="186" r="12" fill="url(#ndoro)"/></g>
</svg>`;
}

/* ───────────── Estado ───────────── */
const S = { data: null, anio: undefined, cargado: false, timer: null, vista: 'decimos', amigos: null };
const yo = () => S.data && S.data.me;
const sorteo = a => S.data.sorteos.find(s => s.anio === a);
const decimosDe = a => S.data.decimos.filter(d => d.anio === a);
const miParte = d => d.participantes.find(p => p.es_yo);
// Reparto exacto: cada uno tiene reparto_num / reparto_den de lo jugado (1/3 es un tercio exacto).
const precioDe = d => (sorteo(d.anio) || { precio_decimo_cent: 2000 }).precio_decimo_cent;
const denDe = d => d.reparto_den || d.jugado_cent;
const numDe = x => x.reparto_num ?? x.importe_cent ?? 0;
const jug = (d, x) => d.jugado_cent * numDe(x) / denDe(d);              // céntimos exactos (sin redondear)
const fr = (d, x) => jug(d, x) / precioDe(d);                            // fracción del décimo
const fraccionTxt = (n, m) => { const g = (a, b) => b ? g(b, a % b) : a; const k = g(n, m) || 1; return `${n / k}/${m / k}`; };
const parteTxt = (d, x) => {
  const den = denDe(d);
  if (den !== d.jugado_cent && den <= 24 && numDe(x) > 0 && numDe(x) < den) return fraccionTxt(numDe(x), den) + (d.jugado_cent === precioDe(d) ? ' del décimo' : ' de la participación');
  return pctTxt(fr(d, x)) + ' del décimo';
};
const pctTxt = f => (Math.round(f * 1000) / 10).toLocaleString('es-ES') + ' %';

function premioDe(d) {
  if (!d.premio_billete) return null;
  const s = sorteo(d.anio) || { precio_decimo_cent: 2000 };
  const precio = s.precio_decimo_cent;
  const total = Premios.parte(d.premio_billete, d.jugado_cent / precio);
  const p = miParte(d);
  const mio = p && numDe(p) > 0 ? Premios.parte(d.premio_billete, fr(d, p)) : null;
  return { total, mio, titulo: Premios.titulo(d.numero, d.premio_billete, s.resumen), alDecimo: d.premio_billete / 10 };
}

/* ───────────── Arranque ───────────── */
async function boot() {
  aplicarTema();
  try { await Net.init(); } catch (e) { return pintar(`<div class="cargando"><p class="muted">No se ha podido conectar.</p></div>`); }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.tipo === 'abrir') { location.hash = e.data.hash || ''; cargar(); } });
  const ses = await Net.session();
  Net.onAuth(s => { if (s && !S.cargado) cargar(); });
  if (!ses) return entrada();
  cargar();
}

function pintar(html) { $('#app').innerHTML = html; }

function entrada() {
  const invitado = /#i=/.test(location.hash) || /#i=/.test(sessionStorage.getItem('nd_hash') || '');
  pintar(`<div class="entrada">
    <div class="logo">${logo(true, 180)}</div>
    <h1>Nuestro décimo</h1>
    <p>${invitado ? 'Te han incluido en un décimo de la Lotería de Navidad. Entra para confirmar tu parte.' : 'Apunta los décimos que compartes, quién juega cuánto, y entérate al momento si toca.'}</p>
    <button class="btn" id="g"><span class="g"><svg viewBox="0 0 48 48" width="14" height="14"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3A12 12 0 1 1 24 12a11.9 11.9 0 0 1 8.4 3.3l5.7-5.7A20 20 0 1 0 44 24c0-1.2-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8A12 12 0 0 1 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7A20 20 0 0 0 6.3 14.7z"/><path fill="#4CAF50" d="M24 44a20 20 0 0 0 13.5-5.2l-6.2-5.3A12 12 0 0 1 12.7 28l-6.5 5A20 20 0 0 0 24 44z"/><path fill="#1976D2" d="M43.6 20.5H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C41 35.6 44 30.3 44 24c0-1.2-.1-2.3-.4-3.5z"/></svg></span>Continuar con Google</button>
    <div class="legal">Tus décimos solo los ven las personas con las que los compartes.</div>
  </div>`);
  $('#g').onclick = () => { vibra(); Net.signIn(); };
}

async function cargar() {
  try {
    S.data = await Net.call('nd_estado');
    if (S.vista === 'amigos') S.amigos = null;
  } catch (e) {
    if (/sin_sesion|JWT/i.test(e.message)) { await Net.signOut(); return entrada(); }
    return pintar(`<div class="cargando"><div style="text-align:center"><p class="muted">${esc(errTxt(e))}</p><button class="btn sec" onclick="cargar()">Reintentar</button></div></div>`);
  }
  const primera = !S.cargado;
  S.cargado = true;
  // Por defecto, la temporada abierta (desde que salen a la venta hasta el último día de
  // cobro). Entre temporadas, S.anio = null: pantalla «Nos vemos en Navidad».
  if (S.anio === undefined || (S.anio !== null && !sorteo(S.anio))) S.anio = (S.data.sorteos.find(s => s.abierto) || {}).anio ?? null;
  render();
  celebrar();
  programarRefresco();
  if (primera) {
    const h = sessionStorage.getItem('nd_hash') || location.hash;
    sessionStorage.removeItem('nd_hash');
    rutas(h);
  }
}
window.addEventListener('hashchange', () => S.cargado && rutas(location.hash));
function rutas(h) {
  const m = /#(i|d)=([\w-]+)/.exec(h || '');
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (m[1] === 'i') invitacion(m[2]);
  else { const d = S.data.decimos.find(x => x.id === m[2]); if (d) detalle(d.id); }
}

// Durante el sorteo, la lista se actualiza sola cada minuto mientras la app está abierta.
function programarRefresco() {
  clearInterval(S.timer);
  const s = sorteo(S.anio);
  if (!s) return;
  const vivo = s.estado >= 1 && s.estado < 3 || S.data.hoy === s.fecha_sorteo;
  if (vivo) S.timer = setInterval(() => { if (!document.hidden && !$('.hoja.on')) cargar(); }, 60000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.cargado && !$('.hoja.on')) { nuevaVersion(); cargar(); } });

// Si se ha publicado otra versión, recarga (nunca con una hoja abierta, para no perder lo que se escribe).
async function nuevaVersion() {
  if (typeof VERSION !== 'string' || VERSION === 'dev' || !VERSION) return;
  try {
    const v = (await (await fetch('version.txt?t=' + Date.now(), { cache: 'no-store' })).text()).trim();
    if (v && v !== VERSION && !$('.hoja.on')) location.reload();
  } catch (e) {}
}
setInterval(() => { if (!document.hidden) nuevaVersion(); }, 5 * 60000);

/* ───────────── Inicio ───────────── */
const entretemporada = () => !S.data.sorteos.some(s => s.abierto);
// Temporadas que se pueden elegir: la abierta, las que tienen décimos y, entre temporadas, la próxima.
const visibles = () => S.data.sorteos.filter(s => s.abierto || decimosDe(s.anio).length || (s.proxima && entretemporada()));

function pausa() {
  const prox = S.data.sorteos.find(s => s.proxima);
  const pasadas = S.data.sorteos.filter(s => !s.abierto && !s.proxima && decimosDe(s.anio).length);
  const faltan = prox ? dias(S.data.hoy, prox.fecha_venta) : null;
  let h = cabecera() + `<div class="pausa">
    <div class="pausa-logo">${logo(false, 120)}</div>
    <h1>¡Nos vemos en Navidad!</h1>
    <p class="muted">${pasadas.length ? `La temporada ${pasadas[0].anio} ha terminado: ya pasó el plazo para cobrar los premios.` : 'Ahora mismo no hay ninguna temporada abierta.'}${prox ? ` Los décimos de ${prox.anio} salen a la venta ${prox.venta_confirmada ? 'el' : 'hacia el'} ${fecha(prox.fecha_venta)}${prox.venta_confirmada ? '' : ' (fecha estimada)'}.` : ''}</p>
    ${prox ? `<div class="cuenta"><b class="num">${faltan}</b><span>${faltan === 1 ? 'día' : 'días'} para la venta</span></div>` : ''}
  </div><div class="lista">`;
  if (prox) h += `<button class="card temporada-card" data-a="${prox.anio}"><span class="grow"><span class="t">Navidad ${prox.anio}</span><span class="s">Podrás apuntar tus décimos en cuanto salgan a la venta</span></span><span class="der">${I.chev.replace('<svg', '<svg style="transform:rotate(-90deg)"')}</span></button>`;
  pasadas.forEach(s => {
    const l = decimosDe(s.anio), prem = l.filter(d => d.premio_billete).length;
    h += `<button class="card temporada-card" data-a="${s.anio}"><span class="grow"><span class="t">Navidad ${s.anio}</span><span class="s">${l.length} ${l.length === 1 ? 'décimo' : 'décimos'}${prem ? ` · ${prem} con premio` : ''} · tus cifras</span></span><span class="der">${I.chev.replace('<svg', '<svg style="transform:rotate(-90deg)"')}</span></button>`;
  });
  h += `</div>` + nav(false);
  pintar(h);
  enlazarNav();
  $$('[data-a]').forEach(b => b.onclick = () => { vibra(); S.anio = +b.dataset.a; window.scrollTo(0, 0); render(); programarRefresco(); });
}

// Tus cifras de la temporada, cuando el sorteo ya se ha celebrado.
function cifrasTemporada(s, lista) {
  if (s.estado < 2) return '';
  const mias = lista.filter(d => miParte(d) && numDe(miParte(d)) > 0);
  if (!mias.length) return '';
  const jugado = mias.reduce((t, d) => t + jug(d, miParte(d)), 0);
  const premios = mias.map(premioDe).filter(p => p && p.mio);
  const neto = premios.reduce((t, p) => t + p.mio.neto, 0);
  const balance = neto - jugado / 100;
  return `<div class="lbl">Tu Navidad ${s.anio}</div><div class="tuparte">
    <div class="card"><div class="k">Décimos</div><div class="v num">${mias.length}</div><div class="small muted">${premios.length ? `${premios.length} con premio` : 'sin premio'}</div></div>
    <div class="card"><div class="k">Jugaste</div><div class="v num">${cent(jugado)}</div><div class="small muted">tu parte</div></div>
    <div class="card"><div class="k">Ganaste</div><div class="v num ${neto ? 'oro' : ''}">${fmtEur(neto)}</div><div class="small muted">netos</div></div>
    <div class="card"><div class="k">Balance</div><div class="v num" style="color:${balance >= 0 ? 'var(--ok)' : 'var(--tx2)'}">${balance >= 0 ? '+' : '−'}${fmtEur(Math.abs(balance))}</div><div class="small muted">${balance >= 0 ? 'a favor' : 'en contra'}</div></div>
  </div>`;
}

function inicio() {
  if (S.anio === null) return pausa();
  const s = sorteo(S.anio);
  const me = yo();
  const lista = decimosDe(S.anio).sort((a, b) => (b.premio_billete || 0) - (a.premio_billete || 0) || a.creado_at.localeCompare(b.creado_at));
  const varios = visibles().length > 1 || entretemporada();
  const juego = lista.reduce((t, d) => t + (miParte(d) ? jug(d, miParte(d)) : 0), 0);
  let h = cabecera();
  if (!s) { pintar(h + `<div class="vacio"><p>No hay sorteos abiertos.</p></div>` + nav(false)); enlazarNav(); return; }
  h += `<button class="temporada" id="temp" ${varios ? '' : 'disabled'}>Navidad ${s.anio}${varios ? `<span class="chev">${I.chev}</span>` : ''}</button>
  <p class="sub">${lista.length ? `${lista.length} ${lista.length === 1 ? 'décimo' : 'décimos'}${juego ? ` · ${s.estado >= 2 ? 'jugaste' : 'juegas'} ${cent(juego)}` : ''}` : 'Sorteo del 22 de diciembre'}</p>`;

  S.data.invitaciones.filter(i => i.decimo.anio === s.anio || true).length && (h += `<button class="banda oro" id="invs"><span class="ico">${I.arroba}</span><span class="grow"><b>${S.data.invitaciones.every(i => i.reconfirmar) ? (S.data.invitaciones.length === 1 ? 'Ha cambiado tu parte de un décimo' : `Ha cambiado tu parte de ${S.data.invitaciones.length} décimos`) : S.data.invitaciones.length === 1 ? 'Te han incluido en un décimo' : `Tienes ${S.data.invitaciones.length} décimos por confirmar`}</b><span class="muted">${S.data.invitaciones.some(i => i.reconfirmar) ? 'Vuelve a confirmarla para que quede constancia' : 'Confírmalo para que quede constancia'}</span></span></button>`);
  h += estadoSorteo(s, lista);
  h += mayores(s);
  h += botin(s, lista);
  h += cifrasTemporada(s, lista);
  if (s.estado >= 2 && personasDe(s.anio).length) h += `<button class="banda" id="cada"><span class="ico">${I.compartir}</span><span class="grow"><b>Cuéntale a cada uno lo suyo</b><span class="muted">Manda a cada persona de tus décimos sus resultados y lo que se lleva</span></span></button>`;
  if (lista.length && s.abierto && pedirAvisos()) h += `<button class="banda" id="avisos"><span class="ico">${I.campana}</span><span><b>Activa los avisos</b><span class="muted">Te avisamos en cuanto salga un premio tuyo</span></span></button>`;

  if (!lista.length) {
    h += `<div class="vacio">${logo(false, 120)}<h2>Tu primer décimo</h2><p>${s.abierto ? 'Apunta el número, quién juega y cuánto. Luego invita al resto para que quede constancia.' : s.proxima ? 'Cuando salgan a la venta, apunta aquí tus décimos y los de tu gente.' : 'De este sorteo ya no se pueden apuntar décimos.'}</p></div>`;
  } else {
    h += `<div class="lista">${lista.map(tarjeta).join('')}</div>`;
  }
  if (s.abierto) h += `<button class="lnk importar-lnk" id="importar">${I.foto.replace('<svg', '<svg width="16" height="16"')} ¿Muchos décimos? Impórtalos desde fotos</button>`;
  if (!s.proxima) h += `<p class="fuente">Plazo para cobrar los premios: hasta el ${fecha(s.fecha_caducidad)}.</p>`;
  h += nav(s.abierto);
  pintar(h);
  enlazarNav();
  $('#temp') && varios && ($('#temp').onclick = temporadas);
  $('#invs') && ($('#invs').onclick = () => invitacion(S.data.invitaciones[0].token));
  $('#avisos') && ($('#avisos').onclick = activarAvisos);
  $('#importar') && ($('#importar').onclick = importar);
  $('#cada') && ($('#cada').onclick = () => { vibra(); resultadosCada(s.anio); });
  $$('.decimo').forEach(b => b.onclick = () => { vibra(); detalle(b.dataset.id); });
}

function estadoSorteo(s, lista) {
  const hoy = S.data.hoy;
  const falta = dias(hoy, s.fecha_sorteo);
  const aqui = `<span class="explica">Aquí irán apareciendo los números premiados según salgan del bombo y, si alguno de tus décimos tiene premio, lo que te llevas. También te avisamos en el móvil si activas los avisos.</span>`;
  if (s.proxima) {
    const v = dias(hoy, s.fecha_venta);
    return `<div class="banda"><span class="ico">${I.reloj}</span><span><b>${v === 1 ? 'Mañana salen a la venta' : `Faltan ${v} días para que salgan a la venta`}</b><span class="muted">${s.venta_confirmada ? 'Desde el' : 'Hacia el'} ${fecha(s.fecha_venta)}${s.venta_confirmada ? '' : ' · fecha estimada: la confirmamos cuando se anuncie'}</span><span class="explica">Hasta entonces no se pueden apuntar décimos de ${s.anio}. El sorteo es el ${fecha(s.fecha_sorteo)}.</span></span></div>`;
  }
  if (falta > 0) return `<div class="banda"><span class="ico">${I.reloj}</span><span><b>${falta === 1 ? 'El sorteo es mañana' : `Faltan ${falta} días para el sorteo`}</b><span class="muted">${fecha(s.fecha_sorteo)} a las 9:00</span>${aqui}</span></div>`;
  if (s.estado <= 1 && falta === 0 && s.estado === 0) return `<div class="banda"><span class="vivo"></span><span><b>Hoy es el sorteo</b><span class="muted">Empieza a las 9:00 · la lista se actualiza sola</span>${aqui}</span></div>`;
  if (s.estado === 1) {
    const hora = s.actualizado_at ? ' · ' + new Date(s.actualizado_at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '';
    const b = s.resumen && typeof s.resumen.bolas === 'number' ? s.resumen.bolas : null;
    if (b === null) return `<div class="banda"><span class="vivo"></span><span><b>En directo</b><span class="muted">Los premios se van comprobando solos${hora}</span></span></div>`;
    // 1.807 bolas de premio en tablas de 200: 10 tablas, la última de 7.
    const t = Math.min(10, Math.floor(b / 200) + 1), enT = b - (t - 1) * 200, deT = t === 10 ? 7 : 200;
    const quedan = 10 - t;
    return `<div class="banda vivo-tablas"><span class="vivo"></span><span class="grow">
      <b>En directo · tabla ${t} de 10</b>
      <span class="muted">${enT} de ${deT} bolas en esta tabla · ${quedan ? `${quedan === 1 ? 'queda 1 tabla' : `quedan ${quedan} tablas`} más` : 'es la última'}</span>
      <span class="tablas">${Array.from({ length: 10 }, (_, i) => `<i style="--p:${i < t - 1 ? 100 : i === t - 1 ? Math.round(enT / deT * 100) : 0}%"></i>`).join('')}</span>
      <span class="muted">${String(b).replace(/\B(?=(\d{3})+$)/g, '.')} de 1.807 premios cantados${hora}</span></span></div>`;
  }
  const quedan = dias(hoy, s.fecha_caducidad);
  if (quedan < 0) return `<div class="banda"><span class="ico">${I.reloj}</span><span><b>Plazo de cobro terminado</b><span class="muted">Acabó el ${fecha(s.fecha_caducidad)}</span></span></div>`;
  if (lista.length && !lista.some(d => d.premio_billete)) return `<div class="banda"><span class="ico">${I.ok}</span><span><b>Sin premio esta vez</b><span class="muted">${s.estado >= 3 ? 'Comprobado con la lista oficial' : 'Lista provisional del sorteo'}</span></span></div>`;
  return '';
}

function mayores(s) {
  const r = s.resumen;
  if (!r || s.estado < 1) return '';
  const items = [['El Gordo', r.n1, 'gordo'], ['2º', r.n2], ['3º', r.n3], ['4º', r.n4], ['4º', r.n5], ...[6, 7, 8, 9, 10, 11, 12, 13].map(i => ['5º', r['n' + i]])].filter(x => x[1] > 0);
  if (!items.length) return '';
  return `<div class="mayores">${items.map(([k, v, c]) => `<div class="mayor ${c || ''}"><div class="k">${k}</div><div class="v num">${pad(v)}</div></div>`).join('')}</div>`;
}

// Lo que te llevas: suma de tu parte de cada décimo premiado, con el gravamen descontado.
function botin(s, lista) {
  const todos = lista.filter(d => d.premio_billete).map(d => ({ d, p: premioDe(d) }));
  const prem = todos.filter(x => x.p.mio);
  // Décimos que apuntas para otros (p. ej. comprados para otras personas): su premio no es tuyo, pero se ve aparte.
  const otros = todos.filter(x => !x.p.mio && x.d.mio);
  const ajenos = otros.length ? `<div class="fila"><span>Para otros · ${otros.length} ${otros.length === 1 ? 'décimo' : 'décimos'} que gestionas</span><b class="num">${fmtEur(otros.reduce((t, x) => t + x.p.total.neto, 0))}</b></div>` : '';
  if (!prem.length && otros.length) {
    const quedanO = dias(S.data.hoy, s.fecha_caducidad);
    return `<div class="card botin"><div class="lbl">Premios de los décimos que gestionas</div><div class="total num">${fmtEur(otros.reduce((t, x) => t + x.p.total.neto, 0))}</div><div class="fila"><span>Netos, para sus titulares · ${otros.length} ${otros.length === 1 ? 'décimo' : 'décimos'}</span></div>${otros.some(x => !x.d.cobrado_at) && quedanO >= 0 ? `<div class="plazo"><span>Quedan <b>${quedanO}</b> ${quedanO === 1 ? 'día' : 'días'} para cobrar</span></div>` : ''}</div>`;
  }
  if (!prem.length) return '';
  const bruto = prem.reduce((t, x) => t + x.p.mio.bruto, 0);
  const imp = prem.reduce((t, x) => t + x.p.mio.impuesto, 0);
  const pendientes = prem.concat(otros).filter(x => !x.d.cobrado_at);
  const quedan = dias(S.data.hoy, s.fecha_caducidad);
  const total = dias(s.fecha_sorteo, s.fecha_caducidad);
  let plazo = '';
  if (pendientes.length && quedan >= 0) {
    plazo = `<div class="plazo"><span class="ico" style="color:${quedan <= 7 ? 'var(--bad)' : 'var(--tx2)'}">${quedan === 0 ? 'Hoy es el último día' : `Quedan <b>${quedan}</b> ${quedan === 1 ? 'día' : 'días'}`} para cobrar</span><div class="barra"><i style="width:${Math.max(3, Math.min(100, quedan / total * 100))}%"></i></div></div>`;
  } else if (!pendientes.length) plazo = `<div class="plazo"><span class="estado-p ok">${I.ok} Todo cobrado</span></div>`;
  return `<div class="card botin">
    <div class="lbl">Te llevas${prem.length > 1 ? ` · ${prem.length} décimos premiados` : ''}</div>
    <div class="total num">${fmtEur(bruto - imp)}</div>
    ${imp > 0 ? `<div class="fila"><span>Premio</span><b class="num">${fmtEur(bruto)}</b></div><div class="fila"><span>Gravamen del 20 %</span><b class="num">−${fmtEur(imp)}</b></div><div class="nota">Hacienda retiene el 20 % de lo que pase de 40.000 € por décimo, en proporción a tu parte.</div>` : `<div class="fila"><span>Libre de impuestos: no pasa de 40.000 € por décimo</span></div>`}
    ${ajenos}
    ${plazo}
  </div>`;
}

function tarjeta(d) {
  const p = miParte(d);
  const otros = d.participantes.filter(x => !x.es_yo && x.estado !== 'rechazado').map(x => x.nombre);
  let det;
  const ya = (sorteo(d.anio) || {}).estado >= 2, J = ya ? 'Jugaste' : 'Juegas';
  if (p && numDe(p) >= denDe(d)) det = d.formato === 'participacion' ? `${J} ${cent(d.jugado_cent)}` : `${J} el décimo entero`;
  else if (p && numDe(p) > 0) det = `${J} ${cent(jug(d, p))}${otros.length ? ' · con ' + nombres(otros) : ''}`;
  else det = otros.length ? 'Para ' + nombres(otros) : FORMATOS[d.formato];
  const pr = premioDe(d);
  const pend = d.mio && d.participantes.some(x => !x.es_yo && x.estado === 'pendiente');
  let der = '';
  if (pr) der = `<span class="chip oro num">+${fmtEur(pr.mio ? pr.mio.neto : pr.total.neto)}</span>`;
  else if (pend) der = `<span class="chip warn"><span class="punto"></span> Pendiente</span>`;
  else if (d.participantes.length > 1) der = `<div class="pila">${d.participantes.filter(x => x.estado !== 'rechazado').slice(0, 3).map(x => `<span class="avatar xs">${x.avatar ? `<img src="${esc(x.avatar)}" alt="" referrerpolicy="no-referrer">` : esc(inicial(x.nombre))}</span>`).join('')}</div>`;
  return `<button class="card decimo ${pr ? 'premiado' : ''}" data-id="${d.id}">
    <div class="info"><div class="n num">${pad(d.numero)}</div><div class="det">${esc(det)}</div></div>
    <div class="der">${der}</div></button>`;
}

/* ───────────── Navegación ───────────── */
function render() { S.vista === 'amigos' ? vistaAmigos() : inicio(); }
function cabecera() {
  const me = yo();
  return `<div class="top">
    <div class="marca">${logo(false, 30)}<span>Nuestro décimo</span></div>
    <button class="avatar" id="perfil" aria-label="Ajustes">${me.avatar ? `<img src="${esc(me.avatar)}" alt="" referrerpolicy="no-referrer">` : esc(inicial(me.nombre))}</button>
  </div>`;
}
function nav(puedeNuevo = true) {
  return `<nav class="nav">
    <button data-v="decimos" class="${S.vista === 'decimos' ? 'on' : ''}">${I.boleto}<span>Décimos</span></button>
    ${puedeNuevo ? `<button class="nuevo" id="nuevo" aria-label="Nuevo décimo">${I.mas}</button>` : '<span class="nuevo-vacio"></span>'}
    <button data-v="amigos" class="${S.vista === 'amigos' ? 'on' : ''}">${I.gente}<span>Amigos</span></button>
  </nav>`;
}
function enlazarNav() {
  $('#perfil').onclick = ajustes;
  $('#nuevo') && ($('#nuevo').onclick = () => { vibra(); editor(); });
  $$('.nav [data-v]').forEach(b => b.onclick = () => { if (S.vista === b.dataset.v) return; S.vista = b.dataset.v; vibra(); window.scrollTo(0, 0); render(); });
}

/* ───────────── Amigos ───────────── */
// Una sola frase con quién compró lo compartido, para que no parezcan décimos distintos:
// «Compartís un décimo comprado por Ana» (temporada en curso, en presente hasta que
// salen a la venta los décimos de la siguiente) · «Compartisteis 3 décimos: 1 comprado por ti y 2
// por Ana» (temporadas pasadas). t = totales, a = temporada en curso: { n, yo, el }.
function relato(t, a, nombre) {
  const n = k => `${k === 1 ? 'un' : k} ${k === 1 ? 'décimo' : 'décimos'}`;
  const nom = esc(nombre);
  const frase = (o, pres) => {
    let x = `${pres ? 'Compartís' : 'Compartisteis'} ${n(o.n)}`;
    const pl = o.n > 1 ? 's' : '';
    if (o.yo === o.n) x += ` comprado${pl} por ti`;
    else if (o.el === o.n) x += ` comprado${pl} por ${nom}`;
    else if (o.yo && o.el) x += `: ${o.yo} comprado${o.yo > 1 ? 's' : ''} por ti y ${o.el} por ${nom}`;
    else if (o.yo) x += `: ${o.yo} comprado${o.yo > 1 ? 's' : ''} por ti`;
    else if (o.el) x += `: ${o.el} comprado${o.el > 1 ? 's' : ''} por ${nom}`;
    return x;
  };
  if (!a.n) return frase(t, false);
  const antes = t.n - a.n;
  return frase(a, true) + (antes ? ` · ${antes} más en años anteriores` : '');
}
async function vistaAmigos() {
  const s = sorteo(S.anio);
  const base = cabecera() + `<h1 class="temporada" style="display:block">Amigos</h1><p class="sub">Con quienes compartes décimos</p>`;
  if (!S.amigos) pintar(base + `<div class="cargando" style="min-height:30vh"><span class="spin"></span></div>` + nav(s && s.abierto)), enlazarNav();
  try { S.amigos = await Net.call('nd_amigos'); } catch (e) { S.amigos = S.amigos || []; }
  if (S.vista !== 'amigos') return;
  let h = base;
  if (!S.amigos.length) {
    h += `<div class="vacio"><div style="width:96px;height:96px;margin:0 auto 14px;border-radius:30px;background:var(--oro-bg);display:grid;place-items:center;color:var(--oro-tx)">${I.arroba.replace('<svg', '<svg width="48" height="48"')}</div><h2>Aún no hay nadie</h2><p>Cuando alguien confirme su parte de un décimo que compartís, aparecerá aquí y veréis vuestras cifras.</p></div>`;
  } else {
    h += `<div class="lista">${S.amigos.map(a => `<button class="card decimo" data-amigo="${a.id}">
      <span class="avatar" style="width:46px;height:46px;font-size:17px">${a.avatar ? `<img src="${esc(a.avatar)}" alt="" referrerpolicy="no-referrer">` : esc(inicial(a.nombre))}</span>
      <span class="info"><span class="t" style="font-weight:700;font-size:17px;display:block">${esc(a.nombre)}</span><span class="det">${relato({ n: a.juntos, yo: a.compre_yo || 0, el: a.compro_amiga || 0 }, { n: a.juntos_act || 0, yo: a.compre_yo_act || 0, el: a.compro_amiga_act || 0 }, pila(a.nombre))}</span></span>
      <span class="der" style="color:var(--tx3);width:18px">${I.chev.replace('<svg', '<svg style="transform:rotate(-90deg)"')}</span></button>`).join('')}</div>`;
  }
  h += nav(s && s.abierto);
  pintar(h);
  enlazarNav();
  $$('[data-amigo]').forEach(b => b.onclick = () => { vibra(); amigo(b.dataset.amigo); });
}

async function amigo(id) {
  let r;
  try { r = await Net.call('nd_amigo', { p_amigo: id, p_anio: S.anio }); } catch (e) { return toast(errTxt(e)); }
  const a = r.amigo, yo_ = r.yo, el_ = r.amiga, j = r.juntos, me = yo();
  const nom = pila(a.nombre);
  const av = (p, n) => `<span class="avatar" style="width:64px;height:64px;font-size:24px">${p && p.avatar ? `<img src="${esc(p.avatar)}" alt="" referrerpolicy="no-referrer">` : esc(inicial(n))}</span>`;
  const term = v => v === null || v === undefined ? '—' : String(v);
  const fila = (k, x, y, mas = true, fmt = v => v) => {
    const nx = x === null || x === undefined ? NaN : Number(x), ny = y === null || y === undefined ? NaN : Number(y), comp = mas && Number.isFinite(nx) && Number.isFinite(ny) && nx !== ny;
    const ver = v => v === null || v === undefined ? '—' : fmt(v);
    const tam = v => { const t = String(ver(v)).length; return t > 9 ? 'largo' : t > 6 ? 'medio' : ''; };
    return `<div class="vs"><b class="num ${tam(x)} ${comp && nx > ny ? 'gana' : ''}">${esc(ver(x))}</b><span>${k}</span><b class="num ${tam(y)} ${comp && ny > nx ? 'gana' : ''}">${esc(ver(y))}</b></div>`;
  };
  const pct = v => String(v).replace(/\B(?=(\d{3})+$)/g, '.') + ' %';
  let curioso = '';
  if (yo_.terminacion !== null && yo_.terminacion === el_.terminacion) curioso = `Los dos sois del ${yo_.terminacion}.`;
  else if (j.repetido) curioso = `Habéis repetido el ${pad(j.repetido.numero)} ${j.repetido.veces} veces.`;
  else if (j.guarda_yo !== j.guarda_amiga) curioso = j.guarda_yo > j.guarda_amiga ? 'Casi siempre guardas tú los décimos.' : `Casi siempre los guarda ${esc(nom)}.`;
  const el = hoja(`<div class="hoja-top"><span></span><button class="icobtn" data-cerrar>${I.x}</button></div>
    <div class="pareja">${av(me, me.nombre)}<span class="at">${logo(false, 34)}</span>${av(a, a.nombre)}</div>
    <h2 style="text-align:center;margin-bottom:2px">Tú y ${esc(nom)}</h2>
    <p class="muted" style="text-align:center;margin:0 0 18px">${relato({ n: j.total, yo: j.compre_yo || 0, el: j.compro_amiga || 0 }, { n: j.total_act || 0, yo: j.compre_yo_act || 0, el: j.compro_amiga_act || 0 }, nom)}${j.total_act ? (j.total > j.total_act ? ` · desde ${j.desde}` : '') : ` · ${j.anios > 1 ? `${j.anios} años, desde ${j.desde}` : `Navidad ${j.desde}`}`}</p>
    ${curioso ? `<div class="banda oro" style="justify-content:center"><b>${curioso}</b></div>` : ''}
    <div class="card cara">
      <div class="vs cab"><span>Tú</span><span></span><span>${esc(nom)}</span></div>
      ${fila(`Décimos en ${r.anio}`, yo_.decimos_anio, el_.decimos_anio)}
      ${fila('Terminación favorita', term(yo_.terminacion), term(el_.terminacion), false)}
      ${fila('Décimos jugados', yo_.decimos_total, el_.decimos_total)}
      ${fila('Años jugando', yo_.anios, el_.anios)}
      ${fila('Con premio', yo_.premiados, el_.premiados)}
      ${fila('Ganado / gastado', yo_.rentabilidad, el_.rentabilidad, true, pct)}
      ${fila('Décimos guardados', yo_.custodio, el_.custodio)}
    </div>
    <div class="lbl">Juntos</div>
    <div class="tuparte">
      <div class="card"><div class="k">En ${r.anio}</div><div class="v num">${j.anio}</div><div class="small muted">${j.anio === 1 ? 'décimo' : 'décimos'}</div></div>
      <div class="card"><div class="k">Vuestra terminación</div><div class="v num">${term(j.terminacion)}</div><div class="small muted">la que más repetís</div></div>
      <div class="card"><div class="k">Con premio</div><div class="v num ${j.premiados ? 'oro' : ''}">${j.premiados}</div><div class="small muted">${j.premiados ? fmtEur(j.premio) + ' entre todos' : 'de momento'}</div></div>
      <div class="card"><div class="k">Quién los guarda</div><div class="v num" style="font-size:18px;margin-top:6px">Tú ${j.guarda_yo} · ${esc(nom)} ${j.guarda_amiga}</div></div>
    </div>
    ${j.ultimos.length ? `<div class="lbl">Vuestros décimos</div><div class="chips">${j.ultimos.map(x => `<button data-d="${x.id}" class="num ${x.premio_billete ? 'on' : ''}" style="${x.premio_billete ? 'background:var(--oro);color:#111015' : ''}">${pad(x.numero)} <span class="muted" style="font-weight:500">· ${x.anio}</span></button>`).join('')}</div>` : ''}
    <p class="fuente">${esc(nom)} ve las mismas cifras. Solo se cuentan décimos y porcentajes, nunca lo que juega cada uno en los que no compartís. «Ganado / gastado» es lo que se ha llevado cada uno, neto, sobre lo que ha jugado en sorteos ya celebrados: 100 % es recuperar lo jugado.</p>`);
  $$('[data-d]', el).forEach(b => b.onclick = () => { const d = S.data.decimos.find(x => x.id === b.dataset.d); if (d) { S.anio = d.anio; detalle(d.id); } });
}

/* ───────────── Hojas ───────────── */
function hoja(html, cls = '', quieta = false) {
  const habia = !!$('.hoja.on');
  cerrarHoja(true);
  const velo = document.createElement('div'); velo.className = 'velo';
  const el = document.createElement('div'); el.className = 'hoja ' + cls; el.setAttribute('role', 'dialog');
  el.innerHTML = `<div class="asa"></div>` + html;
  document.body.append(velo, el);
  if (quieta || habia) { el.style.transition = 'none'; velo.style.transition = 'none'; velo.classList.add('on'); el.classList.add('on'); requestAnimationFrame(() => { el.style.transition = ''; velo.style.transition = ''; }); }
  else requestAnimationFrame(() => { velo.classList.add('on'); el.classList.add('on'); });
  velo.onclick = () => cerrarHoja();
  $$('[data-cerrar]', el).forEach(b => b.onclick = () => cerrarHoja());
  // Deslizar hacia abajo desde el asa o la cabecera para cerrar.
  let y0 = null;
  el.addEventListener('touchstart', e => { if (el.scrollTop <= 0 && e.target.closest('.asa, .hoja-top, .hero')) y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchmove', e => { if (y0 === null) return; const dy = e.touches[0].clientY - y0; if (dy > 0) { el.style.transition = 'none'; el.style.transform = `translateY(${dy}px)`; } }, { passive: true });
  el.addEventListener('touchend', e => { if (y0 === null) return; const dy = e.changedTouches[0].clientY - y0; y0 = null; el.style.transition = ''; el.style.transform = ''; if (dy > 110) cerrarHoja(); });
  return el;
}
function cerrarHoja(ya) {
  $$('.velo, .hoja').forEach(n => { if (ya) return n.remove(); n.classList.remove('on'); setTimeout(() => n.remove(), 420); });
}
function toast(txt, cls = '') {
  const t = document.createElement('div'); t.className = 'toast ' + cls; t.textContent = txt;
  document.body.append(t); requestAnimationFrame(() => t.classList.add('on'));
  setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 500); }, 3200);
}

function temporadas() {
  const ok = `<span style="width:20px;color:var(--ok)">${I.ok}</span>`;
  const el = hoja(`<div class="hoja-top"><h3>Temporada</h3><button class="icobtn" data-cerrar>${I.x}</button></div>
    <div class="grupo">${entretemporada() ? `<button class="fila" data-a="" style="width:100%;text-align:left"><span class="grow"><span class="t">Nos vemos en Navidad</span><span class="s" style="display:block">Pantalla de inicio entre temporadas</span></span>${S.anio === null ? ok : ''}</button>` : ''}${visibles().map(s => `<button class="fila" data-a="${s.anio}" style="width:100%;text-align:left"><span class="grow"><span class="t">Navidad ${s.anio}</span><span class="s" style="display:block">${s.proxima ? `aún no está a la venta` : `${decimosDe(s.anio).length} décimos · ${s.abierto ? 'abierta' : 'cerrada'}`}</span></span>${s.anio === S.anio ? ok : ''}</button>`).join('')}</div>`);
  $$('[data-a]', el).forEach(b => b.onclick = () => { S.anio = b.dataset.a ? +b.dataset.a : null; cerrarHoja(); S.vista = 'decimos'; render(); programarRefresco(); });
}

/* ───────────── Detalle ───────────── */
function reemplazar(nd) { const i = S.data.decimos.findIndex(x => x.id === nd.id); if (i >= 0) S.data.decimos[i] = nd; }
async function detalle(id, scroll) {
  const d = S.data.decimos.find(x => x.id === id);
  if (!d) return;
  const s = sorteo(d.anio);
  const pr = premioDe(d);
  const p = miParte(d);
  const cust = d.participantes.find(x => x.es_custodio);
  const vivos = d.participantes.filter(x => x.estado !== 'rechazado');
  const quedan = dias(S.data.hoy, s.fecha_caducidad);
  let h = `<div class="hoja-top"><span></span><button class="icobtn" data-cerrar>${I.x}</button></div>
  <div class="hero"><div class="n num">${pad(d.numero)}</div>
    <div class="meta">${FORMATOS[d.formato]} · Navidad ${d.anio}${d.serie ? ` · serie ${d.serie}` : ''}${d.fraccion ? ` · fracción ${d.fraccion}` : ''}</div>
    ${pr ? `<div class="premio-hero"><span class="k">${esc(pr.titulo)}</span><span class="v num">${fmtEur(pr.alDecimo)}</span><span class="k" style="text-transform:none;letter-spacing:0;font-weight:600">al décimo</span></div>`
      : s.estado >= 2 ? `<div class="sinpremio">Sin premio</div>` : ''}
  </div>`;
  if (p && numDe(p) > 0) {
    const mio = pr && pr.mio;
    h += `<div class="tuparte">
      <div class="card"><div class="k">${s.estado >= 2 ? 'Jugaste' : 'Juegas'}</div><div class="v num">${cent(jug(d, p))}</div><div class="small muted">${parteTxt(d, p)}</div></div>
      <div class="card"><div class="k">${mio ? 'Te llevas' : 'Si toca el Gordo'}</div><div class="v num ${mio ? 'oro' : ''}">${fmtEur((mio || Premios.parte(Premios.POR_BILLETE.gordo, fr(d, p))).neto)}</div><div class="small muted">${mio ? (mio.impuesto > 0 ? `neto · ${fmtEur(mio.bruto)} − ${fmtEur(mio.impuesto)} de gravamen` : 'neto, sin gravamen') : 'neto, tras el gravamen'}</div></div>
    </div>`;
  }
  else if (d.mio || p) {
    // No juegas (lo apuntas o lo guardas para otros): se ve lo de sus titulares en conjunto.
    const tot = Premios.parte(pr ? d.premio_billete : Premios.POR_BILLETE.gordo, d.jugado_cent / s.precio_decimo_cent);
    const tits = vivos.filter(x => numDe(x) > 0);
    h += `<div class="tuparte">
      <div class="card"><div class="k">Lo gestionas</div><div class="v num" style="font-size:18px;margin-top:6px">${tits.length} ${tits.length === 1 ? 'titular' : 'titulares'}</div><div class="small muted">tú no juegas${p && p.es_custodio ? ' · lo guardas' : ''}</div></div>
      <div class="card"><div class="k">${pr ? 'Se llevan' : 'Si toca el Gordo'}</div><div class="v num ${pr ? 'oro' : ''}">${fmtEur(tot.neto)}</div><div class="small muted">netos, entre sus titulares</div></div>
    </div>`;
  }
  if (pr) {
    const des = Premios.desglose(d.numero, d.premio_billete, s.resumen);
    if (des.cuadra && des.partes.length > 1) h += `<div class="lbl">Desglose del premio</div><div class="grupo desglose">${des.partes.map(x => `<div class="fila"><span class="grow">${x.nombre}</span><span class="num">${fmtEur(x.billete / 10)}</span></div>`).join('')}</div>`;
    if (!d.cobrado_at && quedan >= 0) h += `<div class="banda ${quedan <= 7 ? 'oro' : ''}" style="margin-top:14px"><span class="ico">${I.reloj}</span><span><b>${quedan === 0 ? 'Hoy es el último día para cobrarlo' : `Quedan ${quedan} ${quedan === 1 ? 'día' : 'días'} para cobrarlo`}</b><span class="muted">Hasta el ${fecha(s.fecha_caducidad)} · ${pr.alDecimo >= 2000 ? 'en un banco colaborador' : 'en cualquier administración'}</span></span></div>`;
    if (vivos.length > 1) h += `<p class="aviso-txt">Para que cada uno pague solo por su parte, id a cobrarlo identificándoos todos con vuestro porcentaje. Los 40.000 € exentos son por décimo y se reparten según la parte de cada uno.</p>`;
    h += `<div class="grupo" style="margin-top:14px"><label class="fila"><span class="grow"><span class="t">Ya está cobrado</span>${d.cobrado_at ? `<span class="s" style="display:block">El ${fecha(d.cobrado_at)}</span>` : ''}</span><span class="toggle"><input type="checkbox" id="cobrado" ${d.cobrado_at ? 'checked' : ''}><span></span></span></label></div>`;
  }
  h += `<div class="lbl">Juegan<span class="muted">${cent(vivos.reduce((t, x) => t + jug(d, x), 0))} de ${cent(d.jugado_cent)}</span></div>
  <div class="grupo">${vivos.filter(x => numDe(x) > 0 || x.es_custodio).map(x => {
    const e = x.estado === 'aceptado' ? `<span class="estado-p ok">${I.ok} Confirmado</span>` : `<span class="estado-p pend">Pendiente</span>`;
    const parte = pr && numDe(x) ? Premios.parte(d.premio_billete, fr(d, x)) : null;
    return `<div class="fila"><span class="avatar sm">${x.avatar ? `<img src="${esc(x.avatar)}" alt="" referrerpolicy="no-referrer">` : esc(inicial(x.nombre))}</span>
      <span class="grow"><span class="t">${esc(x.nombre)}${x.es_yo ? ' <span class="muted">(tú)</span>' : ''}</span><span class="s" style="display:block">${numDe(x) ? `${cent(jug(d, x))} · ${parteTxt(d, x)}` : 'No juega'}${x.es_custodio ? ' · lo guarda' : ''}${parte ? ` · ${fmtEur(parte.neto)} netos` : ''}</span></span>${e}</div>`;
  }).join('')}
  ${cust ? `<div class="compromiso"><b>${esc(cust.nombre)}</b> guarda el décimo físico y se compromete a no perderlo y a ir con el resto de titulares a cobrarlo, identificándose todos como beneficiarios.${cust.compromiso_at ? ` <span class="estado-p ok" style="display:inline">Aceptado el ${fechaHora(cust.compromiso_at)}.</span>` : ' <span class="estado-p pend" style="display:inline">Pendiente de que lo acepte.</span>'}</div>` : ''}
  </div>`;
  const datos = [['Lo compró', d.comprado_por], [d.formato === 'participacion' ? 'Entidad' : 'Administración', d.administracion], [d.formato === 'electronico' ? 'Localizador' : d.formato === 'participacion' ? 'Nº de participación' : 'Código', d.codigo], ['Apuntado por', d.mio ? 'Tú' : d.creador]].filter(x => x[1]);
  h += `<div class="lbl">Datos</div><div class="grupo">${datos.map(([k, v]) => `<div class="fila"><span class="grow"><span class="s" style="display:block">${k}</span><span>${esc(v)}</span></span></div>`).join('')}</div>`;
  if (d.foto_path) h += `<div class="lbl">Foto<span class="muted">se borrará el ${fecha(manana(s.fecha_caducidad))}</span></div><button class="foto" id="verfoto"><span class="spin"></span></button>`;
  h += `<div class="lbl">Comentarios<span class="muted">los ven todos los que juegan</span></div>
  <div class="grupo" id="coments">${(d.comentarios || []).map(c => `<div class="fila coment"><span class="avatar xs" style="border:0">${c.avatar ? `<img src="${esc(c.avatar)}" alt="" referrerpolicy="no-referrer">` : esc(inicial(c.autor))}</span>
    <span class="grow"><span class="s" style="display:block"><b style="color:var(--tx)">${esc(c.es_mio ? 'Tú' : c.autor)}</b> · ${fechaHora(c.creado_at)}</span><span class="texto">${esc(c.texto)}</span></span>${c.es_mio ? `<button class="quitar" data-bc="${c.id}" aria-label="Borrar">${I.x}</button>` : ''}</div>`).join('')}
    <div class="fila"><textarea class="campo grow" id="coment" rows="1" maxlength="1000" placeholder="Apunta lo que quieras…"></textarea><button class="icobtn" id="enviar" aria-label="Enviar" style="background:var(--btn);color:var(--btn-tx)">${I.enviar}</button></div></div>`;
  h += `<div class="btns">
    ${d.mio && d.participantes.some(x => !x.es_yo && x.estado === 'pendiente') ? `<button class="btn" id="invitar">${I.arroba} Invitar a ${esc(nombres(d.participantes.filter(x => !x.es_yo && x.estado === 'pendiente').map(x => x.nombre)))}</button>` : ''}
    <button class="btn sec" id="constancia">${I.compartir} Compartir constancia</button>
    ${d.mio ? `<button class="btn sec" id="editar">Editar</button><button class="btn peligro" id="borrar">Borrar décimo</button>` : `<button class="btn peligro" id="salir">Salir de este décimo</button>`}
  </div>
  <p class="fuente">Apuntado el ${fechaHora(d.creado_at)}${d.actualizado_at && d.actualizado_at !== d.creado_at ? ` · cambiado el ${fechaHora(d.actualizado_at)}` : ''}</p>`;
  const el = hoja(h, '', scroll !== undefined);
  if (scroll) el.scrollTop = scroll;
  if (d.foto_path) Net.urlFoto(d.foto_path).then(u => { const b = $('#verfoto', el); if (b && u) { b.innerHTML = `<img src="${esc(u)}" alt="Foto del décimo">`; b.onclick = () => window.open(u, '_blank'); } });
  const ta = $('#coment', el);
  ta.oninput = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 160) + 'px'; };
  $('#enviar', el).onclick = async () => {
    const t = ta.value.trim(); if (!t) return;
    try { const nd = await Net.call('nd_comentar', { p_decimo: d.id, p_texto: t }); vibra(); reemplazar(nd); const y = el.scrollTop; detalle(d.id, y); } catch (e) { toast(errTxt(e)); }
  };
  $$('[data-bc]', el).forEach(b => b.onclick = async () => {
    if (!confirm('¿Borrar tu comentario?')) return;
    try { await Net.call('nd_comentario_borrar', { p_id: +b.dataset.bc }); d.comentarios = d.comentarios.filter(c => c.id !== +b.dataset.bc); const y = el.scrollTop; detalle(d.id, y); } catch (e) { toast(errTxt(e)); }
  });
  $('#cobrado', el) && ($('#cobrado', el).onchange = async e => { try { await Net.call('nd_decimo_cobrado', { p_id: d.id, p_cobrado: e.target.checked }); vibra(); await cargar(); detalle(d.id); } catch (er) { toast(errTxt(er)); } });
  $('#invitar', el) && ($('#invitar', el).onclick = () => invitar(d.id));
  $('#constancia', el).onclick = () => compartirTexto(constancia(d), `Décimo ${pad(d.numero)}`);
  $('#editar', el) && ($('#editar', el).onclick = () => editor(d));
  $('#borrar', el) && ($('#borrar', el).onclick = () => borrar(d));
  $('#salir', el) && ($('#salir', el).onclick = async () => { if (!confirm(`¿Salir del décimo ${pad(d.numero)}? Dejarás de verlo y de recibir avisos.`)) return; try { await Net.call('nd_decimo_salir', { p_id: d.id }); cerrarHoja(); cargar(); } catch (er) { toast(errTxt(er)); } });
}

function constancia(d) {
  const s = sorteo(d.anio);
  const l = [`Nuestro décimo · Lotería de Navidad ${d.anio}`, `Número ${pad(d.numero)}${d.serie ? ` · serie ${d.serie}` : ''}${d.fraccion ? ` · fracción ${d.fraccion}` : ''} · ${FORMATOS[d.formato]}${d.formato === 'participacion' ? ` de ${cent(d.jugado_cent)}` : ''}`];
  if (d.comprado_por) l.push(`Lo compró: ${d.comprado_por}${d.administracion ? ` (${d.administracion})` : ''}`);
  else if (d.administracion) l.push(`${d.formato === 'participacion' ? 'Entidad' : 'Administración'}: ${d.administracion}`);
  if (d.codigo) l.push(`Código: ${d.codigo}`);
  const c = d.participantes.find(x => x.es_custodio);
  if (c) l.push(`Lo guarda: ${c.nombre}, que se compromete a no perderlo y a ir con el resto de titulares a cobrarlo, identificándose todos como beneficiarios${c.compromiso_at ? ` (aceptado el ${fechaHora(c.compromiso_at)})` : ' (pendiente de aceptar)'}.`);
  l.push('', 'Titulares:');
  d.participantes.filter(x => x.estado !== 'rechazado').forEach(x => l.push(`· ${x.nombre}: ${cent(jug(d, x))} (${parteTxt(d, x)})${x.estado === 'aceptado' ? ` · confirmado el ${fechaHora(x.aceptado_at)}` : ' · pendiente de confirmar'}`));
  if (d.premio_billete) l.push('', `Premio: ${fmtEur(d.premio_billete / 10)} al décimo`);
  l.push('', `Apuntado el ${fechaHora(d.creado_at)}.`);
  return l.join('\n');
}

/* ───────────── Importar desde fotos (con cualquier IA) ───────────── */
function promptImportar(anio) {
  return `Vas a transcribir décimos y participaciones de la Lotería de Navidad ${anio} a partir de fotos. Responde SOLO con JSON válido, sin texto antes ni después, con esta forma:

{"decimos":[{"numero":"57451","formato":"fisico","serie":78,"fraccion":5,"jugado":20,"codigo":"5102605078>0574518213","administracion":null,"comprado_por":null,"jugadores":[],"guarda":null,"notas":null,"duda":null}]}

Reglas:
- Un objeto por cada décimo o participación que veas, aunque haya varios en una foto.
- numero: las 5 cifras, como texto y con ceros a la izquierda ("01513").
- formato: "fisico" para décimos en papel (también los impresos en terminal), "electronico" para resguardos de compra online, "participacion" para papeletas de peñas, bares, asociaciones o recibos de quien tiene el décimo.
- serie y fraccion: números si aparecen; si no, null.
- jugado: euros que se juegan al número. Un décimo son 20. En participaciones, lo que «juega» sin donativo ni recargo (p. ej. «juega 4 €, donativo 1 €» → 4).
- codigo: el número bajo el código de barras, el localizador o el nº de participación.
- En los décimos oficiales ese código contiene fracción, serie y número: 51026 + FF (fracción) + SSS (serie) > 0 + NNNNN (número) + control. Úsalo para comprobar lo que lees.
- administracion: la administración o entidad (peña, farmacia, asociación…), si aparece.
- jugadores: déjalo vacío salvo que te diga quién juega; entonces [{"nombre":"Ana","parte":"1/2"}, …], con fracciones exactas ("1/3", no 0,33). Para decir que juego yo, usa "nombre":"yo".
- guarda: quien guarda el décimo, si te lo digo.
- notas: donativos, recargos o cualquier cosa útil.
- duda: si algo no se lee bien o no cuadra con el código, explícalo aquí. No inventes nada.`;
}

// Saca el JSON de la respuesta de la IA (aunque venga entre ``` o con texto alrededor).
function leerJSON(txt) {
  const t = String(txt || '').replace(/```(?:json)?/gi, '').trim();
  const i = Math.min(...['{', '['].map(c => t.indexOf(c)).filter(n => n >= 0));
  const j = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (!isFinite(i) || j < i) throw new Error('sin_json');
  const v = JSON.parse(t.slice(i, j + 1));
  const lista = Array.isArray(v) ? v : (v.decimos || v.participaciones || []);
  if (!Array.isArray(lista) || !lista.length) throw new Error('sin_decimos');
  return lista;
}

// Convierte un objeto de la IA en lo que guarda la app, con avisos si algo no cuadra.
function aDecimo(o, anio, precio) {
  const avisos = [];
  const numero = String(o.numero ?? '').replace(/\D/g, '');
  if (numero.length !== 5) avisos.push('El número no tiene 5 cifras');
  const formato = ['fisico', 'electronico', 'participacion'].includes(o.formato) ? o.formato : 'fisico';
  let jugado = Math.round((parseFloat(String(o.jugado ?? '').replace(',', '.')) || (formato === 'participacion' ? 0 : precio / 100)) * 100);
  if (formato !== 'participacion') jugado = precio;
  if (!(jugado > 0 && jugado <= precio)) avisos.push('Importe jugado no válido');
  const serie = parseInt(o.serie) || '', fraccion = parseInt(o.fraccion) || '';
  if (fraccion && (fraccion < 1 || fraccion > 10)) avisos.push('Fracción fuera de 1-10');
  // Comprobación con el código de barras de los décimos oficiales.
  const m = /^51026(\d{2})(\d{3})>0(\d{5})/.exec(String(o.codigo || '').replace(/\s/g, ''));
  const antes = avisos.length;
  if (m && formato === 'fisico') {
    if (m[3] !== numero) avisos.push(`El código dice ${m[3]}`);
    if (serie && +m[2] !== serie) avisos.push(`El código dice serie ${+m[2]}`);
    if (fraccion && +m[1] !== fraccion) avisos.push(`El código dice fracción ${+m[1]}`);
  }
  const conflicto = avisos.length > antes;
  // Reparto exacto a partir de fracciones («1/3») o de euros.
  const me = yo();
  const js = (Array.isArray(o.jugadores) && o.jugadores.length ? o.jugadores : [{ nombre: 'yo', parte: '1/1' }]).filter(x => x && String(x.nombre || '').trim());
  const frac = js.map(x => { const t = String(x.parte ?? '').trim(); const f = /^(\d+)\s*\/\s*(\d+)$/.exec(t); if (f) return [+f[1], +f[2]]; const e = parseFloat(t.replace(',', '.').replace('€', '')); if (e > 0) return [Math.round(e * 100), jugado]; return [1, js.length]; });
  const mcd = (a, b) => b ? mcd(b, a % b) : a, mcm = (a, b) => a / mcd(a, b) * b;
  let den = frac.reduce((t, [, d]) => mcm(t, d), 1);
  if (den > 100000) den = jugado;
  const nums = frac.map(([n, d]) => Math.round(n * den / d));
  if (nums.reduce((a, b) => a + b, 0) > den) avisos.push('Las partes suman más que el décimo');
  const guarda = String(o.guarda || '').trim().toLowerCase();
  const esYo = n => ['yo', 'tú', 'tu', 'me', 'mí'].includes(n.trim().toLowerCase()) || n.trim().toLowerCase() === (me.nombre || '').toLowerCase();
  const participantes = js.map((x, i) => { const n = String(x.nombre).trim(); const yoMismo = esYo(n); return { nombre: yoMismo ? me.nombre : n, es_yo: yoMismo, reparto_num: nums[i], es_custodio: formato !== 'electronico' && !!guarda && (n.toLowerCase() === guarda || (yoMismo && esYo(guarda))) }; });
  if (guarda && formato !== 'electronico' && !participantes.some(x => x.es_custodio)) participantes.push({ nombre: String(o.guarda).trim(), reparto_num: 0, es_custodio: true });
  if (o.duda) avisos.push(String(o.duda));
  const p = { anio, numero: +numero, formato, jugado_cent: jugado, serie, fraccion, codigo: o.codigo || '', administracion: o.administracion || '', comprado_por: o.comprado_por || '', reparto_den: den, participantes };
  return { p, avisos, conflicto, crudo: numero, nota: o.notas ? String(o.notas) : '', ok: numero.length === 5 && jugado > 0 && nums.reduce((a, b) => a + b, 0) <= den };
}

function importar() {
  const s = sorteo(S.anio);
  if (!s || !s.abierto) return toast('Esta temporada ya no admite décimos nuevos');
  const prompt = promptImportar(s.anio);
  const el = hoja(`<div class="hoja-top"><h3>Importar décimos</h3><button class="icobtn" data-cerrar>${I.x}</button></div>
    <div id="imp"></div>`, 'full');
  const paso1 = () => {
    $('#imp', el).innerHTML = `
      <p class="muted" style="margin-top:0">Haz fotos de tus décimos y participaciones y deja que una IA los lea por ti. Después los revisas aquí antes de guardarlos.</p>
      <div class="grupo pasos">
        <div class="fila"><span class="avatar sm">1</span><span class="grow"><span class="t">Copia las instrucciones</span><span class="s" style="display:block">Le explican a la IA qué tiene que sacar de las fotos</span></span></div>
        <div class="fila"><span class="avatar sm">2</span><span class="grow"><span class="t">Pégalas en tu IA con las fotos</span><span class="s" style="display:block">Si quieres, dile también quién juega: «todos a medias Ana y Luis»</span></span></div>
        <div class="fila"><span class="avatar sm">3</span><span class="grow"><span class="t">Pega aquí su respuesta</span><span class="s" style="display:block">Revisas cada décimo y los apuntas todos de una vez</span></span></div>
      </div>
      <div class="btns"><button class="btn" id="copiar-prompt">${I.copiar} Copiar instrucciones</button></div>
      <div class="chips" style="justify-content:center;margin-top:12px"><a class="chip" href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a><a class="chip" href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a><a class="chip" href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini</a></div>
      <div class="lbl">Respuesta de la IA</div>
      <div class="grupo"><div class="field"><textarea class="campo" id="respuesta" rows="6" placeholder='{"decimos":[…]}' autocapitalize="off" spellcheck="false"></textarea></div></div>
      <div class="btns"><button class="btn sec" id="revisar">Revisar</button></div>`;
    $('#copiar-prompt', el).onclick = async () => { try { await navigator.clipboard.writeText(prompt); toast('Instrucciones copiadas', 'oro'); } catch (e) { compartirTexto(prompt, 'Instrucciones'); } };
    $('#revisar', el).onclick = () => {
      let lista;
      try { lista = leerJSON($('#respuesta', el).value); } catch (e) { return toast('No encuentro décimos en ese texto. Pega la respuesta entera de la IA.'); }
      paso2(lista.map(o => aDecimo(o, s.anio, s.precio_decimo_cent)));
    };
  };
  const paso2 = items => {
    items.forEach(x => x.sel = x.ok && !x.conflicto && !x.avisos.length);
    const pinta = () => {
      const n = items.filter(x => x.sel).length;
      $('#imp', el).innerHTML = `
        <p class="muted" style="margin-top:0">${items.length} ${items.length === 1 ? 'encontrado' : 'encontrados'}. Los que tienen avisos quedan desmarcados: compruébalos con el papel antes de marcarlos.</p>
        <div class="grupo">${items.map((x, i) => {
          const q = x.p.participantes.map(y => `${y.es_yo ? 'Tú' : y.nombre}${y.reparto_num ? ` ${fraccionTxt(y.reparto_num, x.p.reparto_den)}` : ''}${y.es_custodio ? ' (lo guarda)' : ''}`).join(', ');
          return `<label class="fila imp-fila"><span class="toggle" style="width:44px"><input type="checkbox" data-sel="${i}" ${x.sel ? 'checked' : ''} ${x.ok ? '' : 'disabled'}><span></span></span>
            <span class="grow"><span class="t num" style="font-size:20px">${x.crudo.length === 5 ? x.crudo : esc(x.crudo || '—')}</span>
            <span class="s" style="display:block">${FORMATOS[x.p.formato]}${x.p.serie ? ` · serie ${x.p.serie}` : ''}${x.p.fraccion ? ` · fracción ${x.p.fraccion}` : ''}${x.p.formato === 'participacion' ? ` · ${cent(x.p.jugado_cent)}` : ''}${x.p.administracion ? ` · ${esc(x.p.administracion)}` : ''}</span>
            <span class="s" style="display:block">${esc(q)}</span>
            ${x.avisos.length ? `<span class="s" style="display:block;color:var(--warn)">${esc(x.avisos.join(' · '))}</span>` : ''}</span></label>`;
        }).join('')}</div>
        <div class="btns"><button class="btn oro" id="apuntar" ${n ? '' : 'disabled'}>Apuntar ${n} ${n === 1 ? 'décimo' : 'décimos'}</button><button class="btn sec" id="volver">Volver</button></div>`;
      $$('[data-sel]', el).forEach(c => c.onchange = () => { items[+c.dataset.sel].sel = c.checked; pinta(); });
      $('#volver', el).onclick = paso1;
      $('#apuntar', el).onclick = async () => {
        const b = $('#apuntar', el); b.disabled = true;
        let hechos = 0, fallos = 0;
        for (const x of items.filter(y => y.sel)) {
          b.textContent = `Apuntando ${hechos + fallos + 1} de ${n}…`;
          try { const d = await Net.call('nd_decimo_guardar', { p: x.p }); if (x.nota) await Net.call('nd_comentar', { p_decimo: d.id, p_texto: x.nota }); hechos++; } catch (e) { fallos++; }
        }
        cerrarHoja(); await cargar();
        toast(fallos ? `Apuntados ${hechos}; ${fallos} no se pudieron guardar` : `Apuntados ${hechos} ${hechos === 1 ? 'décimo' : 'décimos'}`, fallos ? '' : 'oro');
      };
    };
    pinta();
  };
  paso1();
}

async function compartirApp() {
  const url = location.origin + location.pathname.replace(/index\.html$/, '');
  const texto = 'Te paso Nuestro décimo: apuntas los décimos de Navidad que compartes, quién juega cuánto, y te avisa si toca.';
  vibra();
  if (navigator.share) { try { await navigator.share({ title: 'Nuestro décimo', text: texto, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(texto + ' ' + url); toast('Enlace copiado'); } catch (e) { toast(url); }
}

async function compartirTexto(texto, titulo) {
  if (navigator.share) { try { await navigator.share({ title: titulo, text: texto }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(texto); toast('Copiado'); } catch (e) { toast('No se ha podido copiar'); }
}

function borrar(d) {
  const el = hoja(`<div class="hoja-top"><h3>Borrar décimo</h3><button class="icobtn" data-cerrar>${I.x}</button></div>
    <p class="muted" style="margin-top:0">Se borrará para todos los que juegan, con su constancia. No se puede deshacer.</p>
    <div class="grupo"><div class="field"><label>Escribe ${pad(d.numero)} para confirmar</label><input class="campo num" id="conf" inputmode="numeric" autocomplete="off"></div></div>
    <div class="btns"><button class="btn" style="background:var(--bad);color:#fff" id="si" disabled>Borrar para siempre</button><button class="btn sec" data-cerrar>Cancelar</button></div>`);
  $$('[data-cerrar]', el).forEach(b => b.onclick = () => detalle(d.id));
  $('#conf', el).oninput = e => { $('#si', el).disabled = e.target.value.trim() !== pad(d.numero); };
  $('#si', el).onclick = async () => {
    try { if (d.foto_path) Net.borrarFoto(d.foto_path).catch(() => {}); await Net.call('nd_decimo_borrar', { p_id: d.id }); cerrarHoja(); toast('Décimo borrado'); cargar(); } catch (e) { toast(errTxt(e)); }
  };
}

/* ───────────── Invitar ───────────── */
function enlace(token) { return location.origin + location.pathname + '#i=' + token; }
function mensaje(d, x) {
  const s = sorteo(d.anio);
  const c = d.participantes.find(y => y.es_custodio);
  if (x.con_cuenta && x.estado === 'pendiente' && numDe(x)) {
    return `Hola ${pila(x.nombre)}, he cambiado tu parte del décimo ${pad(d.numero)} de la Lotería de Navidad ${d.anio}: ahora juegas ${cent(jug(d, x))} (${parteTxt(d, x)}).\n\nVuelve a confirmarla aquí para que quede constancia:\n${enlace(x.token)}`;
  }
  if (!numDe(x)) {
    const js = d.participantes.filter(y => numDe(y) > 0 && y.estado !== 'rechazado').map(y => y.es_yo ? 'yo' : pila(y.nombre));
    return `Hola ${pila(x.nombre)}, te he apuntado como la persona que guarda el décimo ${pad(d.numero)} de la Lotería de Navidad ${d.anio}${js.length ? ` (lo jugamos ${nombres(js)})` : ''}.\n\nConfírmalo aquí para que quede constancia y te avise si toca:\n${enlace(x.token)}`;
  }
  return `Hola ${pila(x.nombre)}, te he apuntado en el décimo ${pad(d.numero)} de la Lotería de Navidad ${d.anio}: juegas ${cent(jug(d, x))} (${parteTxt(d, x)}).${c ? (c.es_yo ? ' Lo guardo yo.' : c.id === x.id ? ' Lo guardas tú.' : ` Lo guarda ${c.nombre}.`) : ''}\n\nConfírmalo aquí para que quede constancia y te avise si toca:\n${enlace(x.token)}`;
}
function invitar(id) {
  const d = S.data.decimos.find(x => x.id === id);
  const otros = d.participantes.filter(x => !x.es_yo);
  const el = hoja(`<div class="hoja-top"><h3>Invitar</h3><button class="icobtn" data-cerrar>${I.x}</button></div>
    <h2 class="num" style="text-align:center;font-size:40px">${pad(d.numero)}</h2>
    <p class="muted" style="text-align:center;margin-top:0">Cada persona recibe su enlace. Al entrar con Google confirma su parte y el décimo aparece en su cuenta.</p>
    ${otros.map(x => `<div class="lbl">${esc(x.nombre)}<span class="muted">${x.estado === 'aceptado' ? 'Confirmado' : x.estado === 'rechazado' ? 'Lo rechazó' : cent(jug(d, x))}</span></div>
      ${x.estado === 'aceptado' ? '' : x.amigo ? `<div class="banda" style="margin:0 0 4px"><span class="ico" style="color:var(--oro-tx)">${I.arroba}</span><span><b>Le llega en la app</b><span class="muted">Solo tiene que confirmarlo${x.email ? '. También le llega un correo' : ''}</span></span></div>` : `<div class="compartir" data-p="${x.id}">
        <button data-c="share"><span class="c">${I.compartir}</span>Compartir</button>
        <a data-c="wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(mensaje(d, x))}"><span class="c">${I.chat}</span>WhatsApp</a>
        <a data-c="mail" href="mailto:${encodeURIComponent(x.email || '')}?subject=${encodeURIComponent(`Tu parte del décimo ${pad(d.numero)}`)}&body=${encodeURIComponent(mensaje(d, x))}"><span class="c">${I.mail}</span>Correo</a>
        <button data-c="copy"><span class="c">${I.copiar}</span>Copiar</button></div>`}`).join('')}
    ${otros.every(x => x.amigo || x.estado === 'aceptado') ? '' : `<p class="aviso-txt">${otros.some(x => x.email) ? 'Si pusiste su correo, al entrar con esa cuenta de Google verá la invitación aunque no abra el enlace.' : 'Si añades su correo, al entrar con esa cuenta de Google verá la invitación aunque no abra el enlace.'}</p>`}
    <div class="btns"><button class="btn sec" data-cerrar>Listo</button></div>`);
  $$('.compartir[data-p]', el).forEach(box => {
    const x = otros.find(y => y.id === box.dataset.p);
    $('[data-c=share]', box).onclick = () => compartirTexto(mensaje(d, x), 'Nuestro décimo');
    $('[data-c=copy]', box).onclick = async () => { try { await navigator.clipboard.writeText(mensaje(d, x)); toast('Mensaje copiado'); } catch (e) { toast('No se ha podido copiar'); } };
  });
}

/* ───────────── Resultados para cada uno ───────────── */
const normNom = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
// Personas que se juntan en un solo mensaje (p. ej. dos personas que cobran y reparten juntas). Se recuerda para otros años.
const GRUPOS_KEY = 'nd_grupos_resultados';
const gruposGuardados = () => { try { return JSON.parse(localStorage.getItem(GRUPOS_KEY)) || []; } catch (e) { return []; } };
const guardarGrupos = g => localStorage.setItem(GRUPOS_KEY, JSON.stringify(g.filter(x => x.length > 1)));

// Cada persona que has metido en tus décimos de la temporada (haya confirmado o no), con su parte de cada uno.
function personasDe(anio) {
  const g = new Map();
  decimosDe(anio).filter(d => d.mio).forEach(d => d.participantes.forEach(x => {
    if (x.es_yo || x.estado === 'rechazado' || (!numDe(x) && !x.es_custodio)) return;
    const k = x.clave || 'n:' + normNom(x.nombre);
    if (!g.has(k)) g.set(k, { k, nombre: x.nombre, email: '', items: [], nombres: new Set() });
    const p = g.get(k);
    p.nombres.add(normNom(x.nombre));
    if (x.nombre.length > p.nombre.length) p.nombre = x.nombre;
    p.email = p.email || x.email || '';
    p.items.push({ d, x });
  }));
  // Si en un décimo tiene cuenta y en otro solo se apuntó su nombre, es la misma persona.
  const lista = [...g.values()];
  lista.filter(p => p.k.startsWith('n:')).forEach(p => {
    const o = lista.find(q => !q.k.startsWith('n:') && q.nombres.has(p.k.slice(2)));
    if (o) { o.items.push(...p.items); o.alias = (o.alias || []).concat(p.k); p.items = []; }
  });
  return lista.filter(p => p.items.length);
}

// Une a las personas en destinatarios (sola o en grupo) y suma lo de cada décimo.
function destinatariosDe(anio) {
  const gente = personasDe(anio);
  // Un grupo guardado con nombres sigue valiendo si esa persona acepta luego con su cuenta.
  const claveDe = k => gente.find(p => p.k === k || (p.alias || []).includes(k)) || (k.startsWith('n:') && gente.find(p => p.nombres.has(k.slice(2))));
  const usados = new Set(), dest = [];
  const crear = miembros => {
    miembros.forEach(m => usados.add(m.k));
    const por = new Map();
    miembros.forEach(m => m.items.forEach(({ d, x }) => { if (!por.has(d.id)) por.set(d.id, { d, xs: [] }); por.get(d.id).xs.push(x); }));
    const items = [...por.values()].sort((a, b) => (b.d.premio_billete || 0) - (a.d.premio_billete || 0) || a.d.numero - b.d.numero)
      .map(it => ({ ...it, num: it.xs.reduce((t, x) => t + numDe(x), 0) }));
    let jugado = 0, bruto = 0, impuesto = 0, premiados = 0;
    items.forEach(it => {
      if (!it.num) return;
      jugado += jug(it.d, { reparto_num: it.num });
      if (it.d.premio_billete) { const r = Premios.parte(it.d.premio_billete, fr(it.d, { reparto_num: it.num })); bruto += r.bruto; impuesto += r.impuesto; premiados++; }
    });
    dest.push({ k: miembros.map(m => m.k).join('+'), miembros, items, jugado, bruto, impuesto, neto: bruto - impuesto, premiados });
  };
  gruposGuardados().forEach(gr => {
    const ms = [...new Set(gr.map(claveDe).filter(Boolean))].filter(m => !usados.has(m.k));
    if (ms.length > 1) crear(ms);
  });
  gente.filter(p => !usados.has(p.k)).forEach(p => crear([p]));
  return dest.sort((a, b) => b.neto - a.neto || a.miembros[0].nombre.localeCompare(b.miembros[0].nombre, 'es'));
}

function mensajeResultados(p, s, todos = false) {
  const v = p.miembros.length > 1;
  const fase = s.estado >= 3 ? 'ya está la lista oficial' : 'ya ha terminado el sorteo';
  const entre = { 2: 'entre los dos', 3: 'entre los tres', 4: 'entre los cuatro' }[p.miembros.length] || 'entre todos';
  const suyo = c => p.miembros.some(m => (c.clave && c.clave === m.k) || normNom(c.nombre) === normNom(m.nombre));
  // Por defecto solo se cuentan los décimos con premio; «todos» incluye también los que no tienen.
  const lista = todos ? p.items : p.items.filter(it => it.d.premio_billete);
  const intro = !lista.length ? '' : todos ? ` Esto es lo ${v ? 'vuestro' : 'tuyo'}:` : lista.length === 1 ? ` ${v ? 'Vuestro' : 'Tu'} décimo con premio:` : ` ${v ? 'Vuestros' : 'Tus'} décimos con premio:`;
  const l = [`Hola ${nombres(p.miembros.map(m => pila(m.nombre)))}, ${fase} de la Lotería de Navidad ${s.anio}.${intro}`, ''];
  lista.forEach(({ d, num }) => {
    const pr = d.premio_billete;
    const c = d.participantes.find(y => y.es_custodio);
    if (!num) {
      const js = d.participantes.filter(y => numDe(y) > 0 && y.estado !== 'rechazado').map(y => y.es_yo ? 'yo' : pila(y.nombre));
      const tot = pr ? Premios.parte(pr, d.jugado_cent / precioDe(d)) : null;
      l.push(`· ${pad(d.numero)}: lo ${v ? `guarda ${c ? pila(c.nombre) : ''}`.trim() : 'guardas tú'}${js.length ? ` (lo jugamos ${nombres(js)})` : ''}. ${tot ? `${Premios.titulo(d.numero, pr, s.resumen)}: ${fmtEur(tot.neto)} netos para sus titulares${d.cobrado_at ? ' (ya cobrado)' : ''}.` : 'Sin premio.'}`);
      return;
    }
    const x = { reparto_num: num };
    const r = pr ? Premios.parte(pr, fr(d, x)) : null;
    l.push(`· ${pad(d.numero)}: ${v ? 'jugasteis' : 'jugaste'} ${cent(jug(d, x))}${v ? ` ${entre}` : ''} (${num >= denDe(d) ? (d.formato === 'participacion' ? 'la participación entera' : 'el décimo entero') : parteTxt(d, x)}). ${r ? `${Premios.titulo(d.numero, pr, s.resumen)}: ${v ? 'os' : 'te'} corresponden ${fmtEur(r.bruto)}${r.impuesto > 0 ? ` y ${v ? 'os lleváis' : 'te llevas'} ${fmtEur(r.neto)} netos` : ''}${d.cobrado_at ? ' (ya cobrado)' : ''}.` : 'Sin premio.'}`);
  });
  l.push('');
  if (p.premiados) {
    if (todos && p.items.filter(it => it.num).length > 1) l.push(`En total ${v ? `jugasteis ${cent(p.jugado)} ${entre} y os corresponden` : `jugaste ${cent(p.jugado)} y te corresponden`} ${fmtEur(p.bruto)} de premio.`);
    else if (!todos && lista.filter(it => it.num).length > 1) l.push(`En total ${v ? 'os corresponden' : 'te corresponden'} ${fmtEur(p.bruto)} de premio.`);
    l.push(p.impuesto > 0 ? `Hacienda retiene el 20 % de lo que pasa de 40.000 € por décimo (${fmtEur(p.impuesto)}), así que ${v ? `os lleváis ${fmtEur(p.neto)} ${entre}` : `te llevas ${fmtEur(p.neto)}`}.` : `${v ? `Os lleváis ${fmtEur(p.neto)} ${entre}` : `Te llevas ${fmtEur(p.neto)}`}, libres de impuestos.`);
    const porCobrar = p.items.filter(({ d, num }) => num && d.premio_billete && !d.cobrado_at);
    if (porCobrar.length) {
      const guarda = porCobrar.map(({ d }) => { const c = d.participantes.find(y => y.es_custodio); return !c ? '' : `el ${pad(d.numero)} lo guard${c.es_yo ? 'o yo' : suyo(c) ? (v ? `a ${pila(c.nombre)}` : 'as tú') : `a ${c.nombre}`}`; }).filter(Boolean);
      l.push(`Hay de plazo para cobrarlo hasta el ${fecha(s.fecha_caducidad)}${guarda.length ? ` (${guarda.join('; ')})` : ''}.`);
      if (v) l.push(`Si va solo uno de ${p.miembros.length === 2 ? 'los dos' : 'vosotros'} a cobrarlo, Hacienda se lo apunta todo a esa persona; para que cada uno pague solo por lo suyo, id juntos e identificaos como beneficiarios.`);
    }
  } else if (p.jugado) {
    const n = p.items.filter(it => it.num).length;
    l.push(todos ? `Esta vez no ha tocado nada. ¡El año que viene más!` : `Esta vez no ha tocado nada en ${n === 1 ? (v ? 'vuestro décimo' : 'tu décimo') : `ninguno de ${v ? 'vuestros' : 'tus'} ${n} décimos`}. ¡El año que viene más!`);
  } else if (!lista.length) l.push(`Ninguno de los décimos que ${v ? 'guardáis' : 'guardas'} tiene premio.`);
  const pend = lista.flatMap(({ d, xs }) => xs.filter(x => x.estado === 'pendiente' && x.token).map(x => ({ d, x })));
  if (pend.length) {
    l.push('', pend.length === 1
      ? `${v ? `${pila(pend[0].x.nombre)}, aún no has` : 'Aún no has'} confirmado tu parte del ${pad(pend[0].d.numero)}. Puedes hacerlo aquí para que quede constancia:`
      : v ? 'Aún no habéis confirmado vuestras partes. Podéis hacerlo aquí para que quede constancia:' : 'Aún no has confirmado tus partes. Puedes hacerlo aquí para que quede constancia:');
    pend.forEach(({ d, x }) => l.push((pend.length > 1 ? `${pad(d.numero)}${v ? ` (${pila(x.nombre)})` : ''}: ` : '') + enlace(x.token)));
  } else l.push('', `Lo ${v ? 'tenéis' : 'tienes'} todo en la app: ${location.origin + location.pathname.replace(/index\.html$/, '')}`);
  return l.join('\n').replace(/\n{3,}/g, '\n\n');
}

// Caja de una persona (o grupo): cabecera, sus décimos en filas, resumen y acciones discretas.
function cajaPersona(p, i, s, abierta, todos) {
  const v = p.miembros.length > 1;
  const nom = nombres(p.miembros.map(m => m.nombre));
  const pend = p.items.some(({ xs }) => xs.some(x => x.estado === 'pendiente'));
  const fila = ({ d, num }) => {
    const pr = d.premio_billete;
    const x = { reparto_num: num };
    const r = pr ? (num ? Premios.parte(pr, fr(d, x)) : Premios.parte(pr, d.jugado_cent / precioDe(d))) : null;
    const c = d.participantes.find(y => y.es_custodio);
    const parte = num ? `${cent(jug(d, x))} · ${num >= denDe(d) ? (d.formato === 'participacion' ? 'entera' : 'décimo entero') : parteTxt(d, x).replace(/ del décimo| de la participación/, '')}` : 'No juega · lo guarda';
    const guarda = c && num ? `guarda ${c.es_yo ? 'tú' : esc(pila(c.nombre))}` : '';
    return `<div class="rc-dec ${r ? 'premio' : ''}"><span class="n num">${pad(d.numero)}</span>
      <span class="grow"><span class="p">${parte}</span>${r || guarda ? `<span class="t">${[r ? esc(Premios.titulo(d.numero, pr, s.resumen)) + (d.cobrado_at ? ' · cobrado' : '') : '', guarda].filter(Boolean).join(' · ')}</span>` : ''}</span>
      <span class="der">${r ? `<b class="num">${fmtEur(r.neto)}</b>${!num ? '<span class="t">para sus titulares</span>' : r.impuesto > 0 ? `<span class="t">de ${fmtEur(r.bruto)}</span>` : ''}` : '<span class="sin">Sin premio</span>'}</span></div>`;
  };
  const con = p.items.filter(it => it.d.premio_billete), sin = p.items.filter(it => !it.d.premio_billete);
  const visibles = con.length ? con : sin.slice(0, 3), resto = con.length ? sin : sin.slice(3);
  return `<div class="rc card ${abierta ? 'abierta' : ''}" data-r="${i}">
    <button class="rc-top" data-abrir="${esc(p.k)}" aria-expanded="${abierta ? 'true' : 'false'}">
      <span class="pila-av">${p.miembros.slice(0, 3).map(m => `<span class="avatar sm">${esc(inicial(m.nombre))}</span>`).join('')}</span>
      <span class="grow"><span class="nom">${esc(nom)}</span><span class="meta">${p.items.length} ${p.items.length === 1 ? 'décimo' : 'décimos'}${pend ? ' · <span class="pend">sin confirmar</span>' : ''}</span></span>
      <span class="der">${p.premiados ? `<b class="num oro">${fmtEur(p.neto)}</b><span class="meta">${v ? 'se llevan' : 'se lleva'}</span>` : `<span class="meta">${p.jugado ? 'sin premio' : 'lo guarda'}</span>`}</span>
      <span class="chev">${I.chev}</span>
    </button>
    <div class="rc-cuerpo" ${abierta ? '' : 'hidden'}>
    ${p.premiados ? `<div class="rc-cifras"><div><span class="k">${v ? 'Jugaron' : 'Jugó'}</span><b class="num">${cent(p.jugado)}</b></div><div><span class="k">Premio</span><b class="num">${fmtEur(p.bruto)}</b></div><div><span class="k">Gravamen</span><b class="num">${p.impuesto > 0 ? '−' + fmtEur(p.impuesto) : '0 €'}</b></div></div>` : ''}
    <div class="rc-lista">${visibles.map(fila).join('')}
      ${resto.length ? `<details class="rc-mas"><summary>${con.length ? `${resto.length} ${resto.length === 1 ? 'décimo' : 'décimos'} sin premio` : `${resto.length} ${resto.length === 1 ? 'décimo más' : 'décimos más'}`}</summary>${resto.map(fila).join('')}</details>` : ''}</div>
    <div class="rc-acc">
      <a class="ic" data-c="wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(mensajeResultados(p, s, todos))}" aria-label="WhatsApp">${I.chat}</a>
      <a class="ic" data-c="mail" href="mailto:${encodeURIComponent(p.miembros.map(m => m.email).filter(Boolean).join(','))}?subject=${encodeURIComponent(`${v ? 'Vuestros' : 'Tus'} resultados de la Lotería de Navidad ${s.anio}`)}&body=${encodeURIComponent(mensajeResultados(p, s, todos))}" aria-label="Correo">${I.mail}</a>
      <button class="ic" data-c="share" aria-label="Compartir">${I.compartir}</button>
      <button class="ic" data-c="copy" aria-label="Copiar">${I.copiar}</button>
      <span class="grow"></span>
      <button class="chip" data-c="ver">Ver mensaje</button>
      <button class="chip" ${v ? `data-sep="${i}"` : `data-jcon="${i}"`}>${v ? 'Separar' : 'Juntar'}</button>
    </div>
    <pre class="rc-msg" hidden>${esc(mensajeResultados(p, s, todos))}</pre>
    </div>
  </div>`;
}

function resultadosCada(anio) {
  const s = sorteo(anio);
  const el = hoja(`<div class="hoja-top"><h3>Resultados para cada uno</h3><button class="icobtn" data-cerrar>${I.x}</button></div><div id="rc"></div>`, 'full');
  let juntando = null;
  const abiertas = new Set();
  let todos = false;   // incluir en los mensajes los décimos sin premio
  const pinta = () => {
    const dest = destinatariosDe(anio);
    const nom = p => nombres(p.miembros.map(m => m.nombre));
    $('#rc', el).innerHTML = `
    ${juntando ? `<p class="muted" style="margin-top:0">Marca a dos o más personas que cobran y se reparten el premio juntas. Les llegará un solo mensaje con lo de todas.</p>
      <div class="btns" style="margin-top:0"><button class="btn oro" id="juntar-ok" ${juntando.size > 1 ? '' : 'disabled'}>${juntando.size > 1 ? `Juntar a ${juntando.size === 2 ? 'los dos' : `estas ${juntando.size}`}` : 'Marca al menos a dos'}</button><button class="btn sec" id="juntar-no">Cancelar</button></div>
      <div class="grupo">${dest.filter(p => p.miembros.length === 1).map(p => `<label class="fila"><span class="toggle" style="width:44px"><input type="checkbox" data-j="${esc(p.k)}" ${juntando.has(p.k) ? 'checked' : ''}><span></span></span><span class="grow"><span class="t">${esc(nom(p))}</span><span class="s" style="display:block">${p.items.length} ${p.items.length === 1 ? 'décimo' : 'décimos'}${p.premiados ? ` · se lleva ${fmtEur(p.neto)}` : ''}</span></span></label>`).join('')}</div>`
    : `<p class="muted" style="margin-top:0">Cada persona que metiste en tus décimos de ${anio}, aunque no lo haya confirmado: sus décimos, lo que le corresponde y lo que se lleva tras el gravamen.</p>
    ${dest.filter(p => p.miembros.length === 1).length > 1 ? `<button class="banda oro" id="juntar" style="width:100%;text-align:left"><span class="ico">${I.gente}</span><span class="grow"><b>Juntar a varias personas en un mensaje</b><span class="muted">Si dos o más personas cobran y se reparten el premio, les llega un solo mensaje con lo de todas</span></span></button>` : ''}
    <div class="grupo" style="margin-top:12px"><label class="fila"><span class="grow"><span class="t">Incluir los décimos sin premio</span><span class="s" style="display:block">En los mensajes. Si no, solo se informa de los premiados</span></span><span class="toggle"><input type="checkbox" id="todos" ${todos ? 'checked' : ''}><span></span></span></label></div>
    ${dest.length > 1 ? `<p class="muted small" style="margin:14px 4px 0">Toca a cada persona para ver sus décimos y mandarle su mensaje.</p>` : ''}
    ${dest.map((p, i) => cajaPersona(p, i, s, abiertas.has(p.k) || dest.length === 1, todos)).join('')}
    <div class="btns"><button class="btn sec" data-cerrar>Listo</button></div>`}`;
    $$('[data-cerrar]', $('#rc', el)).forEach(b => b.onclick = () => cerrarHoja());
    $('#todos', el) && ($('#todos', el).onchange = e => { todos = e.target.checked; vibra(); const y = el.scrollTop; pinta(); el.scrollTop = y; });
    $$('[data-abrir]', el).forEach(b => b.onclick = () => {
      const box = b.closest('.rc'), cuerpo = $('.rc-cuerpo', box), abrir = cuerpo.hidden;
      cuerpo.hidden = !abrir; box.classList.toggle('abierta', abrir); b.setAttribute('aria-expanded', abrir);
      abrir ? abiertas.add(b.dataset.abrir) : abiertas.delete(b.dataset.abrir); vibra();
    });
    $$('.rc[data-r]', el).forEach(box => {
      const t = mensajeResultados(dest[+box.dataset.r], s, todos);
      $('[data-c=share]', box).onclick = () => compartirTexto(t, `Navidad ${anio}`);
      $('[data-c=copy]', box).onclick = async () => { try { await navigator.clipboard.writeText(t); toast('Mensaje copiado'); } catch (e) { toast('No se ha podido copiar'); } };
      $('[data-c=ver]', box).onclick = e => { const m = $('.rc-msg', box); m.hidden = !m.hidden; e.currentTarget.classList.toggle('on', !m.hidden); e.currentTarget.textContent = m.hidden ? 'Ver mensaje' : 'Ocultar'; };
    });
    $$('[data-sep]', el).forEach(b => b.onclick = () => {
      const ks = dest[+b.dataset.sep].miembros.flatMap(m => [m.k, ...(m.alias || []), ...[...m.nombres].map(n => 'n:' + n)]);
      guardarGrupos(gruposGuardados().filter(g => !g.some(k => ks.includes(k)))); vibra(); pinta();
    });
    const empezar = ks => { vibra(); juntando = new Set(ks); pinta(); el.scrollTop = 0; };
    $('#juntar', el) && ($('#juntar', el).onclick = () => empezar([]));
    $$('[data-jcon]', el).forEach(b => b.onclick = () => empezar([dest[+b.dataset.jcon].k]));
    $('#juntar-no', el) && ($('#juntar-no', el).onclick = () => { juntando = null; pinta(); el.scrollTop = 0; });
    $$('[data-j]', el).forEach(c => c.onchange = () => { c.checked ? juntando.add(c.dataset.j) : juntando.delete(c.dataset.j); pinta(); });
    $('#juntar-ok', el) && ($('#juntar-ok', el).onclick = () => {
      // Se guarda cada persona por su clave y por sus nombres, para reconocerla aunque luego cambie (p. ej. al aceptar con su cuenta).
      const miembros = [...juntando].map(k => dest.find(p => p.k === k)).filter(Boolean).map(p => p.miembros[0]);
      const nuevo = miembros.flatMap(m => [m.k, ...(m.alias || []), ...[...m.nombres].map(n => 'n:' + n)]);
      guardarGrupos(gruposGuardados().filter(g => !g.some(k => nuevo.includes(k))).concat([[...new Set(nuevo)]]));
      juntando = null; vibra(); pinta(); el.scrollTop = 0; toast('Juntados en un solo mensaje', 'oro');
    });
  };
  pinta();
}

/* ───────────── Responder a una invitación ───────────── */
async function invitacion(token) {
  let inv;
  try { inv = await Net.call('nd_invitacion_ver', { p_token: token }); } catch (e) { return toast(errTxt(e)); }
  const d = inv.decimo;
  const x = d.participantes.find(y => y.id === inv.participante_id);
  const s = sorteo(d.anio) || { precio_decimo_cent: 2000 };
  const c = d.participantes.find(y => y.es_custodio);
  const otros = d.participantes.filter(y => y.id !== x.id && y.estado !== 'rechazado');
  let pie;
  if (inv.es_mia || inv.ya_miembro) pie = `<p class="muted" style="text-align:center">Ya participas en este décimo.</p><button class="btn sec" data-cerrar>Cerrar</button>`;
  else if (inv.ocupada) pie = `<p class="muted" style="text-align:center">${ERRORES.invitacion_ocupada}</p><button class="btn sec" data-cerrar>Cerrar</button>`;
  else pie = `<button class="btn oro" id="si">${I.ok} ${inv.reconfirmar ? 'Confirmo mi nueva parte' : numDe(x) ? 'Confirmo mi parte' : 'Confirmo que lo guardo'}</button><button class="btn sec" id="no">${numDe(x) ? 'No es mío' : 'No lo guardo yo'}</button>`;
  const el = hoja(`<div class="hoja-top"><span class="small muted">${esc(d.creador || 'Alguien')} ${inv.reconfirmar ? 'ha cambiado tu parte' : 'te ha incluido'}</span><button class="icobtn" data-cerrar>${I.x}</button></div>
    <div class="hero"><div class="n num">${pad(d.numero)}</div><div class="meta">${FORMATOS[d.formato]} · Navidad ${d.anio}</div></div>
    ${inv.reconfirmar ? `<div class="banda oro"><span class="ico">${I.reloj}</span><span><b>Tu parte ha cambiado</b><span class="muted">Desde que la confirmaste han cambiado el reparto o quién lo guarda. Revísalo y vuelve a confirmarla.</span></span></div>` : ''}
    ${numDe(x) ? `<div class="tuparte"><div class="card"><div class="k">${esc(x.nombre)}, juegas</div><div class="v num">${cent(jug(d, x))}</div><div class="small muted">${parteTxt(d, x)}</div></div>
    <div class="card"><div class="k">Si toca el Gordo</div><div class="v num">${fmtEur(Premios.parte(Premios.POR_BILLETE.gordo, fr(d, x)).neto)}</div><div class="small muted">netos para ti</div></div></div>`
    : `<div class="tuparte"><div class="card"><div class="k">${esc(x.nombre)}</div><div class="v num" style="font-size:18px;margin-top:6px">Lo guardas tú</div><div class="small muted">no juegas</div></div>
    <div class="card"><div class="k">Si toca el Gordo</div><div class="v num">${fmtEur(Premios.parte(Premios.POR_BILLETE.gordo, d.jugado_cent / s.precio_decimo_cent).neto)}</div><div class="small muted">netos para sus titulares</div></div></div>`}
    ${otros.length ? `<div class="lbl">Con</div><div class="grupo">${otros.map(y => `<div class="fila"><span class="avatar sm">${esc(inicial(y.nombre))}</span><span class="grow"><span class="t">${esc(y.nombre)}</span><span class="s" style="display:block">${numDe(y) ? cent(jug(d, y)) : 'No juega'}${y.es_custodio ? ' · lo guarda' : ''}</span></span></div>`).join('')}</div>` : ''}
    ${c ? `<p class="aviso-txt">${c.id === x.id ? '<b>Tú guardas el décimo físico.</b> Al confirmar te comprometes a no perderlo y a ir con el resto de titulares a cobrarlo, identificándoos todos como beneficiarios.' : `${esc(c.nombre)} guarda el décimo físico y se compromete a ir con el resto de titulares a cobrarlo.`}</p>` : ''}
    <p class="aviso-txt">Al confirmar queda constancia, con fecha y hora, ${numDe(x) ? 'de que juegas esta parte' : 'de que guardas el décimo'}. Te avisaremos si toca.</p>
    <div class="btns">${pie}</div>`);
  const resp = async ok => {
    try { await Net.call('nd_invitacion_responder', { p_token: token, p_acepto: ok }); vibra(); cerrarHoja(); toast(ok ? 'Participación confirmada' : 'Invitación rechazada', ok ? 'oro' : ''); await cargar(); }
    catch (e) { toast(errTxt(e)); }
  };
  $('#si', el) && ($('#si', el).onclick = () => resp(true));
  $('#no', el) && ($('#no', el).onclick = () => resp(false));
}

/* ───────────── Editor ───────────── */
let E = null;
function editor(d) {
  const me = yo();
  const s = sorteo(d ? d.anio : S.anio);
  E = d ? {
    id: d.id, anio: d.anio, numero: pad(d.numero), formato: d.formato, jugado_cent: d.jugado_cent, serie: d.serie || '', fraccion: d.fraccion || '',
    administracion: d.administracion || '', codigo: d.codigo || '', comprado_por: d.comprado_por || '', foto_path: d.foto_path, fotoBlob: null, fotoUrl: null,
    den: denDe(d),
    parts: d.participantes.filter(x => x.estado !== 'rechazado' || !x.es_yo).map(x => ({ id: x.id, nombre: x.nombre, email: x.email || '', num: numDe(x), es_custodio: x.es_custodio, es_yo: x.es_yo, estado: x.estado, amigo: x.amigo, clave: x.clave, solo: !x.es_yo && numDe(x) === 0 })),
    mas: !!(d.serie || d.fraccion || d.administracion || d.codigo || d.foto_path),
  } : {
    id: null, anio: s.anio, numero: '', formato: 'fisico', jugado_cent: s.precio_decimo_cent, serie: '', fraccion: '', administracion: '', codigo: '', comprado_por: me.nombre, foto_path: null, fotoBlob: null, fotoUrl: null,
    den: 1,
    parts: [{ id: null, nombre: me.nombre, email: me.email, num: 1, es_custodio: true, es_yo: true, estado: 'aceptado' }],
    mas: false,
  };
  const el = hoja(`<div class="hoja-top"><button class="lnk" data-cerrar>Cancelar</button><h3>${d ? 'Editar décimo' : 'Nuevo décimo'}</h3><button class="lnk" id="guardar" style="color:var(--tx)">Guardar</button></div><div id="ed"></div>`, 'full');
  pintarEditor(el);
  $('#guardar', el).onclick = () => guardar(el);
  if (!d) setTimeout(() => $('#numero', el) && $('#numero', el).focus(), 450);
}

function pintarEditor(el) {
  const s = sorteo(E.anio);
  const precio = s.precio_decimo_cent;
  const suma = E.parts.reduce((t, x) => t + (x.num || 0), 0);
  const centE = n => E.jugado_cent * n / E.den;
  const fisico = E.formato !== 'electronico';
  const iguales = repartoIgual();
  const usados = new Set(E.parts.map(x => x.nombre.toLowerCase()));
  // Cada amigo sale una sola vez, con el nombre que tú le diste si lo apuntaste con otro (un apodo, por ejemplo).
  const contactos = S.data.contactos || [];
  const amigos = (S.data.amigos || []).filter(a => !E.parts.some(x => x.amigo_id === a.id || x.clave === a.id))
    .map(a => { const c = contactos.find(c => c.amigo_id === a.id); return { ...a, nombre: c ? c.nombre : a.nombre, email: c ? c.email || '' : '' }; })
    .filter(a => !usados.has(a.nombre.toLowerCase()));
  const sugerencias = [...amigos.map(a => ({ nombre: a.nombre, email: a.email, amigo_id: a.id, avatar: a.avatar })), ...contactos.filter(c => !c.amigo_id && !usados.has(c.nombre.toLowerCase()) && !amigos.some(a => a.nombre.toLowerCase() === c.nombre.toLowerCase()))].slice(0, 14);
  const repetido = E.numero.length === 5 ? decimosDe(E.anio).filter(x => pad(x.numero) === E.numero && x.id !== E.id).length : 0;
  const scroll = el.scrollTop;
  const compradores = [...new Set([yo().nombre, ...E.parts.map(x => x.nombre)])].filter(Boolean);
  $('#ed', el).innerHTML = `
    <label class="numero-box" id="numbox">
      <input class="numero-oculto" id="numero" inputmode="numeric" pattern="[0-9]*" maxlength="5" value="${esc(E.numero)}" autocomplete="off" aria-label="Número del décimo">
      <span class="slots num" id="slots" aria-hidden="true">${casillas()}</span>
    </label>
    <div class="ayuda" id="ayuda">${E.numero.length < 5 ? 'Las 5 cifras del número' : repetido ? `Ya tienes ${repetido === 1 ? 'otro décimo' : repetido + ' décimos'} de este número` : 'Navidad ' + E.anio}</div>
    <div class="seg" id="formato">${Object.entries({ fisico: 'Físico', electronico: 'Online', participacion: 'Participación' }).map(([k, v]) => `<button data-f="${k}" class="${E.formato === k ? 'on' : ''}">${v}</button>`).join('')}</div>
    ${E.formato === 'participacion' ? `<div class="grupo" style="margin-top:12px"><div class="fila"><span class="grow"><span class="t">Importe jugado</span><span class="s" style="display:block">Sin el donativo, de ${cent(precio)}</span></span><span class="importe"><input id="jugado" inputmode="decimal" value="${(E.jugado_cent / 100).toString().replace('.', ',')}" aria-label="Importe jugado"><span class="muted">€</span></span></div></div>` : ''}

    <div class="lbl">¿Quién juega?<span class="muted">${E.formato === 'participacion' ? cent(E.jugado_cent) + ' en total' : 'el décimo vale ' + cent(precio)}</span></div>
    <div class="grupo" id="parts">
      ${E.parts.map((x, i) => `<div class="fila" data-i="${i}">
        <span class="avatar sm">${esc(inicial(x.nombre))}</span>
        <span class="grow">${x.es_yo ? `<span class="t">${esc(x.nombre)} <span class="muted">(tú)</span></span>` : (x.amigo_id || x.amigo) ? `<span class="t">${esc(x.nombre)}</span><span class="s" style="display:block;color:var(--oro-tx)">Amigo · le llega en la app</span>` : `<input class="campo" data-k="nombre" value="${esc(x.nombre)}" placeholder="Nombre" style="font-weight:600"><input class="campo small" data-k="email" type="email" value="${esc(x.email)}" placeholder="Su correo (opcional)" autocapitalize="off">`}
          ${x.estado === 'aceptado' && !x.es_yo ? '<span class="estado-p ok small">Confirmado · si cambias su parte tendrá que volver a confirmarla</span>' : ''}</span>
        ${x.solo ? '<button class="chip" data-juega title="Tocar para que también juegue">No juega · lo guarda</button>' : `<span class="importe"><input data-k="importe" inputmode="decimal" value="${x.num ? (Math.floor(centE(x.num) + 1e-6) / 100).toString().replace('.', ',') : ''}" placeholder="0"><span class="muted">€</span></span>`}
        <button class="quitar" data-q="${i}" aria-label="Quitar">${I.x}</button>
      </div>`).join('')}
      <div class="fila"><span class="avatar sm" style="background:transparent;border:1.5px dashed var(--tx3);color:var(--tx2)">${I.mas.replace('<svg', '<svg width="16" height="16"')}</span><input class="campo grow" id="nuevo-p" placeholder="Añadir persona" autocomplete="off" enterkeyhint="done"></div>
      ${sugerencias.length ? `<div class="sugerencias">${sugerencias.map(c => `<button data-s="${esc(c.nombre)}" data-e="${esc(c.email || '')}" data-a="${esc(c.amigo_id || '')}" class="${c.amigo_id ? 'amigo' : ''}">${c.amigo_id ? `<span class="avatar xs" style="border:0;width:20px;height:20px">${c.avatar ? `<img src="${esc(c.avatar)}" alt="" referrerpolicy="no-referrer">` : esc(inicial(c.nombre))}</span>` : ''}${esc(c.nombre)}</button>`).join('')}</div>` : ''}
      <div class="reparto ${suma > E.den ? 'mal' : ''}"><span>${suma > E.den ? `Os pasáis ${cent(centE(suma - E.den))}` : suma < E.den ? `Sin repartir: ${cent(centE(E.den - suma))}` : iguales && jugadores().length > 1 ? `Todo repartido · ${fraccionTxt(1, jugadores().length)} exacto cada uno` : 'Todo repartido'}</span>${jugadores().length > 1 && !iguales ? '<button class="lnk" id="iguales" style="padding:0;color:var(--tx)">A partes iguales</button>' : ''}</div>
    </div>

    ${fisico ? `<div class="lbl">¿Quién lo guarda?<span class="muted">el responsable de no perderlo</span></div>
    <div class="chips" id="custodio">${E.parts.map((x, i) => `<button data-c="${i}" class="${x.es_custodio ? 'on' : ''}">${esc(x.es_yo ? 'Yo' : x.nombre || 'Sin nombre')}</button>`).join('')}${E.comprado_por && !E.parts.some(x => x.nombre.trim().toLowerCase() === E.comprado_por.trim().toLowerCase()) && E.comprado_por !== yo().nombre ? `<button data-cn="${esc(E.comprado_por)}">${esc(E.comprado_por)}</button>` : ''}<button data-cn="">Otra persona</button></div>
    ${E.parts.some(x => x.es_custodio) && E.parts.length > 1 ? `<p class="aviso-txt">Quien lo guarda se compromete a ir con el resto de titulares a cobrarlo, identificándose todos como beneficiarios.</p>` : ''}` : ''}

    <div class="lbl">¿Quién lo compró?</div>
    <div class="chips" id="comprador">${compradores.map(n => `<button data-n="${esc(n)}" class="${E.comprado_por === n ? 'on' : ''}">${esc(n === yo().nombre ? 'Yo' : n)}</button>`).join('')}<button data-n="__otro" class="${E.comprado_por && !compradores.includes(E.comprado_por) ? 'on' : ''}">${E.comprado_por && !compradores.includes(E.comprado_por) ? esc(E.comprado_por) : 'Otra persona'}</button></div>

    <button class="mas ${E.mas ? 'abierto' : ''}" id="mas"><span>Más datos del décimo</span>${I.chev}</button>
    ${E.mas ? `<div class="grupo">
      <div class="dos"><div class="field"><label>Serie</label><input class="campo num" data-c="serie" inputmode="numeric" value="${esc(E.serie)}" placeholder="—"></div><div class="field"><label>Fracción</label><input class="campo num" data-c="fraccion" inputmode="numeric" value="${esc(E.fraccion)}" placeholder="1-10"></div></div>
      <div class="field"><label>${E.formato === 'participacion' ? 'Entidad (peña, asociación…)' : 'Administración'}</label><input class="campo" data-c="administracion" value="${esc(E.administracion)}" placeholder="${E.formato === 'participacion' ? 'Peña El Bombo' : 'Nº 5 de Madrid, Doña Manolita…'}"></div>
      <div class="field"><label>${E.formato === 'electronico' ? 'Localizador' : E.formato === 'participacion' ? 'Nº de participación' : 'Código del décimo'}</label><input class="campo num" data-c="codigo" value="${esc(E.codigo)}" placeholder="—"></div>
    </div>
    <div class="lbl">Foto del décimo<span class="muted">se borra al acabar el plazo de cobro</span></div>
    <button class="foto" id="fotobox" type="button">${E.fotoUrl || E.foto_path ? `<img id="fotoimg" alt="">` : `<span style="display:flex;align-items:center;gap:8px">${I.foto.replace('<svg', '<svg width="22" height="22"')} Hacer foto del décimo</span>`}</button><input type="file" accept="image/*" id="fotoin" hidden>
    ${E.fotoUrl || E.foto_path ? '<button class="btn peligro" id="quitafoto">Quitar foto</button>' : ''}` : ''}
    <div style="height:40px"></div>`;
  el.scrollTop = scroll;
  const ed = $('#ed', el);
  const num = $('#numero', ed);
  const box = $('#numbox', ed);
  num.onfocus = () => box.classList.add('foco');
  num.onblur = () => box.classList.remove('foco');
  if (document.activeElement === num) box.classList.add('foco');
  num.oninput = () => {
    num.value = num.value.replace(/\D/g, '').slice(0, 5);
    const antes = E.numero.length;
    E.numero = num.value;
    $('#slots', ed).innerHTML = casillas();
    // Al completar las 5 cifras (o dejar de tenerlas) cambian la ayuda y «Guardar»: se repinta.
    if (E.numero.length === 5 || antes === 5) { pintarEditor(el); if (E.numero.length < 5) $('#numero', el).focus(); }
  };
  $$('#formato button', ed).forEach(b => b.onclick = () => {
    E.formato = b.dataset.f; vibra();
    if (E.formato === 'electronico') { E.parts = E.parts.filter(x => !x.solo); E.parts.forEach(x => x.es_custodio = false); }
    else if (!E.parts.some(x => x.es_custodio)) (E.parts.find(x => x.es_yo) || E.parts[0]).es_custodio = true;
    if (E.formato !== 'participacion') { const viejo = E.jugado_cent; E.jugado_cent = precio; if (viejo !== precio) repartir(); }
    pintarEditor(el);
  });
  // Importes: al tocarlos se seleccionan enteros, para escribir encima sin borrar.
  $$('input[inputmode=decimal]', ed).forEach(selTodo);
  $('#jugado', ed) && ($('#jugado', ed).onchange = e => { const v = Math.round(parseFloat(e.target.value.replace(',', '.')) * 100); if (v > 0 && v <= precio) { E.jugado_cent = v; repartir(); } repintarLuego(el); });
  $$('#parts [data-i]', ed).forEach(row => {
    const x = E.parts[+row.dataset.i];
    $$('input', row).forEach(inp => {
      inp.oninput = () => { if (inp.dataset.k === 'nombre') x.nombre = inp.value; if (inp.dataset.k === 'email') x.email = inp.value.trim(); if (inp.dataset.k === 'importe') { aCentimos(); x.num = Math.max(0, Math.round((parseFloat(inp.value.replace(',', '.')) || 0) * 100)); } };
      inp.onchange = () => repintarLuego(el);
    });
  });
  $$('[data-q]', ed).forEach(b => b.onclick = () => { const x = E.parts.splice(+b.dataset.q, 1)[0]; if (x.es_custodio && E.parts[0] && E.formato !== 'electronico') E.parts[0].es_custodio = true; if (E.parts.length) repartirSiIguales(); pintarEditor(el); });
  const np = $('#nuevo-p', ed);
  const anadir = (nombre, email = '', amigo_id = '') => {
    np.value = ''; nombre = nombre.trim(); if (!nombre) return;
    // Escrito a mano: si es alguien conocido con ese nombre, se enlaza a su cuenta.
    if (!amigo_id) {
      const c = (S.data.contactos || []).find(c => c.nombre.toLowerCase() === nombre.toLowerCase());
      const a = (S.data.amigos || []).find(a => a.nombre.toLowerCase() === nombre.toLowerCase());
      amigo_id = (c && c.amigo_id) || (a && a.id) || '';
      email = email || (c && c.email) || '';
    }
    if (E.parts.some(x => x.nombre.trim().toLowerCase() === nombre.toLowerCase())) return toast(`${nombre} ya está en el décimo`);
    if (amigo_id && E.parts.some(x => x.amigo_id === amigo_id || x.clave === amigo_id)) return toast(`${nombre} ya está en el décimo con otro nombre`); const eran = repartoIgual(); E.parts.push({ id: null, nombre, email, amigo_id: amigo_id || null, num: 0, es_custodio: false, es_yo: false, estado: 'pendiente' }); if (eran || jugadores().length === 1) repartir(); vibra(); pintarEditor(el); setTimeout(() => $('#nuevo-p', el).focus(), 30); };
  np.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); anadir(np.value); } };
  np.onchange = () => anadir(np.value);
  $$('[data-s]', ed).forEach(b => b.onclick = () => anadir(b.dataset.s, b.dataset.e, b.dataset.a));
  $('#iguales', ed) && ($('#iguales', ed).onclick = () => { repartir(); vibra(); pintarEditor(el); });
  // Quien solo lo guardaba pasa a jugar: entra en el reparto (a partes iguales si ya lo estaba).
  $$('[data-juega]', ed).forEach(b => b.onclick = () => {
    const x = E.parts[+b.closest('[data-i]').dataset.i];
    const eran = repartoIgual();
    x.solo = false; x.num = 0;
    if (eran) repartir();
    vibra(); pintarEditor(el);
  });
  $$('#custodio [data-c]', ed).forEach(b => b.onclick = () => { E.parts.forEach((x, i) => x.es_custodio = i === +b.dataset.c); vibra(); pintarEditor(el); });
  // Lo guarda alguien que no juega: entra como «solo lo guarda» (0 €) y no cambia el reparto.
  $$('#custodio [data-cn]', ed).forEach(b => b.onclick = () => {
    const n = (b.dataset.cn || prompt('¿Quién guarda el décimo?') || '').trim();
    if (!n) return;
    if (E.parts.some(x => x.nombre.trim().toLowerCase() === n.toLowerCase())) return toast(`${n} ya está en el décimo`);
    E.parts.forEach(x => x.es_custodio = false);
    E.parts.push({ id: null, nombre: n, email: '', num: 0, solo: true, es_custodio: true, es_yo: false, estado: 'pendiente' });
    vibra(); pintarEditor(el);
  });
  $$('#comprador button', ed).forEach(b => b.onclick = () => {
    if (b.dataset.n === '__otro') { const n = prompt('¿Quién lo compró?', E.comprado_por && !compradores.includes(E.comprado_por) ? E.comprado_por : ''); if (n && n.trim()) E.comprado_por = n.trim(); }
    else E.comprado_por = E.comprado_por === b.dataset.n ? '' : b.dataset.n;
    vibra(); pintarEditor(el);
  });
  $('#mas', ed).onclick = () => { E.mas = !E.mas; pintarEditor(el); };
  $$('[data-c]', ed).forEach(inp => { if (inp.tagName === 'INPUT' || inp.tagName === 'TEXTAREA') inp.oninput = () => { E[inp.dataset.c] = inp.value; }; });
  const fi = $('#fotoin', ed);
  if (fi) {
    fi.onchange = async () => { const f = fi.files[0]; if (!f) return; try { E.fotoBlob = await reducir(f); E.fotoUrl = URL.createObjectURL(E.fotoBlob); pintarEditor(el); } catch (e) { toast('No se ha podido leer la foto'); } };
    // La cámara propia enseña un marco con la forma del décimo y guarda solo lo de dentro.
    $('#fotobox', ed).onclick = () => {
      if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) return fi.click();
      camara(() => fi.click()).then(b => { if (!b) return; E.fotoBlob = b; E.fotoUrl = URL.createObjectURL(b); pintarEditor(el); });
    };
    const img = $('#fotoimg', ed);
    if (img) { if (E.fotoUrl) img.src = E.fotoUrl; else Net.urlFoto(E.foto_path).then(u => { if (u) img.src = u; }); }
  }
  $('#quitafoto', ed) && ($('#quitafoto', ed).onclick = () => { E.fotoBlob = null; E.fotoUrl = null; E.quitarFoto = E.foto_path; E.foto_path = null; pintarEditor(el); });
  $('#guardar', el).disabled = !(E.numero.length === 5 && E.parts.length && suma <= E.den && E.parts.every(x => x.nombre.trim()));
  $('#guardar', el).style.opacity = $('#guardar', el).disabled ? .35 : 1;
}

// Repinta el editor tras un cambio sin comerse el toque que lo provocó: si se repinta en el
// mismo instante en que se toca otro botón, ese botón desaparece bajo el dedo y el toque se pierde.
function repintarLuego(el) {
  setTimeout(() => {
    if (!document.body.contains(el) || !E) return;
    const a = document.activeElement;
    if (a && a.tagName === 'INPUT' && el.contains(a) && a.id !== 'numero') return; // escribiendo en otro campo: ya repintará su cambio
    pintarEditor(el);
  }, 350);
}

// Selecciona todo el contenido al enfocar (en iOS, select() solo funciona tras el foco y hay que
// impedir que el primer toque mueva el cursor y deshaga la selección).
function selTodo(inp) {
  let recien = false;
  inp.addEventListener('focus', () => { recien = true; setTimeout(() => { try { inp.setSelectionRange(0, inp.value.length); } catch (e) { inp.select(); } }, 0); });
  inp.addEventListener('mouseup', e => { if (recien) { e.preventDefault(); recien = false; } });
  inp.addEventListener('touchend', () => { if (recien) setTimeout(() => { try { inp.setSelectionRange(0, inp.value.length); } catch (e) {} recien = false; }, 0); });
}

// Cámara dentro de la app con un marco del tamaño de un décimo (≈ 15,7 × 7,9 cm, 2:1). Al disparar
// se recorta exactamente lo que queda dentro del marco. «Galería» abre el selector de fotos.
function camara(galeria) {
  return new Promise(resolve => {
    const ov = document.createElement('div'); ov.className = 'camara';
    ov.innerHTML = `<video playsinline muted autoplay></video>
      <div class="marco"><i></i><i></i><i></i><i></i></div>
      <div class="cam-top"><button class="icobtn" data-x aria-label="Cerrar">${I.x}</button></div>
      <p class="cam-txt">Encaja el décimo dentro del marco</p>
      <div class="cam-bar"><button class="cam-lnk" data-gal>Galería</button><button class="disparo" data-shot aria-label="Hacer la foto"></button><span class="cam-lnk"></span></div>`;
    document.body.append(ov);
    let stream = null;
    const fin = r => { if (stream) stream.getTracks().forEach(t => t.stop()); ov.remove(); resolve(r); };
    $('[data-x]', ov).onclick = () => fin(null);
    $('[data-gal]', ov).onclick = () => { fin(null); galeria(); };   // mismo toque: iOS deja abrir el selector
    const v = $('video', ov);
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } }, audio: false })
      .then(st => { stream = st; v.srcObject = st; return v.play(); })
      .catch(() => { $('.cam-txt', ov).textContent = 'Sin acceso a la cámara. Puedes elegir una foto de la galería.'; $('[data-shot]', ov).disabled = true; });
    $('[data-shot]', ov).onclick = () => {
      const vw = v.videoWidth, vh = v.videoHeight; if (!vw) return;
      const caja = v.getBoundingClientRect(), m = $('.marco', ov).getBoundingClientRect();
      const k = Math.max(caja.width / vw, caja.height / vh);                       // el vídeo se ve con object-fit: cover
      const ox = (caja.width - vw * k) / 2, oy = (caja.height - vh * k) / 2;
      const sx = (m.left - caja.left - ox) / k, sy = (m.top - caja.top - oy) / k, sw = m.width / k, sh = m.height / k;
      const red = Math.min(1, 2000 / sw);
      const c = document.createElement('canvas'); c.width = Math.round(sw * red); c.height = Math.round(sh * red);
      c.getContext('2d').drawImage(v, sx, sy, sw, sh, 0, 0, c.width, c.height);
      vibra(); ov.classList.add('flash');
      c.toBlob(b => setTimeout(() => fin(b), 120), 'image/jpeg', 0.88);
    };
  });
}

// Las 5 casillas del número: lo escrito, y ceros tenues en las que faltan. La casilla
// siguiente lleva el cursor (una raya que parpadea debajo, sin tapar la cifra).
function casillas() {
  return [0, 1, 2, 3, 4].map(i => `<span class="slot ${E.numero[i] !== undefined ? 'lleno' : ''} ${i === E.numero.length ? 'cursor' : ''}">${E.numero[i] ?? '0'}</span>`).join('');
}

// A partes iguales, en fracciones exactas: con tres, 1/3 cada uno (nada de 6,67 + 6,67 + 6,66).
// Quien «solo lo guarda» no entra en el reparto.
function jugadores() { return E.parts.filter(x => !x.solo); }
function repartir() {
  const js = jugadores(); if (!js.length) return;
  E.den = js.length; E.parts.forEach(x => x.num = x.solo ? 0 : 1);
}
function repartirSiIguales() { repartir(); }
function repartoIgual() { const js = jugadores(); if (!js.length) return false; const v = js.map(x => x.num || 0); return v.every(n => n === v[0]) && v[0] > 0 && v.reduce((a, b) => a + b, 0) === E.den; }
// Al escribir euros a mano, el reparto pasa a céntimos.
function aCentimos() { if (E.den === E.jugado_cent) return; E.parts.forEach(x => x.num = Math.floor(E.jugado_cent * x.num / E.den + 1e-6)); E.den = E.jugado_cent; }

async function reducir(file, max = 1600) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
}

async function guardar(el) {
  const btn = $('#guardar', el);
  if (btn.disabled) return;
  btn.disabled = true; btn.textContent = 'Guardando…';
  const p = {
    id: E.id, anio: E.anio, numero: +E.numero, formato: E.formato, jugado_cent: E.jugado_cent,
    serie: E.serie ? +E.serie : '', fraccion: E.fraccion ? +E.fraccion : '', administracion: E.administracion, codigo: E.codigo, comprado_por: E.comprado_por,
    reparto_den: E.den,
    participantes: E.parts.map(x => ({ id: x.id, nombre: x.nombre.trim(), email: x.email, amigo_id: x.amigo_id || null, reparto_num: x.num, importe_cent: Math.floor(E.jugado_cent * x.num / E.den + 1e-6), es_custodio: E.formato !== 'electronico' && x.es_custodio, es_yo: x.es_yo })),
  };
  if (E.quitarFoto) p.foto_path = '';
  try {
    let d = await Net.call('nd_decimo_guardar', { p });
    if (E.quitarFoto) Net.borrarFoto(E.quitarFoto).catch(() => {});
    if (E.fotoBlob) {
      try { const vieja = E.foto_path; const path = await Net.subirFoto(d.id, E.fotoBlob); if (vieja) Net.borrarFoto(vieja).catch(() => {}); d = await Net.call('nd_decimo_guardar', { p: { ...p, id: d.id, foto_path: path, reparto_den: d.reparto_den, participantes: d.participantes.map(x => ({ id: x.id, nombre: x.nombre, email: x.email, reparto_num: x.reparto_num, es_custodio: x.es_custodio, es_yo: x.es_yo })) } }); }
      catch (e) { toast('El décimo se ha guardado, pero no la foto'); }
    }
    vibra();
    Net.avisarInvitados(d.id).catch(() => {});
    const nuevo = !E.id;
    E = null;
    cerrarHoja();
    await cargar();
    const pend = d.participantes.filter(x => !x.es_yo && x.estado === 'pendiente');
    if (pend.length && (nuevo || pend.some(x => !x.aceptado_at))) setTimeout(() => invitar(d.id), 380);
    else toast(nuevo ? 'Décimo apuntado' : 'Cambios guardados');
  } catch (e) {
    btn.disabled = false; btn.textContent = 'Guardar';
    toast(errTxt(e));
  }
}

/* ───────────── Ajustes ───────────── */
function aplicarTema() {
  const t = localStorage.getItem('nd_tema') || 'sistema';
  if (t === 'sistema') document.documentElement.removeAttribute('data-tema'); else document.documentElement.dataset.tema = t;
  const oscuro = t === 'oscuro' || (t === 'sistema' && matchMedia('(prefers-color-scheme: dark)').matches);
  $('meta[name=theme-color]').content = oscuro ? '#0C0B0F' : '#F4F3EF';
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', aplicarTema);

const pushPosible = () => typeof VAPID_PUBLIC === 'string' && VAPID_PUBLIC.length > 20 && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function pedirAvisos() {
  if (localStorage.getItem('nd_avisos_no')) return false;
  if (pushPosible()) return Notification.permission === 'default';
  return esIOS() && !instalada() && typeof VAPID_PUBLIC === 'string' && VAPID_PUBLIC.length > 20;
}
const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4); const b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function activarAvisos() {
  if (!pushPosible()) {
    if (esIOS() && !instalada()) return hoja(`<div class="hoja-top"><h3>Avisos en iPhone</h3><button class="icobtn" data-cerrar>${I.x}</button></div><p>Para recibir avisos en iPhone, añade la app a la pantalla de inicio:</p><ol class="muted" style="line-height:1.8"><li>Pulsa <b>Compartir</b> en Safari.</li><li>Elige <b>Añadir a pantalla de inicio</b>.</li><li>Abre la app desde el icono y activa los avisos.</li></ol><div class="btns"><button class="btn sec" data-cerrar>Entendido</button></div>`);
    return toast('Este navegador no admite avisos');
  }
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { localStorage.setItem('nd_avisos_no', '1'); render(); return toast('Sin permiso para avisos'); }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID_PUBLIC) });
    await Net.call('nd_push_guardar', { p_sub: sub.toJSON() });
    localStorage.setItem('nd_avisos', '1');
    toast('Avisos activados', 'oro'); render();
  } catch (e) { toast('No se han podido activar los avisos'); }
}
async function desactivarAvisos() {
  try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) { await Net.call('nd_push_borrar', { p_endpoint: sub.endpoint }); await sub.unsubscribe(); } } catch (e) {}
  localStorage.removeItem('nd_avisos');
}

function ajustes() {
  const me = yo();
  const t = localStorage.getItem('nd_tema') || 'sistema';
  const avisos = pushPosible() && Notification.permission === 'granted' && localStorage.getItem('nd_avisos');
  const el = hoja(`<div class="hoja-top"><h3>Ajustes</h3><button class="icobtn" data-cerrar>${I.x}</button></div>
    <div style="display:flex;align-items:center;gap:14px;margin:8px 4px 4px"><span class="avatar" style="width:56px;height:56px;font-size:20px">${me.avatar ? `<img src="${esc(me.avatar)}" alt="" referrerpolicy="no-referrer">` : esc(inicial(me.nombre))}</span><div><div style="font-weight:700;font-size:18px">${esc(me.nombre)}</div><div class="muted small">${esc(me.email || '')}</div></div></div>
    <div class="lbl">Tu nombre<span class="muted">así te ven los demás</span></div>
    <div class="grupo"><div class="field"><input class="campo" id="nombre" value="${esc(me.nombre)}" maxlength="60"></div></div>
    <div class="lbl">Aspecto</div>
    <div class="seg" id="tema">${[['sistema', 'Sistema'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([k, v]) => `<button data-t="${k}" class="${t === k ? 'on' : ''}">${v}</button>`).join('')}</div>
    <div class="lbl">Avisos</div>
    <div class="grupo"><label class="fila"><span class="grow"><span class="t">Premios y plazos</span><span class="s" style="display:block">Si tu décimo tiene premio y antes de que caduque</span></span><span class="toggle"><input type="checkbox" id="push" ${avisos ? 'checked' : ''}><span></span></span></label>
    ${avisos ? '<button class="fila lnk" id="prueba" style="width:100%;text-align:left;color:var(--tx)">Enviar un aviso de prueba</button>' : ''}</div>
    <div class="lbl">Apuntar muchos de golpe</div>
    <div class="grupo"><button class="fila" id="importar-aj" style="width:100%;text-align:left"><span class="grow"><span class="t">Importar varios décimos</span><span class="s" style="display:block">Desde fotos, con ChatGPT, Claude o Gemini</span></span><span style="color:var(--tx3);width:18px">${I.chev.replace('<svg', '<svg style="transform:rotate(-90deg)"')}</span></button></div>
    <div class="btns"><button class="btn" id="compartir-app">${I.compartir} Compartir la app</button><button class="btn sec" id="salir">Cerrar sesión</button></div>
    <p class="fuente">Los resultados se comprueban solos con la lista de RTVE, con unos minutos de retraso, durante el sorteo. Antes de cobrar, compruébalo en loteriasyapuestas.es.<br>El plazo para cobrar es de 3 meses desde el día siguiente al sorteo.</p>`);
  $('#nombre', el).onchange = async e => { try { await Net.call('nd_perfil_nombre', { p_nombre: e.target.value }); S.data.me.nombre = e.target.value.trim(); render(); toast('Nombre guardado'); } catch (er) { toast(errTxt(er)); } };
  $$('#tema button', el).forEach(b => b.onclick = () => { localStorage.setItem('nd_tema', b.dataset.t); aplicarTema(); $$('#tema button', el).forEach(x => x.classList.toggle('on', x === b)); vibra(); });
  $('#push', el).onchange = async e => { if (e.target.checked) { localStorage.removeItem('nd_avisos_no'); await activarAvisos(); } else { await desactivarAvisos(); toast('Avisos desactivados'); } ajustes(); };
  $('#prueba', el) && ($('#prueba', el).onclick = async () => { try { const r = await Net.pushPrueba(); toast(r && r.enviados ? 'Aviso enviado' : 'No hay ningún dispositivo suscrito'); } catch (e) { toast('No se ha podido enviar'); } });
  $('#compartir-app', el).onclick = compartirApp;
  $('#importar-aj', el).onclick = importar;
  $('#salir', el).onclick = async () => { await desactivarAvisos(); await Net.signOut(); location.reload(); };
}

/* ───────────── Celebración ───────────── */
function celebrar() {
  const visto = JSON.parse(localStorage.getItem('nd_vistos') || '{}');
  const nuevos = S.data.decimos.filter(d => d.premio_billete && d.premio_billete > (visto[d.id] || 0) && (sorteo(d.anio) || {}).abierto);
  if (!nuevos.length) return;
  nuevos.forEach(d => visto[d.id] = d.premio_billete);
  localStorage.setItem('nd_vistos', JSON.stringify(visto));
  const top = nuevos.sort((a, b) => b.premio_billete - a.premio_billete)[0];
  const pr = premioDe(top);
  toast(`¡El ${pad(top.numero)} tiene premio! ${pr.mio ? 'Te llevas ' + fmtEur(pr.mio.neto) : fmtEur(pr.alDecimo) + ' al décimo'}`, 'oro');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('div'); c.className = 'confeti';
  const col = ['#FFD75E', '#F2A900', '#FFFFFF', '#3DD68C', '#FF8A5B'];
  for (let i = 0; i < 70; i++) { const p = document.createElement('i'); p.style.left = Math.random() * 100 + '%'; p.style.background = col[i % col.length]; p.style.animationDelay = Math.random() * .6 + 's'; p.style.transform = `rotate(${Math.random() * 360}deg)`; c.append(p); }
  document.body.append(c); setTimeout(() => c.remove(), 3600);
}

boot();
