# Analytics

Two cookie-free parts. Neither stores anything about the visitor, and both are switched off when the browser sends **Global Privacy Control** (`navigator.globalPrivacyControl`).

## 1. Page views: Cloudflare Web Analytics (CONV-2)

- It's turned on by `providers.cloudflareAnalyticsToken` in `content/owner.yml` (Cloudflare dashboard → Web Analytics → your site → the `token` in the JS snippet). With no token, no script is loaded.
- The script `https://static.cloudflareinsights.com/beacon.min.js` is added after the first render, when the browser is idle, in production builds only. It reports to `https://cloudflareinsights.com`. The CSP in `public/_headers` allows both hosts and nothing else.
- On Cloudflare Pages you can turn on Web Analytics in the dashboard instead of setting a token. Use one or the other, not both.

## 2. Conversion events: `/api/event` (CONV-3)

Cloudflare Web Analytics can't take custom events, so the site counts a few clicks itself.

| Event | When |
|---|---|
| `hire_me_click` | "Hire me" in the header and mobile menu, and the hero's "Hire me for a project" |
| `im_hiring_click` | the hero's "I'm hiring" |
| `book_call_click` | "Book a 15-min call" in Contact and in ⌘K |
| `copy_email` | "Copy email" anywhere (Recruiters, Contact, ⌘K) |
| `contact_submit_success` / `contact_submit_error` | the contact form's sent and failed states (not validation errors) |
| `resume_download` | "Download resume" (Recruiters, ⌘K) |
| `project_view` / `note_view` | a project or note page is shown |
| `peek_play` | the first card video preview played on a page view |
| `walkthrough_play` | the project walkthrough's play button |
| `cmdk_open` | the ⌘K menu opens |

**How it works:**
- `AnalyticsService.track(name)` sends `navigator.sendBeacon('/api/event', {"name","path"})`.
- It's production only, browser only, never sent under GPC, and never blocks a click or a navigation.
- `functions/api/event.ts` accepts only `POST` (405 otherwise), bodies ≤ 1 KB (413), and names on the allow-list in `src/content/events.ts` with a same-site path (400 otherwise).
- It writes one Workers Analytics Engine data point: `blobs: [name, path]`, `indexes: [name]`.
- **No IP, no user agent, no ID, no cookie** is stored.
- Without the binding it answers 204 and does nothing.

**Why these events:** each one marks a step toward a conversion: a hire, an enquiry, a call or a resume. Together they show which calls to action work, and nothing else.

### Turn it on (Cloudflare dashboard)

1. Workers & Pages → your Pages project → Settings → Bindings → Add → **Analytics Engine**.
2. Variable name `EVENTS`, dataset `portfolio_events`. Save, then redeploy.
3. To query it, create an API token with **Account Analytics: Read**.

### Weekly conversions summary (SQL API)

```sql
SELECT
  blob1 AS event,
  blob2 AS page,
  SUM(_sample_interval) AS count
FROM portfolio_events
WHERE timestamp > NOW() - INTERVAL '7' DAY
GROUP BY event, page
ORDER BY count DESC
```

Run it with:

```
curl "https://api.cloudflare.com/client/v4/accounts/<ACCOUNT_ID>/analytics_engine/sql" \
  -H "Authorization: Bearer <API_TOKEN>" --data-binary @weekly.sql
```

`SUM(_sample_interval)` gives true counts even when Analytics Engine samples.

### Add an event

1. Add the name to `EVENTS` in `src/content/events.ts` (the client type and the server allow-list both read it).
2. Call `AnalyticsService.track('<name>')`, or put `pfTrack="<name>"` on the link or button.
3. Add a row to the table above.
