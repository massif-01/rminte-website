(() => {
  const dialog = document.querySelector(".dealer-dialog");
  const title = document.querySelector("#dealerDialogTitle");
  const message = document.querySelector("#dealerDialogMessage");
  const help = document.querySelector("[data-dealer-help]");
  const loginBtn = document.querySelector("[data-case-login]");
  const accessBar = document.querySelector("[data-dealer-access]");
  const accessText = document.querySelector("[data-dealer-access-text]");
  const accessLoginBtn = document.querySelector("[data-dealer-login-inline]");
  const accessIcon = document.querySelector("[data-dealer-access-icon]");
  const accessDot = document.querySelector("[data-dealer-access-dot]");
  let opener;
  let lang = RM_I18N.initial();
  let state = "login";
  let currentUser = null;

  const COPY = {
    login: {
      title: { zh: "下载前请先登录", en: "Sign in to download" },
      message: {
        zh: "请先登录 RMinte 专属账号，再下载经销商资料。",
        en: "Please sign in with your RMinte account to download dealer resources.",
      },
      help: {
        zh: "登录成功后将自动开始下载当前文件。",
        en: "Your download will start automatically once you sign in.",
      },
    },
    forbidden: {
      title: { zh: "没有权限", en: "Access denied" },
      message: {
        zh: "当前账号暂未开通经销商资料下载权限，请联系对接人员协助开启。",
        en: "This account does not yet have access to dealer downloads. Please contact your RMinte representative to enable it.",
      },
      help: {
        zh: "权限开通后，可直接重新下载，无需再次登录。",
        en: "Once access is granted, try downloading again. You do not need to sign in again.",
      },
    },
    unavailable: {
      title: { zh: "暂时无法下载", en: "Download unavailable" },
      message: {
        zh: "资料暂时不可用，请稍后重试。",
        en: "This document is temporarily unavailable. Please try again later.",
      },
      help: {
        zh: "如需协助，请联系对接人员。",
        en: "For assistance, please contact your RMinte representative.",
      },
    },
    password: {
      title: {
        zh: "请先修改初始密码",
        en: "Change your initial password first",
      },
      message: {
        zh: "请前往管理后台修改初始密码，然后重新登录下载。",
        en: "Change your initial password in the admin console, then sign in again to download.",
      },
      help: {
        zh: "如需协助，请联系对接人员。",
        en: "For assistance, please contact your RMinte representative.",
      },
    },
  };

  const ACCESS_COPY = {
    signedOut: { zh: "需授权登录后下载", en: "Sign in required to download" },
    granted: { zh: "已授权下载", en: "Download authorised" },
    noPerm: { zh: "当前账号未开通下载权限", en: "Dealer downloads not enabled" },
    signInNow: { zh: "立即登录", en: "Sign in" },
  };

  function renderAccessBar() {
    if (!accessBar || !accessText) return;
    const granted =
      !!currentUser &&
      !currentUser.must_change_password &&
      (currentUser.role === "admin" || !!currentUser.can_download_dealer);
    if (!currentUser) {
      accessBar.dataset.auth = "out";
      accessIcon?.removeAttribute("hidden");
      accessDot?.setAttribute("hidden", "");
      accessText.textContent = RM_I18N.text(ACCESS_COPY.signedOut, lang);
      if (accessLoginBtn) {
        accessLoginBtn.hidden = false;
        accessLoginBtn.textContent = RM_I18N.text(ACCESS_COPY.signInNow, lang);
      }
    } else if (granted) {
      accessBar.dataset.auth = "granted";
      accessIcon?.setAttribute("hidden", "");
      accessDot?.removeAttribute("hidden");
      accessText.textContent = `${RM_I18N.text(ACCESS_COPY.granted, lang)} · ${currentUser.username}`;
      if (accessLoginBtn) accessLoginBtn.hidden = true;
    } else {
      accessBar.dataset.auth = "denied";
      accessIcon?.setAttribute("hidden", "");
      accessDot?.removeAttribute("hidden");
      accessText.textContent = `${RM_I18N.text(ACCESS_COPY.noPerm, lang)} · ${currentUser.username}`;
      if (accessLoginBtn) accessLoginBtn.hidden = true;
    }
  }

  function render() {
    for (const [element, key] of [
      [title, "title"],
      [message, "message"],
      [help, "help"],
    ]) {
      const pair = COPY[state][key];
      element.dataset.zh = pair.zh;
      element.dataset.en = pair.en;
      element.textContent = RM_I18N.text(pair, lang);
    }
    loginBtn.hidden = state !== "login";
    const requestedHeading = opener?.closest?.(".download-row")?.querySelector?.("h3");
    if (requestedHeading)
      document.querySelector("#requestedFile").textContent = requestedHeading.textContent;
    renderAccessBar();
  }

  window.addEventListener("download-language-change", (event) => {
    lang = event.detail;
    render();
  });

  window.addEventListener("rm-account-state", (event) => {
    currentUser = event.detail?.user ?? null;
    renderAccessBar();
  });

  async function syncSession() {
    if (window.RM_ACCOUNT?.probeSession) {
      currentUser = await window.RM_ACCOUNT.probeSession(true);
      renderAccessBar();
      return;
    }
    try {
      const res = await fetch("/api/session", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      currentUser = data?.user || null;
      renderAccessBar();
    } catch {}
  }

  const list = document.querySelector("#dealer-list");
  const STATUS = {
    zh: ["暂无该语言的资料", "资料列表暂时无法读取", "多语言", "正在读取资料列表…"],
    en: [
      "No resources in this language",
      "The resource list is unavailable",
      "Multilingual",
      "Loading resources…",
    ],
    ja: [
      "この言語の資料はありません",
      "資料一覧を読み込めません",
      "多言語",
      "資料一覧を読み込んでいます…",
    ],
    ko: [
      "이 언어의 자료가 없습니다",
      "자료 목록을 불러올 수 없습니다",
      "다국어",
      "자료 목록을 불러오는 중…",
    ],
    es: [
      "No hay documentos en este idioma",
      "La lista de documentos no está disponible",
      "Multilingüe",
      "Cargando documentos…",
    ],
    fr: [
      "Aucun document dans cette langue",
      "La liste des documents est indisponible",
      "Multilingue",
      "Chargement des documents…",
    ],
  };

  let catalogController;
  async function loadCatalog() {
    catalogController?.abort();
    const controller = new AbortController();
    catalogController = controller;
    const requestedLanguage = lang;
    list.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "dealer-empty";
    loading.textContent = STATUS[requestedLanguage][3];
    list.append(loading);
    try {
      const response = await fetch("/api/dealer-materials?lang=" + lang, {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Catalog unavailable");
      const { files } = await response.json();
      if (controller !== catalogController) return;
      list.replaceChildren();
      if (!files.length) {
        const p = document.createElement("p");
        p.className = "dealer-empty";
        p.textContent = STATUS[requestedLanguage][0];
        list.append(p);
        return;
      }
      for (const f of files) {
        const row = document.createElement("article");
        row.className = "download-row";
        row.innerHTML =
          '<span class="download-filetype" aria-hidden="true">PDF</span>' +
          '<div class="download-copy"><h3></h3></div>' +
          '<div class="download-fields">' +
            '<span class="download-field is-spec"></span>' +
            '<span class="download-field is-size"></span>' +
            '<span class="download-field is-meta is-empty" aria-hidden="true">—</span>' +
          '</div>' +
          '<a class="download-action" data-dealer-download><span></span><span aria-hidden="true" style="display:inline-flex;align-items:center"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14m-5-5 5 5 5-5"/></svg></span></a>';
        const heading = row.querySelector("h3");
        heading.textContent = f.title;
        heading.id = "dealer-title-" + f.id;
        const language =
          f.fileLanguage === "multi"
            ? STATUS[requestedLanguage][2]
            : new Intl.DisplayNames([requestedLanguage], {
                type: "language",
              }).of(f.fileLanguage);
        row.querySelector(".is-spec").textContent = language;
        row.querySelector(".is-size").textContent =
          (f.size / 1048576).toFixed(1) + " MB";
        const link = row.querySelector("a");
        link.href = f.downloadUrl;
        link.dataset.fileName = f.fileName;
        const label = link.querySelector("span");
        label.textContent = RM_I18N.text(
          { zh: "下载", en: "Download" },
          requestedLanguage,
        );
        label.id = "dealer-action-" + f.id;
        link.setAttribute(
          "aria-labelledby",
          "dealer-action-" + f.id + " " + heading.id,
        );
        list.append(row);
      }
      window.dispatchEvent(new CustomEvent("download-resources-change"));
    } catch (e) {
      if (e.name === "AbortError") return;
      list.replaceChildren();
      const p = document.createElement("p");
      p.className = "dealer-empty";
      p.textContent = STATUS[requestedLanguage][1];
      list.append(p);
    }
  }

  async function tryDownload(link) {
    if (link.getAttribute("aria-busy") === "true") return;
    opener = link;
    link.setAttribute("aria-busy", "true");
    try {
      // The download request itself checks the current session; no cached login decision.
      const response = await fetch(link.href, {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok) {
        state = response.status === 401 ? "login" : "unavailable";
        if (response.status === 401) {
          currentUser = null;
          renderAccessBar();
        }
        if (response.status === 403) {
          const { code } = await response.json();
          state =
            code === "dealer_download_forbidden"
              ? "forbidden"
              : code === "password_change_required"
                ? "password"
                : "unavailable";
        }
        render();
        dialog.showModal();
        document.querySelector("[data-dealer-close]").focus({ preventScroll: true });
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const download = document.createElement("a");
      download.href = url;
      download.download = link.dataset.fileName;
      download.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      state = "unavailable";
      render();
      dialog.showModal();
      document.querySelector("[data-dealer-close]").focus({ preventScroll: true });
    } finally {
      link.removeAttribute("aria-busy");
    }
  }

  list.addEventListener("click", (event) => {
    const link = event.target.closest("[data-dealer-download]");
    if (!link) return;
    event.preventDefault();
    tryDownload(link);
  });

  // In-place sign-in from the dealer section header
  accessLoginBtn?.addEventListener("click", () => {
    if (!window.RM_ACCOUNT) return;
    window.RM_ACCOUNT.openLogin({
      trigger: accessLoginBtn,
      onSuccess: (user) => {
        currentUser = user;
        renderAccessBar();
      },
    });
  });

  // In-place sign-in from the unauthenticated download modal, automatically resuming download
  loginBtn?.addEventListener("click", (event) => {
    event.preventDefault();
    const pendingLink = opener;
    const fileTitle = pendingLink?.closest(".download-row")?.querySelector("h3")?.textContent || "";
    dialog.close();
    if (!window.RM_ACCOUNT) {
      location.assign(`../cases/?lang=${lang}&login=1`);
      return;
    }
    window.RM_ACCOUNT.openLogin({
      trigger: pendingLink,
      contextTitle: fileTitle,
      onSuccess: async (user) => {
        currentUser = user;
        renderAccessBar();
        if (pendingLink) await tryDownload(pendingLink);
      },
    });
  });

  document
    .querySelectorAll("[data-dealer-close]")
    .forEach((button) =>
      button.addEventListener("click", () => dialog.close()),
    );
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (
      event.clientX < b.left ||
      event.clientX > b.right ||
      event.clientY < b.top ||
      event.clientY > b.bottom
    )
      dialog.close();
  });
  dialog.addEventListener("close", () => {
    // Only return focus when the user cancelled (not when transitioning into login dialog)
    if (!document.querySelector("dialog.rm-account-dialog[open]")) {
      opener?.focus({ preventScroll: true });
    }
  });

  window.addEventListener("download-language-change", loadCatalog);
  renderAccessBar();
  loadCatalog();
  syncSession();
})();
