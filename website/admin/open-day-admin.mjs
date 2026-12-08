const WEEKDAYS_ZH = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
}

function weekdayZh(isoDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate || "")) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  return WEEKDAYS_ZH[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] || "";
}

function isValidHttpsUrl(raw) {
  const value = raw.trim();
  if (!value) return true;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}

export function setupOpenDayAdmin({ api, toast, report }) {
  const root = document.querySelector("#open-day-panel");
  const slot = root.querySelector("#open-day-sessions");
  const dialog = root.querySelector("#open-day-editor");
  const form = root.querySelector("#open-day-form");
  const titleEl = root.querySelector("#open-day-edit-title");
  const errorEl = root.querySelector("#open-day-error");

  let sessions = [];
  let editing = null;
  let saving = false;
  let opener = null;
  let loadSeq = 0;
  const refreshBtn = root.querySelector("#refresh-open-day");
  const rowActions = new WeakMap();

  function setError(message) {
    errorEl.textContent = message || "";
    errorEl.hidden = !message;
  }

  function statusBadge(s) {
    if (s.status === "current") {
      return '<span class="od-status od-status-current"><i aria-hidden="true"></i>当前公示</span>';
    }
    if (s.status === "upcoming") {
      return '<span class="od-status">待公示</span>';
    }
    return '<span class="od-status od-status-past">已过期</span>';
  }

  function mapLinksMarkup(s) {
    const parts = [];
    if (s.mapUrlCn) {
      parts.push(
        `<a class="od-ext-link" href="${esc(s.mapUrlCn)}" target="_blank" rel="noopener noreferrer">高德地图</a>`,
      );
    }
    if (s.mapUrlGlobal) {
      parts.push(
        `<a class="od-ext-link" href="${esc(s.mapUrlGlobal)}" target="_blank" rel="noopener noreferrer">Google Maps</a>`,
      );
    }
    return parts.length
      ? parts.join('<span class="od-link-dot" aria-hidden="true">·</span>')
      : '<span class="s">未配置（纯文本展示）</span>';
  }

  async function load() {
    const seq = ++loadSeq;
    if (refreshBtn) refreshBtn.disabled = true;
    try {
      const data = await api("/api/admin/open-day/sessions");
      if (seq !== loadSeq) return;
      sessions = data.sessions || [];
      slot.innerHTML = sessions.length
        ? `<table class="ad-table"><thead><tr><th>日期 / 时段</th><th>地点</th><th>地图外链</th><th>状态</th><th>操作</th></tr></thead><tbody>${sessions
            .map(
              (s) =>
                `<tr data-od-id="${esc(s.id)}">` +
                `<td data-label="日期 / 时段"><span class="u">${esc(s.eventDate)} ${esc(weekdayZh(s.eventDate))}</span><span class="s">${esc(s.startTime)} — ${esc(s.endTime)}</span></td>` +
                `<td data-label="地点">${esc(s.locationZh)}<span class="s">${esc(s.locationEn)}</span></td>` +
                `<td data-label="地图外链">${mapLinksMarkup(s)}</td>` +
                `<td data-label="状态">${statusBadge(s)}</td>` +
                `<td data-label="操作"><div class="ad-ops"><button type="button" class="ad-btn" data-edit-od>编辑</button><button type="button" class="ad-btn danger" data-delete-od>删除</button></div></td>` +
                `</tr>`,
            )
            .join("")}</tbody></table>`
        : '<p class="ad-note">尚无开放日排期，官网当前显示「下一期时间待公布」。点击“添加排期”发布最近一场。</p>';
    } catch (error) {
      if (seq === loadSeq) report(error);
    } finally {
      if (seq === loadSeq && refreshBtn) refreshBtn.disabled = false;
    }
  }

  function openEditor(session, trigger) {
    editing = session;
    opener = trigger || null;
    form.reset();
    setError("");
    if (session) {
      form.elements.eventDate.value = session.eventDate || "";
      form.elements.startTime.value = session.startTime || "14:00";
      form.elements.endTime.value = session.endTime || "18:00";
      form.elements.locationZh.value = session.locationZh || "";
      form.elements.locationEn.value = session.locationEn || "";
      form.elements.mapUrlCn.value = session.mapUrlCn || "";
      form.elements.mapUrlGlobal.value = session.mapUrlGlobal || "";
      titleEl.textContent = "编辑排期";
    } else {
      form.elements.startTime.value = "14:00";
      form.elements.endTime.value = "18:00";
      form.elements.locationZh.value = "成都 · RMinte 实验室总部";
      form.elements.locationEn.value = "Chengdu · RMinte Lab HQ";
      titleEl.textContent = "添加排期";
    }
    dialog.showModal();
    form.elements.eventDate.focus();
  }

  function closeEditor() {
    if (saving) return;
    dialog.close();
    opener?.focus();
    opener = null;
  }

  root.querySelector("#add-open-day").onclick = (e) => openEditor(null, e.currentTarget);
  root.querySelector("#refresh-open-day").onclick = load;
  dialog.querySelectorAll("[data-close]").forEach((btn) => {
    btn.onclick = closeEditor;
  });
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeEditor();
  });

  form.onsubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const payload = {
      eventDate: form.elements.eventDate.value.trim(),
      startTime: form.elements.startTime.value.trim(),
      endTime: form.elements.endTime.value.trim(),
      locationZh: form.elements.locationZh.value.trim(),
      locationEn: form.elements.locationEn.value.trim(),
      mapUrlCn: form.elements.mapUrlCn.value.trim(),
      mapUrlGlobal: form.elements.mapUrlGlobal.value.trim(),
    };

    if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.eventDate)) {
      setError("请选择有效的开放日日期。");
      form.elements.eventDate.focus();
      return;
    }
    if (!payload.startTime || !payload.endTime || payload.endTime <= payload.startTime) {
      setError("结束时间必须晚于开始时间。");
      form.elements.endTime.focus();
      return;
    }
    if (!payload.locationZh || !payload.locationEn) {
      setError("请同时填写中文与英文地点名称。");
      (payload.locationZh ? form.elements.locationEn : form.elements.locationZh).focus();
      return;
    }
    if (!isValidHttpsUrl(payload.mapUrlCn)) {
      setError("国内地图链接必须以 https:// 开头。");
      form.elements.mapUrlCn.focus();
      return;
    }
    if (!isValidHttpsUrl(payload.mapUrlGlobal)) {
      setError("海外地图链接必须以 https:// 开头。");
      form.elements.mapUrlGlobal.focus();
      return;
    }

    saving = true;
    setError("");
    form.querySelectorAll("button,input").forEach((el) => (el.disabled = true));
    try {
      const editedId = editing?.id || null;
      if (editing) {
        await api(`/api/admin/open-day/sessions/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await api("/api/admin/open-day/sessions", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      saving = false;
      dialog.close();
      await load();
      toast("已保存", "开放日排期已更新，官网将同步展示最近一期。");
      const restoreTarget = editedId
        ? slot.querySelector(`tr[data-od-id="${editedId}"] [data-edit-od]`) || root.querySelector("#add-open-day")
        : opener;
      restoreTarget?.focus();
      opener = null;
    } catch (error) {
      saving = false;
      if (error.status === 401) {
        dialog.close();
        report(error);
      } else {
        setError(error.message || "未能保存，请稍后重试。");
      }
    } finally {
      saving = false;
      form.querySelectorAll("button,input").forEach((el) => (el.disabled = false));
    }
  };

  slot.addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const row = btn.closest("tr");
    const id = row?.dataset.odId;
    const item = sessions.find((s) => s.id === id);
    if (!item) return;

    if (btn.hasAttribute("data-edit-od")) {
      openEditor(item, btn);
      return;
    }
    if (btn.hasAttribute("data-delete-od")) {
      const ops = btn.closest(".ad-ops");
      rowActions.set(ops, ops.innerHTML);
      ops.innerHTML =
        '<span class="ad-note">删除后官网立即生效</span><button type="button" class="ad-btn solid" data-confirm-od>确认删除</button><button type="button" class="ad-btn" data-cancel-od>取消</button>';
      ops.querySelector("[data-confirm-od]").focus();
      return;
    }
    if (btn.hasAttribute("data-cancel-od")) {
      const ops = btn.closest(".ad-ops");
      ops.innerHTML = rowActions.get(ops);
      ops.querySelector("[data-delete-od]")?.focus();
      return;
    }
    if (btn.hasAttribute("data-confirm-od")) {
      const ops = btn.closest(".ad-ops");
      const buttons = ops ? Array.from(ops.querySelectorAll("button")) : [btn];
      buttons.forEach((b) => { b.disabled = true; });
      try {
        await api(`/api/admin/open-day/sessions/${id}`, { method: "DELETE" });
        await load();
        toast("已删除", "排期已删除。");
      } catch (error) {
        buttons.forEach((b) => { b.disabled = false; });
        report(error);
      }
    }
  });

  return { load };
}
