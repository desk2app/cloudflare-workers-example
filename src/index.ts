import { Desk2App, verifyWebhook } from '@desk2app/sdk';

export interface Env {
  DESK2APP_API_KEY: string;
  DESK2APP_WEBHOOK_SECRET: string;
  DESK2APP_API_URL?: string; // optional, leave unset in production
}

// Replace with your own auth. desk2app only needs a stable user id.
const currentUser = (_req: Request) => ({ id: 'demo-user', name: 'Demo user' });

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    // Pass the secret from the env binding (process.env is not guaranteed on Workers).
    // Pass fetch as an arrow function: workerd rejects a detached fetch ("Illegal invocation").
    const d2a = new Desk2App({
      apiKey: env.DESK2APP_API_KEY,
      baseUrl: env.DESK2APP_API_URL,
      fetch: (input, init) => fetch(input, init),
    });
    const { pathname } = new URL(req.url);
    if (req.method !== 'POST') return new Response('Not found', { status: 404 });

    if (pathname === '/desk2app/pair') {
      const user = currentUser(req);
      const link = await d2a.pairing.create({ userId: user.id, displayName: user.name });
      return Response.json(link); // { url, code, expiresAt }
    }

    if (pathname === '/orders') {
      const order = (await req.json()) as { id: number; ownerId: string; total: string; customer: string };
      await d2a.notifications.send({
        userId: order.ownerId,
        title: `New order #${order.id}`,
        body: `€${order.total} from ${order.customer}`,
        deepLink: `/orders/${order.id}`,
        dedupeKey: `order-${order.id}`,
      });
      return Response.json({ ok: true });
    }

    const quote = pathname.match(/^\/quotes\/([^/]+)\/send$/);
    if (quote) {
      const approval = await d2a.approvals.request({
        userId: currentUser(req).id,
        title: `Send quote ${quote[1]}?`,
        body: '€1,250 excl. VAT to Acme BV',
        deepLink: `/quotes/${quote[1]}`,
      });
      return Response.json({ approvalId: approval.id }); // save it with the quote (KV, D1...)
    }

    if (pathname === '/desk2app/webhook') {
      const raw = await req.text(); // the raw body, not req.json()
      try {
        const event = await verifyWebhook(raw, req.headers.get('desk2app-signature'), env.DESK2APP_WEBHOOK_SECRET);
        if (event.type === 'approval.decided' && event.data.decision === 'approve') {
          console.log('approved', event.data.approvalId); // send the quote
        }
        return new Response('ok');
      } catch {
        return new Response('Invalid signature', { status: 400 });
      }
    }

    return new Response('Not found', { status: 404 });
  },
};
