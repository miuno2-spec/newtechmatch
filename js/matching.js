/* ============================================================
   TechMatch — AI 매칭 결과 페이지
   ============================================================ */
(function () {
  "use strict";

  var engine = TM.engine;
  var charts = {};

  var AXES = [
    { key: "tech", label: "기술 적합도", w: 36, color: "#2b59ff" },
    { key: "industry", label: "산업 적용성", w: 14, color: "#4c7dff" },
    { key: "maturity", label: "성숙도 적합성", w: 14, color: "#00a37f" },
    { key: "market", label: "시장성", w: 12, color: "#6b4bff" },
    { key: "business", label: "사업성", w: 12, color: "#e8a317" },
    { key: "condition", label: "협력 조건", w: 12, color: "#c93b3b" }
  ];

  var state = { demandId: null, matches: [] };

  /* ---------- 선택지 ---------- */
  function fillDemandSelect() {
    var sel = document.getElementById("demandSelect");
    if (!sel) return;
    var demands = TM.store.demands();
    sel.innerHTML = demands.map(function (d) {
      return '<option value="' + TM.esc(d.id) + '">' + TM.esc(d.company) + " — " + TM.esc(shorten(d.title, 46)) + " (" + TM.esc(d.id) + ")</option>";
    }).join("");

    var q = new URLSearchParams(location.search).get("demand");
    if (q && demands.some(function (d) { return d.id === q; })) sel.value = q;
    state.demandId = sel.value;

    sel.addEventListener("change", function () {
      state.demandId = sel.value;
      renderBrief();
      renderIntro();
      document.getElementById("matchResults").hidden = true;
    });
  }

  function shorten(t, n) {
    t = String(t || "");
    return t.length > n ? t.slice(0, n - 1) + "…" : t;
  }

  function currentDemand() {
    return TM.store.demands().filter(function (d) { return d.id === state.demandId; })[0];
  }

  /* ---------- 수요 브리프 ---------- */
  function renderBrief() {
    var host = document.getElementById("demandBrief");
    var d = currentDemand();
    if (!host) return;
    if (!d) { host.innerHTML = ""; return; }

    var dg = TM.store.diagnoses().filter(function (x) { return x.id === d.diagnosisId; })[0];
    var ai = d.ai || {};

    host.innerHTML =
      '<div class="grid g2" style="gap:18px;align-items:start">' +
        "<div>" +
          '<div class="doc-item__org" style="margin-bottom:4px">' + TM.esc(d.company) + " · " + TM.esc(d.industry) + " · " + TM.esc(d.region || "") + "</div>" +
          '<h3 style="font-size:1.02rem;margin-bottom:10px">' + TM.esc(d.title) + "</h3>" +
          '<div class="pill-row">' +
            (d.keywords || []).slice(0, 6).map(function (k) { return '<span class="tag tag--demand">' + TM.esc(k) + "</span>"; }).join("") +
          "</div>" +
          '<dl class="kv" style="margin-top:14px">' +
            "<div><dt>TRL</dt><dd>" + d.trlCurrent + " → " + d.trlTarget + "</dd></div>" +
            "<div><dt>예산</dt><dd>" + (d.budget || 0) + "백만원</dd></div>" +
            "<div><dt>기간</dt><dd>" + (d.periodMonths || 0) + "개월</dd></div>" +
            "<div><dt>NDA</dt><dd>" + (d.ndaNeeded ? "필요" : "불필요") + "</dd></div>" +
          "</dl>" +
        "</div>" +
        "<div>" +
          '<div class="analysis-box">' +
            '<div class="analysis-box__head">' + TM.icon("spark") + "AI 분석부 구조화 결과</div>" +
            '<p class="analysis-text" style="margin-bottom:10px">' + TM.esc(ai.summary || "분석 대기 중입니다.") + "</p>" +
            '<div style="font-size:.8rem;margin-bottom:4px"><strong>과제 유형</strong> · ' + TM.esc(ai.problemType || "-") + "</div>" +
            '<div class="pill-row" style="margin-top:8px">' +
              (ai.keyNeeds || []).map(function (n) { return '<span class="tag">' + TM.esc(n) + "</span>"; }).join("") +
            "</div>" +
          "</div>" +
          (dg
            ? '<div class="callout callout--ok" style="margin-top:12px">' + TM.icon("shield") +
              "<div><strong>전문가 수요진단 완료</strong> (" + TM.esc(dg.id) + ") — " +
              TM.esc(shorten(dg.verifiedNeed, 90)) + " " +
              '<a href="diagnosis.html?dg=' + encodeURIComponent(dg.id) + '">진단 기록 보기</a></div></div>'
            : '<div class="callout callout--warn" style="margin-top:12px">' + TM.icon("alert") +
              "<div><strong>전문가 진단 없이 등록된 신청서</strong>입니다. 증상이 요구사항으로 고정되었을 수 있어, 매칭 결과 검토 시 진단 병행을 권장합니다.</div></div>") +
        "</div>" +
      "</div>";
  }

  /* ---------- 실행 전 안내 ---------- */
  function renderIntro() {
    var host = document.getElementById("matchIntro");
    if (!host) return;
    var supplies = TM.store.supplies();

    host.innerHTML =
      '<div class="grid g2" style="gap:20px;align-items:start">' +
        '<div class="card">' +
          '<h3 class="card__title" style="margin-bottom:6px">매칭 파이프라인</h3>' +
          '<p class="card__sub" style="margin-bottom:16px">버튼을 누르면 아래 순서로 계산이 실행됩니다.</p>' +
          '<div class="pipeline">' +
            '<div class="pipeline__row"><div class="pipeline__key">' + TM.icon("doc") + "1. 문서 정규화</div>" +
            '<div class="pipeline__val">신청서·설명서의 제목·본문·키워드를 토큰화하고 유사어 클러스터로 정규화</div></div>' +
            '<div class="pipeline__row"><div class="pipeline__key">' + TM.icon("layers") + "2. 영역 검출</div>" +
            '<div class="pipeline__val">17개 기술 영역(도금·접합·비전·예지보전 등) 매칭 여부 판정</div></div>' +
            '<div class="pipeline__row"><div class="pipeline__key">' + TM.icon("target") + "3. 6축 점수화</div>" +
            '<div class="pipeline__val">기술 적합도 / 산업 적용성 / 성숙도 적합성 / 시장성 / 사업성 / 협력 조건</div></div>' +
            '<div class="pipeline__row"><div class="pipeline__key">' + TM.icon("chart") + "4. 가중합 · 등급</div>" +
            '<div class="pipeline__val">가중치 합산 후 A(~79) / B / C / D 등급 부여 및 리스크 태깅</div></div>' +
          "</div>" +
        "</div>" +
        '<div class="card">' +
          '<h3 class="card__title" style="margin-bottom:6px">비교 대상</h3>' +
          '<p class="card__sub" style="margin-bottom:14px">등록된 공급기술 ' + supplies.length + "건과 전수 비교합니다.</p>" +
          '<div class="table-wrap" style="border-radius:12px">' +
            '<table class="data" style="min-width:0"><thead><tr><th scope="col">대학</th><th scope="col">기술</th><th scope="col">TRL</th></tr></thead><tbody>' +
              supplies.slice(0, 6).map(function (s) {
                return "<tr><td style=\"font-size:.8rem\">" + TM.esc(shorten(s.university.replace(" 산학협력단", ""), 16)) + "</td>" +
                  '<td style="font-size:.8rem">' + TM.esc(shorten(s.title, 30)) + "</td>" +
                  '<td><span class="badge badge--outline">' + s.trl + "</span></td></tr>";
              }).join("") +
              (supplies.length > 6 ? '<tr><td colspan="3" style="font-size:.8rem;color:var(--muted)">외 ' + (supplies.length - 6) + "건</td></tr>" : "") +
            "</tbody></table>" +
          "</div>" +
          '<button class="btn btn--block" type="button" id="runMatch2" style="margin-top:16px">매칭 실행</button>' +
        "</div>" +
      "</div>";

    var b2 = document.getElementById("runMatch2");
    if (b2) b2.addEventListener("click", runMatch);
  }

  /* ---------- 매칭 실행 ---------- */
  function runMatch() {
    var d = currentDemand();
    if (!d) { TM.toast("기술수요신청서를 선택해 주세요.", "warn"); return; }

    var supplies = TM.store.supplies();
    var results = engine.run(d, supplies);
    state.matches = results;

    document.getElementById("matchIntro").innerHTML = "";
    var host = document.getElementById("matchResults");
    host.hidden = false;
    host.innerHTML = '<div class="card center" style="padding:40px"><span class="loading-dots"><i></i><i></i><i></i></span><div style="margin-top:10px;font-size:.9rem;color:var(--muted)">' +
      TM.esc(d.id) + " 기준 " + supplies.length + "건 비교 중…</div></div>";

    setTimeout(function () { renderResults(d, results); }, 380);
  }

  function renderResults(d, results) {
    var host = document.getElementById("matchResults");
    var top = results[0];
    var aCount = results.filter(function (m) { return m.grade === "A"; }).length;
    var bCount = results.filter(function (m) { return m.grade === "B"; }).length;

    host.innerHTML =
      '<div class="flex-between" style="margin-bottom:20px">' +
        "<div>" +
          '<span class="eyebrow eyebrow--teal">매칭 완료</span>' +
          '<h2 style="margin-bottom:4px;font-size:1.5rem">' + TM.esc(d.company) + " 과제 매칭 결과</h2>" +
          '<p style="margin:0;color:var(--muted);font-size:.88rem">총 ' + results.length + "건 비교 · A등급 " + aCount + "건 · B등급 " + bCount + "건</p>" +
        "</div>" +
        '<button class="btn btn--ghost btn--sm no-print" type="button" id="rerun">다시 실행</button>' +
      "</div>" +

      '<div class="grid g2" style="gap:20px;align-items:start;margin-bottom:26px">' +
        /* 최상위 후보 */
        '<div class="card card--pad-lg" style="border-color:#b9c8ff;box-shadow:0 18px 44px -28px rgba(43,89,255,.5)">' +
          '<div class="flex" style="gap:8px;margin-bottom:12px">' +
            '<span class="badge badge--ok">1순위 · ' + top.grade + "등급</span>" +
            '<span class="badge badge--outline">' + TM.esc(top.university) + "</span>" +
          "</div>" +
          "<h3 style=\"font-size:1.08rem;margin-bottom:8px\">" + TM.esc(top.supplyTitle) + "</h3>" +
          '<p style="font-size:.82rem;color:var(--muted);margin-bottom:16px">' + TM.esc(top.inventor) + " · TRL " + top.trl + " · AI 종합평가 " + top.supplyOverall + "점</p>" +
          '<div class="flex" style="gap:18px;align-items:center">' +
            TM.ring(top.score, { lg: true, label: "적합도" }) +
            '<div style="flex:1">' +
              '<div class="bar-list" style="gap:8px">' +
                AXES.map(function (a) {
                  return '<div class="bar-item">' +
                    '<div class="bar-item__top" style="font-size:.75rem"><span>' + a.label + " <small style=\"color:var(--muted)\">(" + a.w + "%)</small></span><b>" + top.axes[a.key] + "</b></div>" +
                    '<div class="bar-track" style="height:4px"><div class="bar-fill" data-bar="' + top.axes[a.key] + '" style="background:' + a.color + '"></div></div>' +
                  "</div>";
                }).join("") +
              "</div>" +
            "</div>" +
          "</div>" +
          '<div class="card__foot" style="display:flex;gap:8px;justify-content:space-between;align-items:center;flex-wrap:wrap">' +
            '<span class="badge ' + top.gradeClass + '">' + top.gradeLabel + "</span>" +
            '<a class="btn btn--sm" href="supplies.html">기술 상세</a>' +
          "</div>" +
        "</div>" +

        /* 축 점수 차트 */
        '<div class="card">' +
          '<h4 style="margin-bottom:4px">상위 3건 축별 비교</h4>' +
          '<p class="card__sub" style="margin-bottom:10px">6개 축 점수를 방사형으로 비교합니다</p>' +
          '<div class="chart-box chart-box--radar"><canvas id="radarChart" role="img" aria-label="상위 3건 축별 점수 레이더 차트"></canvas></div>' +
        "</div>" +
      "</div>" +

      /* 매칭 근거 */
      '<div class="grid g2" style="gap:16px;align-items:start;margin-bottom:26px">' +
        '<div class="card">' +
          '<div class="flex" style="gap:8px;margin-bottom:12px">' + TM.icon("check") +
            '<h4 style="margin:0">적합 판정 근거 (1순위)</h4></div>' +
          '<ul class="reason-list">' +
            top.reasons.map(function (r) { return "<li>" + TM.esc(r) + "</li>"; }).join("") +
          "</ul>" +
        "</div>" +
        '<div class="card">' +
          '<div class="flex" style="gap:8px;margin-bottom:12px">' + TM.icon("alert") +
            '<h4 style="margin:0">리스크 및 확인 사항</h4></div>' +
          '<ul class="reason-list">' +
            top.risks.map(function (r) { return '<li class="warn">' + TM.esc(r) + "</li>"; }).join("") +
            (top.conditionNotes || []).map(function (r) { return '<li class="warn">' + TM.esc(r) + "</li>"; }).join("") +
          "</ul>" +
        "</div>" +
      "</div>" +

      '<div class="divider-label">전체 매칭 후보</div>' +
      '<div class="grid" style="gap:12px;margin-bottom:26px" id="matchCards">' +
        results.map(function (m) {
          return '<article class="match-card' + (m.rank === 1 ? " is-top" : "") + '">' +
            '<div class="match-card__head">' +
              '<div class="rank-chip rank-chip--' + Math.min(3, m.rank) + '">' + m.rank + "</div>" +
              '<div style="flex:1;min-width:0">' +
                '<div style="font-weight:700;color:var(--ink);font-size:.96rem;line-height:1.45">' + TM.esc(m.supplyTitle) + "</div>" +
                '<div style="font-size:.8rem;color:var(--muted);margin-top:3px">' + TM.esc(m.university) + " · TRL " + m.trl + " · AI 종합 " + m.supplyOverall + "점</div>" +
              "</div>" +
              '<div style="text-align:right;flex:0 0 auto">' +
                '<div style="font-size:1.28rem;font-weight:800;color:var(--ink);letter-spacing:-.03em" class="mono">' + m.score.toFixed(1) + "</div>" +
                '<span class="badge ' + m.gradeClass + '" style="font-size:.68rem">' + m.grade + "등급</span>" +
              "</div>" +
            "</div>" +
            '<div class="match-card__body">' +
              '<div class="mini-gauges">' +
                AXES.map(function (a) {
                  var v = m.axes[a.key];
                  return '<div class="mini-gauge">' +
                    '<div class="mini-gauge__bar"><i style="height:' + v + "%;background:" + a.color + '"></i></div>' +
                    "<b>" + v + "</b>" +
                    "<span>" + a.label.split(" ")[0] + "</span>" +
                  "</div>";
                }).join("") +
              "</div>" +
              (m.shared.length
                ? '<div class="pill-row" style="margin-top:12px">' + m.shared.map(function (s) {
                    return '<span class="tag tag--supply">' + TM.esc(s) + "</span>";
                  }).join("") + "</div>"
                : "") +
            "</div>" +
            '<div class="match-card__foot">' +
              '<span style="font-size:.78rem;color:var(--muted)">' + TM.esc(m.gradeLabel) + "</span>" +
              '<div class="flex" style="gap:6px">' +
                '<button class="btn btn--ghost btn--sm" type="button" data-toggle="' + m.supplyId + '">근거 보기</button>' +
                '<a class="btn btn--sm" href="supplies.html">기술 보기</a>' +
              "</div>" +
            "</div>" +
            '<div class="match-card__body" hidden data-detail="' + m.supplyId + '" style="border-top:1px dashed var(--line);background:#fbfcff">' +
              '<div class="grid g2" style="gap:14px">' +
                '<div><div class="label" style="margin-bottom:6px">적합 근거</div><ul class="reason-list">' +
                  m.reasons.map(function (r) { return "<li>" + TM.esc(r) + "</li>"; }).join("") + "</ul></div>" +
                '<div><div class="label" style="margin-bottom:6px">리스크</div><ul class="reason-list">' +
                  m.risks.map(function (r) { return '<li class="warn">' + TM.esc(r) + "</li>"; }).join("") + "</ul></div>" +
              "</div>" +
            "</div>" +
          "</article>";
        }).join("") +
      "</div>" +

      '<div class="table-wrap" style="margin-bottom:20px">' +
        '<table class="data">' +
          '<caption style="position:absolute;left:-9999px">전체 매칭 점수표</caption>' +
          "<thead><tr><th scope=\"col\">순위</th><th scope=\"col\">공급기술</th><th scope=\"col\">대학</th><th scope=\"col\">TRL</th>" +
          "<th scope=\"col\" class=\"num\">기술</th><th scope=\"col\" class=\"num\">산업</th><th scope=\"col\" class=\"num\">성숙도</th>" +
          "<th scope=\"col\" class=\"num\">시장</th><th scope=\"col\" class=\"num\">사업</th><th scope=\"col\" class=\"num\">조건</th>" +
          "<th scope=\"col\" class=\"num\">적합도</th><th scope=\"col\">등급</th></tr></thead>" +
          "<tbody>" +
            results.map(function (m) {
              return "<tr>" +
                '<td class="num"><strong>' + m.rank + "</strong></td>" +
                '<td><div class="t-title" style="font-size:.84rem;max-width:240px;white-space:normal">' + TM.esc(m.supplyTitle) + "</div></td>" +
                '<td style="font-size:.8rem">' + TM.esc(shorten(m.university.replace(" 산학협력단", ""), 14)) + "</td>" +
                "<td>" + m.trl + "</td>" +
                '<td class="num">' + m.axes.tech + "</td>" +
                '<td class="num">' + m.axes.industry + "</td>" +
                '<td class="num">' + m.axes.maturity + "</td>" +
                '<td class="num">' + m.axes.market + "</td>" +
                '<td class="num">' + m.axes.business + "</td>" +
                '<td class="num">' + m.axes.condition + "</td>" +
                '<td class="num"><strong>' + m.score.toFixed(1) + "</strong></td>" +
                '<td><span class="badge ' + m.gradeClass + '">' + m.grade + "</span></td>" +
              "</tr>";
            }).join("") +
          "</tbody>" +
        "</table>" +
      "</div>" +

      '<div class="callout callout--info no-print">' + TM.icon("info") +
        "<div><strong>점수 해석 안내</strong> — 본 결과는 등록된 문서 내용만으로 산출된 1차 후보군입니다. " +
        "실제 기술이전에서는 NDA 체결 후 상세 자료·실시 조건 협의를 거쳐 최종 판단합니다. " +
        "A등급(80점 이상)은 즉시 검토, B등급(68점 이상)은 조건 협의 후 추진을 권장합니다.</div></div>" +

      renderPolicySection(d, top);

    /* 인터랙션 */
    var rerun = document.getElementById("rerun");
    if (rerun) rerun.addEventListener("click", function () {
      document.getElementById("matchResults").hidden = true;
      renderIntro();
      TM.toast("매칭 조건을 확인하고 다시 실행하세요.");
    });

    host.querySelectorAll("[data-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var panel = host.querySelector('[data-detail="' + b.getAttribute("data-toggle") + '"]');
        if (panel) {
          panel.hidden = !panel.hidden;
          b.textContent = panel.hidden ? "근거 보기" : "근거 닫기";
        }
      });
    });

    TM.animateBars(host);
    drawRadar(results.slice(0, 3));
    host.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- 연계 지원정책 ----------
     매칭이 성립한 기업·기술분야에서 지금 신청 가능한 국책과제·정책자금을 제시합니다.
     실제 서비스에서는 공고 API 결과가 이 자리에 들어갑니다. */
  function renderPolicySection(d, top) {
    var policies = TM.policies || [];
    if (!policies.length) return "";

    var results = engine.policyMatch(d, policies, { match: top });
    var summary = engine.policySummary(results);
    var shown = results.filter(function (r) { return r.eligible; }).slice(0, 4);
    if (!shown.length) shown = results.slice(0, 3);

    var strip =
      '<div class="pol-strip">' +
        '<div class="pol-strip__cell"><div class="pol-strip__k">검토 대상</div><div class="pol-strip__v">' + summary.total + '<small>건</small></div></div>' +
        '<div class="pol-strip__cell"><div class="pol-strip__k">지금 신청 가능</div><div class="pol-strip__v">' + summary.open + '<small>건</small></div></div>' +
        '<div class="pol-strip__cell"><div class="pol-strip__k">요건 적합(B 이상)</div><div class="pol-strip__v">' + summary.eligible + '<small>건</small></div></div>' +
        '<div class="pol-strip__cell"><div class="pol-strip__k">최대 지원 규모</div><div class="pol-strip__v">' +
          Math.round(shown.reduce(function (a, r) { return Math.max(a, r.policy.supportMax || 0); }, 0) / 100) + '<small>억원</small></div></div>' +
      "</div>";

    var cards = shown.map(function (r) {
      var p = r.policy;
      var tc = TM.policyTypes[p.type] || { cls: "badge--outline", desc: "" };
      var sc = TM.policyStatus[p.status] || { cls: "badge--outline" };
      return '<article class="pol-card ' + (r.openNow ? "is-open" : "is-soon") + '">' +
        '<div class="pol-card__head">' +
          '<div style="flex:1;min-width:0">' +
            '<div class="pol-card__badges">' +
              '<span class="badge ' + tc.cls + '" style="font-size:.66rem">' + TM.esc(p.type) + "</span>" +
              '<span class="badge ' + sc.cls + '" style="font-size:.66rem">' + TM.esc(p.status) + "</span>" +
            "</div>" +
            '<h4 class="pol-card__name">' + TM.esc(p.name) + "</h4>" +
            '<div class="pol-card__org">' + TM.esc(p.org) + " · " + TM.esc(p.agency) + "</div>" +
          "</div>" +
          '<div style="text-align:right;flex:0 0 auto">' +
            '<div class="pol-verdict">' +
              '<span class="pol-verdict__num mono">' + r.score.toFixed(0) + "</span>" +
              '<span class="badge ' + r.gradeClass + '" style="font-size:.64rem">' + r.grade + "등급</span>" +
            "</div>" +
          "</div>" +
        "</div>" +

        '<div class="pol-card__money">' + TM.icon("award") +
          "<div><b>" + TM.esc(p.support) + "</b><br><span>" + TM.esc(p.period) + " · " + TM.esc(p.applyPeriod) + "</span></div>" +
        "</div>" +

        '<ul class="pol-card__reasons stack" style="margin:0;padding:0">' +
          r.reasons.slice(0, 3).map(function (x) { return "<li>" + TM.esc(x) + "</li>"; }).join("") +
          r.misses.slice(0, 1).map(function (x) { return '<li class="pol-card__misses" style="color:var(--muted)">' + TM.esc(x) + "</li>"; }).join("") +
        "</ul>" +

        '<div class="pol-card__foot">' +
          '<span style="font-size:.76rem;color:var(--muted)">' + TM.esc(r.gradeLabel) + "</span>" +
          '<a class="btn btn--ghost btn--sm" href="policies.html?policy=' + encodeURIComponent(p.id) + '">요건 · 일정 보기</a>' +
        "</div>" +
      "</article>";
    }).join("");

    return '<section class="pol-section" style="margin-top:34px">' +
      '<div class="divider-label" style="margin-top:0">연계 지원정책 — 국책과제 · 정책자금</div>' +
      '<div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:14px">' +
        '<div style="flex:1;min-width:0">' +
          "<h3 style=\"font-size:1.12rem;margin-bottom:4px\">" + TM.esc(d.company) + " · " + TM.esc(TM.fieldLabel(d.field)) + " 과제에 맞는 지원사업</h3>" +
          '<p style="margin:0;font-size:.85rem;color:var(--muted);line-height:1.6">' +
            "매칭된 기술과 기업의 기술분야·업종·목표 TRL·예산 규모를 대조해 현재 신청 가능한 지원정책을 추렸습니다. " +
            "기술이전 착수금과 사업화 비용을 정책자금으로 충당하는 조합이 일반적입니다." +
          "</p>" +
        "</div>" +
        '<a class="btn btn--ghost btn--sm no-print" href="policies.html" style="flex:0 0 auto">전체 지원정책</a>' +
      "</div>" +
      strip +
      '<div class="grid g2" style="gap:14px;margin-bottom:18px">' + cards + "</div>" +
      '<div class="pol-disclaimer no-print">' + TM.icon("info") +
        " <strong>확인 필요</strong> — 본 목록은 시연용 예시 데이터입니다. 실제 공고 여부·접수 기간·요건은 " +
        '<a href="https://www.bizinfo.go.kr" target="_blank" rel="noopener">기업마당</a>, ' +
        '<a href="https://www.iris.go.kr" target="_blank" rel="noopener">IRIS</a> 에서 반드시 확인하세요. ' +
        "지원 한도는 사업별 총 사업비 기준이며, 자부담 비율과 평가 기준은 매년 달라집니다." +
      "</div>";
  }

  /* ---------- 레이더 ---------- */
  function drawRadar(top3) {
    if (typeof Chart === "undefined") return;
    var canvas = document.getElementById("radarChart");
    if (!canvas) return;
    if (charts.radar) charts.radar.destroy();

    var palette = ["#2b59ff", "#00a37f", "#6b4bff"];
    charts.radar = new Chart(canvas, {
      type: "radar",
      data: {
        labels: AXES.map(function (a) { return a.label.replace(" 적합도", "").replace(" 적용성", ""); }),
        datasets: top3.map(function (m, i) {
          return {
            label: "#" + m.rank + " " + shorten(m.supplyTitle, 16),
            data: AXES.map(function (a) { return m.axes[a.key]; }),
            borderColor: palette[i],
            backgroundColor: palette[i] + "22",
            pointBackgroundColor: palette[i],
            pointRadius: 3,
            borderWidth: 2
          };
        })
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            min: 0, max: 100,
            ticks: { stepSize: 25, backdropColor: "transparent", color: "#9aa6bd", font: { size: 9 } },
            grid: { color: "#e3e8f1" },
            angleLines: { color: "#e3e8f1" },
            pointLabels: { color: "#3d4a61", font: { size: 10, weight: "600" } }
          }
        },
        plugins: {
          legend: { position: "bottom", labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { size: 9.5 }, color: "#3d4a61" } }
        }
      }
    });
  }

  /* ---------- 초기화 ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    fillDemandSelect();
    renderBrief();
    renderIntro();

    var run = document.getElementById("runMatch");
    if (run) run.addEventListener("click", runMatch);

    var print = document.getElementById("printMatch");
    if (print) print.addEventListener("click", function () { window.print(); });

    /* 진입 시 자동 실행 (대기 후) */
    var q = new URLSearchParams(location.search).get("demand");
    if (q) setTimeout(runMatch, 200);
  });
})();
