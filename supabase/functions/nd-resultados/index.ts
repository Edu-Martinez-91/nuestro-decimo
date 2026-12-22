// Nuestro décimo — resultados del Sorteo de Navidad y avisos push.
//
// La llama pg_cron (cabecera x-nd-cron) cada minuto durante el sorteo y una vez
// al día el resto de la temporada. Pasado el plazo de cobro, borra las fotos. También la puede llamar un usuario con su
// sesión para recibir una notificación de prueba ({"accion":"prueba"}).
//
// Fuente: espejo público de los resultados de RTVE en
// api-loteria.pabloclementeperez.com (euros por billete de 10 décimos).
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const FUENTE = "https://api-loteria.pabloclementeperez.com/output/";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const CRON = Deno.env.get("ND_CRON_SECRET") ?? "";
const VAPID_PUB = Deno.env.get("ND_VAPID_PUBLIC") ?? "";
const VAPID_PRIV = Deno.env.get("ND_VAPID_PRIVATE") ?? "";
const SITIO = (Deno.env.get("ND_SITE_URL") ?? "https://nuestro-decimo.netlify.app/").replace(/\/?$/, "/");
const VAPID_SUBJECT = Deno.env.get("ND_VAPID_SUBJECT") ?? SITIO;
// Correo (opcional): Brevo, con un remitente verificado. Sin clave, solo hay avisos en la app.
const BREVO_KEY = Deno.env.get("ND_BREVO_KEY") ?? "";
const MAIL_FROM = Deno.env.get("ND_MAIL_FROM") ?? "";
if (VAPID_PUB && VAPID_PRIV) webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUB, VAPID_PRIV);

// Mínimo por billete de cada premio mayor, en el orden de numero1..numero13 del resumen.
const MAYORES = [4_000_000, 1_250_000, 500_000, 200_000, 200_000, ...Array(8).fill(60_000)];

// El sorteo se canta en tablas de 200 bolas de premio: 1.807 bolas, 10 tablas (la última, de 7).
const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
const BOLAS = 1807, POR_TABLA = 200, TABLAS = Math.ceil(BOLAS / POR_TABLA);

// Bolas de premio ya cantadas = números que han salido del bombo. La lista también trae los
// premios derivados (aproximaciones, centenas, dos últimas cifras, reintegros): se descuentan,
// y cuenta como cantado el número con premio mayor o al que le queda al menos una pedrea.
function bolasCantadas(res: Record<string, number>, lista: Record<string, string>) {
  const m = [1, 2, 3, 4, 5].map((k) => res[`n${k}`]);
  const mayores = [...m, ...[6, 7, 8, 9, 10, 11, 12, 13].map((k) => res[`n${k}`])].filter((x) => x >= 0);
  const hay = (x: number) => Number.isFinite(x) && x >= 0;
  const vecino = (a: number, b: number) => (a + 1) % 100000 === b || (b + 1) % 100000 === a;
  const APROX = [20_000, 12_500, 9_600];
  let n = 0;
  for (const [k, v] of Object.entries(lista)) {
    if (!/^\d{1,5}$/.test(k)) continue;
    const num = Number(k);
    let resto = Number(v);
    if (!(resto > 0)) continue;
    if (mayores.includes(num)) { n++; continue; }
    m.slice(0, 3).forEach((x, i) => { if (hay(x) && vecino(num, x)) resto -= APROX[i]; });
    m.forEach((x) => { if (hay(x) && Math.floor(x / 100) === Math.floor(num / 100)) resto -= 1000; });
    m.slice(0, 3).forEach((x) => { if (hay(x) && x % 100 === num % 100) resto -= 1000; });
    if (hay(m[0]) && m[0] % 10 === num % 10) resto -= 200;
    if (resto >= 1000) n++;
  }
  return Math.min(BOLAS, n);
}

