<p align="center">
  <img src="icons/icon-192.png" width="96" alt="Nuestro décimo logo: an @ that is a lottery drum">
</p>

<h1 align="center">Nuestro décimo</h1>

<p align="center">
  <b>The Christmas lottery tickets you share, in one place.</b><br>
  Who plays how much, who keeps the ticket and whether it won, the moment it happens.
</p>

<p align="center">
  <img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-F2A900?style=flat-square">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-installable-111015?style=flat-square">
  <img alt="No build" src="https://img.shields.io/badge/JS-no%20build-111015?style=flat-square">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ECF8E?style=flat-square">
  <img alt="Light and dark" src="https://img.shields.io/badge/theme-light%20%C2%B7%20dark-F4F3EF?style=flat-square">
</p>

<p align="center">
  <a href="README.md">🇪🇸 Español</a> · 🇬🇧 <b>English</b> · <a href="CHANGELOG.md">📋 Changelog</a>
</p>

<p align="center">
  <img src="docs/pantallas.png" alt="Nuestro décimo screens: ticket list, ticket detail, prizes in dark mode and the friends panel">
</p>

> The app itself is in Spanish: it is built for Spain's Christmas Lottery (*Sorteo de Navidad*), drawn every 22 December. A *décimo* is a tenth of a full ticket and costs €20.

---

## The idea

Every December it is the same story: a *décimo* split with a friend, another one shared four ways at work, a share from the local club… and in the end nobody remembers who paid what, who has the paper ticket or whether any of them won.

**Nuestro décimo** solves this with an app that lives on your home screen. You enter the number, say who plays and how much, and send each person their own link. When they confirm with their Google account, there is a **timestamped record** of what each person plays. On draw day the app checks the prizes by itself and **notifies you straight away** if one of your tickets wins.

<p align="center">
  <img src="docs/portada.png" alt="From the lottery drum to the @: the logo links the draw with the people who share it">
</p>

<p align="center"><sub>From the drum to the @: what matters about a ticket is who you share it with.</sub></p>

## What it does

| | |
|---|---|
| 🎟️ **Add a ticket in seconds** | A big number and little else. Paper, online or a club share. Series, fraction, lottery office, code and photo only if you want them. The photo is taken inside the app with a ticket-shaped frame, and deleted automatically once the claim period ends. |
| 🤝 **Split the stake** | In euros, or equal shares in one tap. Shares are exact fractions: split three ways, each person holds exactly a third, and the prize is split the same way. Amounts are shown truncated, never rounded up (€6.66). |
| ✉️ **Invite the others** | By WhatsApp, email, the phone's share menu or by copying the link. If you add their email, the invitation shows up when they sign in, even if they never open the link. |
| 🔐 **Who keeps it** | For a paper ticket you choose who looks after it, even someone who does not play (for instance, whoever bought it for others). That person commits to not losing it and to going with the other holders to claim it, all of them identifying as beneficiaries. |
| 📜 **A record** | Every confirmation is stored with its date and time. If someone's share changes, they are told (in the app, on their phone and by email) and have to confirm it again. The record can be shared as text in one tap. |
| 🧑‍🤝‍🧑 **One person, one profile** | Call someone whatever you like (a nickname, for instance): when they accept with their Google account, they are still one person everywhere (suggestions, friends, results), and the app will not let you add them twice to the same ticket under another name. |
| 🔴 **The draw, live** | On 22 December you can see which *tabla* the draw is on (out of 10), how many of its 200 balls have been drawn and how many of the 1,807 prizes have been called. An alert arrives when each *tabla* ends. |
| 🔔 **Instant alerts** | Phone notifications as soon as one of your tickets wins, even with the app closed. |
| 💶 **What you take home, net** | Adds up your share of every winning ticket and deducts the 20 % tax on anything above €40,000 per *décimo*. |
| 📨 **To each their own** | After the draw, a message for every person you added to your tickets, confirmed or not: their winning tickets (or all of them, if you switch that on), what they played, what they are owed and what they take home after tax, with the deadline and who keeps each ticket. Send it by WhatsApp, email or the share menu. When two or more people claim and split the prize together, they can be joined into a single message: «you won this between the two of you». |
| 📊 **Your Christmas in numbers** | Once the draw is over: tickets played, what you played, what you won net and the season's balance. |
| ⏳ **Claim deadline** | A countdown to the last day to claim, with reminders 30, 7 and 1 day before. |
| 🗂️ **Other people's tickets** | You can add and keep an eye on tickets you do not play yourself, because you bought or keep them for other people: you get the alert if they win and see what they take home, separately from your own. |
| 👯 **Friends** | Share a ticket with someone and once they confirm, you are friends. From then on no link is needed to add them to another ticket: the invitation reaches them in the app and by email, and they just confirm it. Each pair gets a panel: tickets each, favourite last digit, prizes together, who usually keeps the tickets, and each person's winnings as a percentage of what they spent… |
| 📸 **Import from photos** | Lots of tickets? Copy the instructions, paste them into your AI (ChatGPT, Claude, Gemini) with the photos, and paste its answer back into the app. Review each ticket and add them all at once. Anything that does not match the barcode is left unticked. |
| 💬 **Comments** | Every ticket has its own thread for anything worth noting, such as where it is kept or who paid for it. |
| 🌗 **Light, dark or system** | Chosen in Settings, where you can also share the app. |
| 📅 **Every year** | Each season opens by itself when its tickets go on sale. Once the claim period is over, the app opens on «¡Nos vemos en Navidad!» (see you at Christmas) with a countdown to the sale date, and from there you can open the past season or the next one. Earlier seasons stay available. |

