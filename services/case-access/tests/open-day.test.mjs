import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import {
  beijingNow,
  beijingToday,
  isValidIsoDate,
  isValidTime,
  getCurrentOpenDay,
  submitFeedback,
  listFeedback,
  submitTopic,
  listTopics,
  deleteTopic,
  listOpenDaySessions,
  createOpenDaySession,
  updateOpenDaySession,
  deleteOpenDaySession,
} from "../open-day.mjs";

function createRealD1Fixture() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec(readFileSync(new URL("../migrations/0001.sql", import.meta.url), "utf8"));
  sqlite.exec(readFileSync(new URL("../migrations/0002_account_permissions.sql", import.meta.url), "utf8"));
  sqlite.exec(readFileSync(new URL("../migrations/0009_open_day_sessions.sql", import.meta.url), "utf8"));

  sqlite.exec(readFileSync(new URL("../migrations/0010_open_day_feedback.sql", import.meta.url), "utf8"));
  sqlite.exec(readFileSync(new URL("../migrations/0011_open_day_topics.sql", import.meta.url), "utf8"));

  const nowSec = Math.floor(Date.now() / 1000);
  sqlite
    .prepare(
      "INSERT INTO users(id,username,role,password_mac,can_demo,can_download,created_at,is_owner,must_change_password) VALUES(?,?,?,?,1,1,?,1,0)",
    )
    .run("admin-1", "admin", "admin", "hash", nowSec);
  sqlite.prepare("UPDATE access_settings SET ready=1 WHERE id=1").run();
  sqlite
    .prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)")
    .run("tok-hash", "admin-1", nowSec + 86400);

  const CASE_DB = {
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...b) {
          args = b;
          return stmt;
        },
        async first() {
          return sqlite.prepare(sql).get(...args) ?? null;
        },
        async all() {
          return { results: sqlite.prepare(sql).all(...args) };
        },
        async run() { return stmt._exec(); },
        _exec() {
          const info = sqlite.prepare(sql).run(...args);
          return { meta: { changes: Number(info.changes) } };
        },
      };
      return stmt;
    },
    async batch(stmts) {
      sqlite.exec("BEGIN");
      try {
        const results = stmts.map((s) => s._exec());
        sqlite.exec("COMMIT");
        return results;
      } catch (err) {
        sqlite.exec("ROLLBACK");
        throw err;
      }
    },
  };

  return {
    sqlite,
    env: { CASE_DB, CASE_SECRET: randomBytes(32).toString("base64") },
    admin: { id: "admin-1", session_hash: "tok-hash" },
    close: () => sqlite.close(),
  };
}

