import test from "node:test";
import assert from "node:assert/strict";
import {
  beijingToday,
  isValidIsoDate,
  isValidTime,
  getCurrentOpenDay,
  listOpenDaySessions,
  createOpenDaySession,
  updateOpenDaySession,
  deleteOpenDaySession,
} from "../open-day.mjs";

function createFakeDb(initialRows = [], { adminValid = true } = {}) {
  const rows = new Map(initialRows.map((r) => [r.id, { ...r }]));
  const events = [];
  let lastChanges = 0;

  return {
    rows,
    events,
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...b) {
          args = b;
          return stmt;
        },
        async first() {
          if (sql.includes("FROM open_day_sessions WHERE event_date>=")) {
            const today = args[0];
            const matches = [...rows.values()]
              .filter((r) => r.event_date >= today)
              .sort(
                (a, b) =>
                  a.event_date.localeCompare(b.event_date) ||
                  a.start_time.localeCompare(b.start_time) ||
                  a.id.localeCompare(b.id),
              );
            return matches[0] || null;
          }
          if (sql.includes("FROM open_day_sessions WHERE id=?")) {
            return rows.get(args[0]) || null;
          }
          return null;
        },
        async all() {
          if (sql.includes("FROM open_day_sessions ORDER BY")) {
            const list = [...rows.values()].sort(
              (a, b) =>
                b.event_date.localeCompare(a.event_date) ||
                a.start_time.localeCompare(b.start_time) ||
                a.id.localeCompare(b.id),
            );
            return { results: list };
          }
          return { results: [] };
        },
        _exec() {
          if (sql.startsWith("INSERT INTO open_day_sessions")) {
            if (!adminValid) {
              lastChanges = 0;
              return { meta: { changes: 0 } };
            }
            const [
              id,
              event_date,
              start_time,
              end_time,
              location_zh,
              location_en,
              map_url_cn,
              map_url_global,
              created_by,
              created_at,
              updated_at,
            ] = args;
            rows.set(id, {
              id,
              event_date,
              start_time,
              end_time,
              location_zh,
              location_en,
              map_url_cn,
              map_url_global,
              created_by,
              created_at,
              updated_at,
            });
            lastChanges = 1;
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("UPDATE open_day_sessions")) {
            const [
              event_date,
              start_time,
              end_time,
              location_zh,
              location_en,
              map_url_cn,
              map_url_global,
              updated_at,
              id,
            ] = args;
            if (!adminValid || !rows.has(id)) {
              lastChanges = 0;
              return { meta: { changes: 0 } };
            }
            rows.set(id, {
              ...rows.get(id),
              event_date,
              start_time,
              end_time,
              location_zh,
              location_en,
              map_url_cn,
              map_url_global,
              updated_at,
            });
            lastChanges = 1;
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("DELETE FROM open_day_sessions")) {
            const [id] = args;
            if (!adminValid || !rows.has(id)) {
              lastChanges = 0;
              return { meta: { changes: 0 } };
            }
            rows.delete(id);
            lastChanges = 1;
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("INSERT INTO permission_events")) {
            if (lastChanges === 1) {
              events.push({ id: args[0], actor: args[1], target: args[2], action: args[3] });
              return { meta: { changes: 1 } };
            }
            return { meta: { changes: 0 } };
          }
          return { meta: { changes: 0 } };
        },
      };
      return stmt;
    },
    async batch(stmts) {
      return stmts.map((s) => s._exec());
    },
  };
}

test("date and time helpers validate Gregorian dates and Beijing UTC+8 rollover", () => {
  assert.equal(beijingToday(Date.UTC(2026, 11, 18, 15, 59, 59)), "2026-12-18");
  assert.equal(beijingToday(Date.UTC(2026, 11, 18, 16, 0, 0)), "2026-12-19");
  assert.equal(isValidIsoDate("2026-12-18"), true);
  assert.equal(isValidIsoDate("2028-02-29"), true);
  assert.equal(isValidIsoDate("2026-02-29"), false);
  assert.equal(isValidIsoDate("2026-13-01"), false);
  assert.equal(isValidTime("14:00"), true);
  assert.equal(isValidTime("24:00"), false);
  assert.equal(isValidTime("9:00"), false);
});