// Aviso al terminar cada tabla, a quien tiene décimos ese año. Misma etiqueta: cada aviso
// sustituye al anterior en el móvil en vez de acumularse.
async function avisarTabla(anio: number, antes: number, ahora: number) {
  const tAntes = Math.floor(antes / POR_TABLA), tAhora = Math.floor(ahora / POR_TABLA);
  const fin = ahora >= BOLAS && antes < BOLAS;
  if (tAhora <= tAntes && !fin) return null;
  const { data: decs } = await sb.from("nd_decimos").select("id, creado_por").eq("anio", anio);
  const ids = (decs ?? []).map((d) => d.id);
  const { data: parts } = ids.length
    ? await sb.from("nd_participantes").select("user_id").in("decimo_id", ids).eq("estado", "aceptado").not("user_id", "is", null)
    : { data: [] };
  const usuarios = [...new Set([...(decs ?? []).map((d) => d.creado_por), ...(parts ?? []).map((p) => p.user_id)])];
  const quedan = TABLAS - tAhora;
  const titulo = fin ? "Ha terminado el sorteo" : `Tabla ${tAhora} de ${TABLAS} terminada`;
  const cuerpo = fin
    ? `Ya han salido los ${miles(BOLAS)} premios. Mira cómo han quedado tus décimos.`
    : `${quedan === 1 ? `Queda la última, con ${BOLAS - tAhora * POR_TABLA} bolas` : `Quedan ${quedan} tablas`} · ${miles(ahora)} de ${miles(BOLAS)} premios cantados.`;
  return await enviar(usuarios.map((u) => ({ user_id: u, decimo_id: null, titulo, cuerpo, tag: "nd-tabla" })));
}

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function leer(nombre: string) {
  const r = await fetch(`${FUENTE}${nombre}?t=${Date.now()}`, { signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`${nombre}: HTTP ${r.status}`);
  return await r.json();
}

// La lista solo se acepta si es de este sorteo y cuadra con el resumen: así no se
// cuelan los datos del año anterior que el espejo mantiene publicados hasta el sorteo.
function validar(anio: number, resumen: Record<string, number>, lista: Record<string, string>) {
  const inicio = Date.parse(`${anio}-12-22T00:00:00+01:00`) / 1000;
  if (!resumen || Number(resumen.timestamp) < inicio) return "resumen de otro sorteo";
  const mayores = new Map<number, number>();
  for (let k = 1; k <= 13; k++) {
    const n = Number(resumen[`numero${k}`]);
    if (Number.isFinite(n) && n > 0) mayores.set(n, MAYORES[k - 1]);
  }
  for (const [n, min] of mayores) {
    const v = Number(lista[String(n)] ?? 0);
    if (v && v < min) return `el ${n} del resumen no cuadra con la lista`;
  }
  for (const [k, v] of Object.entries(lista)) {
    if (!/^\d{1,5}$/.test(k)) continue;
    const n = Number(k);
    if (Number(v) >= 60_000 && !mayores.has(n) && !(n === 0 && Object.values(resumen).includes(0))) {
      return `premio mayor ${k} que no está en el resumen`;
    }
  }
  return null;
}

async function enviar(avisos: { user_id: string; decimo_id: string | null; titulo: string; cuerpo: string; url?: string; tag?: string }[]) {
  if (!avisos.length || !VAPID_PRIV) return { enviados: 0, fallidos: 0 };
  const usuarios = [...new Set(avisos.map((a) => a.user_id))];
  const { data: subs } = await sb.from("nd_push").select("endpoint, user_id, sub").in("user_id", usuarios);
  let enviados = 0, fallidos = 0;
  await Promise.all(avisos.flatMap((a) =>
    (subs ?? []).filter((s) => s.user_id === a.user_id).map(async (s) => {
      const payload = JSON.stringify({
        title: a.titulo, body: a.cuerpo, tag: a.tag ?? a.decimo_id ?? "nd",
        url: a.url ?? (a.decimo_id ? `./#d=${a.decimo_id}` : "./"),
      });
      try {
        await webpush.sendNotification(s.sub, payload, { TTL: 86_400, urgency: "high" });
        enviados++;
      } catch (e) {
        fallidos++;
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await sb.from("nd_push").delete().eq("endpoint", s.endpoint);
      }
    })
  ));
  return { enviados, fallidos };
}

const eur = (c: number) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
const pad = (n: number) => String(n).padStart(5, "0");
const escH = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

async function correo(para: string, nombre: string, asunto: string, html: string, texto: string) {
  if (!BREVO_KEY || !MAIL_FROM || !para) return false;
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": BREVO_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name: "Nuestro décimo", email: MAIL_FROM }, to: [{ email: para, name: nombre }], subject: asunto, htmlContent: html, textContent: texto }),
  });
  return r.ok;
}