test("date and time helpers validate Gregorian dates and Beijing UTC+8 rollover", () => {
  assert.deepEqual(beijingNow(Date.UTC(2026, 11, 18, 15, 59, 59)), {
    date: "2026-12-18",
    time: "23:59",
  });
  assert.deepEqual(beijingNow(Date.UTC(2026, 11, 18, 16, 0, 0)), {
    date: "2026-12-19",
    time: "00:00",
  });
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

test("getCurrentOpenDay and listOpenDaySessions exclude ended same-day sessions at exact end_time boundary", async () => {
  const fx = createRealD1Fixture();
  try {
    const morning = await createOpenDaySession(fx.env, fx.admin, {
      eventDate: "2026-12-18",
      startTime: "09:00",
      endTime: "11:00",
      locationZh: "成都 · 上午场",
      locationEn: "Chengdu · Morning",
      mapUrlCn: "https://surl.amap.com/morning",
      mapUrlGlobal: "https://maps.google.com/?q=morning",
    });
    const afternoon = await createOpenDaySession(fx.env, fx.admin, {
      eventDate: "2026-12-18",
      startTime: "14:00",
      endTime: "18:00",
      locationZh: "成都 · 下午场",
      locationEn: "Chengdu · Afternoon",
      mapUrlCn: "https://surl.amap.com/afternoon",
      mapUrlGlobal: "https://maps.google.com/?q=afternoon",
    });
    const nextWeek = await createOpenDaySession(fx.env, fx.admin, {
      eventDate: "2026-12-25",
      startTime: "14:00",
      endTime: "18:00",
      locationZh: "成都 · 下周场",
      locationEn: "Chengdu · Next Week",
      mapUrlCn: "",
      mapUrlGlobal: "https://maps.google.com/?q=next",
    });

    const bjt = (h, m) => Date.UTC(2026, 11, 18, h - 8, m, 0);

    // 10:59 BJT -> morning still active
    const at1059 = await getCurrentOpenDay(fx.env, { cf: { country: "CN" } }, bjt(10, 59));
    assert.equal(at1059.session?.id, morning.session.id);
    assert.equal(at1059.session?.mapUrl, "https://surl.amap.com/morning");
    const list1059 = await listOpenDaySessions(fx.env, bjt(10, 59));
    assert.equal(list1059.currentId, morning.session.id);
    assert.equal(list1059.sessions.find((s) => s.id === morning.session.id)?.status, "current");
    assert.equal(list1059.sessions.find((s) => s.id === afternoon.session.id)?.status, "upcoming");

    // 11:00 BJT (and 15:00 BJT) -> morning ended, afternoon becomes current
    for (const ts of [bjt(11, 0), bjt(15, 0)]) {
      const cur = await getCurrentOpenDay(fx.env, { cf: { country: "US" } }, ts);
      assert.equal(cur.session?.id, afternoon.session.id);
      assert.equal(cur.session?.mapUrl, "https://maps.google.com/?q=afternoon");
      const list = await listOpenDaySessions(fx.env, ts);
      assert.equal(list.currentId, afternoon.session.id);
      assert.equal(list.sessions.find((s) => s.id === morning.session.id)?.status, "past");
      assert.equal(list.sessions.find((s) => s.id === afternoon.session.id)?.status, "current");
      assert.equal(list.sessions.find((s) => s.id === nextWeek.session.id)?.status, "upcoming");
    }

    // 18:00 BJT (same day, both sessions ended) -> rolls over to nextWeek
    const at1800 = await getCurrentOpenDay(fx.env, { cf: { country: "CN" } }, bjt(18, 0));
    assert.equal(at1800.session?.id, nextWeek.session.id);
    // CN visitor falls back to global URL when CN URL is empty
    assert.equal(at1800.session?.mapUrl, "https://maps.google.com/?q=next");
    const list1800 = await listOpenDaySessions(fx.env, bjt(18, 0));
    assert.equal(list1800.currentId, nextWeek.session.id);
    assert.equal(list1800.sessions.find((s) => s.id === morning.session.id)?.status, "past");
    assert.equal(list1800.sessions.find((s) => s.id === afternoon.session.id)?.status, "past");
    assert.equal(list1800.sessions.find((s) => s.id === nextWeek.session.id)?.status, "current");

    // After nextWeek ends (2026-12-25 18:00 BJT) -> null (TBA)
    const allEnded = Date.UTC(2026, 11, 25, 10, 0, 0);
    const tba = await getCurrentOpenDay(fx.env, { cf: { country: "CN" } }, allEnded);
    assert.equal(tba.session, null);
    const listTba = await listOpenDaySessions(fx.env, allEnded);
    assert.equal(listTba.currentId, null);
    assert.ok(listTba.sessions.every((s) => s.status === "past"));
  } finally {
    fx.close();
  }
});

test("admin CRUD creates, updates, deletes sessions with audit events and rejects invalid inputs or revoked admin", async () => {
  const fx = createRealD1Fixture();
  try {
    const created = await createOpenDaySession(fx.env, fx.admin, {
      eventDate: "2026-12-18",
      startTime: "14:00",
      endTime: "18:00",
      locationZh: "成都 · RMinte 实验室总部",
      locationEn: "Chengdu · RMinte Lab HQ",
      mapUrlCn: "",
      mapUrlGlobal: "",
    });
    assert.equal(created.session.eventDate, "2026-12-18");
    assert.equal(created.session.mapUrl, null);

    const updated = await updateOpenDaySession(fx.env, fx.admin, created.session.id, {
      eventDate: "2026-12-25",
      startTime: "15:00",
      endTime: "19:00",
      locationZh: "成都 · RMinte 实验室总部",
      locationEn: "Chengdu · RMinte Lab HQ",
      mapUrlCn: "https://surl.amap.com/example",
      mapUrlGlobal: "https://maps.google.com/?q=Chengdu+RMinte",
    });
    assert.equal(updated.session.eventDate, "2026-12-25");
    assert.equal(updated.session.mapUrlCn, "https://surl.amap.com/example");

    await assert.rejects(
      () =>
        createOpenDaySession(fx.env, fx.admin, {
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
        createOpenDaySession(fx.env, fx.admin, {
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
        createOpenDaySession(fx.env, fx.admin, {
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

    // Revoked session is blocked by ADMIN_GUARD in SQL
    const revokedAdmin = { id: "admin-1", session_hash: "invalid-token" };
    await assert.rejects(
      () =>
        createOpenDaySession(fx.env, revokedAdmin, {
          eventDate: "2026-12-26",
          startTime: "14:00",
          endTime: "18:00",
          locationZh: "成都",
          locationEn: "Chengdu",
          mapUrlCn: "",
          mapUrlGlobal: "",
        }),
      /重新登录/,
    );

    const deleted = await deleteOpenDaySession(fx.env, fx.admin, created.session.id);
    assert.equal(deleted.ok, true);

    const events = fx.sqlite
      .prepare("SELECT action FROM permission_events ORDER BY rowid")
      .all()
      .map((r) => r.action);
    assert.deepEqual(events, ["open_day_created", "open_day_updated", "open_day_deleted"]);
  } finally {
    fx.close();
  }
});

const event = {
  eventDate: "2026-12-18", startTime: "15:00", endTime: "18:00",
  locationZh: "成都", locationEn: "Chengdu",
};
const at = (h, m = 0) => Date.UTC(2026, 11, 18, h - 8, m);
const answer = {
  interests: [1, 4], identity: 6, preferences: [2, 3, 5],
  email: "visitor@example.org", subscribed: false,
};

test("Beijing feedback window is independent of the next public event; no late reassignment", async t => {
  const fx = createRealD1Fixture();
  t.after(fx.close);
  const { env, admin } = fx;
  const current = time => getCurrentOpenDay(env, {}, time);
  assert.equal((await current(at(16))).feedback, null);
  const { session } = await createOpenDaySession(env, admin, event);
  const later = await createOpenDaySession(env, admin, { ...event, eventDate: "2026-12-25" });
  const data = { ...answer, sessionId: session.id };
  const before = await current(at(15) - 1);
  assert.equal(before.refreshAt, at(15));
  assert.equal(before.feedback, null);
  await assert.rejects(submitFeedback(env, data, at(15) - 1), { code: "FEEDBACK_CLOSED" });
  const live = await current(at(15));
  assert.equal(live.feedback.id, session.id);
  assert.equal(live.refreshAt, at(18));
  await submitFeedback(env, data, at(15));
  const after = await current(at(18));
  assert.equal(after.session.id, later.session.id);
  assert.equal(after.feedback.id, session.id);
  assert.equal(after.refreshAt, at(24));
  await assert.rejects(submitFeedback(env, { ...data, sessionId: later.session.id }, at(19)), { status: 409 });
  await submitFeedback(env, { ...data, subscribed: true }, at(24) - 1);
  await assert.rejects(submitFeedback(env, data, at(24)), { code: "FEEDBACK_CLOSED" });
  assert.equal((await current(at(24))).feedback, null);
  await deleteOpenDaySession(env, admin, session.id);
  await assert.rejects(submitFeedback(env, data, at(19)), { status: 409 });
  const {rows} = await listFeedback(env, new URLSearchParams());
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map(r => r.subscribed), [true, false]);
  assert.deepEqual(rows[1], { ...data, id: 1, createdAt: at(15) });
});

test("Feedback rejects malformed email addresses before writing and accepts tagged addresses", async t => {
  const fx = createRealD1Fixture();
  t.after(fx.close);
  const { env, admin } = fx;
  const { session } = await createOpenDaySession(env, admin, event);
  const submit = email => submitFeedback(env, { ...answer, sessionId: session.id, email }, at(16));
  for (const email of [
    "visitor@example.org,com", "visitor@example..org", "visitor@-example.org",
    "visitor@example-.org", "visitor@ex_ample.org", "visitor@@example.org",
    ".visitor@example.org", "visitor..name@example.org", "a,b@example.org",
  ]) {
    await assert.rejects(submit(email), { status: 422, code: "INVALID_FEEDBACK" }, email);
  }
  const valid = ["first.last+demo@events.example.org", "o'brien@rm-01.example", "访客@示例.公司"];
  for (const email of valid) await submit(email);
  const { rows } = await listFeedback(env, new URLSearchParams());
  assert.deepEqual(rows.map(row => row.email), valid.reverse());
});

test("Only complete fixed-choice responses are saved; paging and export preserve all rows", async t => {
  const fx = createRealD1Fixture();
  t.after(fx.close);
  const { env, admin } = fx;
  const { session } = await createOpenDaySession(env, admin, event);
  const data = { ...answer, sessionId: session.id };
  for (const invalid of [
    { interests: [] }, { interests: [0] }, { interests: [1, 1] }, { preferences: [6] },
    { preferences: [] }, { identity: [2] }, { identity: 7 }, { email: "bad" }, { email: "" },
    { subscribed: "false" }, { subscribed: null }, { subscribed: 1 },
  ]) {
    await assert.rejects(submitFeedback(env, { ...data, ...invalid }, at(16)), { status: 422 });
  }
  const read = query => listFeedback(env, new URLSearchParams(query));
  assert.deepEqual((await read()).rows, []);
  for (let i = 0; i < 51; i++) await submitFeedback(env, data, at(16) + i);
  const first = await read();
  assert.equal(first.rows.length, 50);
  const second = await read({ before: first.next });
  assert.equal(second.rows.length, 1);
  assert.equal(second.next, null);
  assert.deepEqual((await read({ export: "1" })).rows, [...first.rows, ...second.rows]);
});

test("Anonymous topic submission: 1st free, 2nd triggers HMAC challenge, honeypot drops, admin lists & deletes", async t => {
  const fx = createRealD1Fixture();
  t.after(fx.close);
  const { env, admin } = fx;
  const req = (ip = "203.0.113.10") => ({ headers: new Headers({ "CF-Connecting-IP": ip }) });
  const nowMs = Date.UTC(2026, 11, 18, 12, 0, 0);

  // Invalid lengths rejected
  await assert.rejects(submitTopic(env, req(), { topic: "a" }, nowMs), { status: 422, code: "INVALID_TOPIC" });
  await assert.rejects(submitTopic(env, req(), { topic: "x".repeat(241) }, nowMs), { status: 422, code: "INVALID_TOPIC" });

  // Honeypot silently succeeds without writing
  const honey = await submitTopic(env, req(), { topic: "正常话题内容", website: "https://spam.example" }, nowMs);
  assert.equal(honey.status, 201);
  assert.equal((await listTopics(env, new URLSearchParams())).rows.length, 0);

  // 1st real submission from IP succeeds with zero friction
  const first = await submitTopic(env, req(), { topic: "想听 TianshanOS 的本地多卡调度" }, nowMs);
  assert.equal(first.status, 201);
  assert.equal((await listTopics(env, new URLSearchParams())).rows.length, 1);

  // 2nd submission from same IP without challenge -> 403 CHALLENGE_REQUIRED with math prompt
  const needChal = await submitTopic(env, req(), { topic: "想了解 RM-01 的量化吞吐" }, nowMs + 1000);
  assert.equal(needChal.status, 403);
  assert.equal(needChal.body.code, "CHALLENGE_REQUIRED");
  assert.match(needChal.body.challenge.prompt, /^\d+ \+ \d+ =$/);

  // Wrong answer -> 422 INVALID_CHALLENGE with refreshed challenge
  const wrong = await submitTopic(env, req(), {
    topic: "想了解 RM-01 的量化吞吐",
    challengeToken: needChal.body.challenge.token,
    challengeAnswer: "99",
  }, nowMs + 2000);
  assert.equal(wrong.status, 422);
  assert.equal(wrong.body.code, "INVALID_CHALLENGE");

  // Solve refreshed challenge -> 201
  const [, a, b] = wrong.body.challenge.prompt.match(/^(\d+) \+ (\d+) =$/);
  // Empty string answer is rejected (must not coerce "" to 0)
  const emptyAns = await submitTopic(env, req(), {
    topic: "想了解 RM-01 的量化吞吐",
    challengeToken: wrong.body.challenge.token,
    challengeAnswer: "",
  }, nowMs + 2500);
  assert.equal(emptyAns.status, 422);
  assert.equal(emptyAns.body.code, "INVALID_CHALLENGE");

  // Challenge token issued to IP A cannot be used by IP B
  const [, a2, b2] = emptyAns.body.challenge.prompt.match(/^(\d+) \+ (\d+) =$/);
  await submitTopic(env, req("198.51.100.2"), { topic: "另一 IP 的第一条话题" }, nowMs + 2600);
  const crossIp = await submitTopic(env, req("198.51.100.2"), {
    topic: "尝试复用别 IP 的令牌",
    challengeToken: emptyAns.body.challenge.token,
    challengeAnswer: Number(a2) + Number(b2),
  }, nowMs + 2700);
  assert.equal(crossIp.status, 422);
  assert.equal(crossIp.body.code, "INVALID_CHALLENGE");

  // Original IP solves its own refreshed challenge -> 201
  const solved = await submitTopic(env, req(), {
    topic: "想了解 RM-01 的量化吞吐",
    challengeToken: emptyAns.body.challenge.token,
    challengeAnswer: Number(a2) + Number(b2),
  }, nowMs + 3000);
  assert.equal(solved.status, 201);

  // Replaying the same challenge token is rejected
  const replay = await submitTopic(env, req(), {
    topic: "第三条不同话题",
    challengeToken: emptyAns.body.challenge.token,
    challengeAnswer: Number(a2) + Number(b2),
  }, nowMs + 4000);
  assert.equal(replay.status, 422);
  assert.equal(replay.body.code, "INVALID_CHALLENGE");

  // Parallel burst from a fresh IP: at most 1 succeeds without challenge
  const burstResults = await Promise.all([
    submitTopic(env, req("198.51.100.99"), { topic: "并发话题一" }, nowMs + 5000),
    submitTopic(env, req("198.51.100.99"), { topic: "并发话题二" }, nowMs + 5000),
    submitTopic(env, req("198.51.100.99"), { topic: "并发话题三" }, nowMs + 5000),
  ]);
  assert.equal(burstResults.filter((r) => r.status === 201).length, 1);
  assert.equal(burstResults.filter((r) => r.status === 403 && r.body.code === "CHALLENGE_REQUIRED").length, 2);

  // Admin list & delete (with audit + revoked admin rejection)
  const listed = await listTopics(env, new URLSearchParams());
  assert.equal(listed.rows.length, 4);
  assert.ok(listed.rows.some((r) => r.topic === "想了解 RM-01 的量化吞吐"));
  assert.ok(listed.rows.some((r) => r.topic === "想听 TianshanOS 的本地多卡调度"));

  await assert.rejects(
    deleteTopic(env, { id: "admin-1", session_hash: "bad" }, listed.rows[0].id),
    { status: 409 },
  );
  const del = await deleteTopic(env, admin, listed.rows[0].id);
  assert.equal(del.ok, true);
  assert.equal((await listTopics(env, new URLSearchParams())).rows.length, 3);

  const audit = fx.sqlite.prepare("SELECT action FROM permission_events WHERE action='open_day_topic_deleted'").all();
  assert.equal(audit.length, 1);
});

test("Topic retries after challenge or transient batch failure persist, and AUTOINCREMENT prevents stale-ID deletion", async t => {
  const fx = createRealD1Fixture();
  t.after(fx.close);
  const { env, admin } = fx;
  const req = (ip) => ({ headers: new Headers({ "CF-Connecting-IP": ip }) });
  const nowMs = Date.UTC(2026, 11, 18, 13, 0, 0);

  // 1. 5-way concurrent burst: 1 succeeds, 4 get 403 without burning hourly quota; solving challenge on a 403 succeeds
  const burst = await Promise.all([
    submitTopic(env, req("198.51.100.10"), { topic: "首发话题甲" }, nowMs),
    submitTopic(env, req("198.51.100.10"), { topic: "并发被拦话题乙" }, nowMs),
    submitTopic(env, req("198.51.100.10"), { topic: "并发被拦话题丙" }, nowMs),
    submitTopic(env, req("198.51.100.10"), { topic: "并发被拦话题丁" }, nowMs),
    submitTopic(env, req("198.51.100.10"), { topic: "并发被拦话题戊" }, nowMs),
  ]);
  assert.equal(burst.filter((r) => r.status === 201).length, 1);
  assert.equal(burst.filter((r) => r.status === 403).length, 4);
  const challenged = burst.find((r) => r.status === 403);
  const [, a, b] = challenged.body.challenge.prompt.match(/^(\d+) \+ (\d+) =$/);
  const retry = await submitTopic(env, req("198.51.100.10"), {
    topic: "并发被拦话题乙",
    challengeToken: challenged.body.challenge.token,
    challengeAnswer: Number(a) + Number(b),
  }, nowMs + 1000);
  assert.equal(retry.status, 201);
  const afterBurst = (await listTopics(env, new URLSearchParams())).rows.map((r) => r.topic);
  assert.ok(afterBurst.includes("并发被拦话题乙"), "retried topic after 5-way burst 403 must not hit 429 and must persist");

  // 2. 5 consecutive transient D1 batch failures must NOT burn quota or poison dedup
  const origBatch = env.CASE_DB.batch;
  let remainingFailures = 5;
  env.CASE_DB.batch = async (stmts) => {
    if (remainingFailures > 0) {
      remainingFailures--;
      throw new Error("transient D1 failure");
    }
    return origBatch(stmts);
  };
  for (let i = 0; i < 5; i++) {
    await assert.rejects(
      submitTopic(env, req("198.51.100.20"), { topic: "瞬时失败后重试的话题" }, nowMs + 2000 + i),
      /transient D1 failure/,
    );
  }
  const recovered = await submitTopic(env, req("198.51.100.20"), { topic: "瞬时失败后重试的话题" }, nowMs + 3000);
  assert.equal(recovered.status, 201);
  const afterRetry = (await listTopics(env, new URLSearchParams())).rows.map((r) => r.topic);
  assert.ok(afterRetry.includes("瞬时失败后重试的话题"), "first retry after 5 transient D1 failures must persist directly");

  // 3. AUTOINCREMENT prevents stale delete of deleted max ID from deleting a newer topic
  const latestBefore = (await listTopics(env, new URLSearchParams())).rows[0];
  await deleteTopic(env, admin, latestBefore.id);
  await submitTopic(env, req("198.51.100.30"), { topic: "删除后新到的无辜话题" }, nowMs + 5000);
  const newest = (await listTopics(env, new URLSearchParams())).rows[0];
  assert.ok(newest.id > latestBefore.id, "AUTOINCREMENT must not reuse deleted max ID");
  await assert.rejects(deleteTopic(env, admin, latestBefore.id), { status: 404 });
  assert.equal((await listTopics(env, new URLSearchParams())).rows[0].topic, "删除后新到的无辜话题");
});

test("Saved topic retries receive success before the challenge and hourly quota checks", async t => {
  const fx = createRealD1Fixture();
  t.after(fx.close);
  const request = { headers: new Headers({ "CF-Connecting-IP": "203.0.113.11" }) };
  const nowMs = Date.UTC(2026, 11, 18, 14, 0, 0);
  const submit = (body, elapsedMs = 0) => submitTopic(fx.env, request, body, nowMs + elapsedMs);
  const accepted = { status: 201, body: { ok: true } };

  assert.deepEqual(await submit({ topic: "First topic" }), accepted);
  for (let n = 2; n <= 5; n++) {
    const topic = `Topic number ${n}`;
    const required = await submit({ topic });
    assert.equal(required.body.code, "CHALLENGE_REQUIRED");
    const [, a, b] = required.body.challenge.prompt.match(/^(\d+) \+ (\d+) =$/);
    const body = {
      topic,
      challengeToken: required.body.challenge.token,
      challengeAnswer: Number(a) + Number(b),
    };
    assert.deepEqual(await submit(body), accepted);
    if (n === 2 || n === 5) assert.deepEqual(await submit(body, 1000), accepted);
  }

  assert.deepEqual(await submit({ topic: "  topic   number 5 " }, 1000), accepted);
  const rateLimited = { status: 429, code: "RATE_LIMITED" };
  await assert.rejects(submit({ topic: "New topic at quota" }, 1000), rateLimited);
  await assert.rejects(submit({ topic: "Topic number 5" }, 600_000), rateLimited);
  const { rows } = await listTopics(fx.env, new URLSearchParams());
  assert.deepEqual(rows.map(row => row.topic), [
    "Topic number 5", "Topic number 4", "Topic number 3", "Topic number 2", "First topic",
  ]);
});