test("getCurrentOpenDay picks nearest non-expired session and routes CN vs global map URL with fallback", async () => {
  const db = createFakeDb([
    {
      id: "past",
      event_date: "2026-12-01",
      start_time: "14:00",
      end_time: "18:00",
      location_zh: "成都",
      location_en: "Chengdu",
      map_url_cn: "https://uri.amap.com/marker?name=past",
      map_url_global: "https://maps.google.com/?q=past",
      updated_at: "2026-12-01T00:00:00.000Z",
    },
    {
      id: "later",
      event_date: "2027-01-15",
      start_time: "14:00",
      end_time: "18:00",
      location_zh: "成都",
      location_en: "Chengdu",
      map_url_cn: null,
      map_url_global: "https://maps.google.com/?q=later",
      updated_at: "2026-12-08T00:00:00.000Z",
    },
    {
      id: "nearest",
      event_date: "2026-12-18",
      start_time: "14:00",
      end_time: "18:00",
      location_zh: "成都 · RMinte 实验室总部",
      location_en: "Chengdu · RMinte Lab HQ",
      map_url_cn: "https://uri.amap.com/marker?name=rminte",
      map_url_global: "https://maps.google.com/?q=rminte",
      updated_at: "2026-12-08T00:00:00.000Z",
    },
  ]);

  const nowMs = Date.UTC(2026, 11, 8, 12, 0, 0);
  const cn = await getCurrentOpenDay({ CASE_DB: db }, { cf: { country: "CN" } }, nowMs);
  assert.equal(cn.isCn, true);
  assert.equal(cn.session.id, "nearest");
  assert.equal(cn.session.mapUrl, "https://uri.amap.com/marker?name=rminte");

  const us = await getCurrentOpenDay({ CASE_DB: db }, { cf: { country: "US" } }, nowMs);
  assert.equal(us.isCn, false);
  assert.equal(us.session.mapUrl, "https://maps.google.com/?q=rminte");

  // After Dec 18 passes (Beijing Dec 19), picks Jan 15 and falls back to Google Maps for CN when Amap URL is empty
  const afterDec18 = Date.UTC(2026, 11, 18, 16, 1, 0);
  const cnFallback = await getCurrentOpenDay({ CASE_DB: db }, { cf: { country: "CN" } }, afterDec18);
  assert.equal(cnFallback.session.id, "later");
  assert.equal(cnFallback.session.mapUrl, "https://maps.google.com/?q=later");

  // After all sessions pass, returns null
  const afterAll = Date.UTC(2027, 0, 16, 0, 0, 0);
  const tba = await getCurrentOpenDay({ CASE_DB: db }, { cf: { country: "CN" } }, afterAll);
  assert.equal(tba.session, null);
});

test("admin CRUD creates, lists, updates, deletes sessions and rejects invalid inputs", async () => {
  const db = createFakeDb();
  const env = { CASE_DB: db };
  const admin = { id: "admin-1", session_hash: "hash-1" };

  const created = await createOpenDaySession(env, admin, {
    eventDate: "2026-12-18",
    startTime: "14:00",
    endTime: "18:00",
    locationZh: "成都 · RMinte 实验室总部",
    locationEn: "Chengdu · RMinte Lab HQ",
    mapUrlCn: "",
    mapUrlGlobal: "https://maps.google.com/?q=Chengdu+RMinte",
  });
  assert.equal(created.session.eventDate, "2026-12-18");
  assert.equal(created.session.mapUrlCn, null);
  assert.equal(created.session.mapUrlGlobal, "https://maps.google.com/?q=Chengdu+RMinte");
  assert.equal(db.events.length, 1);

  const listed = await listOpenDaySessions(env, Date.UTC(2026, 11, 8, 12, 0, 0));
  assert.equal(listed.currentId, created.session.id);
  assert.equal(listed.sessions[0].status, "current");

  const updated = await updateOpenDaySession(env, admin, created.session.id, {
    eventDate: "2026-12-25",
    startTime: "13:30",
    endTime: "17:30",
    locationZh: "成都 · RMinte 实验室总部",
    locationEn: "Chengdu · RMinte Lab HQ",
    mapUrlCn: "https://surl.amap.com/example",
    mapUrlGlobal: "https://maps.google.com/?q=Chengdu+RMinte",
  });
  assert.equal(updated.session.eventDate, "2026-12-25");
  assert.equal(updated.session.mapUrlCn, "https://surl.amap.com/example");

  // Rejects non-https map URL and endTime <= startTime
  await assert.rejects(
    () =>
      createOpenDaySession(env, admin, {
        eventDate: "2026-12-20",
        startTime: "18:00",
        endTime: "14:00",
        locationZh: "成都",
        locationEn: "Chengdu",
        mapUrlCn: "",
        mapUrlGlobal: "",
      }),
    /结束时间/,
  );
  await assert.rejects(
    () =>
      createOpenDaySession(env, admin, {
        eventDate: "2026-12-20",
        startTime: "14:00",
        endTime: "18:00",
        locationZh: "成都",
        locationEn: "Chengdu",
        mapUrlCn: "javascript:alert(1)",
        mapUrlGlobal: "",
      }),
    /https/,
  );

  await assert.rejects(
    () =>
      createOpenDaySession(env, admin, {
        eventDate: "2026-12-20",
        startTime: "14:00",
        endTime: "18:00",
        locationZh: "成都\n总部",
        locationEn: "Chengdu",
        mapUrlCn: "",
        mapUrlGlobal: "",
      }),
    /换行/,
  );

  const deleted = await deleteOpenDaySession(env, admin, created.session.id);
  assert.equal(deleted.ok, true);
  assert.equal(db.rows.size, 0);
});
