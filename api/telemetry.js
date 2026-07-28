const allowedKinds = new Set([
  'boot_error',
  'runtime_error',
  'unhandled_rejection',
  'optional_integration_error',
  'performance',
]);

export default async function handler(request, response) {
  response.setHeader('Content-Type', 'application/json');
  response.setHeader('Cache-Control', 'no-store');

  if (request.method !== 'POST') {
    response.statusCode = 405;
    response.end(JSON.stringify({ error: 'method_not_allowed' }));
    return;
  }

  try {
    const body = await readJsonBody(request);
    if (!body || !allowedKinds.has(body.kind) || typeof body.message !== 'string') {
      response.statusCode = 400;
      response.end(JSON.stringify({ error: 'invalid_report' }));
      return;
    }

    console.error(JSON.stringify({
      level: body.kind === 'performance' ? 'info' : 'error',
      source: 'bloombound-client',
      kind: body.kind,
      message: body.message.slice(0, 500),
      stack: typeof body.stack === 'string' ? body.stack.slice(0, 2400) : undefined,
      path: typeof body.path === 'string' ? body.path.slice(0, 200) : undefined,
      world: typeof body.world === 'string' ? body.world.slice(0, 40) : undefined,
      release: typeof body.release === 'string' ? body.release.slice(0, 100) : undefined,
      metadata: sanitizeMetadata(body.metadata),
      occurredAt: body.occurredAt,
    }));

    response.end(JSON.stringify({ accepted: true }));
  } catch {
    response.statusCode = 400;
    response.end(JSON.stringify({ error: 'invalid_json' }));
  }
}

function sanitizeMetadata(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }
  return Object.fromEntries(
    Object.entries(value)
      .slice(0, 20)
      .filter(([, item]) =>
        typeof item === 'string' ||
        typeof item === 'number' ||
        typeof item === 'boolean'
      )
      .map(([key, item]) => [key.slice(0, 80), item]),
  );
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
  return chunks.length > 0
    ? JSON.parse(Buffer.concat(chunks).toString('utf8'))
    : {};
}
