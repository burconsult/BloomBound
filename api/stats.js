import { createHash } from 'node:crypto';
import { Redis } from '@upstash/redis';

const keys = {
  visitors: 'bloombound:stats:visitors',
  visits: 'bloombound:stats:visits',
  portalArrivals: 'bloombound:stats:portalArrivals',
  completions: 'bloombound:stats:completions',
  earlyExits: 'bloombound:stats:earlyExits',
  exits: 'bloombound:stats:exits',
  returns: 'bloombound:stats:returns',
};

const allowedEvents = new Set([
  'visit',
  'portal_arrival',
  'game_complete',
  'portal_early_exit',
  'portal_exit',
  'return_portal',
]);

let redis = null;

export default async function handler(request, response) {
  const start = Date.now();
  response.setHeader('Content-Type', 'application/json');

  try {
    const store = getRedis();
    if (!store) {
      response.statusCode = 200;
      response.end(JSON.stringify({ available: false }));
      return;
    }

    if (request.method === 'GET') {
      response.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=300');
      response.end(JSON.stringify(await readPublicStats(store)));
      return;
    }

    if (request.method !== 'POST') {
      response.statusCode = 405;
      response.end(JSON.stringify({ error: 'method_not_allowed' }));
      return;
    }

    const body = await readJsonBody(request);
    const event = sanitizeEvent(body?.event);
    if (!event) {
      response.statusCode = 400;
      response.end(JSON.stringify({ error: 'invalid_event' }));
      return;
    }

    await writeEvent(store, event, body);
    response.end(JSON.stringify(await readPublicStats(store)));
  } catch (error) {
    console.error(JSON.stringify({
      level: 'error',
      route: '/api/stats',
      message: error instanceof Error ? error.message : String(error),
      ms: Date.now() - start,
    }));
    response.statusCode = 500;
    response.end(JSON.stringify({ available: false }));
  }
}

function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) {
    return null;
  }

  redis ??= new Redis({ url, token });
  return redis;
}

async function readPublicStats(store) {
  const [
    totalVisitors,
    totalVisits,
    portalArrivals,
    completions,
    earlyExits,
    exits,
    returns,
  ] = await Promise.all([
    store.scard(keys.visitors),
    store.get(keys.visits),
    store.get(keys.portalArrivals),
    store.get(keys.completions),
    store.get(keys.earlyExits),
    store.get(keys.exits),
    store.get(keys.returns),
  ]);

  return {
    available: true,
    totalVisitors: Number(totalVisitors ?? 0),
    totalVisits: Number(totalVisits ?? 0),
    portalArrivals: Number(portalArrivals ?? 0),
    completions: Number(completions ?? 0),
    earlyExits: Number(earlyExits ?? 0),
    exits: Number(exits ?? 0),
    returns: Number(returns ?? 0),
  };
}

async function writeEvent(store, event, body) {
  const writes = [];
  if (event === 'visit') {
    writes.push(store.incr(keys.visits));
    const visitorHash = hashVisitorId(body?.visitorId);
    if (visitorHash) {
      writes.push(store.sadd(keys.visitors, visitorHash));
    }
    if (body?.fromPortal === true) {
      writes.push(store.incr(keys.portalArrivals));
    }
  } else if (event === 'portal_arrival') {
    writes.push(store.incr(keys.portalArrivals));
  } else if (event === 'game_complete') {
    writes.push(store.incr(keys.completions));
  } else if (event === 'portal_early_exit') {
    writes.push(store.incr(keys.earlyExits), store.incr(keys.exits));
  } else if (event === 'portal_exit') {
    writes.push(store.incr(keys.exits));
  } else if (event === 'return_portal') {
    writes.push(store.incr(keys.returns));
  }

  await Promise.all(writes);
}

function sanitizeEvent(event) {
  return typeof event === 'string' && allowedEvents.has(event) ? event : null;
}

function hashVisitorId(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) {
    return null;
  }

  return createHash('sha256')
    .update(process.env.BLOOMBOUND_STATS_SALT ?? 'bloombound-public-stats-v1')
    .update(':')
    .update(value)
    .digest('hex');
}

async function readJsonBody(request) {
  if (request.body && typeof request.body === 'object') {
    return request.body;
  }

  if (typeof request.body === 'string') {
    return JSON.parse(request.body);
  }

  const chunks = [];
  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  if (chunks.length === 0) {
    return {};
  }

  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
