// Runs every minute from pg_cron. Pushes a routine's reminder at each of its times unless today's
// target is already met; medicines due at the same time go out as one push, without those already
// taken; a times-a-week routine stays quiet once this week's count is reached. reminder_log makes each (routine, moment) fire only once.
import { CORS, json, adminClient, caller, sendPush, type Sub, fmtDate, seoulToday, seoulInstant } from '../_shared/push.ts';

type Routine = { id: string; user_id: string; title: string; days: number[]; target: number; weekly: number; unit: string; remind: string[]; log: Record<string, number>; kind: string; slots: Record<string, string>; taken: Record<string, string[]> };
type Push = { ids: string[]; user_id: string; fireAt: number; title: string; names: string[]; body: string };
const SLOT: Record<string, string> = { morning: '아침', noon: '오후', evening: '저녁', night: '자기 전' };
const toName = (name: string | undefined, text: string) => name ? `${name}님, ${text}` : text;
const WINDOW = 5 * 60000;   // tolerate a late or skipped cron tick

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const admin = adminClient();
  const who = await caller(req, admin);
  if (!who) return json({ error: 'unauthorized' }, 401);
  // A failed lookup only drops the name; the reminder still goes out.
  const namesOf = async (ids: string[]) => new Map(((await admin.from('garden').select('user_id,name').in('user_id', ids)).data ?? []).map(g => [g.user_id as string, g.name as string]));
  if (!who.cron) { // the "테스트 알림 받기" button: only the signed-in person's own devices
    const { data, error } = await admin.from('push_subscriptions').select('endpoint,user_id,p256dh,auth').eq('user_id', who.userId);
    if (error) return json({ error: error.message }, 500);
    return json(await sendPush(admin, (data ?? []) as Sub[], { title: toName((await namesOf([who.userId!])).get(who.userId!), '알림이 잘 도착했어요'), body: '테스트 알림', url: './#home', tag: 'test' }));
  }

  const now = Date.now(), t = seoulToday(), day = fmtDate(t), dow = new Date(t).getUTCDay();
  const { data, error } = await admin.from('routines').select('id,user_id,title,days,target,weekly,unit,remind,log,kind,slots,taken');
  if (error) return json({ error: error.message }, 500);
  const inWindow = (at: number) => at <= now && at > now - WINDOW;
  const due: Push[] = [];
  const week = Array.from({ length: (dow + 6) % 7 + 1 }, (_, i) => fmtDate(t - i * 86400000)); // today back to Monday
  for (const r of ((data ?? []) as Routine[]).filter(r => r.days.includes(dow))) {
    if (r.kind === 'pill') {
      for (const [slot, time] of Object.entries(r.slots)) {
        const fireAt = seoulInstant(day, time);
        if (!inWindow(fireAt) || r.taken[day]?.includes(slot)) continue;
        const name = r.unit ? `${r.title} ${r.unit}` : r.title, title = `${SLOT[slot] ?? ''} 약 먹을 시간이에요`.trim();
        const same = due.find(x => x.user_id === r.user_id && x.fireAt === fireAt && x.title === title);
        if (same) { same.ids.push(r.id); same.names.push(name); } else due.push({ ids: [r.id], user_id: r.user_id, fireAt, title, names: [name], body: '' });
      }
    } else if ((r.log[day] ?? 0) < r.target) {
      const done = week.filter(d => r.log[d] > 0).length;
      if (r.weekly && done >= r.weekly) continue;
      for (const fireAt of r.remind.map(time => seoulInstant(day, time)).filter(inWindow)) {
        due.push({ ids: [r.id], user_id: r.user_id, fireAt, title: `${r.title} 시간이에요`, names: [], body: r.weekly ? `이번 주 ${done}/${r.weekly}회` : r.target > 1 ? `오늘 ${r.log[day] ?? 0}/${r.target}${r.unit}` : '오늘 아직 체크하지 않았어요.' });
      }
    }
  }
  if (!due.length) return json({ checked: data?.length ?? 0, sent: 0 });

  const { data: subs, error: subErr } = await admin.from('push_subscriptions').select('endpoint,user_id,p256dh,auth').in('user_id', [...new Set(due.map(x => x.user_id))]);
  if (subErr) return json({ error: subErr.message }, 500);
  const names = await namesOf([...new Set(due.map(x => x.user_id))]);
  let sent = 0;
  const failures: string[] = [];
  for (const p of due) {
    // Claim the reminder first so overlapping runs can't both send it.
    const fire_at = new Date(p.fireAt).toISOString();
    const { data: claimed, error: claimErr } = await admin.from('reminder_log')
      .upsert(p.ids.map(event_id => ({ event_id, user_id: p.user_id, minutes: 0, fire_at })), { onConflict: 'event_id,minutes,fire_at', ignoreDuplicates: true })
      .select('event_id');
    if (claimErr) { failures.push(claimErr.message); continue; }
    if (!claimed?.length) continue;
    const mine = ((subs ?? []) as Sub[]).filter(s => s.user_id === p.user_id);
    const res = await sendPush(admin, mine, {
      title: toName(names.get(p.user_id), p.title),
      body: p.body || p.names.join(', '),
      url: './#home',
      tag: `routine-${p.ids[0]}-${p.fireAt}`,
    });
    sent += res.sent; failures.push(...res.failures);
  }
  return json({ checked: data?.length ?? 0, due: due.length, sent, failures });
});
