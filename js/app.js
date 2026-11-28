/* ============================================================
   TechMatch — 공통 유틸 · 공용 레이아웃 · 로컬 저장소
   ============================================================ */
window.TM = window.TM || {};

/* ---------------- 저장소 (localStorage) ----------------
   신청서/설명서 신규 등록분을 브라우저에 보관합니다.
   기존 데이터는 절대 삭제하지 않고 병합만 수행합니다.
-------------------------------------------------------- */
TM.store = (function () {
  var KEY = TM.STORAGE_KEY || "techmatch.state.v2";

  function blank() {
    return {
      demands: [], supplies: [], diagnoses: [], experts: [], diagRequests: [],
      contracts: [], qualityReviews: [], notices: [], matches: {}, role: "reviewer", version: 4
    };
  }

  function read() {
    var raw = null;
    try { raw = window.localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return blank();
    var parsed;
    try { parsed = JSON.parse(raw); } catch (e) { return blank(); }
    if (!parsed || typeof parsed !== "object") return blank();
    return {
      demands: Array.isArray(parsed.demands) ? parsed.demands : [],
      supplies: Array.isArray(parsed.supplies) ? parsed.supplies : [],
      diagnoses: Array.isArray(parsed.diagnoses) ? parsed.diagnoses : [],
      experts: Array.isArray(parsed.experts) ? parsed.experts : [],
      diagRequests: Array.isArray(parsed.diagRequests) ? parsed.diagRequests : [],
      contracts: Array.isArray(parsed.contracts) ? parsed.contracts : [],
      qualityReviews: Array.isArray(parsed.qualityReviews) ? parsed.qualityReviews : [],
      notices: Array.isArray(parsed.notices) ? parsed.notices : [],
      matches: parsed.matches && typeof parsed.matches === "object" ? parsed.matches : {},
      role: typeof parsed.role === "string" ? parsed.role : "reviewer",
      version: 4
    };
  }

  function write(state) {
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* quota */ }
    return state;
  }

  /* 사용자가 추가한 항목만 저장되어 있으므로, 시연 기준 데이터와 id 기준으로 병합 */
  function merge(seed, saved) {
    var out = seed.slice();
    saved.forEach(function (item) {
      var idx = -1;
      for (var i = 0; i < out.length; i++) { if (out[i].id === item.id) { idx = i; break; } }
      if (idx >= 0) out[idx] = item; else out.unshift(item);
    });
    return out;
  }

  return {
    getState: read,
    save: write,
    /* 전체 목록: 시연 데이터 + 사용자 등록분 */
    demands: function () { return merge(TM.demands, read().demands); },
    supplies: function () { return merge(TM.supplies, read().supplies); },
    diagnoses: function () { return merge(TM.diagnoses, read().diagnoses); },
    experts: function () { return merge(TM.experts || [], read().experts); },
    diagRequests: function () { return merge(TM.diagRequests || [], read().diagRequests); },
    contracts: function () { return merge(TM.contracts || [], read().contracts); },
    qualityReviews: function () { return merge(TM.qualityReviews || [], read().qualityReviews); },
    notices: function () { return merge(TM.notices || [], read().notices); },
    role: function () { return read().role || "reviewer"; },
    setRole: function (id) { var s = read(); s.role = id; write(s); return id; },
    matches: function () { return read().matches; },
    saveMatch: function (demandId, payload) {
      var s = read(); s.matches[demandId] = payload; write(s); return payload;
    },
    addDemand: function (obj) {
      var s = read();
      s.demands = s.demands.filter(function (d) { return d.id !== obj.id; });
      s.demands.unshift(obj); write(s); return obj;
    },
    addSupply: function (obj) {
      var s = read();
      s.supplies = s.supplies.filter(function (d) { return d.id !== obj.id; });
      s.supplies.unshift(obj); write(s); return obj;
    },
    addDiagnosis: function (obj) {
      var s = read();
      s.diagnoses = s.diagnoses.filter(function (d) { return d.id !== obj.id; });
      s.diagnoses.unshift(obj); write(s); return obj;
    },
    addExpert: function (obj) {
      var s = read();
      s.experts = s.experts.filter(function (d) { return d.id !== obj.id; });
      s.experts.unshift(obj); write(s); return obj;
    },
    addDiagRequest: function (obj) {
      var s = read();
      s.diagRequests = s.diagRequests.filter(function (d) { return d.id !== obj.id; });
      s.diagRequests.unshift(obj); write(s); return obj;
    },
    addContract: function (obj) {
      var s = read();
      s.contracts = s.contracts.filter(function (d) { return d.id !== obj.id; });
      s.contracts.unshift(obj); write(s); return obj;
    },
    addQualityReview: function (obj) {
      var s = read();
      s.qualityReviews = s.qualityReviews.filter(function (d) { return d.id !== obj.id; });
      s.qualityReviews.unshift(obj); write(s); return obj;
    },
    addNotice: function (obj) {
      var s = read();
      s.notices = s.notices.filter(function (d) { return d.id !== obj.id; });
      s.notices.unshift(obj); write(s); return obj;
    },
    markNoticeRead: function (id) {
      var s = read();
      var hit = s.notices.filter(function (n) { return n.id === id; })[0];
      if (hit) { hit.unread = false; write(s); }
      return hit;
    },
    markAllNoticesRead: function () {
      var s = read();
      s.notices.forEach(function (n) { n.unread = false; });
      write(s);
    },
    nextId: function (prefix) {
      var s = read();
      var all = s.demands.concat(s.supplies).concat(s.experts)
        .concat(s.diagRequests).concat(s.diagnoses)
        .concat(s.contracts).concat(s.qualityReviews);
      var max = 0;
      all.forEach(function (x) {
        var m = String(x.id || "").match(/(\d{2,3})$/);
        if (m) max = Math.max(max, parseInt(m[1], 10));
      });
      var n = Math.max(max, 40) + 1;
      if (prefix === "EX") return "EX-" + ("00" + n).slice(-2);
      if (prefix === "TM-NT") return "TM-NT-" + ("000" + n).slice(-3);
      return prefix + "-2026-" + ("00" + n).slice(-3);
    }
  };
})();

