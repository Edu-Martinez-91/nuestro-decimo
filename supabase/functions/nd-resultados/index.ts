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
const VAPID_SUBJECT = Deno.env.get("ND_VAPID_SUBJECT") ?? "https://nuestro-decimo.netlify.app";
if (VAPID_PUB && VAPID_PRIV) webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUB, VAPID_PRIV);

// Mínimo por billete de cada premio mayor, en el orden de numero1..numero13 del resumen.
const MAYORES = [4_000_000, 1_250_000, 500_000, 200_000, 200_000, ...Array(8).fill(60_000)];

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

async function enviar(avisos: { user_id: string; decimo_id: string | null; titulo: string; cuerpo: string }[]) {
  if (!avisos.length || !VAPID_PRIV) return { enviados: 0, fallidos: 0 };
  const usuarios = [...new Set(avisos.map((a) => a.user_id))];
  const { data: subs } = await sb.from("nd_push").select("endpoint, user_id, sub").in("user_id", usuarios);
  let enviados = 0, fallidos = 0;
  await Promise.all(avisos.flatMap((a) =>
    (subs ?? []).filter((s) => s.user_id === a.user_id).map(async (s) => {
      const payload = JSON.stringify({
        title: a.titulo, body: a.cuerpo, tag: a.decimo_id ?? "nd",
        url: a.decimo_id ? `./#d=${a.decimo_id}` : "./",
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
    const { data, error } = await sb.rpc("nd_cargar_premios", {
      p_anio: anio, p_estado: st, p_resumen: fallo ? null : res, p_lista: fallo ? null : lista,
    });
    if (error) throw new Error(error.message);
    avisos = data ?? [];
    salida.lista = fallo ? `descartada: ${fallo}` : Object.keys(lista).length - 1;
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
    if (CRON && req.headers.get("x-nd-cron") === CRON) return json(await actualizar());

    // Notificación de prueba para quien llama.
    const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await sb.auth.getUser(jwt);
    if (!u?.user) return json({ error: "sin_sesion" }, 401);
    const body = await req.json().catch(() => ({}));
    if (body.accion !== "prueba") return json({ error: "accion_desconocida" }, 400);
    const r = await enviar([{ user_id: u.user.id, decimo_id: null, titulo: "Nuestro décimo", cuerpo: "Los avisos funcionan. Te avisaremos si tu décimo tiene premio." }]);
    return json(r);
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
