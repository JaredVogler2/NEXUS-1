import { createHmac, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { check, cloudEvent, Problem } from './contracts.js';

export function same(a, b) {
  const x = Buffer.from(a ?? ''), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function verify(config, headers, raw) {
  const timestamp = headers['x-focus-timestamp'];
  if (!config.secret) throw new Problem(404, 'hooks_disabled');
  if (headers['x-focus-key'] !== config.key || !/^\d{10}$/.test(timestamp) ||
      Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) throw new Problem(401, 'bad_signature');
  const expected = createHmac('sha256', config.secret).update(timestamp + '.').update(raw).digest('hex');
  if (!same(headers['x-focus-signature'], 'sha256=' + expected)) throw new Problem(401, 'bad_signature');
}

export function cursor(value = '0') {
  if (!/^(0|[1-9]\d*)$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw new Problem(400, 'invalid_cursor');
  }
  return Number(value);
}

export class Notifications {
  constructor(file) {
    this.db = new DatabaseSync(file);
    this.db.exec(`
      PRAGMA busy_timeout = 1500;
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = FULL;
      CREATE TABLE IF NOT EXISTS notifications(
        cursor INTEGER PRIMARY KEY, source TEXT NOT NULL, id TEXT NOT NULL,
        event TEXT NOT NULL, UNIQUE(source, id)
      ) STRICT;
    `);
    this.insert = this.db.prepare(`INSERT INTO notifications(source, id, event) VALUES(?,?,?)
      ON CONFLICT(source, id) DO NOTHING RETURNING cursor`);
    this.lookup = this.db.prepare('SELECT cursor, event FROM notifications WHERE source=? AND id=?');
    this.page = this.db.prepare('SELECT cursor, event FROM notifications WHERE cursor>? ORDER BY cursor LIMIT 51');
    this.last = this.db.prepare('SELECT coalesce(max(cursor),0) AS last FROM notifications');
    this.clients = new Set();
  }

  receive(body) {
    // Strip unknown fields before persistence to prevent replaying raw notes or names.
    const event = check(cloudEvent, body);
    const subject = event.data.job_key ? 'job:' + event.data.job_key : 'plan:' + event.data.plan_id;
    if (event.subject !== subject || (event.type === 'focus.fgi.plan.v1') !== (event.data.job_key === null)) {
      throw new Problem(400, 'invalid_subject');
    }
    const payload = JSON.stringify(event);
    const added = this.insert.get(event.source, event.id, payload);
    if (added) return { cursor: added.cursor, duplicate: false };
    const existing = this.lookup.get(event.source, event.id);
    if (existing.event !== payload) throw new Problem(409, 'event_conflict');
    return { cursor: existing.cursor, duplicate: true };
  }

  replay(after) {
    if (after > this.last.get().last) throw new Problem(409, 'cursor_ahead');
    const rows = this.page.all(after);
    const events = rows.slice(0, 50).map(row => ({ cursor: row.cursor, event: JSON.parse(row.event) }));
    return { events, next: events.at(-1)?.cursor ?? after, more: rows.length > 50 };
  }

  stream(res, after) {
    if (this.clients.size >= 16) throw new Problem(503, 'stream_limit');
    if (after > this.last.get().last) throw new Problem(409, 'cursor_ahead');
    this.clients.add(res);
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'X-Accel-Buffering': 'no' });
    res.write(': connected\n\n');
    let heartbeat = Date.now();
    const pump = () => {
      if (res.writableNeedDrain) return;
      try {
        const { events } = this.replay(after);
        for (const { cursor, event } of events) {
          after = cursor;
          heartbeat = Date.now();
          if (!res.write(`id: ${cursor}\nevent: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`)) break;
        }
        if (Date.now() - heartbeat > 15000) {
          heartbeat = Date.now();
          res.write(': heartbeat\n\n');
        }
      } catch {
        res.destroy();
      }
    };
    const timer = setInterval(pump, 500);
    res.once('close', () => {
      clearInterval(timer);
      this.clients.delete(res);
    });
    res.setTimeout(60000, () => res.destroy());
    pump();
  }

  close() {
    for (const client of this.clients) client.end();
    this.db.close();
  }
}
