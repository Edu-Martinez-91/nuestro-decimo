"""Capturas de la app con el simulador local (sin Supabase), para revisar la interfaz
y para el README. Uso: python3 tools/capturas.py [--readme]
Salida: tools/out/*.png (o docs/*.png con --readme)."""
import datetime as dt, http.server, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
README = '--readme' in sys.argv
OUT = os.path.join(RAIZ, 'docs' if README else 'tools/out')
os.makedirs(OUT, exist_ok=True)
PORT = 8765


class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=RAIZ, **k)
    def log_message(self, *a): pass


socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(('127.0.0.1', PORT), Q)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{PORT}/'

SEMBRAR = """async () => {
  localStorage.clear(); sessionStorage.clear();
  const como = u => sessionStorage.setItem('nd_mock_as', u);
  const C = (f, a) => Net.call(f, a);
  for (const u of ['ana', 'luis', 'marta']) { como(u); await C('nd_estado'); }
  como('edu'); await C('nd_estado');
  const P = (nombre, cent, extra = {}) => ({ nombre, importe_cent: cent, email: nombre.toLowerCase() + '@ejemplo.com', ...extra });
  const yo = (cent, extra = {}) => ({ nombre: 'Edu', importe_cent: cent, es_yo: true, ...extra });
  const A = await C('nd_decimo_guardar', { p: { anio: 2026, numero: 47321, formato: 'fisico', serie: 112, fraccion: 4, administracion: 'Doña Manolita, Madrid', comprado_por: 'Edu', participantes: [yo(1000, { es_custodio: true }), P('Ana', 500), P('Luis', 500)] } });
  await C('nd_decimo_guardar', { p: { anio: 2026, numero: 5814, formato: 'electronico', comprado_por: 'Edu', codigo: 'LNAC-8K2Q-77', participantes: [yo(2000)] } });
  await C('nd_decimo_guardar', { p: { anio: 2026, numero: 89150, formato: 'participacion', jugado_cent: 400, administracion: 'Peña El Bombo', comprado_por: 'Marta', participantes: [yo(400)] } });
  const D = await C('nd_decimo_guardar', { p: { anio: 2026, numero: 12764, formato: 'fisico', administracion: 'Administración nº 7, Pinto', comprado_por: 'Ana', participantes: [yo(500), P('Ana', 500, { es_custodio: true }), P('Marta', 500), P('Luis', 500)] } });
  await C('nd_decimo_guardar', { p: { anio: 2026, numero: 30917, formato: 'fisico', comprado_por: 'Edu', participantes: [yo(0, { es_custodio: true }), P('Ana', 2000)] } });
  for (const [u, d] of [['ana', A], ['ana', D], ['luis', A], ['marta', D]]) {
    como(u); const e = await C('nd_estado');
    for (const i of e.invitaciones) if (i.decimo.id === d.id) await C('nd_invitacion_responder', { p_token: i.token, p_acepto: true });
  }
  como('ana'); await C('nd_comentar', { p_decimo: A.id, p_texto: 'Lo compramos en la cola de Doña Manolita, ¡dos horas! 😅' });
  como('edu'); await C('nd_comentar', { p_decimo: A.id, p_texto: 'Lo tengo en la cartera, en el sobre azul.' });
  return 'ok';
}"""

