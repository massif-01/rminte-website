import { exact, text, fail, iso } from "../sample-loan/domain.mjs";
import { optionCounts, validEmail } from "../../website/open-day/feedback/fields.mjs";
import { digest, equal, randomString, topicChallengeMac } from "./crypto.mjs";

const ADMIN_GUARD =
  "EXISTS(SELECT 1 FROM users u JOIN sessions s ON s.user_id=u.id WHERE u.id=? AND s.token_hash=? AND s.expires_at>? AND u.role='admin' AND u.disabled_at IS NULL AND u.must_change_password=0 AND EXISTS(SELECT 1 FROM access_settings WHERE id=1 AND ready=1))";

export function beijingNow(nowMs = Date.now()) {
  const isoStr = new Date(nowMs + 8 * 3600 * 1000).toISOString();
  return { date: isoStr.slice(0, 10), time: isoStr.slice(11, 16) };
}

export function beijingToday(nowMs = Date.now()) {
  return beijingNow(nowMs).date;
}

export function isSessionActive(row, now) {
  return (
    row.event_date > now.date ||
    (row.event_date === now.date && row.end_time > now.time)
  );
}

export function isValidIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  if (y < 2024 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function isValidTime(value) {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function normalizeMapUrl(value, fieldName) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") fail(422, "INVALID_FIELD", "地图链接格式不正确", { [fieldName]: "请输入有效的 https 链接" });
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > 500) fail(422, "INVALID_FIELD", "地图链接过长", { [fieldName]: "链接长度不能超过 500 个字符" });
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    fail(422, "INVALID_FIELD", "地图链接格式不正确", { [fieldName]: "请输入以 https:// 开头的完整链接" });
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    fail(422, "INVALID_FIELD", "地图链接必须使用 https", { [fieldName]: "仅支持 https:// 链接" });
  }
  return parsed.href;
}

function parseSessionPayload(data) {
  exact(data, [
    "eventDate",
    "startTime",
    "endTime",
    "locationZh",
    "locationEn",
    "mapUrlCn",
    "mapUrlGlobal",
  ]);
  const eventDate = typeof data.eventDate === "string" ? data.eventDate.trim() : "";
  if (!isValidIsoDate(eventDate)) {
    fail(422, "INVALID_FIELD", "请填写有效的日期", { eventDate: "请填写有效的日期（YYYY-MM-DD）" });
  }
  const startTime = typeof data.startTime === "string" ? data.startTime.trim() : "";
  if (!isValidTime(startTime)) {
    fail(422, "INVALID_FIELD", "请填写有效的开始时间", { startTime: "请填写有效时间（HH:MM）" });
  }
  const endTime = typeof data.endTime === "string" ? data.endTime.trim() : "";
  if (!isValidTime(endTime)) {
    fail(422, "INVALID_FIELD", "请填写有效的结束时间", { endTime: "请填写有效时间（HH:MM）" });
  }
  if (endTime <= startTime) {
    fail(422, "INVALID_FIELD", "结束时间必须晚于开始时间", { endTime: "结束时间需晚于开始时间" });
  }
  const locationZh = text(data.locationZh, "locationZh", 120);
  if (/[\r\n]/.test(locationZh)) fail(422, "INVALID_FIELD", "中文地点名称不能包含换行", { locationZh: "请填写单行地点名称" });
  const locationEn = text(data.locationEn, "locationEn", 120);
  if (/[\r\n]/.test(locationEn)) fail(422, "INVALID_FIELD", "英文地点名称不能包含换行", { locationEn: "请填写单行地点名称" });
  const mapUrlCn = normalizeMapUrl(data.mapUrlCn, "mapUrlCn");
  const mapUrlGlobal = normalizeMapUrl(data.mapUrlGlobal, "mapUrlGlobal");
  return { eventDate, startTime, endTime, locationZh, locationEn, mapUrlCn, mapUrlGlobal };
}