/* ---------------- 포맷 유틸 ---------------- */
TM.fmt = {
  num: function (n) { return (Number(n) || 0).toLocaleString("ko-KR"); },
  date: function (iso) {
    if (!iso) return "-";
    var p = String(iso).slice(0, 10).split("-");
    return p.length === 3 ? p[0] + "." + p[1] + "." + p[2] : iso;
  },
  rel: function (iso) {
    var d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso;
    var days = Math.round((Date.now() - d.getTime()) / 86400000);
    if (days <= 0) return "오늘";
    if (days === 1) return "어제";
    if (days < 30) return days + "일 전";
    return Math.floor(days / 30) + "개월 전";
  },
  eok: function (won) { return (won / 100).toFixed(1); }
};

TM.esc = function (s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
};

/* ---------------- 아이콘 (인라인 SVG) ---------------- */
TM.icon = function (name, cls) {
  var paths = {
    spark: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    doc: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    building: '<path d="M4 21V6a2 2 0 012-2h6a2 2 0 012 2v15"/><path d="M14 9h4a2 2 0 012 2v10M2 21h20M8 8h2M8 12h2M8 16h2"/>',
    cap: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12.5V17c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/>',
    link: '<path d="M10 13a5 5 0 007.1 0l1.4-1.4a5 5 0 00-7.1-7.1L10 5.9"/><path d="M14 11a5 5 0 00-7.1 0L5.5 12.4a5 5 0 007.1 7.1l1.4-1.4"/>',
    chart: '<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="5" width="3" height="13"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/>',
    upload: '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/>',
    star: '<path d="M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9L12 3z"/>',
    layers: '<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    arrow: '<path d="M5 12h14M13 5l7 7-7 7"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users: '<path d="M17 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M22 21v-2a4 4 0 00-3-3.9"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
    file: '<path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9l-7-7z"/><path d="M13 2v7h7"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    download: '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>',
    refresh: '<path d="M21 12a9 9 0 11-3-6.7M21 3v6h-6"/>',
    pin: '<path d="M21 10c0 6-9 12-9 12s-9-6-9-12a9 9 0 1118 0z"/><circle cx="12" cy="10" r="3"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>',
    bell: '<path d="M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 01-3.4 0"/>',
    contract: '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z"/><path d="M14 2v6h6M8 14h5M8 18h3"/>',
    gavel: '<path d="M14 4l6 6M9 9l6 6M4 20l6-6M3 21l3-3M17 3l4 4-3 3-4-4z"/>',
    handshake: '<path d="M11 17l2 2 4-4 3 3M2 12l4-4 4 4 3-3 4 4"/><path d="M6 8l3-3 3 3"/><path d="M13 5l3 3 4-4"/>'
  };
  return '<svg class="' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || "") + "</svg>";
};

