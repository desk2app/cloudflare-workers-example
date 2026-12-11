# desk2app + Cloudflare Workers example

Send iPhone push notifications that open the right page, and ask for Face ID approval, from a Cloudflare Worker.

[desk2app](https://desk2app.com) opens your web app full screen on iPhone and delivers push notifications that deep-link into it. No native app, no APNs certificates, no App Store review for your app.

Full guide: **[Send iPhone push notifications with Cloudflare Workers](https://desk2app.com/docs/send-with-cloudflare-workers)**

**Before you start:** create a free account at [desk2app.digeo.nl](https://desk2app.digeo.nl/signup), add your app's https URL as a portal, verify the domain and create a server key. Install [desk2app](https://apps.apple.com/app/desk2app/id6843775882) on your iPhone.

## Run it

```bash
npm install
cp .dev.vars.example .dev.vars   # add your key
npm run dev
```

Then (wrangler dev listens on port 8787 by default):

```bash
curl -X POST localhost:8787/desk2app/pair
curl -X POST localhost:8787/orders -H 'content-type: application/json' \
  -d '{"id":1042,"ownerId":"demo-user","total":"1,250","customer":"Acme BV"}'
curl -X POST localhost:8787/quotes/Q-2041/send
```

Deploy with `npx wrangler secret put DESK2APP_API_KEY` and `npm run deploy`.

## What's inside

- `src/index.ts`: one `fetch` handler. It passes `apiKey` from `env` and `fetch` as an arrow function (the Workers runtime rejects a detached `fetch` with "Illegal invocation").

| Endpoint | What it does |
|---|---|
| `POST /desk2app/pair` | One-time link and code so the logged-in user can connect their iPhone |
| `POST /orders` | Sends a push that opens `/orders/<id>` on your domain |
| `POST /quotes/<id>/send` | Asks for approval: Approve or Reject with Face ID on the phone |
| `POST /desk2app/webhook` | Receives the decision and verifies the `desk2app-signature` header |

## Notes

- The API key is a server secret. Never put it in frontend code or commit it.
- `userId` is your own user id. Use the same id for the pairing link and for notifications.
- `deepLink` must be a path on your verified domain.
- Set the webhook URL in your [dashboard](https://desk2app.digeo.nl/dashboard) under **Approval webhook** and store the secret as `DESK2APP_WEBHOOK_SECRET`. Without a webhook, read the decision with `GET /v1/approvals/<id>`.

## Links

- Step-by-step guide: https://desk2app.com/docs/send-with-cloudflare-workers
- Other frameworks: [Next.js](https://desk2app.com/docs/send-with-nextjs) · [Express](https://desk2app.com/docs/send-with-express) · [FastAPI](https://desk2app.com/docs/send-with-fastapi) · [Hono](https://desk2app.com/docs/send-with-hono) · [Fastify](https://desk2app.com/docs/send-with-fastify) · [NestJS](https://desk2app.com/docs/send-with-nestjs) · [Cloudflare Workers](https://desk2app.com/docs/send-with-cloudflare-workers) · [Supabase Edge Functions](https://desk2app.com/docs/send-with-supabase-edge-functions)
- [Quickstart](https://desk2app.com/docs/quickstart) · [MCP server](https://desk2app.com/docs/mcp) · [API reference](https://desk2app.digeo.nl/openapi.json)

MIT licensed. desk2app is made by [DIGEO](https://desk2app.com/about).
