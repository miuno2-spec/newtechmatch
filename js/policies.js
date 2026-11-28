/* ============================================================
   TechMatch — 연계 지원정책 페이지
   매칭된 기업·기술분야 기준 국책과제 · 정책자금 적합도 산출
   ============================================================ */
(function () {
  "use strict";

  var engine = TM.engine;
  var state = { demandId: "", type: "all", query: "", page: 1, PAGE: 6, openId: "" };

  /* ---------- 유틸 ---------- */
  function shorten(t, n) {
    t = String(t || "");
    return t.length > n ? t.slice(0, n - 1) + "…" : t;
  }

  function money(v) {
    var n = Number(v) || 0;
    /* 단위는 백만원. 1억원 = 100백만원 */
    if (n >= 100) return (n / 100).toFixed(1).replace(/\.0$/, "") + "억원";
    return n + "백만원";
  }

  function currentDemand() {
    return TM.store.demands().filter(function (d) { return d.id === state.demandId; })[0];
  }

  /* ---------- 수요 선택 ---------- */
  function fillDemandSelect() {
    var sel = document.getElementById("polDemand");
    if (!sel) return;
    var demands = TM.store.demands();
    sel.innerHTML = demands.map(function (d) {
      return '<option value="' + TM.esc(d.id) + '">' + TM.esc(d.company) + " — " + TM.esc(shorten(d.title, 40)) + " (" + TM.esc(d.id) + ")</option>";
    }).join("");

    var q = new URLSearchParams(location.search).get("demand");
    if (q && demands.some(function (d) { return d.id === q; })) sel.value = q;
    state.demandId = sel.value;

    sel.addEventListener("change", function () {
      state.demandId = sel.value;
      state.page = 1;
      state.openId = "";
      document.getElementById("polDetail").innerHTML = "";
      renderBrief();
      renderStrip();
      renderList();
    });
  }

  /* ---------- 기준 브리프 ---------- */
  function renderBrief() {
    var host = document.getElementById("polBrief");
    var d = currentDemand();
    if (!host) return;
    if (!d) { host.innerHTML = ""; return; }

    host.innerHTML =
      '<div class="card" style="background:var(--bg);box-shadow:none;padding:15px 17px">' +
        '<div class="flex-between" style="gap:14px;align-items:flex-start;flex-wrap:wrap">' +
          '<div style="min-width:0;flex:1 1 260px">' +
            '<div class="doc-item__org" style="margin-bottom:3px">' + TM.esc(d.company) + " · " + TM.esc(d.industry) + " · " + TM.esc(d.region || "-") + "</div>" +
            '<div style="font-weight:700;color:var(--ink);font-size:.93rem;line-height:1.5">' + TM.esc(d.title) + "</div>" +
          "</div>" +
          '<div class="flex" style="gap:6px;flex-wrap:wrap;flex:0 0 auto">' +
            '<span class="badge badge--brand">' + TM.esc(TM.fieldLabel(d.field)) + "</span>" +
            '<span class="badge badge--outline">TRL ' + d.trlCurrent + " → " + d.trlTarget + "</span>" +
            '<span class="badge badge--outline">예산 ' + (d.budget || 0) + "백만원</span>" +
            '<span class="badge badge--outline">' + (d.periodMonths || 0) + "개월</span>" +
          "</div>" +
        "</div>" +
      "</div>";
  }

  /* ---------- 계산 ---------- */
  function compute() {
    var d = currentDemand();
    if (!d) return [];
    var supplies = TM.store.supplies();
    var top = engine.run(d, supplies)[0] || null;
    return engine.policyMatch(d, TM.policies || [], { match: top });
  }

  /* ---------- 요약 스트립 ---------- */
  function renderStrip(results) {
    var host = document.getElementById("polStripHost");
    if (!host) return;
    if (!results) { host.innerHTML = ""; return; }

    var s = engine.policySummary(results);
    var maxSupport = results.reduce(function (a, r) {
      return Math.max(a, r.policy.supportMax || 0);
    }, 0);

    host.innerHTML =
      '<div class="pol-strip">' +
        '<div class="pol-strip__cell"><div class="pol-strip__k">검토 대상 사업</div><div class="pol-strip__v">' + s.total + "<small>건</small></div></div>" +
        '<div class="pol-strip__cell"><div class="pol-strip__k">지금 신청 가능</div><div class="pol-strip__v">' + s.open + "<small>건</small></div></div>" +
        '<div class="pol-strip__cell"><div class="pol-strip__k">요건 적합 (B 이상)</div><div class="pol-strip__v">' + s.eligible + "<small>건</small></div></div>" +
        '<div class="pol-strip__cell"><div class="pol-strip__k">국책과제</div><div class="pol-strip__v">' + (s.byType["국책과제"] || 0) + "<small>건</small></div></div>" +
        '<div class="pol-strip__cell"><div class="pol-strip__k">정책자금·기타</div><div class="pol-strip__v">' + (s.total - (s.byType["국책과제"] || 0)) + "<small>건</small></div></div>" +
        '<div class="pol-strip__cell"><div class="pol-strip__k">최대 지원 규모</div><div class="pol-strip__v">' +
          (maxSupport >= 100 ? (maxSupport / 100).toFixed(1).replace(/\.0$/, "") + "<small>억원</small>"
                             : maxSupport + "<small>백만원</small>") +
        "</div></div>" +
      "</div>";
  }

  /* ---------- 목록 ---------- */
  function renderList() {
    var host = document.getElementById("polList");
    if (!host) return;

    var results = compute();
    var q = engine.norm(state.query);
    var list = results.filter(function (r) {
      if (state.type !== "all" && r.policy.type !== state.type) return false;
      if (!q) return true;
      var blob = engine.norm([
        r.policy.name, r.policy.org, r.policy.agency, r.policy.type,
        r.policy.support, (r.policy.requirements || []).join(" ")
      ].join(" "));
      return blob.indexOf(q) >= 0;
    });

    var countEl = document.getElementById("polCount");
    if (countEl) {
      countEl.innerHTML = "결과 <b>" + list.length + "</b>건" + (q || state.type !== "all" ? " · 필터 적용" : " / 전체 " + results.length + "건");
    }

    var totalPages = Math.max(1, Math.ceil(list.length / state.PAGE));
    if (state.page > totalPages) state.page = totalPages;
    var start = (state.page - 1) * state.PAGE;
    var paged = list.slice(start, start + state.PAGE);
    renderPager(totalPages, list.length);

    if (!list.length) {
      host.innerHTML = '<div class="empty" style="grid-column:1/-1">조건에 맞는 지원사업이 없습니다. 필터를 변경해 보세요.</div>';
      return;
    }

    host.innerHTML = paged.map(function (r) {
      var p = r.policy;
      var tc = TM.policyTypes[p.type] || { cls: "badge--outline" };
      var sc = TM.policyStatus[p.status] || { cls: "badge--outline" };

      return '<article class="pol-card ' + (r.openNow ? "is-open" : "is-soon") + '" data-pol="' + TM.esc(p.id) + '">' +
        '<div class="pol-card__head">' +
          '<div style="flex:1;min-width:0">' +
            '<div class="pol-card__badges">' +
              '<span class="badge ' + tc.cls + '" style="font-size:.66rem">' + TM.esc(p.type) + "</span>" +
              '<span class="badge ' + sc.cls + '" style="font-size:.66rem">' + TM.esc(p.status) + "</span>" +
              (r.grade === "A" ? '<span class="badge badge--ok" style="font-size:.66rem">우선 검토</span>' : "") +
            "</div>" +
            '<h3 class="pol-card__name">' + TM.esc(p.name) + "</h3>" +
            '<div class="pol-card__org">' + TM.esc(p.org) + " · " + TM.esc(p.agency) + "</div>" +
          "</div>" +
          '<div style="text-align:right;flex:0 0 auto">' +
            '<div style="font-size:1.22rem;font-weight:800;color:var(--ink);letter-spacing:-.03em" class="mono">' + r.score.toFixed(0) + "</div>" +
            '<span class="badge ' + r.gradeClass + '" style="font-size:.64rem">' + r.grade + "등급</span>" +
          "</div>" +
        "</div>" +

        '<div class="pol-card__money">' + TM.icon("award") +
          "<div><b>" + TM.esc(p.support) + "</b><br><span>" + TM.esc(p.period) + "</span></div>" +
        "</div>" +

        '<div class="pol-card__meta">' +
          "<span>접수 <b>" + TM.esc(p.status) + "</b></span>" +
          "<span>기간 <b>" + TM.esc(p.applyPeriod) + "</b></span>" +
        "</div>" +

        '<ul class="pol-card__reasons stack" style="margin:0;padding:0">' +
          r.reasons.slice(0, 2).map(function (x) { return "<li>" + TM.esc(x) + "</li>"; }).join("") +
          (r.misses.length ? '<li class="pol-card__misses" style="color:var(--muted)">' + TM.esc(r.misses[0]) + "</li>" : "") +
        "</ul>" +

        '<div class="pol-card__foot">' +
          '<span style="font-size:.76rem;color:var(--muted)">' + TM.esc(r.gradeLabel) + "</span>" +
          '<button class="btn btn--ghost btn--sm" type="button" data-detail="' + TM.esc(p.id) + '">요건 · 일정 보기</button>' +
        "</div>" +
      "</article>";
    }).join("");

    host.querySelectorAll("[data-detail]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.openId = b.getAttribute("data-detail");
        renderDetail();
        var el = document.getElementById("polDetail");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
  }

  function renderPager(totalPages, total) {
    var host = document.getElementById("polPager");
    if (!host) return;
    if (totalPages <= 1) { host.innerHTML = ""; return; }
    var out = '<button type="button" data-ppage="prev"' + (state.page === 1 ? " disabled" : "") + ' aria-label="이전 페이지">‹</button>';
    for (var i = 1; i <= totalPages; i++) {
      out += '<button type="button" data-ppage="' + i + '"' + (i === state.page ? ' aria-current="page"' : "") + ">" + i + "</button>";
    }
    out += '<button type="button" data-ppage="next"' + (state.page === totalPages ? " disabled" : "") + ' aria-label="다음 페이지">›</button>';
    out += '<span class="pager__info">' + total + "건</span>";
    host.innerHTML = out;
    host.querySelectorAll("[data-ppage]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-ppage");
        if (v === "prev") state.page = Math.max(1, state.page - 1);
        else if (v === "next") state.page = Math.min(totalPages, state.page + 1);
        else state.page = Number(v);
        renderList();
      });
    });
  }

  /* ---------- 상세 ---------- */
  function renderDetail() {
    var host = document.getElementById("polDetail");
    if (!host) return;
    if (!state.openId) { host.innerHTML = ""; return; }

    var results = compute();
    var r = results.filter(function (x) { return x.policy.id === state.openId; })[0];
    if (!r) { host.innerHTML = ""; return; }

    var p = r.policy;
    var tc = TM.policyTypes[p.type] || { cls: "badge--outline", desc: "" };
    var sc = TM.policyStatus[p.status] || { cls: "badge--outline" };

    host.innerHTML =
      '<div class="card card--pad-lg">' +
        '<div class="flex-between" style="gap:14px;margin-bottom:16px;align-items:flex-start;flex-wrap:wrap">' +
          '<div style="min-width:0">' +
            '<div class="pol-card__badges">' +
              '<span class="badge ' + tc.cls + '">' + TM.esc(p.type) + "</span>" +
              '<span class="badge ' + sc.cls + '">' + TM.esc(p.status) + "</span>" +
              '<span class="badge ' + r.gradeClass + '">적합도 ' + r.score.toFixed(0) + "점 · " + r.grade + "등급</span>" +
            "</div>" +
            "<h2 style=\"font-size:1.28rem;margin-bottom:5px\">" + TM.esc(p.name) + "</h2>" +
            '<div style="font-size:.85rem;color:var(--muted)">' + TM.esc(p.org) + " · " + TM.esc(p.agency) + " · " + TM.esc(p.id) + "</div>" +
          "</div>" +
          '<button class="btn btn--ghost btn--sm" type="button" data-close>' + TM.icon("x") + "닫기</button>" +
        "</div>" +

        '<div class="grid g2" style="gap:20px;align-items:start">' +
          '<div class="stack">' +
            '<div class="pol-card__money">' + TM.icon("award") +
              "<div><b>" + TM.esc(p.support) + "</b><br><span>지원 기간 " + TM.esc(p.period) + "</span></div>" +
            "</div>" +

            '<div>' +
              '<div class="divider-label" style="margin-top:0">신청 일정</div>' +
              '<div class="pol-sched">' +
                '<div class="pol-sched__row">' +
                  '<div class="pol-sched__date">접수 기간</div>' +
                  '<div class="pol-sched__body"><strong>' + TM.esc(p.applyPeriod) + "</strong></div>" +
                "</div>" +
                '<div class="pol-sched__row">' +
                  '<div class="pol-sched__date">현재 상태</div>' +
                  '<div class="pol-sched__body">' + TM.esc(p.status) + (p.status === "마감" ? " — 다음 차수 공고를 확인하세요." : " — 접수 전 요건 서류를 준비할 수 있습니다.") + "</div>" +
                "</div>" +
                '<div class="pol-sched__row">' +
                  '<div class="pol-sched__date">TRL 요건</div>' +
                  '<div class="pol-sched__body">TRL ' + p.trlMin + " ~ " + p.trlMax + " (신청서 목표 TRL " + (currentDemand() ? currentDemand().trlTarget : "-") + ")</div>" +
                "</div>" +
              "</div>" +
            "</div>" +

            '<div>' +
              '<div class="divider-label">신청 요건</div>' +
              '<ul class="pol-req" style="margin:0;padding:0">' +
                (p.requirements || []).map(function (q) {
                  return "<li>" + TM.icon("check") + "<span>" + TM.esc(q) + "</span></li>";
                }).join("") +
              "</ul>" +
            "</div>" +
          "</div>" +

          '<div class="stack">' +
            '<div class="analysis-box analysis-box--teal">' +
              '<div class="analysis-box__head">' + TM.icon("spark") + "적합 판정 근거</div>" +
              '<ul class="reason-list" style="margin:0">' +
                r.reasons.map(function (x) { return "<li>" + TM.esc(x) + "</li>"; }).join("") +
              "</ul>" +
            "</div>" +

            (r.misses.length
              ? '<div class="callout callout--warn">' + TM.icon("alert") +
                  "<div><strong>보완 · 확인 필요</strong><ul class=\"reason-list\" style=\"margin:6px 0 0\">" +
                  r.misses.map(function (x) { return '<li class="warn">' + TM.esc(x) + "</li>"; }).join("") +
                  "</ul></div></div>"
              : "") +

            (p.note
              ? '<div class="callout callout--info">' + TM.icon("info") + "<div>" + TM.esc(p.note) + "</div></div>"
              : "") +

            '<div class="card card--flat">' +
              '<h4 style="margin-bottom:10px">연계 검토</h4>' +
              '<div class="stack" style="font-size:.84rem;line-height:1.65">' +
                "<div>① 요건 서류(연구조직·매출·지역) 사전 확인</div>" +
                "<div>② 자부담 재원 확보 계획 수립</div>" +
                "<div>③ 기술이전 계약 일정과 접수 기간 정합성 검토</div>" +
              "</div>" +
              '<a class="btn btn--block" style="margin-top:14px" href="' + TM.esc(p.url) + '" target="_blank" rel="noopener">' +
                TM.icon("link") + "주관기관 공고 확인</a>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";

    var close = host.querySelector("[data-close]");
    if (close) close.addEventListener("click", function () {
      state.openId = "";
      host.innerHTML = "";
    });
  }

  /* ---------- 필터 ---------- */
  function bindFilters() {
    var box = document.getElementById("polFilters");
    if (box) {
      box.querySelectorAll("[data-type]").forEach(function (b) {
        b.addEventListener("click", function () {
          box.querySelectorAll("[data-type]").forEach(function (x) {
            x.setAttribute("aria-pressed", x === b ? "true" : "false");
          });
          state.type = b.getAttribute("data-type");
          state.page = 1;
          renderList();
        });
      });
    }

    var search = document.getElementById("polSearch");
    if (search) {
      search.addEventListener("input", function () {
        state.query = search.value.trim();
        state.page = 1;
        renderList();
      });
    }
  }

  /* ---------- 초기화 ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    fillDemandSelect();
    renderBrief();
    renderStrip(compute());
    renderList();
    bindFilters();

    var run = document.getElementById("polRun");
    if (run) run.addEventListener("click", function () {
      var d = currentDemand();
      if (!d) { TM.toast("기준 신청서를 선택해 주세요.", "warn"); return; }
      var results = compute();
      renderStrip(results);
      renderList();
      TM.toast(d.company + " 기준 지원정책 " + results.length + "건을 검토했습니다.");
    });

    /* ?policy= 딥링크 */
    var pid = new URLSearchParams(location.search).get("policy");
    if (pid) {
      state.openId = pid;
      renderDetail();
    }
  });
})();