function serializeSession(row, { isCn = false, includeBothUrls = true } = {}) {
  const mapUrl = isCn
    ? row.map_url_cn || row.map_url_global || null
    : row.map_url_global || row.map_url_cn || null;
  return {
    id: row.id,
    eventDate: row.event_date,
    startTime: row.start_time,
    endTime: row.end_time,
    locationZh: row.location_zh,
    locationEn: row.location_en,
    mapUrl,
    ...(includeBothUrls
      ? {
          mapUrlCn: row.map_url_cn || null,
          mapUrlGlobal: row.map_url_global || null,
          updatedAt: row.updated_at,
        }
      : {}),
  };
}

export async function getCurrentOpenDay(env, request, nowMs = Date.now()) {
  const now = beijingNow(nowMs);
  const country = request?.cf?.country || "";
  const isCn = country === "CN";
  // The public listing rolls over at end_time. Today's feedback stays open until midnight.
  const { results } = await env.CASE_DB.prepare(
    `SELECT id,event_date,start_time,end_time,location_zh,location_en,map_url_cn,map_url_global,updated_at
     FROM open_day_sessions WHERE event_date=? OR id=(
       SELECT id FROM open_day_sessions WHERE event_date>? ORDER BY event_date,start_time,id LIMIT 1
     ) ORDER BY event_date,start_time,id`,
  ).bind(now.date, now.date).all();
  const row = results.find((s) => isSessionActive(s, now));
  const feedback = results.findLast((s) => s.event_date === now.date && s.start_time <= now.time);
  const next = results.find((s) => s.event_date > now.date || s.start_time > now.time);
  const boundaries = [];
  if (row) boundaries.push(`${row.event_date}T${row.end_time}`);
  if (next) boundaries.push(`${next.event_date}T${next.start_time}`);
  if (feedback) boundaries.push(`${now.date}T24:00`);
  return {
    today: now.date,
    nowTime: now.time,
    isCn,
    serverTime: nowMs,
    refreshAt: boundaries.length ? Date.parse(boundaries.sort()[0] + "+08:00") : null,
    feedback: feedback ? { id: feedback.id, eventDate: feedback.event_date,
      locationZh: feedback.location_zh, locationEn: feedback.location_en } : null,
    session: row ? serializeSession(row, { isCn, includeBothUrls: true }) : null,
  };
}

export async function submitFeedback(env, data, nowMs = Date.now()) {
  exact(data, ["sessionId", "interests", "identity", "preferences", "email", "subscribed"]);
  const { sessionId, interests, identity, preferences, email, subscribed } = data;
  const choice = (id, max) => Number.isInteger(id) && id >= 1 && id <= max;
  const multiple = (ids, max) => Array.isArray(ids) && ids.length > 0 && ids.length <= max &&
    new Set(ids).size === ids.length && ids.every((id) => choice(id, max));
  if (typeof sessionId !== "string" || !sessionId || !multiple(interests, optionCounts[0]) ||
      !choice(identity, optionCounts[1]) || !multiple(preferences, optionCounts[2]) ||
      !validEmail(email) || typeof subscribed !== "boolean") {
    fail(422, "INVALID_FEEDBACK", "请检查问卷选项和邮箱地址");
  }
  const now = beijingNow(nowMs);
  // A form already open for a morning session must not be reassigned to an afternoon session.
  const result = await env.CASE_DB.prepare(
    `INSERT INTO open_day_feedback(session_id,interests,identity,preferences,email,subscribed,created_at)
     SELECT id,?,?,?,?,?,? FROM open_day_sessions WHERE id=? AND event_date=? AND start_time<=?`,
  ).bind(JSON.stringify(interests), identity, JSON.stringify(preferences), email,
    subscribed ? 1 : 0, nowMs, sessionId, now.date, now.time).run();
  if (!result.meta.changes) fail(409, "FEEDBACK_CLOSED", "本场问卷未开放");
  return { ok: true };
}

