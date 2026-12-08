import { exact, text, fail, iso } from "../sample-loan/domain.mjs";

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
  const row = await env.CASE_DB.prepare(
    "SELECT id,event_date,start_time,end_time,location_zh,location_en,map_url_cn,map_url_global,updated_at FROM open_day_sessions WHERE event_date>? OR (event_date=? AND end_time>?) ORDER BY event_date ASC,start_time ASC,id ASC LIMIT 1",
  )
    .bind(now.date, now.date, now.time)
    .first();
  return {
    today: now.date,
    nowTime: now.time,
    isCn,
    session: row ? serializeSession(row, { isCn, includeBothUrls: true }) : null,
  };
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
