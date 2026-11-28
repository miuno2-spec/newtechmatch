/* ============================================================
   TechMatch — 계약 · 실시 협의 트랙
   NDA → 조건 제안 → 조건 협의 → 내부 승인 → 계약 체결
   ============================================================ */
(function () {
  "use strict";

  var state = { stage: "all", query: "", openId: null };

  function norm(s) { return String(s || "").toLowerCase().replace(/\s+/g, ""); }

  function roleId() { return TM.store.role(); }
  function can(action) { return TM.roleCan(roleId(), action); }
  function roleLabel() { return TM.roleById(roleId()).label; }

  function stageInfo(key) {
    return TM.contractStages.filter(function (s) { return s.key === key; })[0] || TM.contractStages[0];
  }

  function stageDone(c) {
    return Math.max(0, TM.contractStageIndex(c.stage));
  }

  /* ---------- KPI ---------- */
  function renderKpi() {
    var host = document.getElementById("ctKpi");
    if (!host) return;
    var all = TM.store.contracts();
    var signed = all.filter(function (c) { return c.stage === "signed"; }).length;
    var negotiating = all.filter(function (c) { return c.stage === "negotiate" || c.stage === "review"; }).length;
    var upfront = all.filter(function (c) { return c.stage === "signed"; })
      .reduce(function (s, c) { return s + ((c.term && c.term.upfront) || 0); }, 0);

    var cards = [
      { label: "진행 중 트랙", value: all.length, unit: "건" },
      { label: "체결 완료", value: signed, unit: "건" },
      { label: "협의 단계", value: negotiating, unit: "건" },
      { label: "체결 착수금", value: TM.fmt.num(upfront), unit: "만원" }
    ];

    host.innerHTML = cards.map(function (c) {
      return '<div class="card" style="padding:18px 20px">' +
        '<div style="font-size:.78rem;color:var(--muted);font-weight:600;margin-bottom:5px">' + TM.esc(c.label) + "</div>" +
        '<div style="font-size:1.5rem;font-weight:800;color:var(--ink);letter-spacing:-.03em;font-variant-numeric:tabular-nums">' +
          c.value + '<span style="font-size:.78rem;color:var(--muted);font-weight:600;margin-left:3px">' + TM.esc(c.unit) + "</span>" +
        "</div>" +
      "</div>";
    }).join("");
  }

  /* ---------- 트랙 진행 바 ---------- */
  function stageTrack(c) {
    var idx = TM.contractStageIndex(c.stage);
    return '<div class="stage-track">' +
      TM.contractStages.map(function (s, i) {
        var cls = i < idx ? " is-done" : i === idx ? " is-active" : "";
        return '<div class="stage-track__step' + cls + '">' +
          '<span class="stage-track__dot"></span>' +
          '<div class="stage-track__label">' + TM.esc(s.label) + "</div>" +
        "</div>";
      }).join("") +
    "</div>";
  }

  /* ---------- 목록 ---------- */
  function renderList() {
    var host = document.getElementById("ctList");
    if (!host) return;

    var all = TM.store.contracts();
    var q = norm(state.query);

    var list = all.filter(function (c) {
      if (state.stage !== "all" && c.stage !== state.stage) return false;
      if (!q) return true;
      var blob = norm([c.company, c.demandTitle, c.supplyTitle, c.university, c.id].join(" "));
      return blob.indexOf(q) >= 0;
    });

    var countEl = document.getElementById("ctCount");
    if (countEl) countEl.innerHTML = "총 <b>" + list.length + "</b>건" + (list.length !== all.length ? " / 전체 " + all.length + "건" : "");

    if (!list.length) {
      host.innerHTML = '<div class="empty">조건에 맞는 계약 트랙이 없습니다.</div>';
      return;
    }

    host.innerHTML = list.map(function (c) {
      var st = stageInfo(c.stage);
      var idx = TM.contractStageIndex(c.stage);
      var signed = c.stage === "signed";
      var term = c.term || {};

      return '<article class="contract-card' + (signed ? " is-signed" : "") + '" id="' + TM.esc(c.id) + '">' +
        '<div class="flex-between" style="align-items:flex-start;gap:14px;flex-wrap:wrap;margin-bottom:14px">' +
          '<div style="min-width:0">' +
            '<div class="doc-item__id">' + TM.esc(c.id) + " · 개설 " + TM.fmt.date(c.startedAt) + "</div>" +
            '<h3 class="card__title" style="margin-top:4px">' + TM.esc(c.demandTitle) + "</h3>" +
            '<p class="card__sub">' + TM.esc(c.company) + " · " + TM.esc(c.university) + "</p>" +
          "</div>" +
          '<div class="flex" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">' +
            '<span class="badge ' + (signed ? "badge--ok" : "badge--warn") + '">' + TM.esc(st.label) + "</span>" +
            '<span class="badge badge--outline">' + (idx + 1) + "/" + TM.contractStages.length + " 단계</span>" +
          "</div>" +
        "</div>" +

        stageTrack(c) +

        '<div class="pill-row" style="margin-bottom:14px">' +
          '<span class="tag tag--supply">' + TM.esc(c.supplyTitle) + "</span>" +
          '<span class="tag">매칭 ' + c.matchScore + "점</span>" +
        "</div>" +

        '<div class="contract-card__term">' +
          "<div>실시권 <b>" + TM.esc(term.license || "-") + "</b></div>" +
          "<div>착수금 <b>" + TM.fmt.num(term.upfront || 0) + "만원</b></div>" +
          "<div>경상기술료 <b>" + (term.running || 0) + "%</b></div>" +
          "<div>독점 <b>" + (term.exclusive ? "전용 협의" : "통상") + "</b></div>" +
        "</div>" +

        '<p style="font-size:.84rem;color:var(--body);line-height:1.65;margin:12px 0 0">' + TM.esc(c.note) + "</p>" +

        '<div class="flex-between" style="margin-top:14px;gap:10px;flex-wrap:wrap">' +
          '<div class="flex" style="gap:6px;flex-wrap:wrap;font-size:.76rem;color:var(--muted)">' +
            (c.ndaAt ? "<span>NDA " + TM.fmt.date(c.ndaAt) + "</span>" : "") +
            (c.proposalAt ? "<span>제안 " + TM.fmt.date(c.proposalAt) + "</span>" : "") +
          "</div>" +
          '<div class="flex" style="gap:6px;flex-wrap:wrap">' +
            '<button class="btn btn--ghost btn--sm" type="button" data-ct-detail="' + TM.esc(c.id) + '">이력 보기</button>' +
            (!signed && can("contract") && c.stage !== "review"
              ? '<button class="btn btn--sm" type="button" data-ct-next="' + TM.esc(c.id) + '">다음 단계로</button>'
              : "") +
            (signed
              ? '<span class="badge badge--ok">체결 완료</span>'
              : "") +
          "</div>" +
        "</div>" +
      "</article>";
    }).join("");

    host.querySelectorAll("[data-ct-detail]").forEach(function (b) {
      b.addEventListener("click", function () { showDetail(b.getAttribute("data-ct-detail")); });
    });
    host.querySelectorAll("[data-ct-next]").forEach(function (b) {
      b.addEventListener("click", function () { advance(b.getAttribute("data-ct-next")); });
    });

    var hash = (location.hash || "").replace("#", "");
    if (hash && !state.openId) {
      var hit = list.filter(function (c) { return c.id === hash; })[0];
      if (hit) setTimeout(function () { showDetail(hit.id); }, 120);
    }
  }

  /* ---------- 다음 단계 ---------- */
  function advance(id) {
    var c = TM.store.contracts().filter(function (x) { return x.id === id; })[0];
    if (!c) return;

    var idx = TM.contractStageIndex(c.stage);
    if (idx < 0 || idx >= TM.contractStages.length - 1) {
      TM.toast("이미 최종 단계입니다.");
      return;
    }

    var next = TM.contractStages[idx + 1];
    var dateStr = new Date().toISOString().slice(0, 10);

    var updated = Object.assign({}, c, {
      stage: next.key,
      ndaAt: next.key === "proposal" && !c.ndaAt ? dateStr : c.ndaAt,
      proposalAt: next.key === "negotiate" && !c.proposalAt ? dateStr : c.proposalAt,
      history: (c.history || []).concat([
        { date: dateStr, action: next.label, by: roleLabel(), note: next.desc }
      ])
    });

    TM.store.addContract(updated);
    TM.store.addNotice({
      id: TM.store.nextId("TM-NT"), type: "contract", unread: true, date: dateStr,
      title: c.company + " — " + next.label + " 단계 진입",
      body: next.desc,
      href: "contracts.html#" + encodeURIComponent(c.id)
    });

    TM.toast(c.company + " — " + next.label + " 단계로 진행했습니다.");
    renderKpi();
    renderList();
  }

  /* ---------- 상세 (이력) ---------- */
  function showDetail(id) {
    var c = TM.store.contracts().filter(function (x) { return x.id === id; })[0];
    var host = document.getElementById("ctDetail");
    if (!c || !host) return;
    state.openId = id;

    var st = stageInfo(c.stage);
    var rows = (c.history || []).map(function (h) {
      return "<li>" +
        '<div class="timeline__date">' + TM.fmt.date(h.date) + "</div>" +
        '<div class="timeline__action">' + TM.esc(h.action) + "</div>" +
        '<div class="timeline__note">' + TM.esc(h.by) + (h.note ? " — " + TM.esc(h.note) : "") + "</div>" +
      "</li>";
    }).join("") || '<li style="padding-left:0"><span class="timeline__note">이력이 없습니다.</span></li>';

    host.innerHTML =
      '<div class="card card--pad-lg">' +
        '<div class="flex-between" style="margin-bottom:18px;flex-wrap:wrap;gap:10px">' +
          '<div>' +
            '<span class="eyebrow eyebrow--teal">계약 진행 이력</span>' +
            '<h3 style="font-size:1.15rem;margin-bottom:4px">' + TM.esc(c.company) + " — " + TM.esc(st.label) + "</h3>" +
            '<p style="margin:0;color:var(--muted);font-size:.85rem">' + TM.esc(c.id) + " · " + TM.esc(c.university) + "</p>" +
          "</div>" +
          '<button class="btn btn--ghost btn--sm" type="button" data-ct-close>닫기</button>' +
        "</div>" +

        stageTrack(c) +

        '<div class="grid g2" style="gap:20px;align-items:start;margin-top:18px">' +
          '<div>' +
            '<h4 style="font-size:.9rem;margin-bottom:10px;color:var(--ink)">진행 이력</h4>' +
            '<ul class="timeline">' + rows + "</ul>" +
          "</div>" +
          '<div class="stack">' +
            '<div class="card" style="background:var(--bg);box-shadow:none">' +
              '<h4 style="font-size:.88rem;margin-bottom:10px;color:var(--ink)">연결 정보</h4>' +
              '<dl class="kv" style="font-size:.82rem">' +
                "<div><dt>수요신청서</dt><dd>" + TM.esc(c.demandId) + "</dd></div>" +
                "<div><dt>공급기술</dt><dd>" + TM.esc(c.supplyId) + "</dd></div>" +
                "<div><dt>매칭 점수</dt><dd>" + c.matchScore + "점</dd></div>" +
              "</dl>" +
              '<div class="flex" style="gap:6px;margin-top:12px;flex-wrap:wrap">' +
                '<a class="btn btn--ghost btn--sm" href="matching.html?demand=' + encodeURIComponent(c.demandId) + '">매칭 결과</a>' +
                '<a class="btn btn--ghost btn--sm" href="demands.html">신청서</a>' +
              "</div>" +
            "</div>" +
            (c.stage !== "signed" && can("contract")
              ? '<button class="btn btn--block" type="button" data-ct-next2="' + TM.esc(c.id) + '">다음 단계로 진행</button>'
              : "") +
            (!can("contract")
              ? '<div class="self-warn">' + TM.icon("shield") + "<span>현재 역할(" + TM.esc(roleLabel()) + ")은 단계 진행 권한이 없습니다.</span></div>"
              : "") +
          "</div>" +
        "</div>" +
      "</div>";

    host.querySelector("[data-ct-close]").addEventListener("click", function () {
      host.innerHTML = "";
      state.openId = null;
    });

    var nb = host.querySelector("[data-ct-next2]");
    if (nb) nb.addEventListener("click", function () {
      advance(nb.getAttribute("data-ct-next2"));
      showDetail(nb.getAttribute("data-ct-next2"));
    });

    host.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- 초기화 ---------- */
  function bindFilters() {
    var box = document.getElementById("ctFilters");
    if (box) {
      box.querySelectorAll("[data-stage]").forEach(function (b) {
        b.addEventListener("click", function () {
          box.querySelectorAll("[data-stage]").forEach(function (x) {
            x.setAttribute("aria-pressed", x === b ? "true" : "false");
          });
          state.stage = b.getAttribute("data-stage");
          renderList();
        });
      });
    }

    var searchEl = document.getElementById("ctSearch");
    if (searchEl) {
      searchEl.addEventListener("input", function () {
        state.query = searchEl.value;
        renderList();
      });
    }
  }

  document.addEventListener("tm:rolechange", function () { renderList(); });

  document.addEventListener("DOMContentLoaded", function () {
    renderKpi();
    renderList();
    bindFilters();
  });
})();