export async function listFeedback(env, params) {
  const before = params.get("before");
  if (before !== null && (!Number.isSafeInteger(Number(before)) || Number(before) <= 0)) {
    fail(400, "INVALID_CURSOR", "分页参数无效");
  }
  const size = params.get("export") === "1" ? 500 : 50;
  const { results } = await env.CASE_DB.prepare(
    "SELECT * FROM open_day_feedback WHERE id < ? ORDER BY id DESC LIMIT ?",
  ).bind(before === null ? Number.MAX_SAFE_INTEGER : Number(before), size + 1).all();
  const rows = results.slice(0, size).map((r) => ({
    id: r.id, sessionId: r.session_id, createdAt: r.created_at,
    interests: JSON.parse(r.interests), identity: r.identity,
    preferences: JSON.parse(r.preferences), email: r.email, subscribed: Boolean(r.subscribed),
  }));
  return { rows, next: results.length > size ? rows.at(-1).id : null };
}

export async function listOpenDaySessions(env, nowMs = Date.now()) {
  const now = beijingNow(nowMs);
  const { results } = await env.CASE_DB.prepare(
    "SELECT id,event_date,start_time,end_time,location_zh,location_en,map_url_cn,map_url_global,created_at,updated_at FROM open_day_sessions ORDER BY event_date DESC,start_time ASC,id ASC",
  ).all();
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const upcoming = results
    .filter((r) => isSessionActive(r, now))
    .sort((a, b) =>
      cmp(a.event_date, b.event_date) ||
      cmp(a.start_time, b.start_time) ||
      cmp(a.id, b.id),
    );
  const currentId = upcoming[0]?.id || null;
  return {
    today: now.date,
    nowTime: now.time,
    currentId,
    sessions: results.map((r) => ({
      ...serializeSession(r, { isCn: true, includeBothUrls: true }),
      status: r.id === currentId ? "current" : isSessionActive(r, now) ? "upcoming" : "past",
    })),
  };
}

export async function createOpenDaySession(env, user, data) {
  const s = parseSessionPayload(data);
  const id = crypto.randomUUID();
  const stamp = iso();
  const nowSec = Math.floor(Date.now() / 1000);
  const result = await env.CASE_DB.batch([
    env.CASE_DB.prepare(
      `INSERT INTO open_day_sessions(id,event_date,start_time,end_time,location_zh,location_en,map_url_cn,map_url_global,created_by,created_at,updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE ${ADMIN_GUARD}`,
    ).bind(
      id,
      s.eventDate,
      s.startTime,
      s.endTime,
      s.locationZh,
      s.locationEn,
      s.mapUrlCn,
      s.mapUrlGlobal,
      user.id,
      stamp,
      stamp,
      user.id,
      user.session_hash,
      nowSec,
    ),
    env.CASE_DB.prepare(
      "INSERT INTO permission_events(id,actor_id,target_id,action,details,occurred_at) SELECT ?,?,?,?,?,? WHERE changes()=1",
    ).bind(
      crypto.randomUUID(),
      user.id,
      id,
      "open_day_created",
      JSON.stringify({ eventDate: s.eventDate, startTime: s.startTime, endTime: s.endTime }),
      nowSec,
    ),
  ]);
  if (!result[0].meta.changes) fail(403, "FORBIDDEN", "账号状态已变化，请重新登录");
  return {
    session: {
      id,
      ...s,
      mapUrl: s.mapUrlCn || s.mapUrlGlobal || null,
      updatedAt: stamp,
    },
  };
}