/* ---------------- 헤더 / 푸터 ---------------- */
TM.nav = [
  { href: "index.html", label: "홈", key: "home" },
  { href: "demands.html", label: "기술수요", key: "demands" },
  { href: "supplies.html", label: "공급기술", key: "supplies" },
  { href: "matching.html", label: "AI 매칭", key: "matching" },
  { href: "policies.html", label: "지원정책", key: "policies" },
  { href: "diagnosis.html", label: "전문가 진단", key: "diagnosis" },
  { href: "contracts.html", label: "계약·협의", key: "contracts" },
  { href: "dashboard.html", label: "대시보드", key: "dashboard" }
];

/* 알림 목록 마크업 */
function noticeMarkup(notices) {
  var unread = notices.filter(function (n) { return n.unread; }).length;
  var head =
    '<div class="notice-panel__head">' +
      "<strong>알림 " + (unread ? "(" + unread + "건 읽지 않음)" : "") + "</strong>" +
      (unread ? '<button type="button" data-readall>모두 읽음</button>' : "") +
    "</div>";

  if (!notices.length) {
    return head + '<div class="notice-empty">새 알림이 없습니다.</div>';
  }

  var items = notices.map(function (n) {
    var t = TM.noticeType[n.type] || { label: "일반", cls: "badge--outline" };
    return '<a class="notice-item' + (n.unread ? " is-unread" : "") + '" href="' + TM.esc(n.href || "#") + '" data-notice="' + TM.esc(n.id) + '">' +
      '<div class="notice-item__head">' +
        '<span class="badge ' + t.cls + '" style="font-size:.64rem">' + t.label + "</span>" +
        '<span class="notice-item__title">' + TM.esc(n.title) + "</span>" +
      "</div>" +
      '<div class="notice-item__body">' + TM.esc(n.body) + "</div>" +
      '<div class="notice-item__date">' + TM.fmt.date(n.date) + "</div>" +
    "</a>";
  }).join("");

  return head + items;
}

