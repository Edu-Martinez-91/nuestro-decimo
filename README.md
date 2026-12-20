<p align="center">
  <img src="icons/icon-192.png" width="96" alt="Logo de Nuestro décimo: una @ que es un bombo">
</p>

<h1 align="center">Nuestro décimo</h1>

<p align="center">
  <b>Los décimos de Navidad que compartes, en un sitio.</b><br>
  Quién juega cuánto, quién lo guarda y si ha tocado, al momento.
</p>

<p align="center">
  <img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-F2A900?style=flat-square">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-instalable-111015?style=flat-square">
  <img alt="Sin build" src="https://img.shields.io/badge/JS-sin%20build-111015?style=flat-square">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ECF8E?style=flat-square">
  <img alt="Claro y oscuro" src="https://img.shields.io/badge/tema-claro%20%C2%B7%20oscuro-F4F3EF?style=flat-square">
</p>

<p align="center">
  🇪🇸 <b>Español</b> · <a href="README.en.md">🇬🇧 English</a> · <a href="CHANGELOG.md">📋 Historial de cambios</a>
</p>

<p align="center">
  <img src="docs/pantallas.png" alt="Pantallas de Nuestro décimo: lista de décimos, detalle, premios en modo oscuro y panel de amigos">
</p>

---

## La idea

Cada diciembre pasa lo mismo: un décimo a medias con tu hermana, otro a cuartos con los del trabajo, una participación de la peña… y al final nadie recuerda quién puso cuánto, quién tiene el papel ni si alguno ha tocado.

**Nuestro décimo** lo resuelve con una app que cabe en la pantalla de inicio. Apuntas el número, dices quién juega y cuánto, y mandas a cada uno su enlace. Cuando lo confirman con su cuenta de Google, queda **constancia con fecha y hora** de lo que juega cada uno. El día del sorteo la app comprueba los premios sola y **te avisa al momento** si uno de tus décimos tiene premio.

<p align="center">
  <img src="docs/portada.png" alt="Del bombo a la @: el logo une el sorteo con las personas que lo comparten">
</p>

<p align="center"><sub>Del bombo a la @: lo importante del décimo es con quién lo compartes.</sub></p>

## Qué hace

| | |
|---|---|
| 🎟️ **Apunta un décimo en segundos** | El número en grande y poco más. Físico, online o participación de una peña. Serie, fracción, administración, código y foto, solo si los quieres. La foto se borra sola al terminar el plazo de cobro. |
| 🤝 **Reparte la participación** | En euros o a partes iguales con un toque. Las partes son fracciones exactas: entre tres, cada uno tiene un tercio justo, y el premio se reparte igual. Los importes se muestran truncados, nunca redondeados hacia arriba (6,66 €). |
| ✉️ **Invita a los demás** | Por WhatsApp, por correo, con el menú de compartir del móvil o copiando el enlace. Si pones su correo, la invitación le aparece al entrar aunque no abra el enlace. |
| 🔐 **Quién lo guarda** | En un décimo físico se elige quién lo custodia. Esa persona se compromete a no perderlo y a ir con el resto de titulares a cobrarlo, identificándose todos como beneficiarios. |
| 📜 **Constancia** | Cada confirmación queda registrada con fecha y hora. Si cambia la parte de alguien, tiene que volver a confirmarla. La constancia se comparte como texto en un toque. |
| 🔔 **Avisos al momento** | Notificaciones en el móvil en cuanto uno de tus décimos tiene premio, también con la app cerrada. |
| 💶 **Lo que te llevas, neto** | Suma tu parte de cada décimo premiado y descuenta el gravamen del 20 % sobre lo que pase de 40.000 € por décimo. |
| ⏳ **Plazo de cobro** | Cuenta atrás hasta el último día para cobrar, con recordatorios a 30, 7 y 1 día. |
| 👪 **Décimos de otros** | Puedes apuntar y vigilar décimos que no juegas tú, como los de tus padres: te avisa si tocan y ves lo que se llevan ellos, aparte de lo tuyo. |
| 👯 **Amigos** | Si compartes un décimo con alguien y lo confirma, sois amigos. A partir de ahí, para incluirle en otro décimo no hace falta enlace: le llega en la app y por correo, y solo tiene que confirmarlo. Cada pareja tiene su panel: décimos de cada uno, terminación favorita, premios juntos, quién guarda más los décimos… |
| 📸 **Importar desde fotos** | ¿Muchos décimos? Copias unas instrucciones, las pegas en tu IA (ChatGPT, Claude, Gemini) con las fotos, y pegas su respuesta en la app. Revisas cada décimo y los apuntas todos de una vez. Lo que no cuadra con el código de barras queda desmarcado. |
| 💬 **Comentarios** | Cada décimo tiene su hilo para apuntar lo que haga falta, como dónde está guardado o quién lo pagó. |
| 🌗 **Claro, oscuro o el del sistema** | Se elige en Ajustes. |
| 📅 **Cada año** | Cada Navidad abre su temporada sola. Las anteriores se quedan consultables. |

<p align="center">
  <img src="docs/compartir.png" alt="Nuevo décimo, invitación por WhatsApp o correo, y confirmación de la otra persona">
