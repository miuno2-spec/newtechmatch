/* ============================================================
   TechMatch — 전문가 수요진단
   기록 · 신청/배정 · 리포트 작성 · 전문가 풀 · 프로필 등록
   · 승인 심사(유효기간/갱신) · 품질평가
   ============================================================ */
(function () {
  "use strict";

  var engine = TM.engine;
  var state = {
    exStatus: "all",
    selectedReq: null,
    reviewId: null,
    draft: null,
    expertQuery: "",
    expertPage: 1,
    PAGE: 6,
    quality: {},
    reportSymptoms: ["", ""],
    reportCauses: [{ title: "", detail: "" }],
    reviewer: "박정우 심사위원"
  };
  var pendingFiles = [];

  /* ---------- 공용 ---------- */
  function shorten(t, n) {
    t = String(t || "");
    return t.length > n ? t.slice(0, n - 1) + "…" : t;
  }

  function setAll(sel, text) {
    document.querySelectorAll(sel).forEach(function (el) { el.textContent = text; });
  }

  function today() { return new Date().toISOString().slice(0, 10); }

  function roleId() { return TM.store.role(); }
  function can(action) { return TM.roleCan(roleId(), action); }
  function roleLabel() { return TM.roleById(roleId()).label; }

  function validityOf(e) { return engine.approvalValidity(e, today()); }

  /* 상태 배지: 승인완료라도 유효기간이 지났으면 갱신대기로 표시 */
  function statusBadge(status) {
    var m = TM.expertStatus[status] || { cls: "badge--outline", desc: "" };
    return '<span class="badge ' + m.cls + '">' + TM.esc(status) + "</span>";
  }

  function exStatusOf(e) { return validityOf(e).effectiveStatus; }

  function checkBadge(stateKey) {
    var m = TM.checkStates.filter(function (x) { return x.key === (stateKey || "pending"); })[0];
    m = m || TM.checkStates[2];
    return '<span class="badge ' + m.cls + '">' + m.label + "</span>";
  }

  function expertById(id) {
    return TM.store.experts().filter(function (x) { return x.id === id; })[0];
  }

  function stars(avg) {
    var out = '<span class="stars" role="img" aria-label="5점 만점에 ' + avg + '점">';
    for (var i = 1; i <= 5; i++) {
      out += '<svg class="' + (avg >= i - 0.25 ? "is-on" : "is-off") + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9L12 3z"/></svg>';
    }
    return out + "</span>";
  }

  /* 권한 없음 안내 */
  function gateBox(title, message) {
    return '<div class="role-gate" style="margin-bottom:20px">' +
      TM.icon("shield") +
      "<div><strong>" + TM.esc(title) + "</strong><p>" + message + "</p></div>" +
    "</div>";
  }

  /* ============================================================
     1. 진단 기록
     ============================================================ */
  function qualityOf(expertId) {
    return engine.qualityScore(TM.store.qualityReviews(), expertId);
  }

  function renderRecords() {
    var host = document.getElementById("dgList");
    if (!host) return;
    var all = TM.store.diagnoses();
    setAll("[data-dg-count]", all.length + "건");

    if (!all.length) {
      host.innerHTML = '<div class="empty">등록된 진단 기록이 없습니다.</div>';
      return;
    }

    var reviews = TM.store.qualityReviews();
    var contracts = TM.store.contracts();
    var demands = TM.store.demands();
    var supplies = TM.store.supplies();

    host.innerHTML = all.map(function (dg) {
      var expert = expertById(dg.expertId) || { name: "-", field: "-" };
      var d = demands.filter(function (x) { return x.id === dg.demandId; })[0];
      var top = d ? engine.run(d, supplies)[0] : null;
      var priCls = dg.priority === "높음" ? "badge--risk" : dg.priority === "보통" ? "badge--warn" : "badge--outline";
      var q = engine.qualityScore(reviews, dg.expertId);
      var ct = contracts.filter(function (c) { return c.demandId === dg.demandId; })[0];

      return '<article class="card card--hover" style="display:flex;flex-direction:column;gap:12px">' +
        '<div class="flex-between" style="align-items:flex-start;gap:14px">' +
          '<div style="min-width:0">' +
            '<div class="doc-item__id">' + TM.esc(dg.id) + " · " + TM.fmt.date(dg.date) + "</div>" +
            '<h3 class="card__title" style="margin-top:4px">' + TM.esc(dg.company) + "</h3>" +
            '<p class="card__sub">전문가 ' + TM.esc(expert.name) +
              ' <span style="color:var(--line-2)">|</span> ' + TM.esc(expert.field) + "</p>" +
          "</div>" +
          '<span class="badge ' + priCls + '">우선순위 ' + TM.esc(dg.priority) + "</span>" +
        "</div>" +

        '<div style="font-size:.86rem;color:var(--body);line-height:1.65">' +
          '<strong style="font-size:.8rem;color:var(--muted)">검증된 수요</strong><br>' +
          TM.esc(shorten(dg.verifiedNeed, 130)) +
        "</div>" +

        '<div class="flex" style="gap:14px;flex-wrap:wrap;font-size:.78rem;color:var(--muted)">' +
          '<span>증상 <b style="color:var(--ink)">' + (dg.symptoms || []).length + "건</b></span>" +
          '<span>원인 <b style="color:var(--ink)">' + (dg.rootCauses || []).length + "건</b></span>" +
          "<span>소요 <b style=\"color:var(--ink)\">" + TM.esc(dg.duration) + "</b></span>" +
          (d ? "<span>TRL <b style=\"color:var(--ink)\">" + d.trlCurrent + " → " + d.trlTarget + "</b></span>" : "") +
          (q.count ? "<span>품질 <b style=\"color:var(--ink)\">" + q.avg + "</b></span>" : "") +
        "</div>" +

        '<div class="card__foot" style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
          (top
            ? '<div style="font-size:.78rem;color:var(--muted)">1순위 매칭 <b class="badge ' + top.gradeClass + '" style="font-size:.7rem;margin-left:4px">' + top.score.toFixed(1) + "</b></div>"
            : '<span style="font-size:.78rem;color:var(--muted)">연결된 신청서 없음</span>') +
          '<div class="flex" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">' +
            '<button class="btn btn--ghost btn--sm" type="button" data-dg="' + TM.esc(dg.id) + '">진단 상세</button>' +
            (d
              ? '<a class="btn btn--sm" href="matching.html?demand=' + encodeURIComponent(d.id) + '">매칭 보기</a>'
              : '<a class="btn btn--sm" href="demands.html?fromDiag=' + encodeURIComponent(dg.id) + '#write">신청서 초안</a>') +
            (ct ? '<a class="btn btn--ghost btn--sm" href="contracts.html#' + encodeURIComponent(ct.id) + '">계약</a>' : "") +
          "</div>" +
        "</div>" +
      "</article>";
    }).join("");

    host.querySelectorAll("[data-dg]").forEach(function (b) {
      b.addEventListener("click", function () { showRecordDetail(b.getAttribute("data-dg")); });
    });

    var q = new URLSearchParams(location.search).get("dg");
    if (q) setTimeout(function () { showRecordDetail(q); }, 100);
  }

  function showRecordDetail(id) {
    var dg = TM.store.diagnoses().filter(function (x) { return x.id === id; })[0];
    if (!dg) return;

    var expert = expertById(dg.expertId) || { name: "-", title: "", field: "" };
    var d = TM.store.demands().filter(function (x) { return x.id === dg.demandId; })[0];
    var results = d ? engine.run(d, TM.store.supplies()).slice(0, 3) : [];
    var reviews = TM.store.qualityReviews().filter(function (r) { return r.diagnosisId === dg.id; });
    var contracts = TM.store.contracts().filter(function (c) { return c.demandId === dg.demandId; });

    var host = document.getElementById("dgDetail");
    var section = document.getElementById("dgDetailSection");
    section.hidden = false;

    var qualityBlock = reviews.length
      ? '<div class="card" style="margin-bottom:20px">' +
          '<div class="flex-between" style="margin-bottom:12px">' +
            '<h3 class="card__title">기업 품질평가</h3>' +
            '<span class="badge badge--ok">평균 ' + engine.qualityScore(reviews, dg.expertId).avg + "</span>" +
          "</div>" +
          reviews.map(function (r) {
            return '<div class="quality-card__quote">' + TM.esc(r.comment) + "</div>" +
              '<div style="font-size:.76rem;color:var(--muted);margin-top:8px">' +
                TM.esc(r.by) + " · " + TM.fmt.date(r.date) +
                (r.wouldRecommend ? ' · <span class="badge badge--ok" style="font-size:.64rem">추천</span>' : "") +
              "</div>";
          }).join("") +
        "</div>"
      : "";

    host.innerHTML =
      '<div class="flex-between" style="margin-bottom:18px">' +
        '<button class="btn btn--ghost btn--sm" type="button" data-close>← 닫기</button>' +
        '<div class="flex" style="gap:8px">' +
          '<span class="badge badge--violet">' + TM.esc(dg.id) + "</span>" +
          (contracts.length ? '<a class="badge badge--ok" href="contracts.html#' + encodeURIComponent(contracts[0].id) + '">계약 트랙</a>' : "") +
        "</div>" +
      "</div>" +

      '<div class="card card--pad-lg" style="margin-bottom:20px">' +
        '<div class="flex-between" style="align-items:flex-start;gap:16px;flex-wrap:wrap">' +
          "<div>" +
            '<span class="eyebrow eyebrow--teal">현장 수요진단</span>' +
            '<h2 style="font-size:1.4rem;margin-bottom:6px">' + TM.esc(dg.company) + "</h2>" +
            '<p style="margin:0;color:var(--muted);font-size:.88rem">진단일 ' + TM.fmt.date(dg.date) +
              " · 소요 " + TM.esc(dg.duration) + " · 전문가 " + TM.esc(expert.name) + "</p>" +
          "</div>" +
          '<span class="badge ' + (dg.priority === "높음" ? "badge--risk" : "badge--warn") + '" style="font-size:.8rem">우선순위 ' + TM.esc(dg.priority) + "</span>" +
        "</div>" +
        '<dl class="kv" style="margin-top:18px">' +
          "<div><dt>진단 방법</dt><dd style=\"font-size:.82rem\">" + TM.esc(dg.method || "-") + "</dd></div>" +
          "<div><dt>참석</dt><dd style=\"font-size:.82rem\">" + TM.esc(dg.attendees || "-") + "</dd></div>" +
          "<div><dt>연결 신청서</dt><dd>" + TM.esc(dg.demandId || "미연결") + "</dd></div>" +
          "<div><dt>보유 역량</dt><dd style=\"font-size:.82rem\">" + TM.esc(shorten(dg.capability, 60)) + "</dd></div>" +
        "</dl>" +
      "</div>" +

      '<div class="grid g2" style="gap:20px;align-items:start;margin-bottom:20px">' +
        '<div class="card">' +
          '<div class="flex" style="gap:8px;margin-bottom:12px">' + TM.icon("alert") + '<h3 style="margin:0;font-size:1rem">관찰된 증상</h3></div>' +
          '<p class="card__sub" style="margin-bottom:12px">작업자가 보고한 사실. 원인 해석을 배제하고 기록합니다.</p>' +
          '<ol style="font-size:.87rem;line-height:1.7;padding-left:20px;margin:0">' +
            (dg.symptoms || []).map(function (s) { return "<li>" + TM.esc(s) + "</li>"; }).join("") +
          "</ol>" +
        "</div>" +
        '<div class="card">' +
          '<div class="flex" style="gap:8px;margin-bottom:12px">' + TM.icon("target") + '<h3 style="margin:0;font-size:1rem">도출된 원인</h3></div>' +
          '<p class="card__sub" style="margin-bottom:12px">공정 관찰·데이터 분석으로 확인된 원인과 기여도.</p>' +
          '<div class="stack" style="gap:10px">' +
            (dg.rootCauses || []).map(function (c, i) {
              return '<div style="padding:11px 13px;border:1px solid var(--line);border-radius:9px;background:var(--bg)">' +
                '<div class="flex" style="gap:7px;margin-bottom:3px">' +
                  '<span class="rank-chip" style="width:20px;height:20px;border-radius:6px;font-size:.7rem">' + (i + 1) + "</span>" +
                  '<strong style="font-size:.85rem">' + TM.esc(c.title) + "</strong>" +
                "</div>" +
                '<div style="font-size:.82rem;color:var(--body);line-height:1.6">' + TM.esc(c.detail) + "</div>" +
              "</div>";
            }).join("") +
          "</div>" +
        "</div>" +
      "</div>" +

      '<div class="analysis-box analysis-box--teal" style="margin-bottom:20px">' +
        '<div class="analysis-box__head">' + TM.icon("shield") + "검증된 수요 (재정의 결과)</div>" +
        '<p class="analysis-text" style="margin:0;font-size:.93rem">' + TM.esc(dg.verifiedNeed) + "</p>" +
        '<div style="margin-top:14px">' +
          (d
            ? '<a class="btn btn--sm" href="matching.html?demand=' + encodeURIComponent(d.id) + '">이 진단으로 AI 매칭 실행</a>'
            : '<a class="btn btn--sm" href="demands.html?fromDiag=' + encodeURIComponent(dg.id) + '#write">' + TM.icon("doc") + "검증된 수요로 신청서 초안 만들기</a>") +
        "</div>" +
      "</div>" +

      qualityBlock +

      (results.length
        ? '<div class="divider-label">이 진단을 반영한 매칭 상위 후보</div>' +
          '<div class="grid g3" style="gap:14px">' +
            results.map(function (m) {
              return '<article class="card">' +
                '<div class="flex-between" style="margin-bottom:8px">' +
                  '<span class="rank-chip rank-chip--' + Math.min(3, m.rank) + '">' + m.rank + "</span>" +
                  '<span class="badge ' + m.gradeClass + '">' + m.score.toFixed(1) + "</span>" +
                "</div>" +
                '<div style="font-weight:700;color:var(--ink);font-size:.89rem;line-height:1.45;margin-bottom:4px">' + TM.esc(m.supplyTitle) + "</div>" +
                '<div style="font-size:.78rem;color:var(--muted)">' + TM.esc(m.university) + " · TRL " + m.trl + "</div>" +
                '<a class="link-arrow" href="matching.html?demand=' + encodeURIComponent(m.demandId) + '" style="margin-top:10px;display:inline-block;font-size:.84rem">매칭 상세</a>' +
              "</article>";
            }).join("") +
          "</div>"
        : "");

    host.querySelector("[data-close]").addEventListener("click", function () {
      section.hidden = true;
    });
    section.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ============================================================
     2. 진단 신청 · 전문가 배정
     ============================================================ */
  function renderRequests() {
    var host = document.getElementById("reqList");
    if (!host) return;
    var all = TM.store.diagRequests();
    var pending = all.filter(function (r) { return r.status === "배정대기"; }).length;
    setAll("[data-req-count]", all.length);
    setAll("[data-pending-count]", pending);

    if (!all.length) {
      host.innerHTML = '<div class="empty">진단 신청이 없습니다.</div>';
      return;
    }

    var reports = TM.store.diagnoses();

    host.innerHTML = all.map(function (r) {
      var ex = r.expertId ? expertById(r.expertId) : null;
      var assigned = r.status === "배정완료" && ex;
      var done = reports.some(function (dg) { return dg.requestId === r.id; });
      return '<article class="req-item' + (r.urgency === "긴급" ? " is-urgent" : "") + '">' +
        '<div class="flex-between" style="align-items:flex-start;gap:14px">' +
          '<div style="min-width:0">' +
            '<div class="doc-item__id">' + TM.esc(r.id) + " · 신청 " + TM.fmt.date(r.requestedAt) + "</div>" +
            '<h3 class="card__title" style="margin-top:4px">' + TM.esc(r.company) + "</h3>" +
            '<p class="card__sub">' + TM.esc(r.industry) + " · " + TM.esc(r.region) + " · 희망일 " + TM.fmt.date(r.preferredDate) + "</p>" +
          "</div>" +
          '<div class="flex" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">' +
            '<span class="badge ' + (r.urgency === "긴급" ? "badge--risk" : "badge--outline") + '">' + TM.esc(r.urgency) + "</span>" +
            '<span class="badge ' + (assigned ? "badge--ok" : "badge--warn") + '">' + TM.esc(r.status) + "</span>" +
            (done ? '<span class="badge badge--brand">리포트 완료</span>' : "") +
          "</div>" +
        "</div>" +

        '<div style="font-size:.86rem;color:var(--body);line-height:1.65">' + TM.esc(r.memo) + "</div>" +

        '<div class="pill-row">' +
          '<span class="tag tag--demand">' + TM.esc(TM.fieldLabel(r.field)) + "</span>" +
          (r.keywords || []).map(function (k) { return '<span class="tag">' + TM.esc(k) + "</span>"; }).join("") +
        "</div>" +

        '<div class="card__foot" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
          '<div style="font-size:.8rem;color:var(--muted)">' +
            (assigned
              ? "배정 전문가 <b style=\"color:var(--ink)\">" + TM.esc(ex.name) + "</b> (" + TM.esc(ex.field) + ")"
              : "승인 전문가 배정 대기") +
          "</div>" +
          '<div class="flex" style="gap:6px;flex-wrap:wrap">' +
            (assigned && !done
              ? '<a class="btn btn--sm" href="diagnosis.html#report">리포트 작성</a>'
              : "") +
            '<button class="btn ' + (assigned ? "btn--ghost" : "") + ' btn--sm" type="button" data-req="' + TM.esc(r.id) + '">' +
              (assigned ? "재배정 검토" : "전문가 추천보기") +
            "</button>" +
          "</div>" +
        "</div>" +
      "</article>";
    }).join("");

    host.querySelectorAll("[data-req]").forEach(function (b) {
      b.addEventListener("click", function () { showAssignPanel(b.getAttribute("data-req")); });
    });
  }

  function showAssignPanel(reqId) {
    var req = TM.store.diagRequests().filter(function (x) { return x.id === reqId; })[0];
    if (!req) return;
    state.selectedReq = reqId;

    var experts = TM.store.experts();
    var recs = engine.recommendExperts(req, experts, {
      reviews: TM.store.qualityReviews(),
      today: today()
    });
    var approvedCount = recs.filter(function (r) { return r.approved && !r.blocked; }).length;

    var host = document.getElementById("assignPanel");
    host.innerHTML =
      '<div class="card card--pad-lg">' +
        '<div class="flex-between" style="align-items:flex-start;gap:14px;flex-wrap:wrap;margin-bottom:6px">' +
          "<div>" +
            '<span class="eyebrow eyebrow--teal">전문가 추천</span>' +
            '<h3 style="font-size:1.15rem;margin-bottom:4px">' + TM.esc(req.company) + " — " + TM.esc(TM.fieldLabel(req.field)) + "</h3>" +
            '<p style="margin:0;color:var(--muted);font-size:.85rem">배정 가능 ' + approvedCount + "명 / 전체 후보 " + recs.length + "명" +
              " · " + TM.esc(roleLabel()) + " 권한으로 조회 중</p>" +
          "</div>" +
          '<span class="badge badge--outline">' + TM.esc(req.id) + "</span>" +
        "</div>" +

        (!can("assign")
          ? '<div class="self-warn" style="margin:16px 0">' + TM.icon("shield") +
            "<span>현재 역할(" + TM.esc(roleLabel()) + ")은 배정 권한이 없습니다. 우측 상단에서 <strong>운영 관리자</strong>로 전환하세요.</span></div>"
          : "") +

        (approvedCount === 0 && can("assign")
          ? '<div class="callout callout--warn" style="margin:16px 0">' + TM.icon("alert") +
            "<div><strong>배정 가능한 전문가가 없습니다.</strong> 승인 심사·유효기간 갱신 또는 이해충돌을 확인하세요.</div></div>"
          : "") +

        '<div class="stack" style="margin-top:16px;gap:9px">' +
          recs.map(function (r) {
            var v = r.validity;
            var isBest = r.rank === 1 && r.approved && !r.blocked;
            var cls = r.blocked ? " is-locked" : (r.approved ? (isBest ? " is-best" : "") : " is-locked");

            var sub = TM.esc(r.field) + " · 경력 " + r.cases + "건 · 분야 일치 " + r.fieldMatch + "점";
            if (r.quality && r.quality.count) sub += " · 품질 " + r.quality.avg + "점 (" + r.quality.count + "건)";

            var note = "";
            if (r.blocked) {
              note = '<div class="self-warn" style="margin-top:8px;padding:6px 10px;font-size:.76rem">' + TM.icon("alert") +
                "<span><strong>이해충돌</strong> — " + TM.esc(r.conflict.list.map(function (c) { return c.company + " " + c.role; }).join(", ")) +
                " 겸직 중이라 배정이 차단됩니다.</span></div>";
            } else if (v.expired) {
              note = '<div class="self-warn" style="margin-top:8px;padding:6px 10px;font-size:.76rem">' + TM.icon("clock") +
                "<span>승인 유효기간이 만료되었습니다(" + TM.fmt.date(v.expiresAt) + "). 갱신 심사 후 배정할 수 있습니다.</span></div>";
            }

            return '<div class="assign-row' + cls + '">' +
              '<div class="assign-row__score">' + (r.approved && !r.blocked ? r.score.toFixed(0) : "잠김") + "</div>" +
              '<div style="flex:1;min-width:0">' +
                '<div class="flex" style="gap:6px;flex-wrap:wrap">' +
                  "<strong style=\"font-size:.9rem;color:var(--ink)\">" + TM.esc(r.name) + "</strong>" +
                  statusBadge(v.effectiveStatus) +
                  (isBest ? '<span class="badge badge--brand">최적합</span>' : "") +
                  (r.sameRegion ? '<span class="badge badge--outline">동일 지역</span>' : "") +
                  (v.expiringSoon && !v.expired ? '<span class="badge badge--warn">갱신 임박</span>' : "") +
                "</div>" +
                '<div style="font-size:.78rem;color:var(--muted);margin-top:2px">' + sub + "</div>" +
                note +
              "</div>" +
              '<button class="btn btn--sm' + (r.approved && !r.blocked && can("assign") ? "" : " btn--ghost") + '" type="button" data-assign="' + TM.esc(r.id) + '"' +
                (r.approved && !r.blocked && can("assign") ? "" : ' disabled aria-disabled="true"') + ">" +
                (req.expertId === r.id ? "배정됨" : "배정") +
              "</button>" +
            "</div>";
          }).join("") +
        "</div>" +

        '<p style="font-size:.78rem;color:var(--muted);margin:14px 0 0">추천 점수 = 분야 일치 40 + 키워드 정합 22 + 실적 20 + 평판 10 + 지역 8. ' +
          "평판은 품질평가 평균이 있으면 그 값을 사용합니다. 승인완료 + 유효기간 내 + 이해충돌 없음 조건을 모두 만족해야 배정됩니다.</p>" +
      "</div>";

    host.querySelectorAll("[data-assign]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!can("assign")) { TM.toast("배정 권한이 없습니다. 운영 관리자 역할로 전환하세요.", "warn"); return; }

        var exId = b.getAttribute("data-assign");
        var ex = expertById(exId);
        if (!ex) return;
        var v = validityOf(ex);
        if (!v.assignable) { TM.toast("승인완료 + 유효기간 내 전문가만 배정할 수 있습니다.", "warn"); return; }
        if (engine.conflictCheck(ex, req.company).hasConflict) {
          TM.toast("이해충돌이 있는 전문가에게는 배정할 수 없습니다.", "warn");
          return;
        }

        var updated = Object.assign({}, req, {
          expertId: exId,
          status: "배정완료",
          assignedAt: today()
        });
        TM.store.addDiagRequest(updated);
        TM.store.addNotice({
          id: TM.store.nextId("TM-NT"), type: "request", unread: true, date: today(),
          title: req.company + " — " + ex.name + " 전문가 배정",
          body: "현장 진단 일정을 조율하고 리포트를 작성하세요.",
          href: "diagnosis.html#report"
        });
        TM.toast(req.company + " — " + ex.name + " 전문가 배정 완료");
        renderRequests();
        showAssignPanel(reqId);
        renderReportForms();
      });
    });

    host.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ============================================================
     3. 진단 리포트 작성
     ============================================================ */
  function reportableRequests() {
    var reports = TM.store.diagnoses();
    return TM.store.diagRequests().filter(function (r) {
      if (r.status !== "배정완료" || !r.expertId) return false;
      return !reports.some(function (dg) { return dg.requestId === r.id; });
    });
  }

  function renderReportGate() {
    var gate = document.getElementById("reportGate");
    var body = document.getElementById("reportBody");
    if (!gate || !body) return;

    if (!can("report")) {
      gate.innerHTML = gateBox("리포트 작성 권한이 없습니다",
        "현재 역할은 <strong>" + TM.esc(roleLabel()) + "</strong>입니다. 전문가 진단 리포트는 " +
        "<strong>심사위원</strong> 또는 <strong>운영 관리자</strong> 역할에서 작성할 수 있습니다. " +
        "우측 상단 역할 전환기에서 변경하세요.");
      body.hidden = true;
      return;
    }

    gate.innerHTML = "";
    body.hidden = false;
  }

  function renderReportForms() {
    renderReportGate();
    if (!can("report")) return;

    var sel = document.getElementById("rRequest");
    if (!sel) return;

    var list = reportableRequests();
    if (!list.length) {
      sel.innerHTML = '<option value="">리포트를 작성할 배정 건이 없습니다</option>';
      document.getElementById("rRequestBrief").innerHTML =
        '<div class="empty" style="padding:22px">배정 완료된 신청이 없습니다. <a href="diagnosis.html#requests">신청 · 배정</a> 탭에서 전문가를 먼저 배정하세요.</div>';
      return;
    }

    var keep = sel.value;
    sel.innerHTML = list.map(function (r) {
      return '<option value="' + TM.esc(r.id) + '">' + TM.esc(r.company) + " · " + TM.esc(TM.fieldLabel(r.field)) +
        " · " + TM.esc(r.urgency) + " (" + r.id + ")</option>";
    }).join("");
    if (keep && list.some(function (r) { return r.id === keep; })) sel.value = keep;

    renderReportBrief();
    if (!document.getElementById("rDate").value) {
      document.getElementById("rDate").value = today();
    }
  }

  function renderReportBrief() {
    var host = document.getElementById("rRequestBrief");
    var sel = document.getElementById("rRequest");
    if (!host || !sel) return;
    var req = TM.store.diagRequests().filter(function (x) { return x.id === sel.value; })[0];
    if (!req) { host.innerHTML = ""; return; }

    var ex = req.expertId ? expertById(req.expertId) : null;
    host.innerHTML =
      '<div class="card" style="background:var(--bg);box-shadow:none">' +
        '<div style="font-size:.8rem;color:var(--muted);margin-bottom:4px">' + TM.esc(req.id) + " · " + TM.esc(req.industry) + " · " + TM.esc(req.region) + "</div>" +
        '<div style="font-weight:700;color:var(--ink);font-size:.92rem;margin-bottom:6px">' + TM.esc(req.company) + "</div>" +
        '<div style="font-size:.84rem;color:var(--body);line-height:1.6;margin-bottom:10px">' + TM.esc(req.memo) + "</div>" +
        '<div class="pill-row">' +
          (ex ? '<span class="tag tag--supply">배정 ' + TM.esc(ex.name) + "</span>" : "") +
          '<span class="tag tag--demand">' + TM.esc(TM.fieldLabel(req.field)) + "</span>" +
          (req.keywords || []).map(function (k) { return '<span class="tag">' + TM.esc(k) + "</span>"; }).join("") +
        "</div>" +
      "</div>";
  }

  function renderSymptomRows() {
    var host = document.getElementById("rSymptoms");
    if (!host) return;
    host.innerHTML = state.reportSymptoms.map(function (v, i) {
      return '<div class="report-rep">' +
        '<span class="report-rep__n">' + (i + 1) + "</span>" +
        '<label class="sr-only" for="rSym' + i + '">증상 ' + (i + 1) + "</label>" +
        '<input type="text" id="rSym' + i + '" data-sym="' + i + '" value="' + TM.esc(v) + '" placeholder="측정 가능한 사실 (예: 염수분무 480h에서 백청 발생, 기준 720h 미달)" style="flex:1;min-width:0;font-family:inherit;font-size:.85rem;border:0;background:transparent;color:var(--ink);padding:0">' +
        (state.reportSymptoms.length > 1
          ? '<button type="button" class="report-rep__del" data-delsym="' + i + '" aria-label="증상 ' + (i + 1) + ' 삭제">✕</button>'
          : "") +
      "</div>";
    }).join("");

    host.querySelectorAll("[data-sym]").forEach(function (inp) {
      inp.addEventListener("input", function () {
        state.reportSymptoms[Number(inp.getAttribute("data-sym"))] = inp.value;
      });
    });
    host.querySelectorAll("[data-delsym]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.reportSymptoms.splice(Number(b.getAttribute("data-delsym")), 1);
        renderSymptomRows();
      });
    });
  }

  function renderCauseRows() {
    var host = document.getElementById("rCauses");
    if (!host) return;
    host.innerHTML = state.reportCauses.map(function (c, i) {
      return '<div style="padding:12px 13px;border:1px solid var(--line);border-radius:10px;background:#fff;margin-bottom:8px">' +
        '<div class="flex" style="gap:8px;align-items:center;margin-bottom:7px">' +
          '<span class="rank-chip" style="width:20px;height:20px;border-radius:6px;font-size:.7rem">' + (i + 1) + "</span>" +
          '<label class="sr-only" for="rCaw' + i + '">원인 ' + (i + 1) + " 제목</label>" +
          '<input type="text" id="rCaw' + i + '" data-caw="' + i + '" value="' + TM.esc(c.title) + '" placeholder="원인 제목 (예: 전류 분포 불균일)" style="flex:1;min-width:0;font-family:inherit;font-size:.86rem;font-weight:700;color:var(--ink);border:0;background:transparent;padding:0">' +
          (state.reportCauses.length > 1
            ? '<button type="button" class="report-rep__del" data-delcause="' + i + '" aria-label="원인 ' + (i + 1) + ' 삭제" style="margin:0">✕</button>'
            : "") +
        "</div>" +
        '<label class="sr-only" for="rCad' + i + '">원인 ' + (i + 1) + " 상세</label>" +
        '<textarea id="rCad' + i + '" data-cad="' + i + '" placeholder="확인된 근거와 기여도" style="width:100%;min-height:52px;font-family:inherit;font-size:.82rem;border:1px solid var(--line);border-radius:7px;padding:7px 9px;resize:vertical">' + TM.esc(c.detail) + "</textarea>" +
      "</div>";
    }).join("");

    host.querySelectorAll("[data-caw]").forEach(function (inp) {
      inp.addEventListener("input", function () {
        state.reportCauses[Number(inp.getAttribute("data-caw"))].title = inp.value;
      });
    });
    host.querySelectorAll("[data-cad]").forEach(function (ta) {
      ta.addEventListener("input", function () {
        state.reportCauses[Number(ta.getAttribute("data-cad"))].detail = ta.value;
      });
    });
    host.querySelectorAll("[data-delcause]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.reportCauses.splice(Number(b.getAttribute("data-delcause")), 1);
        renderCauseRows();
      });
    });
  }

  function submitReport(e) {
    e.preventDefault();
    if (!can("report")) { TM.toast("리포트 작성 권한이 없습니다.", "warn"); return; }

    var sel = document.getElementById("rRequest");
    var reqId = sel ? sel.value : "";
    var req = TM.store.diagRequests().filter(function (x) { return x.id === reqId; })[0];
    if (!req) { TM.toast("진단 대상 신청을 선택해 주세요.", "warn"); return; }

    var dateVal = document.getElementById("rDate").value;
    if (!dateVal) { TM.toast("진단일을 입력해 주세요.", "warn"); return; }

    var symptoms = state.reportSymptoms.map(function (s) { return String(s || "").trim(); }).filter(Boolean);
    if (!symptoms.length) { TM.toast("관찰된 증상을 1건 이상 입력해 주세요.", "warn"); return; }

    var causes = state.reportCauses
      .filter(function (c) { return String(c.title || "").trim(); })
      .map(function (c) { return { title: String(c.title).trim(), detail: String(c.detail || "").trim() }; });
    if (!causes.length) { TM.toast("도출된 원인을 1건 이상 입력해 주세요.", "warn"); return; }

    var verified = String(document.getElementById("rVerified").value || "").trim();
    if (!verified) {
      TM.toast("검증된 수요를 입력해 주세요. 이 문장이 신청서 초안의 핵심입니다.", "warn");
      document.getElementById("rVerified").focus();
      return;
    }

    var ex = expertById(req.expertId) || { name: "-", fields: [req.field], field: TM.fieldLabel(req.field) };

    var record = {
      id: TM.store.nextId("TM-DG"),
      requestId: req.id,
      company: req.company,
      industry: req.industry,
      region: req.region,
      expertId: req.expertId,
      date: dateVal,
      duration: String(document.getElementById("rDuration").value || "").trim() || "-",
      attendees: String(document.getElementById("rAttendees").value || "").trim() || "-",
      method: String(document.getElementById("rMethod").value || "").trim() || "-",
      symptoms: symptoms,
      rootCauses: causes,
      capability: String(document.getElementById("rCapability").value || "").trim() || "-",
      verifiedNeed: verified,
      priority: document.getElementById("rPriority").value || "보통",
      field: req.field,
      demandId: "",
      createdAt: today()
    };

    TM.store.addDiagnosis(record);

    /* 전문가 실적 +1, 이력 추가 */
    var exFull = expertById(req.expertId);
    if (exFull) {
      TM.store.addExpert(Object.assign({}, exFull, {
        cases: (exFull.cases || 0) + 1,
        history: (exFull.history || []).concat([
          { date: dateVal, action: "현장 진단 수행", by: exFull.name, note: req.company + " · " + record.id }
        ])
      }));
    }

    TM.store.addNotice({
      id: TM.store.nextId("TM-NT"), type: "quality", unread: true, date: today(),
      title: req.company + " 진단 리포트 등록",
      body: "검증된 수요가 정리되었습니다. 품질평가와 신청서 초안 연결이 가능합니다.",
      href: "diagnosis.html#records"
    });

    TM.toast("진단 리포트가 저장되었습니다. (" + record.id + ") 신청서 초안으로 연결할 수 있습니다.");

    state.reportSymptoms = ["", ""];
    state.reportCauses = [{ title: "", detail: "" }];
    renderSymptomRows();
    renderCauseRows();
    document.getElementById("rVerified").value = "";
    document.getElementById("rCapability").value = "";
    document.getElementById("rMethod").value = "";
    document.getElementById("rAttendees").value = "";

    renderRecords();
    renderRequests();
    renderQualityForms();
    renderReportForms();

    setTimeout(function () {
      document.getElementById("panel-report").scrollIntoView({ behavior: "smooth", block: "start" });
      var nb = document.querySelector("#reportBody a[href*='fromDiag']");
      if (nb) nb.focus();
    }, 120);
  }

  /* ============================================================
     4. 전문가 풀 (검색 + 페이지네이션)
     ============================================================ */
  function renderExperts() {
    var host = document.getElementById("expertList");
    if (!host) return;

    var all = TM.store.experts();
    setAll("[data-ex-count]", all.length);

    var q = engine.norm(state.expertQuery);
    var list = all.filter(function (e) {
      var st = exStatusOf(e);
      if (state.exStatus !== "all" && st !== state.exStatus) return false;
      if (!q) return true;
      var blob = engine.norm([e.name, e.field, e.org, e.title, (e.expertise || []).join(" "), (e.fields || []).join(" ")].join(" "));
      return blob.indexOf(q) >= 0;
    });

    var countEl = document.getElementById("expertCount");
    if (countEl) {
      countEl.innerHTML = "검색 결과 <b>" + list.length + "</b>명" + (q ? " · 조건에 맞는 전문가" : " / 전체 " + all.length + "명");
    }

    var pager = document.getElementById("expertPager");
    var totalPages = Math.max(1, Math.ceil(list.length / state.PAGE));
    if (state.expertPage > totalPages) state.expertPage = totalPages;
    var start = (state.expertPage - 1) * state.PAGE;
    var pageList = list.slice(start, start + state.PAGE);

    if (!list.length) {
      host.innerHTML = '<div class="empty" style="grid-column:1/-1">조건에 맞는 전문가가 없습니다.</div>';
      if (pager) pager.innerHTML = "";
      return;
    }

    host.innerHTML = pageList.map(function (e) {
      var docs = (e.documents || []).length;
      var certs = (e.certifications || []).length;
      var v = validityOf(e);
      var score = e.review && e.review.score ? e.review.score : engine.approvalScore(e.review ? e.review.checklist : {}).score;
      var qs = qualityOf(e.id);
      var conflicts = (TM.conflictsOf(e) || []).filter(function (c) { return c.active; });

      return '<article class="card card--hover" style="display:flex;flex-direction:column;gap:12px" data-expert="' + TM.esc(e.id) + '">' +
        '<div class="profile-hero" style="padding-bottom:12px;margin-bottom:0">' +
          '<div class="profile-avatar' + (v.assignable ? "" : " profile-avatar--teal") + '">' + TM.esc(String(e.name).charAt(0)) + "</div>" +
          '<div style="flex:1;min-width:0">' +
            '<div class="profile-name" style="font-size:1.05rem">' + TM.esc(e.name) + "</div>" +
            '<div class="profile-role">' + TM.esc(e.title) + "</div>" +
            '<div style="margin-top:6px" class="flex" style="gap:5px;flex-wrap:wrap">' + statusBadge(v.effectiveStatus) +
              (conflicts.length ? '<span class="badge badge--risk">겸직 ' + conflicts.length + "</span>" : "") +
            "</div>" +
          "</div>" +
        "</div>" +

        '<div style="font-size:.82rem;color:var(--muted);line-height:1.55">' +
          TM.esc(e.field) + " · " + TM.esc(shorten(e.org, 22)) +
        "</div>" +

        '<div class="profile-stats" style="padding:10px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)">' +
          "<div>경력<b>" + (e.career || 0) + "년</b></div>" +
          "<div>진단<b>" + (e.cases || 0) + "건</b></div>" +
          "<div>서류<b>" + docs + "건</b></div>" +
          "<div>품질<b>" + (qs.count ? qs.avg : "-") + "</b></div>" +
        "</div>" +

        (v.expiresAt
          ? '<div class="valid-bar' + (v.expired ? " valid-bar--risk" : v.expiringSoon ? " valid-bar--warn" : "") + '">' +
            TM.icon(v.expired ? "alert" : "clock") +
            "<span>승인 " + TM.fmt.date(v.expiresAt) + " 만료" +
              (v.expired ? " · <b>기간 만료</b>" : " · <b>" + v.remainDays + "일 남음</b>") +
            "</span></div>"
          : "") +

        '<div class="pill-row">' +
          (e.expertise || []).slice(0, 3).map(function (k) { return '<span class="tag tag--supply">' + TM.esc(k) + "</span>"; }).join("") +
        "</div>" +

        '<div class="card__foot" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:auto">' +
          '<span style="font-size:.76rem;color:var(--muted)">심사 점수 <b style="color:var(--ink)">' + score + "</b>/100</span>" +
          '<div class="flex" style="gap:5px">' +
            '<button class="btn btn--ghost btn--sm" type="button" data-profile="' + TM.esc(e.id) + '">프로필</button>' +
            (v.effectiveStatus !== "승인완료"
              ? '<button class="btn btn--sm" type="button" data-review="' + TM.esc(e.id) + '">심사</button>'
              : "") +
          "</div>" +
        "</div>" +
      "</article>";
    }).join("");

    host.querySelectorAll("[data-profile]").forEach(function (b) {
      b.addEventListener("click", function () { showProfile(b.getAttribute("data-profile")); });
    });
    host.querySelectorAll("[data-review]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-review");
        document.getElementById("tab-approval").click();
        var sel = document.getElementById("reviewSelect");
        if (sel) { sel.value = id; sel.dispatchEvent(new Event("change")); }
        setTimeout(function () {
          document.getElementById("panel-approval").scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      });
    });

    /* 페이지네이션 */
    if (pager) {
      if (totalPages <= 1) { pager.innerHTML = ""; return; }
      var btns = ['<button type="button" data-page="' + (state.expertPage - 1) + '"' + (state.expertPage === 1 ? " disabled" : "") + ' aria-label="이전 페이지">‹</button>'];
      for (var i = 1; i <= totalPages; i++) {
        btns.push('<button type="button" data-page="' + i + '"' + (i === state.expertPage ? ' aria-current="page"' : "") + ">" + i + "</button>");
      }
      btns.push('<button type="button" data-page="' + (state.expertPage + 1) + '"' + (state.expertPage === totalPages ? " disabled" : "") + ' aria-label="다음 페이지">›</button>');
      pager.innerHTML = btns.join("");
      pager.querySelectorAll("[data-page]").forEach(function (b) {
        b.addEventListener("click", function () {
          var p = Number(b.getAttribute("data-page"));
          if (p < 1 || p > totalPages) return;
          state.expertPage = p;
          renderExperts();
        });
      });
    }
  }

  function showProfile(id) {
    var e = expertById(id);
    if (!e) return;

    var v = validityOf(e);
    var qs = qualityOf(e.id);
    var conflicts = TM.conflictsOf(e);

    var docRows = (e.documents || []).map(function (f) {
      return '<div class="doc-row">' + TM.icon("file") +
        '<span class="doc-row__name">' + TM.esc(f.name) + "</span>" +
        '<span style="font-size:.76rem;color:var(--muted);flex:0 0 auto">' + TM.esc(f.kind) + " · " + TM.esc(f.size) + "</span>" +
        (f.verified
          ? '<span class="badge badge--ok" style="font-size:.66rem">검증</span>'
          : '<span class="badge badge--warn" style="font-size:.66rem">미검증</span>') +
      "</div>";
    }).join("") || '<p style="font-size:.85rem;color:var(--muted);margin:0">첨부된 서류가 없습니다.</p>';

    var certRows = (e.certifications || []).map(function (c) {
      return '<div style="display:flex;gap:9px;align-items:flex-start;padding:9px 12px;border:1px solid var(--line);border-radius:9px;background:var(--bg);font-size:.84rem">' +
        '<span class="badge badge--brand" style="flex:0 0 auto;font-size:.66rem">' + TM.esc(c.year) + "</span>" +
        '<div style="min-width:0"><div style="font-weight:700;color:var(--ink)">' + TM.esc(c.name) + "</div>" +
        '<div style="font-size:.76rem;color:var(--muted)">' + TM.esc(c.issuer) + (c.no ? " · " + TM.esc(c.no) : "") + "</div></div>" +
      "</div>";
    }).join("") || '<p style="font-size:.85rem;color:var(--muted);margin:0">보유 자격 정보가 없습니다.</p>';

    var conflictRows = conflicts.length
      ? conflicts.map(function (c) {
        return '<div class="doc-row' + (c.active ? " is-flagged" : "") + '" style="border-color:' + (c.active ? "#f0c4c4" : "var(--line)") + '">' + TM.icon("alert") +
          '<span class="doc-row__name">' + TM.esc(c.company) + " — " + TM.esc(c.role) + "</span>" +
          '<span style="font-size:.76rem;color:var(--muted);flex:0 0 auto">' + TM.esc(c.since) + "</span>" +
          '<span class="badge ' + (c.active ? "badge--risk" : "badge--outline") + '" style="font-size:.64rem">' + (c.active ? "겸직중" : "종료") + "</span>" +
        "</div>";
      }).join("")
      : '<p style="font-size:.85rem;color:var(--muted);margin:0">신고된 겸직·이해충돌이 없습니다.</p>';

    var historyRows = (e.history || []).map(function (h) {
      return "<li>" +
        '<div class="timeline__date">' + TM.fmt.date(h.date) + "</div>" +
        '<div class="timeline__action">' + TM.esc(h.action) + "</div>" +
        '<div class="timeline__note">' + TM.esc(h.by) + (h.note ? " — " + TM.esc(h.note) : "") + "</div>" +
      "</li>";
    }).join("") || '<li style="padding-left:0"><span class="timeline__note">이력이 없습니다.</span></li>';

    var myReviews = TM.store.qualityReviews().filter(function (r) { return r.expertId === e.id; });
    var qRows = myReviews.length
      ? myReviews.map(function (r) {
        return '<div style="padding:10px 12px;border:1px solid var(--line);border-radius:9px;background:var(--bg)">' +
          '<div class="flex-between" style="margin-bottom:4px">' +
            '<strong style="font-size:.82rem;color:var(--ink)">' + TM.esc(r.company) + "</strong>" +
            stars(engine.qualityScore([r], e.id).avg) +
          "</div>" +
          '<div style="font-size:.79rem;color:var(--body);line-height:1.6">' + TM.esc(shorten(r.comment, 88)) + "</div>" +
        "</div>";
      }).join("")
      : '<p style="font-size:.85rem;color:var(--muted);margin:0">품질평가가 없습니다.</p>';

    var chk = (e.review && e.review.checklist) || {};
    var scoreInfo = engine.approvalScore(chk);

    var section = document.getElementById("dgDetailSection");
    var host = document.getElementById("dgDetail");
    section.hidden = false;

    host.innerHTML =
      '<div class="flex-between" style="margin-bottom:18px">' +
        '<button class="btn btn--ghost btn--sm" type="button" data-close>← 닫기</button>' +
        '<span class="badge badge--outline">' + TM.esc(e.id) + "</span>" +
      "</div>" +

      '<div class="card card--pad-lg" style="margin-bottom:18px">' +
        '<div class="profile-hero">' +
          '<div class="profile-avatar' + (v.assignable ? "" : " profile-avatar--teal") + '" style="width:74px;height:74px;font-size:1.7rem">' + TM.esc(String(e.name).charAt(0)) + "</div>" +
          '<div style="flex:1;min-width:0">' +
            '<div class="profile-name">' + TM.esc(e.name) + "</div>" +
            '<div class="profile-role">' + TM.esc(e.title) + " · " + TM.esc(e.org) + "</div>" +
            '<div class="flex" style="gap:6px;margin-top:8px;flex-wrap:wrap">' +
              statusBadge(v.effectiveStatus) +
              '<span class="badge badge--outline">' + TM.esc(e.field) + "</span>" +
              (e.region ? '<span class="badge badge--outline">' + TM.esc(e.region) + "</span>" : "") +
            "</div>" +
          "</div>" +
          '<div class="profile-stats" style="text-align:right">' +
            "<div>심사점수<b>" + scoreInfo.score + "</b></div>" +
            "<div>품질<b>" + (qs.count ? qs.avg : "-") + "</b></div>" +
          "</div>" +
        "</div>" +

        (v.expiresAt
          ? '<div class="valid-bar' + (v.expired ? " valid-bar--risk" : v.expiringSoon ? " valid-bar--warn" : "") + '">' +
            TM.icon(v.expired ? "alert" : "clock") +
            "<span>승인 유효기간 " + TM.fmt.date(e.approvedAt) + " → " + TM.fmt.date(v.expiresAt) +
              (v.expired ? " · <b>만료됨 — 갱신 심사 필요</b>" : " · <b>" + v.remainDays + "일 남음</b>") +
            "</span></div>"
          : "") +

        (e.intro ? '<p style="font-size:.9rem;line-height:1.72;margin:16px 0 0">' + TM.esc(e.intro) + "</p>" : "") +

        '<dl class="kv" style="margin-top:16px">' +
          "<div><dt>경력</dt><dd>" + (e.career || 0) + "년</dd></div>" +
          "<div><dt>진단 실적</dt><dd>" + (e.cases || 0) + "건</dd></div>" +
          "<div><dt>등록일</dt><dd>" + TM.fmt.date(e.appliedAt) + "</dd></div>" +
          "<div><dt>승인일</dt><dd>" + (e.approvedAt ? TM.fmt.date(e.approvedAt) : "-") + "</dd></div>" +
          "<div><dt>연락</dt><dd style=\"font-size:.8rem\">" + TM.esc(e.email || "-") + "</dd></div>" +
          "<div><dt>품질평가</dt><dd>" + (qs.count ? qs.avg + " / 5 (" + qs.count + "건)" : "없음") + "</dd></div>" +
        "</dl>" +

        '<div class="pill-row" style="margin-top:14px">' +
          (e.expertise || []).map(function (k) { return '<span class="tag tag--supply">' + TM.esc(k) + "</span>"; }).join("") +
        "</div>" +
      "</div>" +

      '<div class="grid g2" style="gap:18px;align-items:start">' +
        '<div class="stack">' +
          '<div class="card">' +
            '<h3 class="card__title" style="margin-bottom:12px">증빙 서류 (' + (e.documents || []).length + ")</h3>" +
            '<div class="stack" style="gap:8px">' + docRows + "</div>" +
          "</div>" +
          '<div class="card">' +
            '<h3 class="card__title" style="margin-bottom:12px">보유 자격 (' + (e.certifications || []).length + ")</h3>" +
            '<div class="stack" style="gap:8px">' + certRows + "</div>" +
          "</div>" +
          '<div class="card">' +
            '<h3 class="card__title" style="margin-bottom:12px">이해충돌·겸직 신고</h3>' +
            '<div class="stack" style="gap:8px">' + conflictRows + "</div>" +
          "</div>" +
          '<div class="card">' +
            '<h3 class="card__title" style="margin-bottom:12px">기업 품질평가 (' + myReviews.length + ")</h3>" +
            '<div class="stack" style="gap:8px">' + qRows + "</div>" +
          "</div>" +
        "</div>" +

        '<div class="stack">' +
          '<div class="card">' +
            '<div class="flex-between" style="margin-bottom:10px">' +
              '<h3 class="card__title">승인 심사 결과</h3>' +
              '<span class="badge ' + (scoreInfo.eligible ? "badge--ok" : "badge--warn") + '">' + scoreInfo.score + "/100</span>" +
            "</div>" +
            (e.review && e.review.note
              ? '<p style="font-size:.85rem;line-height:1.65;color:var(--body);margin:0 0 12px">' + TM.esc(e.review.note) + "</p>"
              : "") +
            '<div class="checklist">' +
              TM.approvalChecklist.map(function (item) {
                var st = chk[item.key] || "pending";
                return '<div class="checklist__row' + (st === "fail" ? " is-fail" : st === "pass" ? " is-pass" : "") + '">' +
                  '<span class="checklist__label">' + TM.esc(item.label) + "</span>" +
                  checkBadge(st) +
                "</div>";
              }).join("") +
            "</div>" +
            (e.review && e.review.reviewer
              ? '<p style="font-size:.76rem;color:var(--muted);margin:12px 0 0">심사 ' + TM.esc(e.review.reviewer) + " · " + TM.fmt.date(e.review.reviewedAt) + "</p>"
              : "") +
          "</div>" +

          '<div class="card">' +
            '<h3 class="card__title" style="margin-bottom:12px">심사·활동 이력</h3>' +
            '<ul class="timeline">' + historyRows + "</ul>" +
          "</div>" +

          (v.effectiveStatus !== "승인완료" || v.expired || v.expiringSoon
            ? '<button class="btn btn--block" type="button" data-goto-review="' + TM.esc(e.id) + '">' +
              (v.expired || v.expiringSoon ? "갱신 심사하기" : "이 전문가 심사하기") + "</button>"
            : "") +
        "</div>" +
      "</div>";

    host.querySelector("[data-close]").addEventListener("click", function () { section.hidden = true; });
    var gb = host.querySelector("[data-goto-review]");
    if (gb) gb.addEventListener("click", function () {
      section.hidden = true;
      document.getElementById("tab-approval").click();
      var sel = document.getElementById("reviewSelect");
      if (sel) { sel.value = id; sel.dispatchEvent(new Event("change")); }
    });

    section.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ============================================================
     5. 프로필 등록
     ============================================================ */
  function renderFieldChecks() {
    var host = document.getElementById("eFields");
    if (!host) return;
    host.innerHTML = TM.fields.map(function (f) {
      return '<label class="check"><input type="checkbox" value="' + f.id + '">' + TM.esc(f.short) + "</label>";
    }).join("");
  }

  function renderCriteria() {
    var host = document.getElementById("criteriaList");
    if (!host) return;
    host.innerHTML = TM.approvalChecklist.map(function (c) {
      return '<div class="checklist__row">' +
        '<span class="badge badge--outline" style="flex:0 0 auto;font-size:.66rem">' + c.weight + "</span>" +
        '<span class="checklist__label">' + TM.esc(c.label) + "</span>" +
      "</div>";
    }).join("");
  }

  function bindFileUpload() {
    var input = document.getElementById("eFiles");
    var zone = document.getElementById("eUploadZone");
    var listEl = document.getElementById("eFileList");
    if (!input || !listEl) return;

    function sync() {
      listEl.innerHTML = pendingFiles.map(function (f, i) {
        return "<li>" + TM.icon("file") +
          '<span style="flex:1;min-width:0;word-break:break-all">' + TM.esc(f.name) + "</span>" +
          '<span class="fk">' + f.size + "</span>" +
          '<button type="button" class="btn btn--ghost btn--sm" data-rm="' + i + '" aria-label="삭제">✕</button></li>';
      }).join("");
      listEl.querySelectorAll("[data-rm]").forEach(function (b) {
        b.addEventListener("click", function () {
          pendingFiles.splice(Number(b.getAttribute("data-rm")), 1);
          sync();
        });
      });
    }

    input.addEventListener("change", function () {
      Array.prototype.forEach.call(input.files, function (f) {
        if (f.size > 20 * 1024 * 1024) { TM.toast(f.name + " — 20MB 초과", "warn"); return; }
        pendingFiles.push({ name: f.name, size: (f.size / 1024).toFixed(0) + " KB", kind: "증빙", verified: false });
      });
      sync();
      input.value = "";
    });

    ["dragover", "dragenter"].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add("is-drag"); });
    });
    ["dragleave", "drop"].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove("is-drag"); });
    });
    zone.addEventListener("drop", function (e) {
      Array.prototype.forEach.call(e.dataTransfer.files || [], function (f) {
        pendingFiles.push({ name: f.name, size: (f.size / 1024).toFixed(0) + " KB", kind: "증빙", verified: false });
      });
      sync();
    });
  }

  function submitExpert(e) {
    e.preventDefault();

    var g = function (id) {
      var el = document.getElementById(id);
      return el ? (el.value || "").trim() : "";
    };
    var required = [["eName", "이름"], ["eTitle", "직책"], ["eOrg", "소속"], ["eEmail", "이메일"]];
    for (var i = 0; i < required.length; i++) {
      if (!g(required[i][0])) {
        TM.toast(required[i][1] + "을(를) 입력해 주세요.", "warn");
        document.getElementById(required[i][0]).focus();
        return;
      }
    }

    var fields = [];
    document.querySelectorAll("#eFields input:checked").forEach(function (c) { fields.push(c.value); });
    if (!fields.length) { TM.toast("주 진단 분야를 1개 이상 선택해 주세요.", "warn"); return; }

    if (!document.getElementById("eAgree").checked) {
      TM.toast("NDA 및 개인정보 활용 동의가 필요합니다.", "warn");
      return;
    }
    if (!pendingFiles.length) {
      TM.toast("경력증명서 등 증빙 서류를 1건 이상 첨부해 주세요.", "warn");
      document.getElementById("eUploadZone").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    var expertise = g("eExpertise").split(/[,·\/]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var certs = g("eCert").split("\n").map(function (line) {
      var parts = line.split("|").map(function (s) { return s.trim(); });
      if (!parts[0]) return null;
      return { name: parts[0], issuer: parts[1] || "-", year: parts[2] || "-", no: "" };
    }).filter(Boolean);

    /* 이해충돌·겸직 신고 파싱: 기업명 | 역할 | 시작연월 */
    var conflicts = g("eConflict").split("\n").map(function (line) {
      var parts = line.split("|").map(function (s) { return s.trim(); });
      if (!parts[0]) return null;
      return { company: parts[0], role: parts[1] || "겸직", since: parts[2] || "-", active: true };
    }).filter(Boolean);

    var career = Number(g("eCareer")) || 0;
    var cases = Number(g("eCases")) || 0;

    /* 등록 시점에는 검증 전이므로 모든 항목 '미확인' */
    var checklist = {};
    TM.approvalChecklist.forEach(function (c) { checklist[c.key] = "pending"; });
    /* 명백히 기준 미달인 항목은 자동 부적합 표시 (심사위원이 변경 가능) */
    if (career < 5) checklist.career = "fail";
    if (cases < 20) checklist.cases = "fail";
    if (!certs.length) checklist.credential = "fail";

    var id = TM.store.nextId("EX");
    var primaryField = fields[0];

    var record = {
      id: id,
      name: g("eName"),
      org: g("eOrg"),
      title: g("eTitle"),
      field: TM.fieldLabel(primaryField),
      fields: fields,
      expertise: expertise.length ? expertise : fields.map(function (f) { return TM.fieldLabel(f); }),
      career: career,
      cases: cases,
      rate: 0,
      region: g("eRegion") || "-",
      email: g("eEmail"),
      phone: g("ePhone") || "-",
      intro: g("eIntro") || "",
      certifications: certs,
      documents: pendingFiles.slice(),
      conflicts: conflicts,
      status: "심사중",
      appliedAt: today(),
      approvedAt: "",
      review: {
        score: 0, reviewer: "", reviewedAt: "",
        note: "신규 등록 — 서류 검증 대기 중입니다.",
        checklist: checklist
      },
      history: [
        { date: today(), action: "프로필 등록", by: g("eName"), note: "서류 " + pendingFiles.length + "건 첨부" }
      ]
    };

    TM.store.addExpert(record);
    TM.store.addNotice({
      id: TM.store.nextId("TM-NT"), type: "approval", unread: true, date: today(),
      title: record.name + " 전문가 프로필 등록",
      body: "심사중 상태입니다. 서류 검증 후 승인 심사를 진행하세요.",
      href: "diagnosis.html?review=" + id
    });
    TM.toast("프로필이 등록되었습니다. (" + id + ") 승인 심사 대기 상태입니다.");

    pendingFiles = [];
    document.getElementById("expertForm").reset();
    document.getElementById("eFileList").innerHTML = "";

    state.expertPage = 1;
    renderExperts();
    renderRequests();
    renderApproval();
    renderReportForms();
    document.getElementById("tab-experts").click();

    setTimeout(function () { showProfile(id); }, 220);
  }

  /* ============================================================
     6. 승인 심사 (+ 유효기간 · 갱신)
     ============================================================ */
  function renderApprovalGate() {
    var gate = document.getElementById("approvalGate");
    var body = document.getElementById("approvalBody");
    if (!gate || !body) return;

    if (!can("review")) {
      gate.innerHTML = gateBox("심사위원 전용 화면입니다",
        "현재 역할은 <strong>" + TM.esc(roleLabel()) + "</strong>입니다. 전문가 승인·유효기간 갱신 심사는 " +
        "<strong>심사위원</strong> 역할에서만 수행할 수 있습니다. 우측 상단 역할 전환기에서 변경하세요. " +
        "(실제 서비스에서는 로그인 계정의 조직 권한으로 강제됩니다.)");
      body.hidden = true;
      return;
    }
    gate.innerHTML = "";
    body.hidden = false;
  }

  function renderApproval() {
    renderApprovalGate();
    renderRenewals();
    if (!can("review")) return;

    var sel = document.getElementById("reviewSelect");
    if (!sel) return;

    var all = TM.store.experts();
    var order = { "심사중": 0, "보완요청": 1, "갱신대기": 2, "반려": 3, "승인완료": 4 };
    var sorted = all.slice().sort(function (a, b) {
      return (order[exStatusOf(a)] || 9) - (order[exStatusOf(b)] || 9);
    });

    var pendingCount = all.filter(function (e) { return exStatusOf(e) !== "승인완료"; }).length;
    setAll("[data-pending-count]", pendingCount);

    sel.innerHTML = sorted.map(function (e) {
      return '<option value="' + TM.esc(e.id) + '">' + TM.esc(e.name) + " · " + TM.esc(e.field) +
        " · " + TM.esc(exStatusOf(e)) + " (" + e.id + ")</option>";
    }).join("");

    if (!sorted.length) {
      document.getElementById("reviewSummary").innerHTML =
        '<div class="empty" style="padding:24px">등록된 전문가가 없습니다.</div>';
      document.getElementById("reviewPanel").innerHTML = "";
      return;
    }

    if (!state.reviewId || !all.some(function (e) { return e.id === state.reviewId; })) {
      state.reviewId = sorted[0].id;
    }
    sel.value = state.reviewId;

    sel.onchange = function () {
      state.reviewId = sel.value;
      state.draft = null;
      renderReviewPanel();
    };

    if (!state.draft || state.draft.expertId !== state.reviewId) {
      var first = expertById(state.reviewId);
      state.draft = {
        expertId: state.reviewId,
        reviewer: state.reviewer,
        note: (first && first.review && first.review.note) || "",
        checklist: Object.assign({}, (first && first.review && first.review.checklist) || {})
      };
    }
    renderReviewPanel();
  }

  function renderRenewals() {
    var host = document.getElementById("renewalList");
    if (!host) return;

    var all = TM.store.experts();
    var rows = all.map(function (e) {
      return { e: e, v: validityOf(e) };
    }).filter(function (r) {
      return r.v.expiresAt && (r.v.expired || r.v.expiringSoon);
    }).sort(function (a, b) {
      return String(a.v.expiresAt).localeCompare(String(b.v.expiresAt));
    });

    var countEl = document.getElementById("renewalCount");
    if (countEl) countEl.textContent = rows.length + "건";

    if (!rows.length) {
      host.innerHTML = '<div class="empty">갱신 대상이 없습니다. 모든 승인 전문가가 유효기간 내에 있습니다.</div>';
      return;
    }

    host.innerHTML = rows.map(function (r) {
      var e = r.e, v = r.v;
      var qs = qualityOf(e.id);
      return '<div class="contract-card' + (v.expired ? "" : "") + '" style="border-left:3px solid ' + (v.expired ? "var(--risk)" : "var(--warn)") + '">' +
        '<div class="flex-between" style="align-items:flex-start;gap:12px;flex-wrap:wrap">' +
          '<div style="min-width:0">' +
            '<div class="flex" style="gap:7px;flex-wrap:wrap;margin-bottom:4px">' +
              "<strong style=\"font-size:.94rem;color:var(--ink)\">" + TM.esc(e.name) + "</strong>" +
              statusBadge(v.effectiveStatus) +
              (qs.count ? '<span class="badge badge--outline">품질 ' + qs.avg + "</span>" : "") +
            "</div>" +
            '<div style="font-size:.82rem;color:var(--muted)">' + TM.esc(e.field) + " · 승인 " + TM.fmt.date(e.approvedAt) +
              " → <b style=\"color:" + (v.expired ? "var(--risk)" : "var(--warn)") + "\">" + TM.fmt.date(v.expiresAt) + "</b></div>" +
          "</div>" +
          '<div class="flex" style="gap:6px">' +
            '<button class="btn btn--ghost btn--sm" type="button" data-renew-profile="' + TM.esc(e.id) + '">프로필</button>' +
            '<button class="btn btn--sm" type="button" data-renew="' + TM.esc(e.id) + '">갱신 심사</button>' +
          "</div>" +
        "</div>" +
        '<div class="valid-bar ' + (v.expired ? "valid-bar--risk" : "valid-bar--warn") + '" style="margin-top:12px">' +
          TM.icon(v.expired ? "alert" : "clock") +
          "<span>" + (v.expired
            ? "승인 유효기간이 <b>" + Math.abs(v.remainDays) + "일</b> 경과했습니다. 갱신 전까지 진단 배정이 차단됩니다."
            : "만료까지 <b>" + v.remainDays + "일</b> 남았습니다. 갱신 심사 후 승인일이 갱신됩니다.") +
          "</span>" +
        "</div>" +
      "</div>";
    }).join("");

    host.querySelectorAll("[data-renew]").forEach(function (b) {
      b.addEventListener("click", function () {
        document.getElementById("tab-approval").click();
        var id = b.getAttribute("data-renew");
        var sel = document.getElementById("reviewSelect");
        if (sel) {
          sel.value = id;
          sel.dispatchEvent(new Event("change"));
        }
        setTimeout(function () {
          document.getElementById("reviewPanel").scrollIntoView({ behavior: "smooth", block: "center" });
        }, 140);
      });
    });
    host.querySelectorAll("[data-renew-profile]").forEach(function (b) {
      b.addEventListener("click", function () { showProfile(b.getAttribute("data-renew-profile")); });
    });
  }

  function renderReviewPanel() {
    var summary = document.getElementById("reviewSummary");
    var panel = document.getElementById("reviewPanel");
    var e = expertById(state.reviewId);
    if (!e || !panel) return;

    var draft = state.draft && state.draft.expertId === e.id ? state.draft : {
      expertId: e.id,
      reviewer: state.reviewer,
      note: (e.review && e.review.note) || "",
      checklist: Object.assign({}, (e.review && e.review.checklist) || {})
    };
    if (typeof draft.note !== "string") draft.note = (e.review && e.review.note) || "";
    if (typeof draft.reviewer !== "string") draft.reviewer = state.reviewer;
    state.draft = draft;

    var scoreInfo = engine.approvalScore(draft.checklist);
    var v = validityOf(e);

    /* 본인 프로필 자기 승인 차단 */
    var selfReview = engine.norm(draft.reviewer || "") !== "" &&
      engine.norm(draft.reviewer || "") === engine.norm(e.name);
    var canApprove = scoreInfo.eligible && !selfReview;

    if (summary) {
      summary.innerHTML =
        '<div class="profile-hero" style="padding-bottom:14px;margin-bottom:14px">' +
          '<div class="profile-avatar' + (v.assignable ? "" : " profile-avatar--teal") + '" style="width:52px;height:52px;border-radius:13px;font-size:1.15rem">' + TM.esc(String(e.name).charAt(0)) + "</div>" +
          '<div style="flex:1;min-width:0">' +
            '<div style="font-weight:800;color:var(--ink);font-size:1rem">' + TM.esc(e.name) + "</div>" +
            '<div style="font-size:.8rem;color:var(--muted)">' + TM.esc(e.field) + " · 경력 " + (e.career || 0) + "년 · 실적 " + (e.cases || 0) + "건</div>" +
            '<div style="margin-top:6px" class="flex">' + statusBadge(v.effectiveStatus) + "</div>" +
          "</div>" +
        "</div>" +
        '<div class="flex" style="gap:16px;align-items:center">' +
          '<div class="score-ring" style="--v:' + scoreInfo.score + ';--size:84px"><div class="score-ring__val"><b style="font-size:1.25rem">' + scoreInfo.score + "</b><small>심사점수</small></div></div>" +
          '<div style="flex:1;font-size:.8rem;color:var(--muted);line-height:1.6">' +
            "적합 <b style=\"color:var(--ok)\">" + countState(draft.checklist, "pass") + "</b> · " +
            "부적합 <b style=\"color:var(--risk)\">" + countState(draft.checklist, "fail") + "</b> · " +
            "미확인 <b style=\"color:var(--ink)\">" + countState(draft.checklist, "pending") + "</b>" +
          "</div>" +
        "</div>" +
        (v.expiresAt
          ? '<div class="valid-bar' + (v.expired ? " valid-bar--risk" : v.expiringSoon ? " valid-bar--warn" : "") + '">' +
            TM.icon("clock") + "<span>현재 승인 " + TM.fmt.date(v.expiresAt) + " 만료 · <b>" +
            (v.expired ? Math.abs(v.remainDays) + "일 경과" : v.remainDays + "일 남음") + "</b></span></div>"
          : "") +
        '<div class="review-gate ' + (canApprove ? "review-gate--ok" : "review-gate--blocked") + '" style="margin-top:14px">' +
          TM.icon(canApprove ? "check" : "alert") +
          "<div><strong>" + (canApprove ? "승인 가능" : "승인 불가") + "</strong>" +
            (selfReview
              ? "심사위원 이름이 대상 전문가와 같습니다. 본인 프로필은 승인할 수 없습니다."
              : scoreInfo.eligible
                ? "7개 항목이 모두 적합입니다. 승인을 진행하세요."
                : (scoreInfo.failed.length ? "부적합: " + scoreInfo.failed.slice(0, 2).join(", ") : "") +
                  (scoreInfo.pending.length ? (scoreInfo.failed.length ? " / " : "") + "미확인: " + scoreInfo.pending.slice(0, 2).join(", ") : "")) +
          "</div>" +
        "</div>";
    }

    panel.innerHTML =
      '<div class="card card--pad-lg">' +
        '<div class="flex-between" style="margin-bottom:14px">' +
          '<h3 class="card__title">심사 항목 판정</h3>' +
          '<button class="btn btn--ghost btn--sm" type="button" data-allpass>모두 적합</button>' +
        "</div>" +

        (selfReview
          ? '<div class="self-warn">' + TM.icon("shield") +
            "<span><strong>본인 프로필은 승인할 수 없습니다.</strong> 심사위원 이름을 확인하세요.</span></div>"
          : "") +

        '<div class="checklist">' +
          TM.approvalChecklist.map(function (item) {
            var cur = draft.checklist[item.key] || "pending";
            return '<div class="checklist__row' + (cur === "fail" ? " is-fail" : cur === "pass" ? " is-pass" : "") + '">' +
              '<span class="checklist__weight">' + item.weight + "</span>" +
              '<span class="checklist__label">' + TM.esc(item.label) + "</span>" +
              '<span class="checklist__opts">' +
                TM.checkStates.map(function (s) {
                  return '<button type="button" data-state="' + s.key + '" data-key="' + item.key + '" aria-pressed="' + (cur === s.key) + '">' + s.label + "</button>";
                }).join("") +
              "</span>" +
            "</div>";
          }).join("") +
        "</div>" +

        '<div class="field" style="margin-top:16px">' +
          '<label for="reviewerName">심사위원</label>' +
          '<input type="text" id="reviewerName" value="' + TM.esc(draft.reviewer || "") + '" placeholder="심사위원 이름">' +
          '<div class="hint">본인 이름을 입력하면 자기 승인이 차단됩니다.</div>' +
        "</div>" +

        '<div class="field" style="margin-top:12px">' +
          '<label for="reviewNote">심사 의견</label>' +
          '<textarea id="reviewNote" placeholder="판정 근거와 배정 적합성 의견을 기록하세요" style="min-height:74px">' + TM.esc(draft.note || "") + "</textarea>" +
        "</div>" +

        '<div class="flex" style="gap:8px;flex-wrap:wrap">' +
          '<button class="btn" type="button" data-approve' + (canApprove ? "" : ' disabled aria-disabled="true"') + ">" +
            TM.icon("check") + (v.expired ? "갱신 승인" : "승인") + "</button>" +
          '<button class="btn btn--ghost" type="button" data-supplement>보완요청</button>' +
          '<button class="btn btn--ghost" type="button" data-reject>반려</button>' +
        "</div>" +
      "</div>";

    /* 입력값을 draft 에 보존 (재렌더링 시 유실 방지) */
    var noteEl = panel.querySelector("#reviewNote");
    if (noteEl) noteEl.addEventListener("input", function () { draft.note = noteEl.value; });
    var revEl = panel.querySelector("#reviewerName");
    if (revEl) revEl.addEventListener("input", function () {
      draft.reviewer = revEl.value;
      state.reviewer = revEl.value;
    });

    /* 상태 토글 */
    panel.querySelectorAll("[data-key]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (noteEl) draft.note = noteEl.value;
        if (revEl) draft.reviewer = revEl.value;
        draft.checklist[b.getAttribute("data-key")] = b.getAttribute("data-state");
        renderReviewPanel();
      });
    });

    var allPass = panel.querySelector("[data-allpass]");
    if (allPass) allPass.addEventListener("click", function () {
      if (noteEl) draft.note = noteEl.value;
      if (revEl) draft.reviewer = revEl.value;
      TM.approvalChecklist.forEach(function (c) { draft.checklist[c.key] = "pass"; });
      renderReviewPanel();
    });

    var approve = panel.querySelector("[data-approve]");
    if (approve) approve.addEventListener("click", function () {
      var s = engine.approvalScore(draft.checklist);
      var self = engine.norm(draft.reviewer || "") === engine.norm(e.name);
      if (self) { TM.toast("본인 프로필은 승인할 수 없습니다.", "warn"); return; }
      if (!s.eligible) { TM.toast("7개 항목이 모두 적합이어야 승인할 수 있습니다.", "warn"); return; }
      commitReview(v.expired ? "승인완료" : "승인완료", v.expired ? "갱신 승인" : "승인", draft, s.score);
    });

    var supp = panel.querySelector("[data-supplement]");
    if (supp) supp.addEventListener("click", function () {
      commitReview("보완요청", "보완요청", draft, engine.approvalScore(draft.checklist).score);
    });

    var rej = panel.querySelector("[data-reject]");
    if (rej) rej.addEventListener("click", function () {
      commitReview("반려", "반려", draft, engine.approvalScore(draft.checklist).score);
    });
  }

  function countState(chk, key) {
    return TM.approvalChecklist.filter(function (c) { return (chk[c.key] || "pending") === key; }).length;
  }

  function commitReview(newStatus, actionLabel, draft, score) {
    var e = expertById(draft.expertId);
    if (!e) return;

    var noteEl = document.getElementById("reviewNote");
    var revEl = document.getElementById("reviewerName");
    var note = (noteEl ? noteEl.value : (draft.note || "")).trim();
    var reviewer = ((revEl ? revEl.value : draft.reviewer) || "").trim() || "심사위원";
    var dateStr = today();

    var wasExpired = validityOf(e).expired;
    var approvedAt = newStatus === "승인완료"
      ? dateStr
      : (e.approvedAt || "");

    var updated = Object.assign({}, e, {
      status: newStatus,
      approvedAt: approvedAt,
      review: {
        score: score,
        reviewer: reviewer,
        reviewedAt: dateStr,
        note: note || (newStatus === "승인완료" ? "승인 기준 충족." : actionLabel + " 처리."),
        checklist: Object.assign({}, draft.checklist)
      },
      history: (e.history || []).concat([
        { date: dateStr, action: actionLabel + (wasExpired && newStatus === "승인완료" ? " (유효기간 갱신)" : ""), by: reviewer, note: note || ("종합 " + score + "점") }
      ])
    });

    TM.store.addExpert(updated);

    if (newStatus === "승인완료") {
      TM.store.addNotice({
        id: TM.store.nextId("TM-NT"), type: "approval", unread: true, date: dateStr,
        title: e.name + " 전문가 " + (wasExpired ? "갱신 승인" : "승인 완료"),
        body: "승인 유효기간 " + TM.fmt.date(engine.addMonths(dateStr, TM.APPROVAL_MONTHS || 24)) + "까지 배정 가능합니다.",
        href: "diagnosis.html#experts"
      });
    }

    TM.toast(e.name + " 전문가 — " + newStatus + " 처리되었습니다.");

    state.draft = null;
    renderExperts();
    renderApproval();
    renderRequests();
    renderReportForms();
  }

  /* ============================================================
     7. 품질평가
     ============================================================ */
  function renderQualityGate() {
    var gate = document.getElementById("qualityGate");
    var body = document.getElementById("qualityBody");
    if (!gate || !body) return;

    if (!can("quality")) {
      gate.innerHTML = gateBox("품질평가 작성 권한이 없습니다",
        "품질평가는 <strong>기업 담당자</strong>가 작성합니다. 현재 역할은 <strong>" + TM.esc(roleLabel()) +
        "</strong>입니다. 우측 상단에서 역할을 전환하면 작성 화면이 열립니다. (열람은 누구나 가능)");
      var form = document.getElementById("qForm");
      if (form) form.hidden = true;
      return;
    }
    gate.innerHTML = "";
    body.hidden = false;
    var form2 = document.getElementById("qForm");
    if (form2) form2.hidden = false;
  }

  function renderQualityForms() {
    renderQualityGate();

    var sel = document.getElementById("qDiagnosis");
    if (sel) {
      var reviews = TM.store.qualityReviews();
      var done = reviews.map(function (r) { return r.diagnosisId; });
      var list = TM.store.diagnoses().filter(function (dg) { return done.indexOf(dg.id) < 0; });

      if (!list.length) {
        sel.innerHTML = '<option value="">평가할 진단이 없습니다</option>';
        var f = document.getElementById("qForm");
        if (f) f.hidden = true;
      } else {
        var keep = sel.value;
        sel.innerHTML = list.map(function (dg) {
          var ex = expertById(dg.expertId);
          return '<option value="' + TM.esc(dg.id) + '">' + TM.esc(dg.company) + " · " + TM.esc(ex ? ex.name : "-") +
            " 전문가 (" + dg.id + ")</option>";
        }).join("");
        if (keep && list.some(function (dg) { return dg.id === keep; })) sel.value = keep;
        var f2 = document.getElementById("qForm");
        if (f2 && can("quality")) f2.hidden = false;
      }
    }

    renderQAxes();
    renderQualities();
    renderReputation();
  }

  function renderQAxes() {
    var host = document.getElementById("qAxes");
    if (!host) return;
    host.innerHTML = TM.qualityAxes.map(function (ax) {
      var cur = state.quality[ax.key] || 0;
      return '<div class="q-axis">' +
        '<div class="q-axis__meta">' +
          '<div class="q-axis__label">' + TM.esc(ax.label) + "</div>" +
          '<div class="q-axis__desc">' + TM.esc(ax.desc) + "</div>" +
        "</div>" +
        '<div class="q-scale" role="group" aria-label="' + TM.esc(ax.label) + ' 점수">' +
          [1, 2, 3, 4, 5].map(function (n) {
            return '<button type="button" data-qax="' + ax.key + '" data-qval="' + n + '" aria-pressed="' + (cur === n) + '" aria-label="' + n + '점">' + n + "</button>";
          }).join("") +
        "</div>" +
      "</div>";
    }).join("");

    host.querySelectorAll("[data-qax]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.quality[b.getAttribute("data-qax")] = Number(b.getAttribute("data-qval"));
        renderQAxes();
      });
    });
  }

  function renderQualities() {
    var host = document.getElementById("qualityList");
    if (!host) return;

    var rows = TM.store.qualityReviews().slice().sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });

    if (!rows.length) {
      host.innerHTML = '<div class="empty" style="grid-column:1/-1">등록된 품질평가가 없습니다.</div>';
      return;
    }

    host.innerHTML = rows.map(function (r) {
      var ex = expertById(r.expertId) || { name: "-", field: "-" };
      var q = engine.qualityScore([r], r.expertId);
      return '<article class="quality-card">' +
        '<div class="flex-between" style="align-items:flex-start;gap:10px">' +
          '<div style="min-width:0">' +
            '<div class="doc-item__id">' + TM.esc(r.id) + " · " + TM.fmt.date(r.date) + "</div>" +
            "<strong style=\"display:block;font-size:.9rem;color:var(--ink);margin-top:3px\">" + TM.esc(ex.name) + " 전문가</strong>" +
            '<div style="font-size:.78rem;color:var(--muted)">' + TM.esc(r.company) + " · " + TM.esc(r.diagnosisId) + "</div>" +
          "</div>" +
          '<div style="text-align:right">' +
            '<div class="q-avg" style="justify-content:flex-end">' + q.avg + "<small>/5</small></div>" +
            stars(q.avg) +
          "</div>" +
        "</div>" +
        '<div class="pill-row">' +
          TM.qualityAxes.map(function (ax) {
            return '<span class="tag">' + TM.esc(ax.label) + " " + ((r.scores || {})[ax.key] || 0) + "</span>";
          }).join("") +
        "</div>" +
        (r.comment ? '<div class="quality-card__quote">' + TM.esc(r.comment) + "</div>" : "") +
        '<div class="flex-between" style="font-size:.74rem;color:var(--muted)">' +
          "<span>" + TM.esc(r.by) + "</span>" +
          (r.wouldRecommend ? '<span class="badge badge--ok" style="font-size:.64rem">추천</span>' : '<span class="badge badge--outline" style="font-size:.64rem">비추천</span>') +
        "</div>" +
      "</article>";
    }).join("");
  }

  function renderReputation() {
    var host = document.getElementById("qReputation");
    if (!host) return;
    var reviews = TM.store.qualityReviews();
    var experts = TM.store.experts();

    var rows = experts.map(function (e) {
      return { e: e, q: engine.qualityScore(reviews, e.id) };
    }).filter(function (r) { return r.q.count > 0; })
      .sort(function (a, b) { return b.q.avg - a.q.avg; });

    var countEl = document.getElementById("qSummaryCount");
    if (countEl) countEl.textContent = reviews.length + "건";

    if (!rows.length) {
      host.innerHTML = '<div class="empty">품질평가가 누적되지 않았습니다.</div>';
      return;
    }

    host.innerHTML = rows.map(function (r) {
      var low = r.q.avg < 3.5;
      return '<div style="padding:11px 12px;border:1px solid ' + (low ? "#f0c4c4" : "var(--line)") + ';border-radius:9px;background:' + (low ? "var(--risk-bg)" : "var(--bg)") + '">' +
        '<div class="flex-between" style="margin-bottom:6px;gap:8px">' +
          '<div class="flex" style="gap:6px;min-width:0;flex-wrap:wrap">' +
            "<strong style=\"font-size:.85rem;color:var(--ink)\">" + TM.esc(r.e.name) + "</strong>" +
            '<span class="badge badge--outline" style="font-size:.64rem">' + r.q.count + "건</span>" +
            (low ? '<span class="badge badge--risk" style="font-size:.64rem">재심사 대상</span>' : "") +
          "</div>" +
          '<div class="flex" style="gap:5px;align-items:center;flex:0 0 auto">' +
            stars(r.q.avg) +
            "<b style=\"font-size:.85rem;color:var(--ink)\">" + r.q.avg + "</b>" +
          "</div>" +
        "</div>" +
        TM.qualityAxes.map(function (ax) {
          var val = r.q.axes[ax.key] || 0;
          return '<div class="flex" style="gap:8px;align-items:center;font-size:.74rem;color:var(--muted)">' +
            '<span style="flex:0 0 62px">' + TM.esc(ax.label) + "</span>" +
            '<span class="bar-track" style="flex:1;height:5px"><span class="bar-fill" style="width:' + (val / 5 * 100) + '%" data-bar="' + (val / 5 * 100) + '"></span></span>' +
            "<b style=\"color:var(--ink);flex:0 0 auto\">" + val + "</b>" +
          "</div>";
        }).join("") +
        '<div style="font-size:.72rem;color:var(--muted);margin-top:6px">추천 의향 ' + r.q.recommendRate + "%</div>" +
      "</div>";
    }).join("");

    TM.animateBars(host);
  }

  function submitQuality() {
    if (!can("quality")) { TM.toast("품질평가 작성 권한이 없습니다. 기업 담당자 역할로 전환하세요.", "warn"); return; }

    var sel = document.getElementById("qDiagnosis");
    var dgId = sel ? sel.value : "";
    var dg = TM.store.diagnoses().filter(function (x) { return x.id === dgId; })[0];
    if (!dg) { TM.toast("평가할 진단을 선택해 주세요.", "warn"); return; }

    var missing = TM.qualityAxes.filter(function (ax) { return !state.quality[ax.key]; });
    if (missing.length) {
      TM.toast(missing.map(function (ax) { return ax.label; }).join(", ") + " 항목을 평가해 주세요.", "warn");
      return;
    }

    var record = {
      id: TM.store.nextId("TM-QR"),
      diagnosisId: dg.id,
      expertId: dg.expertId,
      company: dg.company,
      by: "기업 담당자",
      date: today(),
      scores: Object.assign({}, state.quality),
      comment: String(document.getElementById("qComment").value || "").trim(),
      wouldRecommend: document.getElementById("qRecommend").checked
    };

    TM.store.addQualityReview(record);

    /* 전문가 별점 갱신 (품질평가 평균 반영) */
    var q = engine.qualityScore(TM.store.qualityReviews(), dg.expertId);
    var ex = expertById(dg.expertId);
    if (ex) {
      var history = (ex.history || []).concat([
        { date: record.date, action: "품질평가 수신", by: record.company, note: "평균 " + q.avg + "점 (" + q.count + "건)" }
      ]);
      TM.store.addExpert(Object.assign({}, ex, { rate: q.avg, history: history }));
    }

    TM.store.addNotice({
      id: TM.store.nextId("TM-NT"), type: "quality", unread: true, date: today(),
      title: dg.company + " 품질평가 등록",
      body: (ex ? ex.name : "전문가") + " — 4개 축 평균 " + q.avg + "점.",
      href: "diagnosis.html#quality"
    });

    TM.toast("품질평가를 등록했습니다. 전문가 평판에 반영됩니다.");

    state.quality = {};
    document.getElementById("qComment").value = "";
    renderQAxes();
    renderQualityForms();
    renderExperts();
  }

  /* ============================================================
     초기화
     ============================================================ */
  function bindFilters() {
    var box = document.getElementById("expertFilters");
    if (!box) return;
    box.querySelectorAll("[data-estatus]").forEach(function (b) {
      b.addEventListener("click", function () {
        box.querySelectorAll("[data-estatus]").forEach(function (x) {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
        state.exStatus = b.getAttribute("data-estatus");
        state.expertPage = 1;
        renderExperts();
      });
    });

    var searchEl = document.getElementById("expertSearch");
    if (searchEl) {
      searchEl.addEventListener("input", function () {
        state.expertQuery = searchEl.value;
        state.expertPage = 1;
        renderExperts();
      });
    }
  }

  function bindReportForm() {
    var addS = document.getElementById("addSymptom");
    if (addS) addS.addEventListener("click", function () {
      state.reportSymptoms.push("");
      renderSymptomRows();
    });
    var addC = document.getElementById("addCause");
    if (addC) addC.addEventListener("click", function () {
      state.reportCauses.push({ title: "", detail: "" });
      renderCauseRows();
    });

    var sel = document.getElementById("rRequest");
    if (sel) sel.addEventListener("change", renderReportBrief);

    var form = document.getElementById("reportForm");
    if (form) form.addEventListener("submit", submitReport);

    var qBtn = document.getElementById("qSubmit");
    if (qBtn) qBtn.addEventListener("click", submitQuality);

    var qSel = document.getElementById("qDiagnosis");
    if (qSel) qSel.addEventListener("change", function () {
      state.quality = {};
      renderQAxes();
    });
  }

  function bindHash() {
    var hash = (location.hash || "").replace("#", "");
    var map = {
      register: "tab-register",
      approval: "tab-approval",
      renewal: "tab-approval",
      experts: "tab-experts",
      requests: "tab-requests",
      report: "tab-report",
      quality: "tab-quality",
      records: "tab-records"
    };
    if (map[hash]) {
      var t = document.getElementById(map[hash]);
      if (t) setTimeout(function () { t.click(); }, 60);
    }
    var page = new URLSearchParams(location.search).get("tab");
    if (page && map[page]) {
      var t2 = document.getElementById(map[page]);
      if (t2) setTimeout(function () { t2.click(); }, 60);
    }
    /* 심사 딥링크 */
    var review = new URLSearchParams(location.search).get("review");
    if (review) {
      setTimeout(function () {
        var t3 = document.getElementById("tab-approval");
        if (t3) t3.click();
        state.reviewId = review;
        state.draft = null;
        var sel = document.getElementById("reviewSelect");
        if (sel) { sel.value = review; sel.dispatchEvent(new Event("change")); }
      }, 120);
    }
  }

  /* 역할 변경 시 화면 재구성 */
  document.addEventListener("tm:rolechange", function () {
    renderReportForms();
    renderApproval();
    renderQualityForms();
    if (state.selectedReq) showAssignPanel(state.selectedReq);
  });

  document.addEventListener("DOMContentLoaded", function () {
    renderRecords();
    renderRequests();
    renderReportForms();
    renderSymptomRows();
    renderCauseRows();
    renderExperts();
    renderFieldChecks();
    renderCriteria();
    renderApproval();
    renderQualityForms();
    bindFileUpload();
    bindFilters();
    bindReportForm();
    bindHash();

    var form = document.getElementById("expertForm");
    if (form) form.addEventListener("submit", submitExpert);
  });
})();