TM.renderChrome = function () {
  var active = document.body.getAttribute("data-page") || "";
  var headerEl = document.querySelector("[data-site-header]");
  if (headerEl) {
    var links = TM.nav.map(function (n) {
      var cls = n.key === active ? ' class="is-active" aria-current="page"' : "";
      return '<a href="' + n.href + '"' + cls + ">" + n.label + "</a>";
    }).join("");

    /* 알림: 시연 시드 + 사용자 알림 병합, 최신순 */
    var notices = TM.store.notices().slice().sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });
    var unread = notices.filter(function (n) { return n.unread; }).length;
    var role = TM.roleById(TM.store.role());
    var roleOpts = TM.roles.map(function (r) {
      return '<option value="' + r.id + '"' + (r.id === role.id ? " selected" : "") + ">" + TM.esc(r.label) + "</option>";
    }).join("");

    headerEl.className = "site-header";
    headerEl.innerHTML =
      '<div class="site-header__inner">' +
        '<a class="brand" href="index.html" aria-label="테크매치 홈">' +
          '<span class="brand__mark" aria-hidden="true">' + TM.icon("link") + "</span>" +
          "<span>TechMatch<small>기술이전 매칭 플랫폼</small></span>" +
        "</a>" +
        '<nav class="nav" aria-label="주 메뉴">' + links + "</nav>" +
        '<div class="header-cta">' +
          '<a class="btn btn--ghost btn--sm" href="demands.html#write">수요 등록</a>' +
          '<a class="btn btn--sm" href="matching.html">AI 매칭 시작</a>' +
        "</div>" +
        '<div class="hd-tools" style="position:relative">' +
          '<label class="sr-only" for="roleSwitch">사용자 역할</label>' +
          '<select class="role-switch" id="roleSwitch" title="시연용 역할 전환">' + roleOpts + "</select>" +
          '<button class="notice-btn" type="button" aria-label="알림' + (unread ? " " + unread + "건" : "") + '" aria-expanded="false" aria-controls="noticePanel" data-notice-toggle>' +
            TM.icon("bell") +
            (unread ? '<span class="notice-btn__dot">' + unread + "</span>" : "") +
          "</button>" +
          '<div class="notice-panel" id="noticePanel" hidden role="region" aria-label="알림 목록">' +
            noticeMarkup(notices) +
          "</div>" +
        "</div>" +
        '<button class="nav-toggle" type="button" aria-label="메뉴 열기" aria-expanded="false">' +
          "<span></span><span></span><span></span>" +
        "</button>" +
      "</div>";

    var toggle = headerEl.querySelector(".nav-toggle");
    toggle.addEventListener("click", function () {
      var open = headerEl.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    /* 역할 전환 */
    var roleSel = headerEl.querySelector("#roleSwitch");
    if (roleSel) {
      roleSel.addEventListener("change", function () {
        TM.store.setRole(roleSel.value);
        var r = TM.roleById(roleSel.value);
        TM.toast(r.label + " 역할로 전환했습니다. " + r.desc);
        document.dispatchEvent(new CustomEvent("tm:rolechange", { detail: { role: roleSel.value } }));
      });
    }

    /* 알림 패널 */
    var nBtn = headerEl.querySelector("[data-notice-toggle]");
    var nPanel = headerEl.querySelector("#noticePanel");
    if (nBtn && nPanel) {
      nBtn.addEventListener("click", function () {
        var willOpen = nPanel.hidden;
        nPanel.hidden = !willOpen;
        nBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });
      document.addEventListener("click", function (e) {
        if (nPanel.hidden) return;
        if (nPanel.contains(e.target) || nBtn.contains(e.target)) return;
        nPanel.hidden = true;
        nBtn.setAttribute("aria-expanded", "false");
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !nPanel.hidden) {
          nPanel.hidden = true;
          nBtn.setAttribute("aria-expanded", "false");
        }
      });
      nPanel.querySelectorAll("[data-notice]").forEach(function (a) {
        a.addEventListener("click", function () {
          TM.store.markNoticeRead(a.getAttribute("data-notice"));
        });
      });
      var readAll = nPanel.querySelector("[data-readall]");
      if (readAll) readAll.addEventListener("click", function () {
        TM.store.markAllNoticesRead();
        nPanel.innerHTML = noticeMarkup(TM.store.notices());
        var dot = nBtn.querySelector(".notice-btn__dot");
        if (dot) dot.remove();
        TM.toast("모든 알림을 읽음 처리했습니다.");
      });
    }
  }

  var footerEl = document.querySelector("[data-site-footer]");
  if (footerEl) {
    footerEl.className = "site-footer";
    footerEl.innerHTML =
      '<div class="wrap">' +
        '<div class="footer-grid">' +
          '<div class="footer-brand">' +
            '<strong>TechMatch 테크매치</strong>' +
            "<p style=\"margin-top:8px;max-width:34ch;font-size:.84rem;line-height:1.65\">AI 기반 양방향 기술이전 거래 서비스. 중소제조기업의 기술수요와 대학 산학협력단 TLO의 공급기술을 전문가 진단과 AI 분석으로 연결합니다.</p>" +
            '<p style="font-size:.78rem;color:#6d7c96">본 사이트는 서비스 구조 시연용 데모입니다. 실제 계약·기술이전의 법적 효력이 없습니다.</p>' +
          "</div>" +
          "<div><h5>기술 수요</h5>" +
            '<a href="demands.html">수요신청서 목록</a><a href="demands.html#write">수요 등록</a>' +
            '<a href="diagnosis.html">전문가 수요진단</a><a href="matching.html">매칭 결과</a></div>' +
          "<div><h5>기술 공급</h5>" +
            '<a href="supplies.html">공급기술 목록</a><a href="supplies.html#register">기술 등록</a>' +
            '<a href="supplies.html">TRL·시장성 평가</a><a href="dashboard.html">통계</a></div>' +
          "<div><h5>플랫폼</h5>" +
            '<a href="index.html#process">이용 절차</a><a href="index.html#difference">차별점</a>' +
            '<a href="index.html#ai">AI 분석·매칭</a><a href="index.html#faq">자주 묻는 질문</a></div>' +
        "</div>" +
        '<div class="footer-bottom"><span>© 2026 TechMatch Demo. 모든 기업·대학·기술 정보는 시연용 가상 데이터입니다.</span>' +
        "<span>문의 : match@techmatch.demo</span></div>" +
      "</div>";
  }
};