</p>

## Cómo se comprueban los premios

Durante el sorteo, una función del servidor descarga cada minuto la lista de premios que publica [un espejo abierto de los resultados de RTVE](https://github.com/pclemente/NumerosLoteriaNavidad). La compara con los décimos apuntados y manda los avisos.

- **Rapidez:** los premios llegan con unos minutos de retraso respecto a la retransmisión. Mientras la app está abierta, la lista se actualiza sola.
- **Fiabilidad:** antes de cargar una lista, se comprueba que sea del sorteo de ese año y que cuadre con los premios mayores. Así no se cuelan los datos del año anterior.
- **Desglose:** cada premio se explica por partes (Gordo, aproximación, centena, dos últimas cifras, reintegro, pedrea). El cálculo se ha validado con los 14.029 números premiados de 2025.
- **Antes de cobrar,** compruébalo siempre en [loteriasyapuestas.es](https://www.loteriasyapuestas.es).

## Fechas que importan

| | |
|---|---|
| **Sorteo** | 22 de diciembre, desde las 9:00 |
| **Se pueden apuntar décimos** | desde el 1 de junio hasta el último día de cobro |
| **Último día para cobrar** | 3 meses desde el día siguiente al sorteo. Para Navidad 2026: **22 de marzo de 2027**. Si cae en domingo, pasa al lunes. |
| **Dónde se cobra** | Hasta 2.000 € por décimo, en cualquier administración. A partir de ahí, en un banco colaborador. |

## Impuestos, con un ejemplo

El Gordo paga 400.000 € al décimo. Si juegas 5 € (el 25 %), te corresponden 100.000 € brutos. Los primeros 10.000 € (el 25 % de los 40.000 € exentos) no pagan nada, y del resto se retiene el 20 %:

> 100.000 € − 20 % × (100.000 € − 10.000 €) = **82.000 € netos**

Es la cifra que muestra la app en «Te llevas». Cada titular paga solo por su parte: los 40.000 € exentos son por décimo y la ley los reparte entre los cotitulares según su cuota (Ley 35/2006 del IRPF, disposición adicional 33.ª). Por eso conviene ir a cobrarlo juntos e identificarse cada uno con su porcentaje.

<p align="center">
  <img src="docs/detalles.png" alt="Detalle de un décimo premiado, panel de amigos y comentarios">
</p>

## Por dentro

```
 Móvil (PWA: HTML + CSS + JS, sin build)
   │  login con Google · llamadas a funciones · fotos
   ▼
 Supabase ── Postgres (tablas nd_*, RLS sin acceso directo, todo por funciones)
   │          Auth (Google) · Storage (fotos privadas por décimo)
   │
   ├── pg_cron ──► función Edge nd-resultados ──► espejo de resultados
   │                       │
   └────────────────────── └──► Web Push ──► avisos en el móvil
```

- **Sin build ni dependencias en el cliente.** Archivos estáticos que se sirven tal cual.
- **Seguridad en el servidor.** El cliente nunca toca las tablas. Cada función comprueba quién llama y si es miembro del décimo.
- **Privacidad.** Un décimo solo lo ven quien lo apunta y quienes confirman su parte. Las fotos se guardan en privado y se borran al día siguiente del último día de cobro. En el panel de amigos solo hay recuentos, nunca importes de décimos que no compartís.
- **Simulador local.** Sin Supabase configurado, la app funciona entera en el navegador con datos de prueba.

## Montarlo tú

1. **Supabase.** Ejecuta [`supabase/schema.sql`](supabase/schema.sql), activa el proveedor de Google en Auth y añade la URL de tu web a las URL de redirección.
2. **Función de resultados.** Despliega [`supabase/functions/nd-resultados`](supabase/functions/nd-resultados/index.ts) sin verificación de JWT, con los secretos `ND_CRON_SECRET`, `ND_VAPID_PUBLIC`, `ND_VAPID_PRIVATE` y `ND_VAPID_SUBJECT`. Las claves VAPID se generan con `npx web-push generate-vapid-keys`.
3. **Calendario.** Guarda en Vault la URL de la función y el secreto, y ejecuta [`supabase/cron.sql`](supabase/cron.sql).
4. **Web.** Pon la clave pública VAPID en [`js/config.js`](js/config.js) y publica en Netlify con las variables `SUPABASE_URL` y `SUPABASE_ANON_KEY` ([`netlify.toml`](netlify.toml) las inyecta al desplegar).
5. **Proyecto siempre activo (opcional).** El plan gratuito de Supabase pausa los proyectos sin actividad. [`latido.yml`](.github/workflows/latido.yml) llama dos veces por semana a `nd_latido()`; necesita los secretos `SUPABASE_URL` y `SUPABASE_ANON_KEY` en el repositorio.
6. **En local,** sin nada de lo anterior: `python3 -m http.server` y abre `http://localhost:8000/?as=edu`.

## Licencia

[MIT](LICENSE) © 2026 Edu Martinez

<sub>Nuestro décimo no tiene relación con Loterías y Apuestas del Estado ni con RTVE. Los resultados se muestran a título informativo.</sub>