export async function updateOpenDaySession(env, user, id, data) {
  const s = parseSessionPayload(data);
  const existing = await env.CASE_DB.prepare(
    "SELECT id FROM open_day_sessions WHERE id=?",
  )
    .bind(id)
    .first();
  if (!existing) fail(404, "NOT_FOUND", "排期不存在");
  const stamp = iso();
  const nowSec = Math.floor(Date.now() / 1000);
  const result = await env.CASE_DB.batch([
    env.CASE_DB.prepare(
      `UPDATE open_day_sessions SET event_date=?,start_time=?,end_time=?,location_zh=?,location_en=?,map_url_cn=?,map_url_global=?,updated_at=? WHERE id=? AND ${ADMIN_GUARD}`,
    ).bind(
      s.eventDate,
      s.startTime,
      s.endTime,
      s.locationZh,
      s.locationEn,
      s.mapUrlCn,
      s.mapUrlGlobal,
      stamp,
      id,
      user.id,
      user.session_hash,
      nowSec,
    ),
    env.CASE_DB.prepare(
      "INSERT INTO permission_events(id,actor_id,target_id,action,details,occurred_at) SELECT ?,?,?,?,?,? WHERE changes()=1",
    ).bind(
      crypto.randomUUID(),
      user.id,
      id,
      "open_day_updated",
      JSON.stringify({ eventDate: s.eventDate, startTime: s.startTime, endTime: s.endTime }),
      nowSec,
    ),
  ]);
  if (!result[0].meta.changes) fail(409, "CONFLICT", "排期或权限已变化，请刷新后重试");
  return {
    session: {
      id,
      ...s,
      mapUrl: s.mapUrlCn || s.mapUrlGlobal || null,
      updatedAt: stamp,
    },
  };
}

export async function deleteOpenDaySession(env, user, id) {
  const existing = await env.CASE_DB.prepare(
    "SELECT id,event_date FROM open_day_sessions WHERE id=?",
  )
    .bind(id)
    .first();
  if (!existing) fail(404, "NOT_FOUND", "排期不存在");
  const nowSec = Math.floor(Date.now() / 1000);
  const result = await env.CASE_DB.batch([
    env.CASE_DB.prepare(
      `DELETE FROM open_day_sessions WHERE id=? AND ${ADMIN_GUARD}`,
    ).bind(id, user.id, user.session_hash, nowSec),
    env.CASE_DB.prepare(
      "INSERT INTO permission_events(id,actor_id,target_id,action,details,occurred_at) SELECT ?,?,?,?,?,? WHERE changes()=1",
    ).bind(
      crypto.randomUUID(),
      user.id,
      id,
      "open_day_deleted",
      JSON.stringify({ eventDate: existing.event_date }),
      nowSec,
    ),
  ]);
  if (!result[0].meta.changes) fail(409, "CONFLICT", "排期或权限已变化，请刷新后重试");
  return { ok: true };
}

const TOPIC_MIN_LEN = 2;
const TOPIC_MAX_LEN = 240;
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

async function getRateHits(env, key, nowSec) {
  const row = await env.CASE_DB.prepare(
    "SELECT hits FROM rate_limits WHERE key=? AND expires_at>?",
  ).bind(key, nowSec).first();
  return row ? Number(row.hits) : 0;
}

async function bumpRateHits(env, key, ttlSec, nowSec) {
  const row = await env.CASE_DB.prepare(
    "INSERT INTO rate_limits(key,hits,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN expires_at<=? THEN 1 ELSE hits+1 END,expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING hits",
  ).bind(key, nowSec + ttlSec, nowSec, nowSec).first();
  return row ? Number(row.hits) : 1;
}

export async function issueTopicChallenge(secret, ipHash, nowMs = Date.now()) {
  const buf = crypto.getRandomValues(new Uint8Array(2));
  const a = 2 + (buf[0] % 8);
  const b = 1 + (buf[1] % 8);
  const id = randomString(16, "abcdefghijklmnopqrstuvwxyz0123456789");
  const exp = nowMs + CHALLENGE_TTL_MS;
  const sig = await topicChallengeMac(secret, `${id}|${a + b}|${exp}|${ipHash}`);
  return {
    prompt: `${a} + ${b} =`,
    token: `${id}.${exp}.${sig}`,
  };
}