/* ---------------- 토스트 ---------------- */
TM.toast = function (message, kind) {
  var host = document.querySelector(".toast-host");
  if (!host) {
    host = document.createElement("div");
    host.className = "toast-host";
    document.body.appendChild(host);
  }
  var el = document.createElement("div");
  el.className = "toast" + (kind === "warn" ? " toast--warn" : "");
  el.setAttribute("role", "status");
  el.innerHTML = TM.icon(kind === "warn" ? "alert" : "check") + "<span>" + TM.esc(message) + "</span>";
  host.appendChild(el);
  setTimeout(function () {
    el.style.transition = "opacity .3s, transform .3s";
    el.style.opacity = "0";
    el.style.transform = "translateY(6px)";
    setTimeout(function () { el.remove(); }, 320);
  }, 3200);
};

/* ---------------- 탭 ---------------- */
TM.initTabs = function (root) {
  (root || document).querySelectorAll("[data-tabs]").forEach(function (group) {
    var buttons = group.querySelectorAll("[role=tab]");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        buttons.forEach(function (b) {
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
          var panel = document.getElementById(b.getAttribute("aria-controls"));
          if (panel) panel.hidden = b !== btn;
        });
      });
    });
  });
};

/* ---------------- 진행 애니메이션(바) ---------------- */
TM.animateBars = function (scope) {
  (scope || document).querySelectorAll("[data-bar]").forEach(function (el) {
    var v = Number(el.getAttribute("data-bar")) || 0;
    el.style.width = "0%";
    requestAnimationFrame(function () {
      setTimeout(function () { el.style.width = Math.max(0, Math.min(100, v)) + "%"; }, 60);
    });
  });
};

/* ---------------- 점수 링 ---------------- */
TM.ring = function (value, opts) {
  opts = opts || {};
  var v = Math.max(0, Math.min(100, Number(value) || 0));
  return '<div class="score-ring' + (opts.lg ? " score-ring--lg" : "") + (opts.teal ? " score-ring--teal" : "") +
    '" style="--v:' + v + '" role="img" aria-label="' + (opts.label || "점수") + " " + v + '점">' +
    '<div class="score-ring__val"><b>' + v + '</b><small>' + (opts.label || "SCORE") + "</small></div></div>";
};

/* ---------------- 페이지 진입 공통 처리 ---------------- */
document.addEventListener("DOMContentLoaded", function () {
  TM.renderChrome();
  TM.initTabs();
  TM.animateBars();
  var y = document.querySelector("[data-year]");
  if (y) y.textContent = new Date().getFullYear();
});