<p align="center">
  <img src="docs/compartir.png" alt="New ticket, invitation by WhatsApp or email, and the other person's confirmation">
</p>

## How prizes are checked

During the draw, a server function reads RTVE's results pages every minute, with [an open mirror of those results](https://github.com/pclemente/NumerosLoteriaNavidad) as a fallback. It matches the list against the stored tickets, counts the balls drawn so far to know which *tabla* the draw is on, and sends the alerts.

- **Speed:** prizes show up in the app a minute or two after they are called. While the app is open, the list refreshes on its own.
- **Reliability:** before a list is loaded, it must belong to that year's draw, agree with the top prizes and hold no fewer numbers than the one already loaded. Neither last year's data nor a half-loaded list can slip in.
- **Breakdown:** each prize is explained part by part (first prize, adjacent numbers, hundreds, last two digits, refund, *pedrea*). The calculation was validated against all 14,029 winning numbers of 2025.
- **Before claiming,** always check on [loteriasyapuestas.es](https://www.loteriasyapuestas.es).

## Key dates

| | |
|---|---|
| **Draw** | 22 December, from 9:00 |
| **Tickets can be added** | from the day they go on sale until the last day to claim. Sales usually start on the first Monday on or after 28 June (29 June in 2026); until the date is announced, the app shows an estimate. |
| **Last day to claim** | 3 months from the day after the draw. For Christmas 2026: **22 March 2027**. If it falls on a Sunday, it moves to Monday. |
| **Where to claim** | Up to €2,000 per *décimo*, at any lottery office. Above that, at a partner bank. |

## Tax, with an example

The first prize pays €400,000 per *décimo*. If you play €5 (25 %), your gross share is €100,000. The first €10,000 (25 % of the €40,000 exemption) is tax-free, and 20 % is withheld from the rest:

> €100,000 − 20 % × (€100,000 − €10,000) = **€82,000 net**

That is the figure the app shows under «Te llevas» (what you take home). Each holder pays only on their own share: the €40,000 exemption is per *décimo*, and the law splits it among co-owners according to their share (Spanish Income Tax Act 35/2006, 33rd additional provision). That is why it is best to claim it together, each person identified with their percentage.

<p align="center">
  <img src="docs/detalles.png" alt="Winning ticket detail, friends panel and comments">
</p>

## Under the hood

```
 Phone (PWA: HTML + CSS + JS, no build)
   │  Google sign-in · function calls · photos
   ▼
 Supabase ── Postgres (nd_* tables, RLS with no direct access, everything through functions)
   │          Auth (Google) · Storage (private photos per ticket)
   │
   ├── pg_cron ──► nd-resultados Edge Function ──► RTVE (mirror as fallback)
   │                       │
   └────────────────────── └──► Web Push ──► phone notifications
```

- **No build step and no client dependencies.** Static files, served as they are.
- **Security on the server.** The client never touches the tables. Every function checks who is calling and whether they belong to the ticket.
- **Privacy.** A ticket is visible only to whoever added it and to those who confirmed their share. Photos are stored privately and deleted the day after the last day to claim. The friends panel shows counts and percentages only, never amounts from tickets you do not share.
- **Local simulator.** Without Supabase configured, the whole app runs in the browser with test data.

## Run your own

1. **Supabase.** Run [`supabase/schema.sql`](supabase/schema.sql), enable the Google provider in Auth and add your site URL to the redirect URLs.
2. **Results function.** Deploy [`supabase/functions/nd-resultados`](supabase/functions/nd-resultados/index.ts) without JWT verification, with the secrets `ND_CRON_SECRET`, `ND_VAPID_PUBLIC`, `ND_VAPID_PRIVATE` and `ND_VAPID_SUBJECT`. Generate the VAPID keys with `npx web-push generate-vapid-keys`.
3. **Schedule.** Store the function URL and the secret in Vault, then run [`supabase/cron.sql`](supabase/cron.sql).
4. **Website.** Put the public VAPID key in [`js/config.js`](js/config.js) and publish on Netlify with the `SUPABASE_URL` and `SUPABASE_ANON_KEY` variables ([`netlify.toml`](netlify.toml) injects them on deploy).
5. **Keep the project awake (optional).** Supabase's free plan pauses projects after a week without activity. Schedule a call to `nd_latido()` a couple of times a week, for example with `curl -X POST "$SUPABASE_URL/rest/v1/rpc/nd_latido" -H "apikey: $SUPABASE_ANON_KEY" -H "Content-Type: application/json" -d '{}'`. If you use GitHub Actions, keep it in a private repository: in public ones, scheduled workflows are disabled after 60 days without activity.
6. **Locally,** with none of the above: `python3 -m http.server` and open `http://localhost:8000/?as=edu`.

## Licence

[MIT](LICENSE) © 2026 Edu Martinez

<sub>Nuestro décimo is not affiliated with Loterías y Apuestas del Estado or RTVE. Results are shown for information only.</sub>