PREMIOS = """() => {
  const r = { n1: 12764, n2: 60452, n3: 33817, n4: 8730, n5: 91225, n6: 47390, n7: 2218, n8: 77104, n9: 15632, n10: 68901, n11: 40077, n12: 52266, n13: 99318 };
  const l = { 12764: 4000000, 47321: 1000, 5814: 200, 60452: 1250000, 33817: 500000, 8730: 200000, 91225: 200000 };
  Net._premios(2026, 2, r, l);
}"""

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    errores = []

    def pagina(tema='light', w=390, h=844, cuando=dt.datetime(2026, 12, 20, 11, 30), usuario='edu'):
        c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=3, color_scheme=tema, locale='es-ES', timezone_id='Europe/Madrid')
        g = c.new_page()
        g.on('console', lambda m: m.type == 'error' and errores.append(m.text))
        g.on('pageerror', lambda e: errores.append(str(e)))
        g.clock.install(time=cuando)
        g.goto(URL + 'index.html')
        g.wait_for_timeout(200)
        return g

    def entrar(g, usuario='edu'):
        g.evaluate(f"sessionStorage.setItem('nd_mock_as', '{usuario}')")
        g.reload(); g.wait_for_timeout(500)

    def foto(g, nombre):
        g.wait_for_timeout(700)
        g.screenshot(path=os.path.join(OUT, nombre + '.png'))

    # Entrada
    for tema in ('light', 'dark'):
        g = pagina(tema)
        g.evaluate("localStorage.clear(); sessionStorage.clear()"); g.reload(); g.wait_for_timeout(1800)
        foto(g, f'entrada-{tema}')
        g.context.close()

    # Antes del sorteo
    g = pagina('light')
    g.evaluate(SEMBRAR)
    entrar(g)
    foto(g, 'inicio-light')
    g.click('.decimo >> nth=0'); foto(g, 'detalle-light')
    g.evaluate("document.querySelector('.hoja').scrollTo(0, 99999)"); foto(g, 'detalle-abajo-light')
    g.click('[data-cerrar]'); g.wait_for_timeout(500)
    g.click('#nuevo'); g.wait_for_timeout(600)
    g.fill('#numero', '27418'); g.wait_for_timeout(200)
    g.fill('#nuevo-p', 'Ana'); g.press('#nuevo-p', 'Enter'); g.wait_for_timeout(200)
    g.fill('#nuevo-p', 'Luis'); g.press('#nuevo-p', 'Enter'); g.wait_for_timeout(200)
    g.evaluate("document.activeElement.blur()")
    foto(g, 'editor-light')
    g.click('#guardar'); g.wait_for_timeout(900); foto(g, 'invitar-light')
    estado = g.evaluate("JSON.stringify(Net._db().decimos.length)")
    g.context.close()

    # Modo oscuro, mismo estado (localStorage se comparte por origen en cada contexto: se vuelve a sembrar)
    g = pagina('dark')
    g.evaluate(SEMBRAR); entrar(g)
    foto(g, 'inicio-dark')
    g.click('.decimo >> nth=0'); foto(g, 'detalle-dark')
    g.context.close()

    # Invitación vista por otra persona
    g = pagina('light')
    g.evaluate(SEMBRAR)
    tok = g.evaluate("(() => { const d = Net._db(); const dec = d.decimos.find(x => x.numero === 30917); return d.parts.find(p => p.decimo_id === dec.id && p.nombre === 'Ana').token; })()")
    g.evaluate("sessionStorage.setItem('nd_mock_as', 'ana')")
    g.goto(URL + 'index.html#i=' + tok); g.reload(); g.wait_for_timeout(1200)
    foto(g, 'invitacion-light')
    g.click('#si'); g.wait_for_timeout(800)
    foto(g, 'inicio-ana-light')
    g.context.close()

    # Día del sorteo: premios
    for tema in ('light', 'dark'):
        g = pagina(tema, cuando=dt.datetime(2026, 12, 22, 13, 40))
        g.evaluate(SEMBRAR); g.evaluate(PREMIOS); entrar(g)
        g.wait_for_timeout(1500)
        foto(g, f'premios-aviso-{tema}')
        g.wait_for_timeout(3500)
        foto(g, f'premios-{tema}')
        g.click('.decimo.premiado >> nth=0'); foto(g, f'premio-detalle-{tema}')
        g.context.close()

    # Amigos
    g = pagina('light', cuando=dt.datetime(2026, 12, 22, 13, 40))
    g.evaluate(SEMBRAR); g.evaluate(PREMIOS); entrar(g); g.wait_for_timeout(3500)
    g.click('.nav [data-v=amigos]'); g.wait_for_timeout(600); foto(g, 'amigos-light')
    g.click('[data-amigo] >> nth=0'); foto(g, 'amigo-light')
    g.context.close()

    # Ajustes
    g = pagina('dark'); g.evaluate(SEMBRAR); entrar(g)
    g.click('#perfil'); foto(g, 'ajustes-dark')
    w = g.evaluate('document.documentElement.scrollWidth')
    g.context.close()
    b.close()
    print('decimos', estado, 'ancho', w)
    print('ERRORES:', errores or 'ninguno')
srv.shutdown()
