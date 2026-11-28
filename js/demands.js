/* ============================================================
   TechMatch — 기술수요신청서 페이지
   ============================================================ */
(function () {
  "use strict";

  var engine = TM.engine;
  /* diagId: 전문가 진단 리포트에서 넘어온 경우 해당 진단 ID */
  var state = { filter: "all", diagId: "", query: "", page: 1, PAGE: 6 };

  /* ---------- 셀렉트 옵션 채우기 ---------- */
  function fillSelects() {
    var industries = Object.keys(TM.industryFieldMap);
    ["aiIndustry", "mIndustry"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      industries.forEach(function (name) {
        var o = document.createElement("option");
        o.value = name; o.textContent = name; el.appendChild(o);
      });
    });
    ["aiField", "mField"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      TM.fields.forEach(function (f) {
        var o = document.createElement("option");
        o.value = f.id; o.textContent = f.label; el.appendChild(o);
      });
    });
  }

  /* ---------- 목록 ---------- */
  function renderList() {
    var host = document.getElementById("demandList");
    var countEl = document.querySelector("[data-demand-count]");
    var summaryEl = document.getElementById("demandSummary");
    if (!host) return;

    var all = TM.store.demands();
    var supplies = TM.store.supplies();
    var diagnoses = TM.store.diagnoses();

    if (countEl) countEl.textContent = all.length;

    var list = all.filter(function (d) { return state.filter === "all" || d.source === state.filter; });

    var expertCount = all.filter(function (d) { return d.source === "expert"; }).length;
    if (summaryEl) {
      summaryEl.innerHTML = "총 <strong>" + all.length + "건</strong> · 전문가 진단 기반 <strong>" + expertCount + "건</strong>";
    }

    /* 검색 + 페이지네이션 (배지·인원 등 기존 마크업은 그대로 둠) */
    ensureTools();
    var q = engine.norm(state.query);
    if (q) {
      list = list.filter(function (d) {
        var blob = engine.norm([d.company, d.title, d.industry, d.region, (d.keywords || []).join(" "), d.problem].join(" "));
        return blob.indexOf(q) >= 0;
      });
    }
    var countHost = document.getElementById("demandCount");
    if (countHost) {
      countHost.innerHTML = "결과 <b>" + list.length + "</b>건" + (q ? " · 검색어 적용" : " / 전체 " + all.length + "건");
    }

    var totalPages = Math.max(1, Math.ceil(list.length / state.PAGE));
    if (state.page > totalPages) state.page = totalPages;
    var start = (state.page - 1) * state.PAGE;
    var paged = list.slice(start, start + state.PAGE);
    renderPager(totalPages, list.length);

    if (!list.length) {
      host.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z"/></svg><div>조건에 해당하는 신청서가 없습니다.</div></div>';
      return;
    }

    host.innerHTML = paged.map(function (d) {
      var top = engine.run(d, supplies)[0];
      var dg = diagnoses.filter(function (x) { return x.id === d.diagnosisId; })[0];
      var srcBadge = d.source === "expert"
        ? '<span class="badge badge--violet">전문가 진단 기반</span>'
        : d.source === "ai"
          ? '<span class="badge badge--brand">AI 초안</span>'
          : '<span class="badge badge--outline">기업 직접 작성</span>';

      var statusMap = {
        "AI분석대기": "badge--warn",
        "AI분석완료": "badge--brand",
        "매칭완료": "badge--ok"
      };

      var kw = (d.keywords || []).slice(0, 5).map(function (k) {
        return '<span class="tag">' + TM.esc(k) + "</span>";
      }).join("");

      return '<article class="doc-item fade-in">' +
        '<div class="doc-item__top">' +
          "<div style=\"min-width:0\">" +
            '<div class="doc-item__id">' + TM.esc(d.id) + "</div>" +
            '<h3 class="doc-item__title">' + TM.esc(d.title) + "</h3>" +
            '<div class="doc-item__org">' + TM.esc(d.company) + " · " + TM.esc(d.industry) + " · " + TM.esc(d.region || "-") + "</div>" +
          "</div>" +
          '<div class="flex" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">' +
            srcBadge + '<span class="badge ' + (statusMap[d.status] || "badge--outline") + '">' + TM.esc(d.status) + "</span>" +
          "</div>" +
        "</div>" +
        '<p class="doc-item__excerpt">' + TM.esc(d.problem) + "</p>" +
        '<div class="pill-row">' + kw + "</div>" +
        '<div class="doc-item__meta">' +
          "<span>TRL <b>" + d.trlCurrent + " → " + d.trlTarget + "</b></span>" +
          "<span>예산 <b>" + (d.budget || 0) + "백만원</b></span>" +
          "<span>기간 <b>" + (d.periodMonths || 0) + "개월</b></span>" +
          "<span>첨부 <b>" + ((d.files || []).length) + "건</b></span>" +
          "<span>등록 <b>" + TM.fmt.date(d.createdAt) + "</b></span>" +
          (dg ? "<span>진단 <b>" + TM.esc(dg.id) + "</b></span>" : "") +
        "</div>" +
        '<div class="doc-item__actions">' +
          '<button class="btn btn--sm" type="button" data-detail="' + TM.esc(d.id) + '">AI 분석 결과 보기</button>' +
          '<a class="btn btn--ghost btn--sm" href="matching.html?demand=' + encodeURIComponent(d.id) + '">매칭 후보' +
            (top ? ' <span class="badge ' + top.gradeClass + '" style="font-size:.66rem;margin-left:2px">' + top.score.toFixed(1) + "</span>" : "") +
          "</a>" +
          (dg ? '<a class="btn btn--ghost btn--sm" href="diagnosis.html?dg=' + encodeURIComponent(dg.id) + '">진단 기록</a>' : "") +
        "</div>" +
      "</article>";
    }).join("");

    host.querySelectorAll("[data-detail]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        showDetail(btn.getAttribute("data-detail"));
      });
    });
  }

  /* 목록 도구（검색·페이지）를 한 번만 삽입 */
  function ensureTools() {
    if (document.getElementById("demandTools")) return;
    var list = document.getElementById("demandList");
    if (!list) return;
    var tools = document.createElement("div");
    tools.className = "list-tools";
    tools.id = "demandTools";
    tools.innerHTML =
      '<div class="search-box">' + TM.icon("search") +
        '<label class="sr-only" for="demandSearch">신청서 검색</label>' +
        '<input type="search" id="demandSearch" placeholder="기업명·과제명·키워드 검색" value="' + TM.esc(state.query) + '">' +
      "</div>" +
      '<div class="list-tools__count" id="demandCount"></div>';
    list.parentNode.insertBefore(tools, list);

    var pager = document.createElement("div");
    pager.className = "pager";
    pager.id = "demandPager";
    list.parentNode.insertBefore(pager, list.nextSibling);

    document.getElementById("demandSearch").addEventListener("input", function (e) {
      state.query = e.target.value.trim();
      state.page = 1;
      renderList();
    });
  }

  function renderPager(totalPages, total) {
    var host = document.getElementById("demandPager");
    if (!host) return;
    if (totalPages <= 1) { host.innerHTML = ""; return; }
    var out = '<button type="button" data-dpage="prev"' + (state.page === 1 ? " disabled" : "") + ' aria-label="이전 페이지">‹</button>';
    for (var i = 1; i <= totalPages; i++) {
      out += '<button type="button" data-dpage="' + i + '"' + (i === state.page ? ' aria-current="page"' : "") + ">" + i + "</button>";
    }
    out += '<button type="button" data-dpage="next"' + (state.page === totalPages ? " disabled" : "") + ' aria-label="다음 페이지">›</button>';
    out += '<span class="pager__info">' + total + '건</span>';
    host.innerHTML = out;
    host.querySelectorAll("[data-dpage]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-dpage");
        if (v === "prev") state.page = Math.max(1, state.page - 1);
        else if (v === "next") state.page = Math.min(totalPages, state.page + 1);
        else state.page = Number(v);
        renderList();
        var l = document.getElementById("demandList");
        if (l) l.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
  }

  /* ---------- 상세 ---------- */
  function showDetail(id) {
    var demands = TM.store.demands();
    var d = demands.filter(function (x) { return x.id === id; })[0];
    if (!d) return;

    var supplyList = TM.store.supplies();
    var matches = engine.run(d, supplyList).slice(0, 3);
    var detail = document.getElementById("detailView");
    var listPanel = document.getElementById("panel-list");
    var writePanel = document.getElementById("panel-write");
    var manualPanel = document.getElementById("panel-manual");

    if (writePanel) writePanel.hidden = true;
    if (manualPanel) manualPanel.hidden = true;
    if (listPanel) listPanel.hidden = true;
    detail.hidden = false;

    var ai = d.ai || {};
    var axes = [
      { key: "tech", label: "기술 적합도", value: matches[0] ? matches[0].axes.tech : 0 },
      { key: "maturity", label: "성숙도 적합성", value: matches[0] ? matches[0].axes.maturity : 0 },
      { key: "market", label: "시장성", value: matches[0] ? matches[0].axes.market : 0 },
      { key: "business", label: "사업성", value: matches[0] ? matches[0].axes.business : 0 }
    ];

    detail.innerHTML =
      '<div class="flex-between" style="margin-bottom:20px">' +
        '<button class="btn btn--ghost btn--sm" type="button" data-back>← 목록으로</button>' +
        '<span class="badge badge--brand">' + TM.esc(d.id) + "</span>" +
      "</div>" +

      '<div class="grid g2" style="gap:24px;align-items:start">' +
        '<div class="stack">' +
          '<div class="card">' +
            '<div class="doc-item__org" style="margin-bottom:6px">' + TM.esc(d.company) + " · " + TM.esc(d.industry) + "</div>" +
            "<h2 style=\"font-size:1.35rem;margin-bottom:14px\">" + TM.esc(d.title) + "</h2>" +
            '<dl class="kv">' +
              "<div><dt>담당 조직</dt><dd>" + TM.esc(d.dept || "-") + "</dd></div>" +
              "<div><dt>담당자</dt><dd>" + TM.esc(d.contact || "-") + "</dd></div>" +
              "<div><dt>현재 TRL</dt><dd>" + d.trlCurrent + "</dd></div>" +
              "<div><dt>목표 TRL</dt><dd>" + d.trlTarget + "</dd></div>" +
              "<div><dt>도입 예산</dt><dd>" + (d.budget || 0) + "백만원</dd></div>" +
              "<div><dt>희망 기간</dt><dd>" + (d.periodMonths || 0) + "개월</dd></div>" +
            "</dl>" +
            '<div class="divider-label">기술적 문제점</div>' +
            '<p style="font-size:.9rem;line-height:1.75;margin:0">' + TM.esc(d.problem) + "</p>" +
            '<div class="divider-label">목표 스펙</div>' +
            '<p style="font-size:.9rem;line-height:1.75;margin:0">' + TM.esc(d.goalSpec || "-") + "</p>" +
            '<div class="divider-label">제약 조건</div>' +
            '<p style="font-size:.9rem;line-height:1.75;margin:0">' + TM.esc(d.constraints || "-") + "</p>" +
            '<div class="pill-row" style="margin-top:16px">' +
              (d.keywords || []).map(function (k) { return '<span class="tag tag--demand">' + TM.esc(k) + "</span>"; }).join("") +
            "</div>" +
          "</div>" +

          '<div class="card">' +
            '<h3 class="card__title" style="margin-bottom:12px">첨부 문서</h3>' +
            ((d.files || []).length
              ? '<ul class="file-list" style="margin:0">' + d.files.map(function (f) {
                  return "<li>" + TM.icon("file", "") +
                    '<span style="flex:1;min-width:0;word-break:break-all">' + TM.esc(f.name) + "</span>" +
                    '<span class="fk">' + TM.esc(f.size || "") + " · " + TM.esc(f.type || "") + "</span></li>";
                }).join("") + "</ul>"
              : '<p style="font-size:.86rem;color:var(--muted);margin:0">첨부된 문서가 없습니다.</p>') +
          "</div>" +
        "</div>" +

        '<div class="stack">' +
          '<div class="analysis-box">' +
            '<div class="analysis-box__head">' + TM.icon("spark") + "AI 분석부 · 신청서 분석</div>" +
            '<p class="analysis-text">' + TM.esc(ai.summary || "분석 결과가 없습니다.") + "</p>" +
            '<dl class="kv" style="margin-top:14px">' +
              "<div><dt>과제 유형</dt><dd style=\"font-size:.84rem\">" + TM.esc(ai.problemType || "-") + "</dd></div>" +
              "<div><dt>분석 상태</dt><dd>" + TM.esc(d.status) + "</dd></div>" +
            "</dl>" +
            '<div class="divider-label">핵심 요구</div>' +
            '<ul class="reason-list">' +
              (ai.keyNeeds || []).map(function (n) { return "<li>" + TM.esc(n) + "</li>"; }).join("") +
            "</ul>" +
            '<div class="divider-label">생성된 검색 질의</div>' +
            '<div class="pill-row">' +
              (ai.searchQueries || []).map(function (q) { return '<span class="tag">' + TM.esc(q) + "</span>"; }).join("") +
            "</div>" +
          "</div>" +

          '<div class="card">' +
            '<h3 class="card__title">1순위 매칭 기준 축별 점수</h3>' +
            '<p class="card__sub">' + (matches[0] ? TM.esc(matches[0].university + " · " + matches[0].supplyTitle) : "-") + "</p>" +
            '<div class="bar-list" style="margin-top:14px">' +
              axes.map(function (a) {
                return '<div class="bar-item">' +
                  '<div class="bar-item__top"><span>' + a.label + "</span><b>" + a.value + "</b></div>" +
                  '<div class="bar-track"><div class="bar-fill" data-bar="' + a.value + '"></div></div>' +
                "</div>";
              }).join("") +
            "</div>" +
            '<div class="card__foot" style="display:flex;justify-content:space-between;align-items:center">' +
              "<span style=\"font-size:.84rem;color:var(--muted)\">종합 적합도</span>" +
              (matches[0] ? '<span class="badge ' + matches[0].gradeClass + '" style="font-size:.88rem">' + matches[0].score.toFixed(1) + " / " + matches[0].grade + "등급</span>" : "-") +
            "</div>" +
          "</div>" +

          (ai.risk
            ? '<div class="callout callout--warn">' + TM.icon("alert") + "<div><strong>AI 리스크 태깅</strong><br>" + TM.esc(ai.risk) + "</div></div>"
            : "") +

          '<div class="card card--flat">' +
            '<h4 style="margin-bottom:10px">다음 단계</h4>' +
            '<div class="stack" style="font-size:.86rem">' +
              "<div>① 상위 후보의 점수 근거 확인</div>" +
              "<div>② NDA 체결 후 상세 자료 교환</div>" +
              "<div>③ 실시계약 조건 협의</div>" +
            "</div>" +
            '<a class="btn btn--block" href="matching.html?demand=' + encodeURIComponent(d.id) + '" style="margin-top:14px">매칭 후보 전체 보기</a>' +
          "</div>" +
        "</div>" +
      "</div>";

    detail.querySelector("[data-back]").addEventListener("click", function () {
      detail.hidden = true;
      if (listPanel) listPanel.hidden = false;
      var tab = document.getElementById("tab-list");
      if (tab) tab.click();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    TM.animateBars(detail);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- AI 초안 생성 ---------- */
  function generateDraft() {
    var company = document.getElementById("aiCompany").value.trim();
    var industry = document.getElementById("aiIndustry").value;
    var keywordRaw = document.getElementById("aiKeywords").value.trim();
    var problemRaw = document.getElementById("aiProblem").value.trim();

    if (!company) { TM.toast("기업명을 입력해 주세요.", "warn"); document.getElementById("aiCompany").focus(); return; }
    if (!industry) { TM.toast("업종을 선택해 주세요.", "warn"); document.getElementById("aiIndustry").focus(); return; }
    if (!keywordRaw) { TM.toast("핵심 키워드를 입력해 주세요.", "warn"); document.getElementById("aiKeywords").focus(); return; }

    var keywords = keywordRaw.split(/[,·\/]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var fieldSel = document.getElementById("aiField").value;
    var field = fieldSel || guessField(keywords, problemRaw, industry);

    var trl = Number(document.getElementById("aiTrl").value);
    var trlTarget = Number(document.getElementById("aiTrlTarget").value);
    var budget = Number(document.getElementById("aiBudget").value) || 150;
    var period = Number(document.getElementById("aiPeriod").value);
    var nda = document.getElementById("aiNda").checked;
    var region = document.getElementById("aiRegion").value.trim() || "-";

    var clusters = engine.detectClusters({ title: keywordRaw, problem: problemRaw, keywords: keywords, industry: industry, field: field });
    var clusterLabels = Object.keys(clusters).map(function (id) {
      var c = TM.clusters.filter(function (x) { return x.id === id; })[0];
      return c ? c.label : id;
    });

    /* 초안 본문 생성 (템플릿 기반 결정론적 생성) */
    var problemLines = [];
    if (problemRaw) {
      problemLines.push(problemRaw);
    } else {
      problemLines.push(
        "당사는 " + industry + " 분야 중소제조기업으로, " + keywords.slice(0, 3).join("·") +
        " 관련 공정에서 재현성 있는 품질 확보에 어려움을 겪고 있습니다. " +
        (clusterLabels.length ? "특히 " + clusterLabels.slice(0, 2).join(", ") + " 영역의 공정 조건이 확립되지 않아 " : "") +
        "불량 발생 시 원인 특정과 대응에 평균 3~5일이 소요되며, 대응이 경험치에 의존해 로트 간 편차가 반복되고 있습니다."
      );
    }
    var goal = "핵심 지표를 계량 목표로 설정: " +
      keywords.slice(0, 2).map(function (k, i) { return k + (i === 0 ? " 관련 불량률 50% 이상 저감" : " 공정 재현성 확보(CpK 1.33 이상)"); }).join(", ") +
      ". 적용 후 3개월 내 공정 표준서(작업표준·조건표) 확립.";

    var draft = {
      company: company,
      industry: industry,
      region: region,
      dept: "기술연구소 (AI 초안 기준)",
      contact: "연구개발 담당자",
      title: makeTitle(keywords, industry, clusterLabels),
      problem: problemLines.join(" "),
      goalSpec: goal,
      constraints: "기존 생산 라인 개조 최소화, " + period + "개월 내 현장 적용, 품질 인증 요건 유지" +
        (nda ? ", NDA 체결 후 상세 도면·데이터 공유 가능" : ""),
      keywords: keywords,
      field: field,
      trlCurrent: trl,
      trlTarget: trlTarget,
      budget: budget,
      periodMonths: period,
      ndaNeeded: nda,
      source: state.diagId ? "expert" : "ai",
      diagnosisId: state.diagId || ""
    };

    renderDraftPreview(draft, clusterLabels);
  }

  function guessField(keywords, problem, industry) {
    var detected = engine.detectClusters({ title: keywords.join(" "), problem: problem, keywords: keywords, industry: industry });
    var map = TM.industryFieldMap[industry] || {};
    var best = null, bestScore = -1;
    TM.fields.forEach(function (f) {
      var s = (map[f.id] || 0) * 60;
      /* 클러스터 이름이 분야명과 겹치면 가산 */
      var label = TM.norm(f.label);
      if (label && TM.norm(keywords.join(" ") + " " + problem).indexOf(label.split(" ")[0]) >= 0) s += 30;
      if (s > bestScore) { bestScore = s; best = f.id; }
    });
    if (detected && Object.keys(detected).length) {
      var cid = Object.keys(detected)[0];
      var fieldMap = {
        plating: "surface", weld: "joining", heat: "material", material: "material",
        battery: "battery", thermal: "thermal", vision: "vision", ai: "vision",
        molding: "molding", robot: "robot", smart: "smart", sensor: "sensor",
        env: "env", machining: "machining", am: "am", power: "power", bio: "bio"
      };
      if (fieldMap[cid]) {
        var mapped = fieldMap[cid];
        var mappedScore = (map[mapped] || 0) * 60 + 30;
        if (mappedScore >= bestScore) return mapped;
      }
    }
    return best || "surface";
  }

  function makeTitle(keywords, industry, clusters) {
    var k = keywords.slice(0, 3);
    if (clusters.length) {
      return k[0] + " 공정의 " + (k[1] || "품질") + " 확보 및 " + (k[2] || "공정 최적화") + " 방안";
    }
    return k.join("·") + " 관련 " + industry + " 공정 기술 확보";
  }

  function renderDraftPreview(draft, clusters) {
    var host = document.getElementById("aiPreview");
    var supplyList = TM.store.supplies();
    var top = engine.run(draft, supplyList).slice(0, 2);

    host.innerHTML =
      '<div class="flex-between" style="margin-bottom:14px">' +
        '<div class="flex" style="gap:8px;flex-wrap:wrap">' +
          (draft.source === "expert"
            ? '<span class="badge badge--violet">전문가 진단 기반</span><span class="badge badge--ok">검증된 수요</span>'
            : '<span class="badge badge--brand">AI 초안</span><span class="badge badge--outline">미검토</span>') +
        "</div>" +
        '<span style="font-size:.76rem;color:var(--muted)">' + TM.esc(TM.fieldLabel(draft.field)) + "</span>" +
      "</div>" +
      (draft.diagnosisId
        ? '<div class="callout callout--teal" style="margin-bottom:14px;padding:11px 13px">' +
            TM.icon("shield") +
            '<div style="font-size:.82rem"><strong>전문가 진단 ' + TM.esc(draft.diagnosisId) + '에서 생성한 초안입니다.</strong><br>' +
            '<span style="color:var(--muted)">관찰 증상·도출 원인·검증된 수요를 그대로 반영했습니다. 기업 담당자가 수치만 보정하면 됩니다.</span></div>' +
          "</div>"
        : "") +
      "<h3 style=\"font-size:1.05rem;margin-bottom:10px\">" + TM.esc(draft.title) + "</h3>" +
      '<div class="doc-item__org" style="margin-bottom:14px">' + TM.esc(draft.company) + " · " + TM.esc(draft.industry) + "</div>" +

      '<div class="divider-label" style="margin-top:0">기술적 문제점</div>' +
      '<p style="font-size:.87rem;line-height:1.75">' + TM.esc(draft.problem) + "</p>" +

      '<div class="divider-label">목표 스펙</div>' +
      '<p style="font-size:.87rem;line-height:1.75">' + TM.esc(draft.goalSpec) + "</p>" +

      '<div class="divider-label">제약 조건</div>' +
      '<p style="font-size:.87rem;line-height:1.75;margin-bottom:0">' + TM.esc(draft.constraints) + "</p>" +

      '<div class="pill-row" style="margin-top:16px">' +
        draft.keywords.map(function (k) { return '<span class="tag tag--demand">' + TM.esc(k) + "</span>"; }).join("") +
      "</div>" +

      '<dl class="kv" style="margin-top:16px">' +
        "<div><dt>TRL</dt><dd>" + draft.trlCurrent + " → " + draft.trlTarget + "</dd></div>" +
        "<div><dt>예산</dt><dd>" + draft.budget + "백만원</dd></div>" +
        "<div><dt>기간</dt><dd>" + draft.periodMonths + "개월</dd></div>" +
        "<div><dt>검출 영역</dt><dd>" + (clusters.length ? clusters.length + "개" : "-") + "</dd></div>" +
      "</dl>" +

      (top.length
        ? '<div class="analysis-box analysis-box--teal" style="margin-top:16px">' +
            '<div class="analysis-box__head">' + TM.icon("link") + "예상 상위 매칭</div>" +
            '<div class="stack" style="font-size:.85rem">' +
              top.map(function (m) {
                return '<div class="flex-between" style="gap:10px;align-items:flex-start">' +
                  '<div style="min-width:0"><div style="font-weight:700;color:var(--ink);font-size:.85rem">' + TM.esc(m.supplyTitle) + "</div>" +
                  '<div style="color:var(--muted);font-size:.78rem">' + TM.esc(m.university) + "</div></div>" +
                  '<span class="badge ' + m.gradeClass + '">' + m.score.toFixed(1) + "</span>" +
                "</div>";
              }).join("") +
            "</div>" +
          "</div>"
        : "") +

      '<div class="flex" style="gap:8px;margin-top:18px">' +
        '<button class="btn btn--block" type="button" data-save-draft>이 초안으로 신청서 등록</button>' +
      "</div>" +
      '<p style="font-size:.76rem;color:var(--muted);margin:10px 0 0">등록 시 상태는 <strong>AI분석대기</strong>로 저장되며, 매칭 페이지에서 분석 결과를 확인할 수 있습니다.</p>';

    host.querySelector("[data-save-draft]").addEventListener("click", function () {
      saveDraft(draft);
    });
  }

  function saveDraft(draft) {
    var id = TM.store.nextId("TM-D");
    var expertBased = draft.source === "expert" && draft.diagnosisId;
    var record = Object.assign({}, draft, {
      id: id,
      size: "중소기업 · 연구조직 보유",
      source: expertBased ? "expert" : "ai",
      diagnosisId: draft.diagnosisId || "",
      files: [],
      createdAt: new Date().toISOString().slice(0, 10),
      status: "AI분석대기",
      ai: {
        summary:
          (expertBased
            ? "기술이전거래 전문가 수요진단(" + draft.diagnosisId + ") 결과를 근거로 작성된 신청서입니다. 증상·원인·검증된 수요가 이미 정리되어 있어 과제 정의 정확도가 높습니다. "
            : "AI 초안으로 생성된 신청서입니다. ") +
          "핵심 키워드 " + draft.keywords.length + "개와 업종(" + draft.industry + ")을 기준으로 과제를 구조화했습니다. " +
          (expertBased
            ? "매칭 단계에서 진단 리포트와 함께 검토됩니다."
            : "정확한 원인 진단을 위해서는 전문가 수요진단 또는 현장 데이터 보강을 권장합니다."),
        problemType: expertBased ? "전문가 진단 기반 · 검증된 수요" : "AI 초안 · 검토 필요",
        keyNeeds: draft.keywords.slice(0, 3).map(function (k) { return k + " 관련 공정 요건 정량화"; }),
        searchQueries: draft.keywords.slice(0, 3).map(function (k) { return k + " 기술이전"; }),
        risk: expertBased
          ? "진단 단계에서 원인이 검증되었습니다. 실시 조건(기술료·범위) 협의가 다음 리스크입니다."
          : "AI 초안 단계로 목표 수치와 제약 조건이 일반화되어 있습니다. 등록 후 보정을 권장합니다."
      }
    });

    TM.store.addDemand(record);

    /* 진단 기록 → 신청서 역참조 저장 (진단 ↔ 신청서 양방향 연결) */
    if (record.diagnosisId) {
      var dg = TM.store.diagnoses().filter(function (x) { return x.id === record.diagnosisId; })[0];
      if (dg) {
        TM.store.addDiagnosis(Object.assign({}, dg, { demandId: id }));
        TM.store.addNotice({
          id: TM.store.nextId("TM-NT"), type: "request", unread: true,
          date: new Date().toISOString().slice(0, 10),
          title: dg.company + " 기술수요신청서 등록",
          body: "전문가 진단 " + dg.id + " 기반으로 신청서 " + id + "가 작성되었습니다.",
          href: "demands.html"
        });
      }
      state.diagId = "";
    }

    TM.toast(expertBased
      ? "진단 기반 신청서가 등록되었습니다. (" + id + ")"
      : "신청서가 등록되었습니다. (" + id + ")");
    renderList();
    document.getElementById("tab-list").click();
    setTimeout(function () { showDetail(id); }, 200);
  }

  /* ---------- 직접 작성 등록 ---------- */
  var pendingFiles = [];

  function bindUpload() {
    var input = document.getElementById("mFiles");
    var zone = document.getElementById("uploadZone");
    var listEl = document.getElementById("fileList");
    if (!input) return;

    function sync() {
      listEl.innerHTML = pendingFiles.map(function (f, i) {
        return "<li>" + TM.icon("file", "") +
          '<span style="flex:1;min-width:0;word-break:break-all">' + TM.esc(f.name) + "</span>" +
          '<span class="fk">' + f.size + "</span>" +
          '<button type="button" class="btn btn--ghost btn--sm" data-rm="' + i + '" aria-label="삭제">✕</button>' +
        "</li>";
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
        if (f.size > 20 * 1024 * 1024) { TM.toast(f.name + " — 20MB를 초과합니다.", "warn"); return; }
        pendingFiles.push({ name: f.name, size: (f.size / 1024).toFixed(0) + " KB", type: "신청서" });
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
        pendingFiles.push({ name: f.name, size: (f.size / 1024).toFixed(0) + " KB", type: "신청서" });
      });
      sync();
    });
  }

  function submitManual(e) {
    e.preventDefault();
    var g = function (id) { return document.getElementById(id).value.trim(); };
    var required = [
      ["mCompany", "기업명"], ["mIndustry", "업종"], ["mTitle", "과제명"],
      ["mProblem", "기술적 문제점"], ["mKeywords", "핵심 키워드"], ["mField", "기술 분야"]
    ];
    for (var i = 0; i < required.length; i++) {
      if (!g(required[i][0])) {
        TM.toast(required[i][1] + "을(를) 입력해 주세요.", "warn");
        document.getElementById(required[i][0]).focus();
        return;
      }
    }

    var keywords = g("mKeywords").split(/[,·\/]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var problem = g("mProblem");
    var field = g("mField");

    var clusters = engine.detectClusters({
      title: g("mTitle"), problem: problem, keywords: keywords,
      industry: g("mIndustry"), field: field
    });
    var clusterLabels = Object.keys(clusters).map(function (id) {
      var c = TM.clusters.filter(function (x) { return x.id === id; })[0];
      return c ? c.label : id;
    });

    var id = TM.store.nextId("TM-D");
    var record = {
      id: id,
      company: g("mCompany"),
      industry: g("mIndustry"),
      size: "중소기업 · 연구조직 보유",
      region: (document.getElementById("mRegion") || {}).value || "-",
      dept: g("mDept") || "-",
      contact: g("mContact") || "-",
      title: g("mTitle"),
      problem: problem,
      goalSpec: g("mGoal") || "(목표 미기재 — 전문가 진단 시 설정 권장)",
      constraints: g("mConstraints") || "(제약 조건 미기재)",
      keywords: keywords,
      field: field,
      trlCurrent: Number(g("mTrl")) || 4,
      trlTarget: Number(g("mTrlTarget")) || 7,
      budget: Number(g("mBudget")) || 150,
      periodMonths: Number(g("mPeriod")) || 12,
      ndaNeeded: document.getElementById("mNda").checked,
      source: "self",
      files: pendingFiles.slice(),
      createdAt: new Date().toISOString().slice(0, 10),
      status: "AI분석완료",
      ai: {
        summary:
          "기업이 직접 작성한 신청서를 AI가 구조화했습니다. 문제 기술에서 " + clusterLabels.length +
          "개 기술 영역이 검출되었고, 업종(" + g("mIndustry") + ") 기준 산업 적용성을 함께 평가했습니다. " +
          (clusterLabels.length ? "중심 영역은 " + clusterLabels.slice(0, 3).join(", ") + "입니다." : "기술 영역 검출이 제한적이어서 키워드 보강을 권장합니다."),
        problemType: clusterLabels.length > 1 ? "복합 과제 · 다영역 검출" : "단일 영역 과제",
        keyNeeds: keywords.slice(0, 3).map(function (k) { return k + " 요건 정량화"; }),
        searchQueries: keywords.slice(0, 3).map(function (k) { return k + " 관련 기술이전"; }),
        risk: (Number(g("mTrlTarget")) - Number(g("mTrl")) >= 3)
          ? "목표 TRL까지 격차가 커 단계별 검증 계획이 필요합니다."
          : "리스크 수준 보통. 실시 조건 협의 단계에서 상세 검토가 필요합니다."
      }
    };

    TM.store.addDemand(record);
    TM.toast("기술수요신청서가 등록되었습니다. (" + id + ")");
    pendingFiles = [];
    document.getElementById("manualForm").reset();
    document.getElementById("fileList").innerHTML = "";
    renderList();
    document.getElementById("tab-list").click();
    setTimeout(function () { showDetail(id); }, 200);
  }

  /* ---------- 필터 ---------- */
  function bindFilters() {
    var box = document.getElementById("demandFilters");
    if (!box) return;
    box.querySelectorAll("[data-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        box.querySelectorAll("[data-filter]").forEach(function (x) {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
        state.filter = b.getAttribute("data-filter");
        state.page = 1;
        renderList();
      });
    });
  }

  /* ---------- 진단 리포트 → 신청서 초안 연결 (?fromDiag=) ----------
     전문가가 작성한 '검증된 수요'를 AI 초안의 씨앗으로 사용합니다.
     사용자가 강조한 "전문가 진단 후 신청서" 흐름을 실제로 이어주는 연결부입니다. */
  function handleFromDiag() {
    var m = String(location.search || "").match(/[?&]fromDiag=([^&]+)/);
    if (!m) return false;
    var dgId = decodeURIComponent(m[1]);
    var dg = TM.store.diagnoses().filter(function (x) { return x.id === dgId; })[0];
    if (!dg) { TM.toast("연결할 진단 기록을 찾을 수 없습니다. (" + dgId + ")", "warn"); return false; }

    /* 이미 신청서가 연결된 진단이면 그 신청서를 바로 보여줍니다 */
    if (dg.demandId) {
      var existing = TM.store.demands().filter(function (x) { return x.id === dg.demandId; })[0];
      if (existing) {
        TM.toast("이 진단에는 이미 신청서가 연결되어 있습니다. (" + existing.id + ")");
        showDetail(existing.id);
        return true;
      }
    }

    state.diagId = dg.id;

    /* 증상·원인·검증된 수요 → 키워드 추출 */
    var words = [];
    String(dg.verifiedNeed || "").split(/[\s,·\/]+/).forEach(function (w) {
      w = w.replace(/[^0-9a-zA-Z가-힣]/g, "");
      if (w.length >= 2 && words.indexOf(w) < 0 && words.length < 6) words.push(w);
    });
    (dg.symptoms || []).slice(0, 2).forEach(function (s) {
      String(s).split(/[\s,·\/]+/).forEach(function (w) {
        w = w.replace(/[^0-9a-zA-Z가-힣]/g, "");
        if (w.length >= 2 && words.indexOf(w) < 0 && words.length < 8) words.push(w);
      });
    });

    var setVal = function (id, v) { var el = document.getElementById(id); if (el) el.value = v; };
    setVal("aiCompany", dg.company || "");
    setVal("aiIndustry", dg.industry || "");
    setVal("aiRegion", dg.region && dg.region !== "-" ? dg.region : "");
    setVal("aiField", dg.field || "");
    setVal("aiKeywords", words.join(", "));
    setVal("aiProblem",
      (dg.symptoms || []).join(" / ") +
      "\n\n[검증된 수요] " + (dg.verifiedNeed || "") +
      (dg.capability ? "\n[보유 역량] " + dg.capability : "")
    );

    document.getElementById("tab-write").click();
    setTimeout(function () {
      if (document.getElementById("aiCompany").value && document.getElementById("aiKeywords").value) {
        generateDraft();
        window.scrollTo({ top: 0, behavior: "smooth" });
        TM.toast("진단 " + dg.id + "의 검증된 수요로 초안을 생성했습니다. 수치만 보정하세요.");
      }
    }, 120);
    return true;
  }

  /* ---------- 탭 딥링크 ---------- */
  function bindTabLinks() {
    document.querySelectorAll("[data-goto-tab]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = document.getElementById("tab-" + b.getAttribute("data-goto-tab"));
        if (t) t.click();
      });
    });

    var hash = (location.hash || "").replace("#", "");
    if (hash === "write" || hash === "manual") {
      var tab = document.getElementById("tab-" + hash);
      if (tab) setTimeout(function () { tab.click(); }, 60);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    fillSelects();
    renderList();
    bindFilters();
    bindUpload();
    bindTabLinks();
    handleFromDiag();

    var aiForm = document.getElementById("aiForm");
    if (aiForm) aiForm.addEventListener("submit", function (e) { e.preventDefault(); generateDraft(); });

    var manualForm = document.getElementById("manualForm");
    if (manualForm) manualForm.addEventListener("submit", submitManual);
  });
})();