async function verifyTopicChallenge(env, secret, ipHash, token, answer, nowMs) {
  if (typeof token !== "string" || !/^[a-z0-9]{16}\.\d{13}\.[a-f0-9]{64}$/.test(token)) {
    return false;
  }
  const answerStr = typeof answer === "number" ? String(answer) : String(answer ?? "").trim();
  if (!/^\d{1,2}$/.test(answerStr)) {
    return false;
  }
  const parsedAnswer = Number(answerStr);
  const [id, expStr, sig] = token.split(".");
  const exp = Number(expStr);
  if (!Number.isSafeInteger(exp) || exp <= nowMs || exp > nowMs + CHALLENGE_TTL_MS + 60000) {
    return false;
  }
  const expected = await topicChallengeMac(secret, `${id}|${parsedAnswer}|${exp}|${ipHash}`);
  if (!equal(expected, sig)) return false;
  const nowSec = Math.floor(nowMs / 1000);
  const used = await bumpRateHits(env, `od-topic-chal:${id}`, 360, nowSec);
  return used === 1;
}

export async function submitTopic(env, request, data, nowMs = Date.now()) {
  exact(data, ["topic", "website", "challengeToken", "challengeAnswer"]);
  // Silent honeypot drop for automated bots
  if (typeof data.website === "string" && data.website.trim().length > 0) {
    return { status: 201, body: { ok: true } };
  }
  const raw = typeof data.topic === "string" ? data.topic.replace(/\s+/g, " ").trim() : "";
  if (raw.length < TOPIC_MIN_LEN || raw.length > TOPIC_MAX_LEN) {
    fail(422, "INVALID_TOPIC", `请输入 ${TOPIC_MIN_LEN} 到 ${TOPIC_MAX_LEN} 字的话题`);
  }

  const nowSec = Math.floor(nowMs / 1000);
  const ip = request?.headers?.get?.("CF-Connecting-IP") || "local-dev";
  const ipHash = await digest(ip);
  const hourKey = `od-topic-h:${ipHash}`;
  const dayKey = `od-topic-d:${ipHash}`;
  const globalKey = "od-topic-global";

  const [hourHits, dayHits, globalHits] = await Promise.all([
    getRateHits(env, hourKey, nowSec),
    getRateHits(env, dayKey, nowSec),
    getRateHits(env, globalKey, nowSec),
  ]);
  if (hourHits >= 5 || dayHits >= 10 || globalHits >= 200) {
    fail(429, "RATE_LIMITED", "提交过于频繁，请稍后再试");
  }

  // On-demand arithmetic verification from the 2nd submission within an hour from the same IP
  let challengeVerified = false;
  if (hourHits >= 1) {
    const hasChallenge = typeof data.challengeToken === "string" && data.challengeToken.length > 0;
    if (!hasChallenge) {
      const challenge = await issueTopicChallenge(env.CASE_SECRET, ipHash, nowMs);
      return {
        status: 403,
        body: { error: "请完成安全确认后再提交", code: "CHALLENGE_REQUIRED", challenge },
      };
    }
    challengeVerified = await verifyTopicChallenge(env, env.CASE_SECRET, ipHash, data.challengeToken, data.challengeAnswer, nowMs);
    if (!challengeVerified) {
      const challenge = await issueTopicChallenge(env.CASE_SECRET, ipHash, nowMs);
      return {
        status: 422,
        body: { error: "答案不对或已过期，已刷新题目", code: "INVALID_CHALLENGE", challenge },
      };
    }
  }

  // Quietly skip already-saved identical submissions from the same IP within 10 minutes
  const dupKey = `od-topic-dup:${await digest(`${ipHash}:${raw.toLowerCase()}`)}`;
  if ((await getRateHits(env, dupKey, nowSec)) > 0) {
    return { status: 201, body: { ok: true } };
  }

  // Atomically insert the topic and increment dedup + rate-limit counters in one D1 batch.
  // Failed or challenged requests never consume submission quota or poison dedup.
  const bumpIfInserted = (key, ttlSec) =>
    env.CASE_DB.prepare(
      "INSERT INTO rate_limits(key,hits,expires_at) SELECT ?,1,? WHERE changes()=1 ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN expires_at<=? THEN 1 ELSE hits+1 END,expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END",
    ).bind(key, nowSec + ttlSec, nowSec, nowSec);

  const writeRes = await env.CASE_DB.batch([
    env.CASE_DB.prepare(
      `INSERT INTO open_day_topics(topic,created_at)
       SELECT ?,?
       WHERE NOT EXISTS(SELECT 1 FROM rate_limits WHERE key=? AND expires_at>?)
         AND COALESCE((SELECT hits FROM rate_limits WHERE key=? AND expires_at>?),0) < ?
         AND COALESCE((SELECT hits FROM rate_limits WHERE key=? AND expires_at>?),0) < 10
         AND COALESCE((SELECT hits FROM rate_limits WHERE key=? AND expires_at>?),0) < 200`,
    ).bind(
      raw, nowMs,
      dupKey, nowSec,
      hourKey, nowSec, challengeVerified ? 5 : 1,
      dayKey, nowSec,
      globalKey, nowSec,
    ),
    bumpIfInserted(dupKey, 600),
    bumpIfInserted(hourKey, 3600),
    bumpIfInserted(dayKey, 86400),
    bumpIfInserted(globalKey, 3600),
  ]);

  if (!writeRes[0].meta.changes) {
    const [nowDup, nowHour, nowDay, nowGlobal] = await Promise.all([
      getRateHits(env, dupKey, nowSec),
      getRateHits(env, hourKey, nowSec),
      getRateHits(env, dayKey, nowSec),
      getRateHits(env, globalKey, nowSec),
    ]);
    if (nowDup > 0) return { status: 201, body: { ok: true } };
    if (nowHour >= 5 || nowDay >= 10 || nowGlobal >= 200) {
      fail(429, "RATE_LIMITED", "提交过于频繁，请稍后再试");
    }
    const challenge = await issueTopicChallenge(env.CASE_SECRET, ipHash, nowMs);
    return {
      status: 403,
      body: { error: "请完成安全确认后再提交", code: "CHALLENGE_REQUIRED", challenge },
    };
  }

  return { status: 201, body: { ok: true } };
}

