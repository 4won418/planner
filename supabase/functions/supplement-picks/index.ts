// The user's own AI assistant sends the Coupang products here. Its key opens this one table and nothing else.
import { json, adminClient, fmtDate, seoulToday } from '../_shared/push.ts';
import { checkPicks } from './check.js';

Deno.serve(async req => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const key = Deno.env.get('PICKS_KEY');
  if (!key || req.headers.get('x-picks-key') !== key) return json({ error: 'unauthorized' }, 401);
  let body: unknown;
  try { body = await req.json(); } catch { return json({ error: 'JSON 형식이 아닙니다.' }, 400); }
  const { rows, errors } = checkPicks(body, fmtDate(seoulToday()));
  if (errors.length) return json({ saved: 0, errors }, 400);
  const { error } = await adminClient().from('supplement_picks').upsert(rows, { onConflict: 'supplement,type' });
  return error ? json({ saved: 0, errors: [error.message] }, 500) : json({ saved: rows.length });
});