type Inv = { id: string; nombre: string; token: string; importe_cent: number; pct: number; reconfirmar: boolean; es_custodio: boolean; invitado_id: string | null; email: string | null; numero: number; anio: number; formato: string; creador: string; precio: number };

// Invitaciones nuevas de un décimo: push si es amigo con cuenta, correo si hay dirección.
async function avisarInvitados(decimo: string, user: string) {
  const { data, error } = await sb.rpc("nd_invitaciones_por_avisar", { p_decimo: decimo, p_user: user });
  if (error) throw new Error(error.message);
  const invs = (data ?? []) as Inv[];
  let correos = 0;
  const push = invs.filter((i) => i.invitado_id).map((i) => ({
    user_id: i.invitado_id!, decimo_id: null,
    titulo: i.reconfirmar ? `${i.creador} ha cambiado tu parte del ${pad(i.numero)}` : `${i.creador} te ha incluido en el ${pad(i.numero)}`,
    cuerpo: i.reconfirmar
      ? `Ahora ${i.importe_cent > 0 ? `juegas ${eur(i.importe_cent)}` : "lo guardas tú sin jugar"}. Vuelve a confirmarla en la app.`
      : `Navidad ${i.anio} · ${i.importe_cent > 0 ? `juegas ${eur(i.importe_cent)}` : "lo guardas tú"}. Confírmalo en la app.`,
    url: `./#i=${i.token}`,
  }));
  for (const i of invs) {
    if (!i.email) continue;
    const url = `${SITIO}#i=${i.token}`;
    const pct = Number(i.pct);
    const custodio = i.es_custodio ? "<p style=\"margin:0 0 16px;color:#6E6C75\">Tú guardarás el décimo físico: al confirmar te comprometes a no perderlo y a ir con el resto de titulares a cobrarlo.</p>" : "";
    const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:480px;margin:auto;padding:28px;color:#111015">
      <p style="margin:0 0 8px;color:#6E6C75">${i.reconfirmar ? `${escH(i.creador)} ha cambiado tu parte de este décimo de la Lotería de Navidad ${i.anio} desde que la confirmaste` : `${escH(i.creador)} te ha incluido en un décimo de la Lotería de Navidad ${i.anio}`}</p>
      <p style="font-size:44px;font-weight:800;letter-spacing:.06em;margin:8px 0">${pad(i.numero)}</p>
      <p style="font-size:18px;margin:0 0 16px">${i.importe_cent > 0 ? `Juegas <b>${eur(i.importe_cent)}</b> (${String(pct).replace(".", ",")} % del décimo).` : "Te ha apuntado como la persona que <b>guarda el décimo</b>."}</p>
      ${custodio}
      <p style="margin:24px 0"><a href="${url}" style="background:#F2A900;color:#111015;padding:14px 22px;border-radius:14px;text-decoration:none;font-weight:700">Confirmar mi parte</a></p>
      <p style="color:#A3A1AA;font-size:13px">Entra con tu cuenta de Google. Al confirmar queda constancia, con fecha y hora, y te avisaremos si toca.</p></div>`;
    const texto = `${i.creador} te ha incluido en el décimo ${pad(i.numero)} de la Lotería de Navidad ${i.anio}: ${i.importe_cent > 0 ? `juegas ${eur(i.importe_cent)} (${String(pct).replace(".", ",")} %)` : "eres quien lo guarda"}.\n\nConfírmalo aquí: ${url}`;
    const asunto = i.reconfirmar ? `Ha cambiado tu parte del décimo ${pad(i.numero)}` : `Tu parte del décimo ${pad(i.numero)}`;
    if (await correo(i.email, i.nombre, asunto, html.replace("Confirmar mi parte", i.reconfirmar ? "Confirmar mi nueva parte" : "Confirmar mi parte"), texto)) correos++;
  }
  return { invitaciones: invs.length, correos, push: await enviar(push) };
}

async function actualizar() {
  const estado = await leer("LoteriaNavidadCurrentStatus.json");
  const anio = Number(estado.year);
  const st = Number(estado.status);
  const salida: Record<string, unknown> = { anio, estado: st };
  let avisos: any[] = [];
  if (anio && st >= 1) {
    const [resumen, lista] = await Promise.all([leer("LoteriaNavidadResumen.json"), leer("LoteriaNavidad.json")]);
    const fallo = validar(anio, resumen, lista);
    const res: Record<string, number> = {};
    for (let k = 1; k <= 13; k++) res[`n${k}`] = Number(resumen?.[`numero${k}`] ?? 0);
    // Tablas: nunca hacia atrás; el primer recuento tras desplegar no avisa.
    let antes: number | null = null;
    if (!fallo) {
      try {
        const { data: prev } = await sb.from("nd_sorteos").select("resumen").eq("anio", anio).maybeSingle();
        antes = typeof prev?.resumen?.bolas === "number" ? prev.resumen.bolas : null;
        res.bolas = Math.max(antes ?? 0, bolasCantadas(res, lista));
      } catch (_) { /* sin recuento: los premios siguen */ }
    }
    const { data, error } = await sb.rpc("nd_cargar_premios", {
      p_anio: anio, p_estado: st, p_resumen: fallo ? null : res, p_lista: fallo ? null : lista,
    });
    if (error) throw new Error(error.message);
    avisos = data ?? [];
    salida.lista = fallo ? `descartada: ${fallo}` : Object.keys(lista).length - 1;
    if (typeof res.bolas === "number") {
      salida.bolas = res.bolas;
      if (antes !== null) {
        try { salida.tabla = await avisarTabla(anio, antes, res.bolas); } catch (e) { salida.tabla = String(e); }
      }
    }
  }
  const { data: rec, error: e2 } = await sb.rpc("nd_recordatorios");
  if (e2) throw new Error(e2.message);
  avisos = avisos.concat(rec ?? []);
  salida.avisos = avisos.length;
  salida.push = await enviar(avisos);
  salida.fotos_borradas = await purgarFotos();
  return salida;
}

// Pasado el plazo de cobro, las fotos no sirven: se borra la carpeta entera del décimo.
async function purgarFotos() {
  const { data: cad, error } = await sb.rpc("nd_fotos_caducadas");
  if (error || !cad?.length) return 0;
  const hechos: string[] = [];
  for (const d of cad as { id: string }[]) {
    const { data: objs } = await sb.storage.from("nd-decimos").list(d.id, { limit: 100 });
    const rutas = (objs ?? []).map((o) => `${d.id}/${o.name}`);
    const { error: e } = rutas.length ? await sb.storage.from("nd-decimos").remove(rutas) : { error: null };
    if (!e) hechos.push(d.id);
  }
  if (hechos.length) await sb.rpc("nd_fotos_purgadas", { p_ids: hechos });
  return hechos.length;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (CRON && req.headers.get("x-nd-cron") === CRON) {
      const b = await req.clone().json().catch(() => ({}));
      if (b.accion === "invitar" && b.decimo_id && b.user_id) return json(await avisarInvitados(b.decimo_id, b.user_id));
      return json(await actualizar());
    }

    // Notificación de prueba para quien llama.
    const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await sb.auth.getUser(jwt);
    if (!u?.user) return json({ error: "sin_sesion" }, 401);
    const body = await req.json().catch(() => ({}));
    if (body.accion === "invitar" && typeof body.decimo_id === "string") return json(await avisarInvitados(body.decimo_id, u.user.id));
    if (body.accion !== "prueba") return json({ error: "accion_desconocida" }, 400);
    const r = await enviar([{ user_id: u.user.id, decimo_id: null, titulo: "Nuestro décimo", cuerpo: "Los avisos funcionan. Te avisaremos si tu décimo tiene premio." }]);
    return json(r);
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