export async function listTopics(env, params) {
  const before = params.get("before");
  if (before !== null && (!Number.isSafeInteger(Number(before)) || Number(before) <= 0)) {
    fail(400, "INVALID_CURSOR", "分页参数无效");
  }
  const size = params.get("export") === "1" ? 500 : 50;
  const { results } = await env.CASE_DB.prepare(
    "SELECT id,topic,created_at FROM open_day_topics WHERE id < ? ORDER BY id DESC LIMIT ?",
  ).bind(before === null ? Number.MAX_SAFE_INTEGER : Number(before), size + 1).all();
  const rows = results.slice(0, size).map((r) => ({
    id: r.id,
    topic: r.topic,
    createdAt: r.created_at,
  }));
  return { rows, next: results.length > size ? rows.at(-1).id : null };
}

export async function deleteTopic(env, user, id) {
  if (!Number.isSafeInteger(id) || id <= 0) {
    fail(400, "INVALID_ID", "话题编号无效");
  }
  const existing = await env.CASE_DB.prepare(
    "SELECT id FROM open_day_topics WHERE id=?",
  ).bind(id).first();
  if (!existing) fail(404, "NOT_FOUND", "话题不存在");
  const nowSec = Math.floor(Date.now() / 1000);
  const result = await env.CASE_DB.batch([
    env.CASE_DB.prepare(
      `DELETE FROM open_day_topics WHERE id=? AND ${ADMIN_GUARD}`,
    ).bind(id, user.id, user.session_hash, nowSec),
    env.CASE_DB.prepare(
      "INSERT INTO permission_events(id,actor_id,target_id,action,details,occurred_at) SELECT ?,?,?,?,?,? WHERE changes()=1",
    ).bind(
      crypto.randomUUID(),
      user.id,
      String(id),
      "open_day_topic_deleted",
      JSON.stringify({ topicId: id }),
      nowSec,
    ),
  ]);
  if (!result[0].meta.changes) fail(409, "CONFLICT", "话题或权限已变化，请刷新后重试");
  return { ok: true };
}
