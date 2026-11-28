/* ============================================================
   TechMatch — AI 분석 · 매칭 엔진 (클라이언트 시뮬레이션)
   ------------------------------------------------------------
   실제 서비스에서는 동일한 로직이 서버의 LLM 임베딩 + 룰 엔진으로
   수행됩니다. 여기서는 브라우저에서 재현 가능한 결정론적 점수 모델로
   동일한 산출 구조(5개 축 + 가중합 + 근거 문장)를 시연합니다.
   ============================================================ */
window.TM = window.TM || {};

TM.engine = (function () {

  /* ---------- 가중치 (합계 100) ---------- */
  var WEIGHTS = {
    tech: 36,        // 기술 적합도 (키워드/문제영역 정합)
    industry: 14,    // 산업 적용성
    maturity: 14,    // 기술성숙도 적합성 (TRL 갭)
    market: 12,      // 시장성
    business: 12,    // 사업성
    condition: 12    // 협력 조건 적합성
  };

  /* ---------- 텍스트 정규화 ---------- */
  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[\u200b-\u200d\ufeff]/g, "")
      .replace(/[()\[\]{}·,.\/\\|_+\-–—'"“”‘’·:;!?~`^%$#@*=]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  /* 문서 → 토큰 집합 (2글자 이상) */
  function tokenize(text) {
    var t = norm(text);
    var out = {};
    t.split(" ").forEach(function (w) {
      if (w.length >= 2) out[w] = (out[w] || 0) + 1;
    });
    return out;
  }

  /* 키워드 → 클러스터 id 집합 */
  function toClusters(words) {
    var set = {};
    (words || []).forEach(function (raw) {
      var w = norm(raw);
      if (!w) return;
      TM.clusters.forEach(function (c) {
        var hit = c.terms.some(function (term) {
          var t = norm(term);
          return w === t || w.indexOf(t) >= 0 || t.indexOf(w) >= 0;
        });
        if (hit) set[c.id] = true;
      });
    });
    return set;
  }

  /* 텍스트 전체에서 클러스터 검출 */
  function detectClusters(doc) {
    var blob = norm([
      doc.title, doc.problem || doc.summary, doc.goalSpec || "",
      (doc.keywords || []).join(" "), doc.application || "",
      doc.industry || "", doc.field ? TM.fieldLabel(doc.field) : ""
    ].join(" "));
    var set = {};
    TM.clusters.forEach(function (c) {
      var found = c.terms.some(function (term) {
        var t = norm(term);
        return t.length >= 2 && blob.indexOf(t) >= 0;
      });
      if (found) set[c.id] = true;
    });
    return set;
  }

  /* ---------- 공급기술 종합 평가 점수 ---------- */
  /* 기술성 / 성숙도 / 시장성 / 사업성 4축 + 종합 */
  function supplyScore(sp) {
    var e = sp.evaluations || {};
    var tech = (e.tech && e.tech.score) || 0;
    var mat = (e.maturity && e.maturity.score) || 0;
    var mkt = (e.market && e.market.score) || 0;
    var biz = (e.business && e.business.score) || 0;
    var trlScore = Math.min(100, (Number(sp.trl) || 1) * 11.5 + 8); // TRL1≈20, TRL9≈100
    var overall = Math.round(tech * 0.34 + mat * 0.22 + mkt * 0.24 + biz * 0.20);
    return {
      tech: tech, maturity: mat, market: mkt, business: biz,
      trl: Number(sp.trl) || 0, trlScore: Math.round(trlScore),
      overall: overall
    };
  }

  /* ---------- 축별 점수 ---------- */
  function scoreTech(demand, supply) {
    var dC = detectClusters(demand);
    var sC = detectClusters(supply);
    var dK = toClusters(demand.keywords);
    var sK = toClusters((supply.keywords || []).concat([supply.title]));

    var dIds = Object.keys(dC), sIds = Object.keys(sC);
    if (!dIds.length || !sIds.length) return { score: 12, shared: [] };

    var shared = dIds.filter(function (id) { return sC[id]; });
    /* 핵심 키워드 가중: 신청서 키워드 클러스터가 공급기술 본문에 있으면 가산 */
    var keyBonus = Object.keys(dK).filter(function (id) { return sC[id] || sK[id]; });

    var jaccard = shared.length / Math.max(1, dIds.length + sIds.length - shared.length);
    var cover = shared.length / dIds.length;      // 수요가 얼마나 커버되는가
    var base = cover * 68 + jaccard * 22 + Math.min(10, keyBonus.length * 3.2);

    /* 분야 일치 직접 가산 */
    if (demand.field && supply.field && demand.field === supply.field) base += 12;

    /* 불일치 감점: 공유가 전혀 없으면 낮게 */
    if (shared.length === 0) base = Math.min(base, 26);

    return {
      score: Math.round(Math.max(6, Math.min(100, base))),
      shared: shared,
      coverage: Math.round(cover * 100)
    };
  }

  function scoreIndustry(demand, supply) {
    var map = TM.industryFieldMap[demand.industry] || {};
    var f = supply.field;
    var rel = map[f] || 0;

    /* 공급기술 키워드가 업종 연관 분야를 함께 포함하면 가산 */
    var blob = norm([supply.title, supply.summary, (supply.keywords || []).join(" ")].join(" "));
    var bonus = 0;
    Object.keys(map).forEach(function (fid) {
      if (fid === f) return;
      var labels = [TM.fieldLabel(fid)].concat(
        TM.clusters.filter(function (c) {
          return (TM.fields.filter(function (x) { return x.id === fid; })[0] || { label: "" }).label.indexOf(c.label.split("·")[0]) >= 0;
        }).map(function (c) { return c.label.split("·")[0]; })
      );
      if (labels.some(function (l) { return l && blob.indexOf(norm(l)) >= 0; })) bonus += 0.08;
    });

    var s = 22 + (rel + bonus) * 62;
    return Math.round(Math.max(14, Math.min(100, s)));
  }

  function scoreMaturity(demand, supply) {
    var trl = Number(supply.trl) || 1;
    var target = Number(demand.trlTarget) || 7;
    var cur = Number(demand.trlCurrent) || 3;
    /* 공급 TRL이 수요 목표 TRL을 충족하면 높은 점수, 초과해도 약간 감점(과잉 스펙) */
    var gap = target - trl;
    var s;
    if (gap <= 0) s = 94 - Math.min(12, Math.abs(gap) * 2.2);
    else s = 94 - gap * 15;
    /* 현재 수준 대비 개선 폭이 크면 가점 */
    if (trl - cur >= 3) s += 5;
    var e = supply.evaluations && supply.evaluations.maturity;
    if (e) s = s * 0.68 + (e.score) * 0.32;
    return Math.round(Math.max(10, Math.min(100, s)));
  }

  function scoreMarket(demand, supply) {
    var e = (supply.evaluations && supply.evaluations.market) || { score: 50 };
    var s = e.score;
    /* 수요기업 업종이 공급기술 응용분야에 등장하면 가산 */
    var app = norm((supply.application || "") + " " + (supply.summary || ""));
    if (demand.industry && app.indexOf(norm(demand.industry.split("·")[0])) >= 0) s += 7;
    if (demand.budget >= 150) s += 2;  // 예산 여력이 시장 진입 여력으로 해석
    return Math.round(Math.max(10, Math.min(100, s)));
  }

  function scoreBusiness(demand, supply) {
    var e = (supply.evaluations && supply.evaluations.business) || { score: 50 };
    var s = e.score;
    /* 예산 대비 라이선스 부담 추정 */
    var feeText = String(supply.licenseFee || "");
    var upfront = (feeText.match(/([\d,]+)만원/) || [])[1];
    if (upfront) {
      var fee = parseInt(upfront.replace(/,/g, ""), 10); // 만원
      var ratio = fee / Math.max(1, demand.budget);      // 예산(백만원) 대비 착수금(백만원)
      if (ratio <= 0.18) s += 6;
      else if (ratio <= 0.35) s += 1;
      else s -= 6;
    }
    if (demand.periodMonths && demand.periodMonths >= 18) s += 3;
    return Math.round(Math.max(10, Math.min(100, s)));
  }

  function scoreCondition(demand, supply) {
    var s = 62;
    var notes = [];
    if (demand.ndaNeeded && supply.patents && supply.patents.length) { s += 8; notes.push("NDA·특허 범위 확인 필요"); }
    if (supply.exclusiveAvailable) { s += 8; notes.push("독점 실시 협의 가능"); }
    else { s -= 2; notes.push("통상실시 기준 협의"); }
    var trl = Number(supply.trl) || 0;
    if (trl >= 7) { s += 10; notes.push("양산 적용 검증 데이터 보유"); }
    else if (trl >= 5) { s += 2; notes.push("공동 검증 단계 필요"); }
    else { s -= 8; notes.push("추가 개발 과제 병행 필요"); }
    if (String(supply.licenseType || "").indexOf("전용") >= 0) { s += 4; }
    return { score: Math.round(Math.max(10, Math.min(100, s))), notes: notes };
  }

  /* ---------- 종합 ---------- */
  function matchOne(demand, supply) {
    var t = scoreTech(demand, supply);
    var ind = scoreIndustry(demand, supply);
    var mat = scoreMaturity(demand, supply);
    var mkt = scoreMarket(demand, supply);
    var biz = scoreBusiness(demand, supply);
    var cond = scoreCondition(demand, supply);

    var total =
      t.score * WEIGHTS.tech / 100 +
      ind * WEIGHTS.industry / 100 +
      mat * WEIGHTS.maturity / 100 +
      mkt * WEIGHTS.market / 100 +
      biz * WEIGHTS.business / 100 +
      cond.score * WEIGHTS.condition / 100;

    var score = Math.round(total * 10) / 10;

    /* 등급 */
    var grade, gradeLabel, gradeClass;
    if (score >= 80) { grade = "A"; gradeLabel = "적합 — 즉시 검토 권장"; gradeClass = "badge--ok"; }
    else if (score >= 68) { grade = "B"; gradeLabel = "양호 — 조건 협의 후 추진"; gradeClass = "badge--brand"; }
    else if (score >= 55) { grade = "C"; gradeLabel = "보완 — 일부 요건 재검토"; gradeClass = "badge--warn"; }
    else { grade = "D"; gradeLabel = "부적합 — 대안 검토"; gradeClass = "badge--risk"; }

    var sp = supplyScore(supply);

    return {
      demandId: demand.id,
      supplyId: supply.id,
      supplyTitle: supply.title,
      university: supply.university,
      tlo: supply.tlo,
      inventor: supply.inventor,
      trl: supply.trl,
      score: score,
      grade: grade,
      gradeLabel: gradeLabel,
      gradeClass: gradeClass,
      axes: {
        tech: t.score, industry: ind, maturity: mat, market: mkt,
        business: biz, condition: cond.score
      },
      supplyOverall: sp.overall,
      shared: (t.shared || []).map(function (id) {
        var c = TM.clusters.filter(function (x) { return x.id === id; })[0];
        return c ? c.label : id;
      }),
      coverage: t.coverage || 0,
      conditionNotes: cond.notes,
      reasons: buildReasons(demand, supply, { t: t, ind: ind, mat: mat, mkt: mkt, biz: biz, cond: cond }, sp),
      risks: buildRisks(demand, supply, sp)
    };
  }

  function buildReasons(demand, supply, sc, sp) {
    var out = [];
    if (sc.t.shared && sc.t.shared.length) {
      var labels = sc.t.shared.map(function (id) {
        var c = TM.clusters.filter(function (x) { return x.id === id; })[0];
        return c ? c.label : id;
      }).slice(0, 3);
      out.push("기술 키워드 정합도 " + sc.t.score + "점 — " + labels.join(", ") + " 영역이 수요 과제와 직접 일치");
    } else {
      out.push("기술 키워드 정합도 " + sc.t.score + "점 — 핵심 용어 중첩이 적어 적용 가능성 별도 검증 필요");
    }

    if ((Number(supply.trl) || 0) >= (Number(demand.trlTarget) || 7)) {
      out.push("TRL " + supply.trl + "로 수요기업 목표(TRL " + (demand.trlTarget || 7) + ") 충족 — " + (supply.trlEvidence || "적용 근거 확인 필요"));
    } else {
      out.push("TRL " + supply.trl + "은 목표 TRL " + (demand.trlTarget || 7) + " 대비 " + ((demand.trlTarget || 7) - supply.trl) + "단계 부족 — 공동개발 범위 설정 필요");
    }

    if (sp.market >= 80) out.push("시장성 " + sp.market + "점 — " + ((supply.evaluations.market || {}).note || "시장 수요 확인"));
    else out.push("시장성 " + sp.market + "점 — " + ((supply.evaluations.market || {}).note || "시장 진입 경로 검토 필요"));

    if (sp.business >= 70) out.push("사업성 " + sp.business + "점 — " + ((supply.evaluations.business || {}).note || ""));
    else out.push("사업성 " + sp.business + "점 — " + ((supply.evaluations.business || {}).note || ""));

    if (sc.ind >= 70) out.push("산업 적용성 " + sc.ind + "점 — " + demand.industry + " 업종 적용 사례·응용분야와 정합");
    else if (sc.ind >= 50) out.push("산업 적용성 " + sc.ind + "점 — 인접 분야 응용 가능, 적용 시나리오 구체화 필요");

    return out.filter(function (x) { return x && x.indexOf("undefined") < 0; });
  }

  function buildRisks(demand, supply, sp) {
    var risks = [];
    if (sp.trl < 6) risks.push("TRL " + sp.trl + "로 양산 적용 전 추가 검증·설비 투자 필요");
    var feeText = String(supply.licenseFee || "");
    if (feeText.indexOf("협의") >= 0) risks.push("라이선스 조건이 미확정(공동개발 협의) — 초기 협상 리드타임 발생");
    if (sp.business < 60) risks.push("사업성 지표가 낮아 단독 상용화보다 공동개발 형태가 적합");
    if (demand.periodMonths && demand.periodMonths <= 12 && sp.trl < 7) risks.push("요구 기간(" + demand.periodMonths + "개월) 내 검증 완료 일정이 타이트");
    if (!risks.length) risks.push("주요 리스크 낮음 — 실시계약 조건 협의 단계로 진행 가능");
    return risks;
  }

  /* ---------- 매칭 실행 ---------- */
  function run(demand, supplies) {
    var list = (supplies || []).map(function (s) { return matchOne(demand, s); });
    list.sort(function (a, b) { return b.score - a.score; });
    list.forEach(function (m, i) { m.rank = i + 1; });
    return list;
  }

  /* 신규 공급기술 자동 평가 (AI 평가 시뮬레이션) */
  function autoEvaluate(sp) {
    var base = detectClusters(sp);
    var trl = Number(sp.trl) || 4;
    var patentBonus = (sp.patents || []).length * 4;

    function clamp(v) { return Math.max(20, Math.min(96, Math.round(v))); }

    var tech = clamp(48 + Object.keys(base).length * 5 + patentBonus + (trl >= 6 ? 8 : 0));
    var maturity = clamp(trl * 9 + 14 + (String(sp.trlEvidence || "").length > 40 ? 8 : 0));
    var market = clamp(44 + Object.keys(base).length * 3.2 + (String(sp.application || "").length > 20 ? 12 : 0));
    var business = clamp(40 + (String(sp.licenseFee || "").indexOf("만원") >= 0 ? 16 : 4) +
      ((sp.licenseType || "").indexOf("전용") >= 0 ? 9 : 4) + patentBonus);

    var labels = Object.keys(base).map(function (id) {
      var c = TM.clusters.filter(function (x) { return x.id === id; })[0];
      return c ? c.label : id;
    });

    return {
      tech: { score: tech, note: "기술 분야 키워드 " + labels.length + "개 영역 검출, 특허 " + (sp.patents || []).length + "건 기반으로 기술 차별성을 추정했습니다." },
      maturity: { score: maturity, note: "입력된 TRL " + trl + " 기준. 검증 근거 서술의 구체성에 따라 보정했습니다." },
      market: { score: market, note: "응용분야 기재 여부와 기술 분야 수요도를 기준으로 산출했습니다." },
      business: { score: business, note: "라이선스 형태·비용 구조·특허 포트폴리오를 반영했습니다." },
      summary: labels.length
        ? "주요 기술 영역은 " + labels.slice(0, 3).join(", ") + "입니다. 입력 정보 기준 종합 평가 " +
          clamp(tech * .34 + maturity * .22 + market * .24 + business * .20) + "점으로 산정되었습니다."
        : "기술 분야 키워드가 충분히 입력되지 않아 평가 신뢰도가 낮습니다. 키워드 보강을 권장합니다."
    };
  }

  /* ---------- 승인 유효기간 ---------- */
  function addMonths(iso, months) {
    if (!iso) return "";
    var p = String(iso).slice(0, 10).split("-");
    if (p.length !== 3) return "";
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setMonth(d.getMonth() + months);
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }

  function daysBetween(fromIso, toIso) {
    if (!fromIso || !toIso) return null;
    var a = new Date(fromIso + "T00:00:00");
    var b = new Date(toIso + "T00:00:00");
    if (isNaN(a) || isNaN(b)) return null;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  /* 승인 유효성 계산 — 상태·만료일·잔여일·갱신 필요 여부 */
  function approvalValidity(expert, todayIso) {
    var today = todayIso || new Date().toISOString().slice(0, 10);
    var months = TM.APPROVAL_MONTHS || 24;
    var warnDays = TM.RENEWAL_WARN_DAYS || 60;
    var expiresAt = expert && expert.approvedAt ? addMonths(expert.approvedAt, months) : "";
    var remain = expiresAt ? daysBetween(today, expiresAt) : null;

    var expired = remain != null && remain < 0;
    var expiringSoon = remain != null && remain >= 0 && remain <= warnDays;
    var base = expert ? expert.status : "";

    /* 승인완료라도 유효기간이 지나면 배정 불가 */
    var effective = base;
    if (base === "승인완료" && expired) effective = "갱신대기";

    return {
      expiresAt: expiresAt,
      remainDays: remain,
      expired: expired,
      expiringSoon: expiringSoon,
      baseStatus: base,
      effectiveStatus: effective,
      assignable: effective === "승인완료"
    };
  }

  /* ---------- 이해충돌 검사 ---------- */
  function conflictCheck(expert, companyName) {
    if (!expert) return { hasConflict: false, list: [] };
    var list = (TM.conflictsOf ? TM.conflictsOf(expert) : (expert.conflicts || [])).filter(function (c) {
      return c.active && companyName && c.company === companyName;
    });
    return { hasConflict: list.length > 0, list: list };
  }

  /* ---------- 품질평가 점수 ---------- */
  function qualityScore(reviews, expertId) {
    var mine = (reviews || []).filter(function (r) { return r.expertId === expertId; });
    if (!mine.length) return { count: 0, avg: 0, axes: {}, recommendRate: 0 };
    var axes = {};
    (TM.qualityAxes || []).forEach(function (ax) {
      var sum = 0;
      mine.forEach(function (r) { sum += Number((r.scores || {})[ax.key]) || 0; });
      axes[ax.key] = Math.round((sum / mine.length) * 10) / 10;
    });
    var total = 0, n = 0;
    mine.forEach(function (r) {
      Object.keys(r.scores || {}).forEach(function (k) { total += Number(r.scores[k]) || 0; n++; });
    });
    var recommend = mine.filter(function (r) { return r.wouldRecommend; }).length;
    return {
      count: mine.length,
      avg: n ? Math.round((total / n) * 100) / 100 : 0,
      axes: axes,
      recommendRate: Math.round((recommend / mine.length) * 100)
    };
  }

  /* ---------- 전문가 승인 심사 점수 ---------- */
  function approvalScore(checklist) {
    var total = 0, failed = [], pending = [], requiredFail = false;
    TM.approvalChecklist.forEach(function (item) {
      var state = (checklist || {})[item.key] || "pending";
      if (state === "pass") total += item.weight;
      else if (state === "fail") {
        failed.push(item.label);
        if (item.required) requiredFail = true;
      } else pending.push(item.label);
    });
    return {
      score: Math.round(total),
      failed: failed,
      pending: pending,
      requiredFail: requiredFail,
      /* 승인 가능: 필수 항목 실패 없음 + 미확인 항목 없음 + 100점 */
      eligible: !requiredFail && pending.length === 0 && Math.round(total) >= 100
    };
  }

  /* ---------- 진단 신청 → 전문가 추천 ---------- */
  /* 승인완료(유효기간 내) 전문가만 후보가 됩니다. 이해충돌은 배정 차단. */
  function recommendExperts(request, experts, opts) {
    opts = opts || {};
    var today = opts.today || new Date().toISOString().slice(0, 10);
    var reviews = opts.reviews || [];
    var quality = opts.quality;
    var reqClusters = detectClusters({
      title: (request.keywords || []).join(" "),
      problem: request.memo || "",
      keywords: request.keywords || [],
      industry: request.industry || "",
      field: request.field || ""
    });
    var reqFieldIds = Object.keys(reqClusters);

    var list = (experts || []).map(function (ex) {
      var validity = approvalValidity(ex, today);
      var approved = validity.assignable;
      var conflict = conflictCheck(ex, request.company);
      var fieldMatch = 0;

      /* 분야 직접 일치 */
      if (request.field && (ex.fields || []).indexOf(request.field) >= 0) fieldMatch = 1;
      else {
        /* 클러스터 기반 부분 일치 */
        var exBlob = norm([ex.field, ex.expertise ? ex.expertise.join(" ") : "", (ex.fields || []).join(" ")].join(" "));
        var hits = 0;
        reqFieldIds.forEach(function (cid) {
          var c = TM.clusters.filter(function (x) { return x.id === cid; })[0];
          if (!c) return;
          if (c.terms.some(function (t) { return exBlob.indexOf(norm(t)) >= 0; })) hits++;
        });
        if (reqFieldIds.length) fieldMatch = Math.min(1, hits / Math.max(1, Math.min(2, reqFieldIds.length)));
      }

      /* 키워드 정합 */
      var exKw = norm((ex.expertise || []).join(" ") + " " + ex.field);
      var kwHits = (request.keywords || []).filter(function (k) {
        var n = norm(k);
        return n && exKw.indexOf(n) >= 0;
      }).length;
      var kwScore = (request.keywords || []).length
        ? Math.min(1, kwHits / Math.max(1, Math.min(3, request.keywords.length)))
        : 0;

      /* 실적 */
      var expScore = Math.min(1, (Number(ex.cases) || 0) / 120);

      /* 평판: 품질평가가 있으면 그 값, 없으면 등록 별점 */
      var qs = quality ? quality(ex) : qualityScore(reviews, ex.id);
      var rateValue = qs.count ? qs.avg : (ex.rate || 0);
      var rateScore = rateValue ? Math.min(1, rateValue / 5) : 0.6;

      /* 지역 근접 (같은 시도면 가점) */
      var sameRegion = false;
      if (request.region && ex.region) {
        var r1 = request.region.split(" ")[0];
        var r2 = ex.region.split(" ")[0];
        sameRegion = r1 && r1 === r2;
      }

      var raw = fieldMatch * 40 + kwScore * 22 + expScore * 20 + rateScore * 10 + (sameRegion ? 8 : 0);

      return {
        expert: ex,
        id: ex.id,
        name: ex.name,
        title: ex.title,
        org: ex.org,
        field: ex.field,
        approved: approved,
        status: validity.effectiveStatus,
        baseStatus: validity.baseStatus,
        validity: validity,
        conflict: conflict,
        blocked: conflict.hasConflict,
        quality: qs,
        score: Math.round(Math.max(0, Math.min(100, raw)) * 10) / 10,
        fieldMatch: Math.round(fieldMatch * 100),
        kwHits: kwHits,
        sameRegion: sameRegion,
        cases: ex.cases,
        rate: ex.rate
      };
    });

    /* 배정 가능 → 승인완료 우선, 그 다음 점수 (이해충돌은 최하단 고정) */
    list.sort(function (a, b) {
      if (a.blocked !== b.blocked) return a.blocked ? 1 : -1;
      if (a.approved !== b.approved) return a.approved ? -1 : 1;
      return b.score - a.score;
    });
    list.forEach(function (m, i) { m.rank = i + 1; });
    return list;
  }

  /* ============================================================
     지원정책 매칭 (국책과제 · 정책자금 · 사업화지원 · 세제지원)
     ------------------------------------------------------------
     매칭이 성립한 기업(수요)에 대해 "지금 신청 가능한 지원사업"을
     골라내고, 왜 해당되는지를 근거 문장으로 함께 제시합니다.
     실제 서비스에서는 공고 API·크롤링 결과가 이 자리에 들어갑니다.
     ============================================================ */
  function policyMatch(demand, policies, opts) {
    opts = opts || {};
    var today = opts.today || new Date().toISOString().slice(0, 10);
    var topMatch = opts.match || null;
    var d = demand || {};

    /* 수요 문서에서 기술 영역 검출 */
    var clusterSet = detectClusters({
      title: d.title, problem: d.problem, goalSpec: d.goalSpec,
      keywords: d.keywords || [], industry: d.industry || "",
      field: d.field || "", application: ""
    });
    var clusterIds = Object.keys(clusterSet);

    var results = (policies || []).map(function (p) {
      var reasons = [];
      var misses = [];
      var score = 0;

      /* 1) 기술분야 연관성 (40점)
         분야 제한이 없는 범용 사업은 '넓게 열려 있지만 맞춤형은 아님'으로 낮게 평가합니다.
         이 구분이 없으면 모든 범용 정책자금이 A등급이 되어 판정이 무의미해집니다. */
      var fieldHit = p.fields.length === 0
        ? null
        : (d.field && p.fields.indexOf(d.field) >= 0);
      if (fieldHit === true) {
        score += 40;
        reasons.push("기술분야 일치 — " + TM.fieldLabel(d.field));
      } else if (fieldHit === null) {
        score += 14;
        reasons.push("분야 제한 없음 — 전 기술분야 신청 가능");
      } else {
        /* 클러스터 교차 검출로 인접 분야 판정 */
        var overlap = p.fields.filter(function (f) { return clusterIds.indexOf(f) >= 0; });
        var overlap2 = p.fields.filter(function (f) {
          return TM.clusters.some(function (c) {
            return clusterIds.indexOf(c.id) >= 0 && (
              c.id === f || norm(c.label).indexOf(norm(TM.fieldLabel(f))) >= 0
            );
          });
        });
        var merged = overlap.concat(overlap2).filter(function (v, i, arr) { return arr.indexOf(v) === i; });
        if (merged.length) {
          score += 22;
          reasons.push("인접 기술영역 검출 — " + merged.map(function (f) { return TM.fieldLabel(f); }).slice(0, 2).join(", "));
        } else {
          misses.push("기술분야 불일치 (" + TM.fieldLabel(d.field) + ")");
        }
      }

      /* 2) 업종 대상 여부 (20점) */
      if (p.industries.length === 0) {
        score += 8;
      } else if (d.industry && p.industries.indexOf(d.industry) >= 0) {
        score += 20;
        reasons.push("업종 대상 포함 — " + d.industry);
      } else {
        misses.push("업종 대상 아님 (" + (d.industry || "-") + ")");
      }

      /* 3) TRL 구간 적합 (20점) */
      var trl = Number(d.trlTarget) || Number(d.trlCurrent) || 0;
      if (trl >= p.trlMin && trl <= p.trlMax) {
        score += 20;
        reasons.push("목표 TRL " + trl + " 구간 적합 (TRL " + p.trlMin + "~" + p.trlMax + ")");
      } else {
        var gap = trl < p.trlMin ? p.trlMin - trl : trl - p.trlMax;
        score += Math.max(0, 10 - gap * 4);
        misses.push("TRL 구간 차이 " + gap + "단계 (요건 TRL " + p.trlMin + "~" + p.trlMax + ")");
      }

      /* 4) 지원 규모 대비 예산 적합 (12점) */
      var budget = Number(d.budget) || 0;
      if (p.supportMax > 0 && budget > 0) {
        var cover = p.supportMax / budget;
        if (cover >= 0.8) {
          score += 12;
          reasons.push("소요 예산 " + budget + "백만원 대비 지원 한도 충분 (" + p.supportMax + "백만원)");
        } else if (cover >= 0.4) {
          score += 7;
          reasons.push("지원 한도가 소요 예산의 " + Math.round(cover * 100) + "% 수준");
        } else {
          score += 2;
          misses.push("지원 한도가 예산 대비 부족 (" + Math.round(cover * 100) + "%)");
        }
      } else {
        score += 6;
      }

      /* 5) 신청 가능 시기 (8점) */
      var st = TM.policyStatus[p.status] || { rank: 3 };
      if (st.rank === 0) { score += 8; reasons.push("현재 접수 기간 — " + p.applyPeriod); }
      else if (st.rank === 1) { score += 6; reasons.push("상시 접수 — " + p.applyPeriod); }
      else if (st.rank === 2) { score += 3; reasons.push("접수 예정 — " + p.applyPeriod); }
      else { misses.push("접수 마감"); }

      /* 6) 매칭 기술과의 결합 보너스 (최대 8점) */
      if (topMatch && topMatch.grade === "A") { score += 5; reasons.push("A등급 기술 매칭 성립 — 사업화 근거 확보"); }
      else if (topMatch && topMatch.grade === "B") { score += 3; }

      var final = Math.round(Math.max(0, Math.min(100, score)) * 10) / 10;
      var grade = final >= 80 ? "A" : final >= 65 ? "B" : final >= 50 ? "C" : "D";

      return {
        policy: p,
        id: p.id,
        score: final,
        grade: grade,
        gradeLabel: grade === "A" ? "즉시 검토" : grade === "B" ? "요건 확인" : grade === "C" ? "조건 보완" : "대상 아님",
        gradeClass: grade === "A" ? "badge--ok" : grade === "B" ? "badge--teal" : grade === "C" ? "badge--warn" : "badge--outline",
        eligible: grade === "A" || grade === "B",
        reasons: reasons,
        misses: misses,
        openNow: st.rank <= 1
      };
    });

    /* 적격 → 접수중 → 점수 순 */
    results.sort(function (a, b) {
      if (a.openNow !== b.openNow) return a.openNow ? -1 : 1;
      return b.score - a.score;
    });
    results.forEach(function (r, i) { r.rank = i + 1; });
    return results;
  }

  /* 정책 목록 요약: 유형별 건수 */
  function policySummary(results) {
    var out = { total: results.length, open: 0, eligible: 0, byType: {} };
    results.forEach(function (r) {
      if (r.openNow) out.open++;
      if (r.eligible) out.eligible++;
      var t = r.policy.type;
      out.byType[t] = (out.byType[t] || 0) + 1;
    });
    return out;
  }

  return {
    WEIGHTS: WEIGHTS,
    policyMatch: policyMatch,
    policySummary: policySummary,
    tokenize: tokenize,
    norm: norm,
    detectClusters: detectClusters,
    supplyScore: supplyScore,
    matchOne: matchOne,
    run: run,
    autoEvaluate: autoEvaluate,
    approvalScore: approvalScore,
    approveValidity: approvalValidity,
    approvalValidity: approvalValidity,
    addMonths: addMonths,
    daysBetween: daysBetween,
    conflictCheck: conflictCheck,
    qualityScore: qualityScore,
    recommendExperts: recommendExperts
  };
})();
