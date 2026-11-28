/* ============================================================
   TechMatch — 공급기술설명서 페이지
   ============================================================ */
(function () {
  "use strict";

  var engine = TM.engine;
  var state = { field: "all", selected: [] };
  var charts = { radar: null, bar: null };
  var pendingFiles = [];

  var AXIS_META = [
    { key: "tech", label: "기술성", color: "#2b59ff" },
    { key: "maturity", label: "성숙도", color: "#00a37f" },
    { key: "market", label: "시장성", color: "#6b4bff" },
    { key: "business", label: "사업성", color: "#e8a317" }
  ];

  /* ---------- 옵션 ---------- */
  function fillSelects() {
    var el = document.getElementById("sField");
    if (!el) return;
    TM.fields.forEach(function (f) {
      var o = document.createElement("option");
      o.value = f.id; o.textContent = f.label; el.appendChild(o);
    });
  }

  /* ---------- TRL 표시 ---------- */
  function trlBadge(trl) {
    var n = Number(trl) || 0;
    var cls = n >= 8 ? "badge--ok" : n >= 6 ? "badge--teal" : n >= 5 ? "badge--brand" : "badge--warn";
    return '<span class="badge ' + cls + '">TRL ' + n + "</span>";
  }

  function overallBadge(v) {
    var cls = v >= 80 ? "badge--ok" : v >= 70 ? "badge--teal" : v >= 60 ? "badge--brand" : "badge--warn";
    return '<span class="badge ' + cls + '">' + v + "점</span>";
  }

  /* ---------- 목록 ---------- */
  function renderList() {
    var host = document.getElementById("supplyList");
    var countEl = document.querySelector("[data-supply-count]");
    var summaryEl = document.getElementById("supplySummary");
    if (!host) return;

    var all = TM.store.supplies();
    if (countEl) countEl.textContent = all.length;

    var list = all.filter(function (s) { return state.field === "all" || s.field === state.field; });

    if (summaryEl) {
      var univs = {};
      all.forEach(function (s) { univs[s.university] = true; });
      summaryEl.innerHTML = "총 <strong>" + all.length + "건</strong> · " + Object.keys(univs).length + "개 대학 · 평균 TRL " +
        (all.reduce(function (a, s) { return a + (Number(s.trl) || 0); }, 0) / Math.max(1, all.length)).toFixed(1);
    }

    if (!list.length) {
      host.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/></svg><div>해당 분야의 등록 기술이 없습니다.</div></div>';
      return;
    }

    host.innerHTML = list.map(function (s) {
      var sp = engine.supplyScore(s);
      var pats = s.patents || [];
      var checked = state.selected.indexOf(s.id) >= 0;

      return '<article class="card card--hover" style="display:flex;flex-direction:column;gap:12px">' +
        '<div class="card__head" style="margin-bottom:0">' +
          '<div style="min-width:0">' +
            '<div class="doc-item__id">' + TM.esc(s.id) + "</div>" +
            '<h3 class="card__title" style="margin-top:4px">' + TM.esc(s.title) + "</h3>" +
            '<p class="card__sub">' + TM.esc(s.university) + " · " + TM.esc(s.tlo || "") + "</p>" +
          "</div>" +
          '<div class="flex" style="gap:6px;flex-direction:column;align-items:flex-end">' +
            trlBadge(s.trl) +
            '<span class="badge badge--outline">' + TM.esc(TM.fieldLabel(s.field)) + "</span>" +
          "</div>" +
        "</div>" +

        '<p style="font-size:.86rem;color:var(--body);margin:0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">' +
          TM.esc(s.summary) + "</p>" +

        '<div class="bar-list" style="gap:8px">' +
          AXIS_META.map(function (a) {
            var v = sp[a.key];
            return '<div class="bar-item">' +
              '<div class="bar-item__top" style="font-size:.76rem"><span>' + a.label + "</span><b>" + v + "</b></div>" +
              '<div class="bar-track" style="height:5px"><div class="bar-fill" style="width:' + v + "%;background:" + a.color + '"></div></div>' +
            "</div>";
          }).join("") +
        "</div>" +

        '<div class="pill-row">' +
          (s.keywords || []).slice(0, 4).map(function (k) { return '<span class="tag tag--supply">' + TM.esc(k) + "</span>"; }).join("") +
          (pats.length ? '<span class="badge badge--plain badge--ok" style="font-size:.7rem">특허 ' + pats.length + "건</span>" : "") +
        "</div>" +

        '<div class="card__foot" style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:auto">' +
          "<div><div style=\"font-size:.72rem;color:var(--muted)\">AI 종합 평가</div>" +
          '<div style="display:flex;align-items:center;gap:8px;margin-top:2px">' +
            overallBadge(sp.overall) +
            (s.exclusiveAvailable ? '<span class="badge badge--violet" style="font-size:.7rem">독점 협의</span>' : "") +
          "</div></div>" +
          '<div class="flex" style="gap:6px">' +
            '<label class="check" style="padding:6px 9px;font-size:.76rem;gap:6px" title="비교에 추가">' +
              '<input type="checkbox" data-compare="' + TM.esc(s.id) + '"' + (checked ? " checked" : "") + "> 비교" +
            "</label>" +
            '<button class="btn btn--sm" type="button" data-supply="' + TM.esc(s.id) + '">상세</button>' +
          "</div>" +
        "</div>" +
      "</article>";
    }).join("");

    host.querySelectorAll("[data-supply]").forEach(function (b) {
      b.addEventListener("click", function () { showDetail(b.getAttribute("data-supply")); });
    });
    host.querySelectorAll("[data-compare]").forEach(function (c) {
      c.addEventListener("change", function () {
        toggleCompare(c.getAttribute("data-compare"), c.checked);
      });
    });
  }

  /* ---------- 비교 선택 ---------- */
  function toggleCompare(id, on) {
    if (on) {
      if (state.selected.length >= 5) {
        TM.toast("최대 5건까지 비교할 수 있습니다.", "warn");
        renderList();
        return;
      }
      if (state.selected.indexOf(id) < 0) state.selected.push(id);
    } else {
      state.selected = state.selected.filter(function (x) { return x !== id; });
    }
    renderCompareChips();
    if (!document.getElementById("panel-compare").hidden) drawCharts();
  }

  function renderCompareChips() {
    var host = document.getElementById("compareChips");
    if (!host) return;
    var all = TM.store.supplies();
    var sel = state.selected.map(function (id) {
      return all.filter(function (s) { return s.id === id; })[0];
    }).filter(Boolean);

    if (!sel.length) {
      host.innerHTML = '<span style="font-size:.86rem;color:var(--muted)">목록에서 <strong>비교</strong> 체크박스를 선택하면 여기에 표시됩니다.</span>';
      return;
    }
    host.innerHTML = sel.map(function (s) {
      return '<span class="badge badge--teal badge--plain" style="padding:6px 10px">' +
        TM.esc(shortTitle(s.title, 28)) +
        '<button type="button" data-unchip="' + TM.esc(s.id) + '" aria-label="비교에서 제거" style="background:none;border:0;color:inherit;cursor:pointer;font-weight:800;padding:0 0 0 4px">✕</button></span>';
    }).join("");

    host.querySelectorAll("[data-unchip]").forEach(function (b) {
      b.addEventListener("click", function () {
        toggleCompare(b.getAttribute("data-unchip"), false);
        renderList();
      });
    });
  }

  function shortTitle(t, n) {
    t = String(t || "");
    return t.length > n ? t.slice(0, n - 1) + "…" : t;
  }

  /* ---------- 차트 ---------- */
  function drawCharts() {
    if (typeof Chart === "undefined") return;
    var all = TM.store.supplies();
    var sel = state.selected.map(function (id) {
      return all.filter(function (s) { return s.id === id; })[0];
    }).filter(Boolean);

    var body = document.getElementById("compareBody");
    var legend = document.getElementById("radarLegend");

    if (!sel.length) {
      if (charts.radar) { charts.radar.destroy(); charts.radar = null; }
      if (charts.bar) { charts.bar.destroy(); charts.bar = null; }
      if (body) body.innerHTML = '<tr><td colspan="8" class="empty">비교할 기술을 선택해 주세요.</td></tr>';
      if (legend) legend.innerHTML = "";
      return;
    }

    var palette = ["#2b59ff", "#00a37f", "#6b4bff", "#e8a317", "#c93b3b"];

    /* radar */
    var rCanvas = document.getElementById("compareRadar");
    if (charts.radar) charts.radar.destroy();
    charts.radar = new Chart(rCanvas, {
      type: "radar",
      data: {
        labels: AXIS_META.map(function (a) { return a.label; }),
        datasets: sel.map(function (s, i) {
          var sp = engine.supplyScore(s);
          return {
            label: shortTitle(s.title, 22),
            data: AXIS_META.map(function (a) { return sp[a.key]; }),
            borderColor: palette[i % palette.length],
            backgroundColor: palette[i % palette.length] + "22",
            pointBackgroundColor: palette[i % palette.length],
            pointRadius: 3.5,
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
            ticks: { stepSize: 25, backdropColor: "transparent", color: "#9aa6bd", font: { size: 10 } },
            grid: { color: "#e3e8f1" },
            angleLines: { color: "#e3e8f1" },
            pointLabels: { color: "#3d4a61", font: { size: 11, weight: "600" } }
          }
        },
        plugins: {
          legend: { position: "bottom", labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { size: 10.5 }, color: "#3d4a61" } }
        }
      }
    });

    /* bar: 종합 점수 */
    var bCanvas = document.getElementById("compareBar");
    if (charts.bar) charts.bar.destroy();
    charts.bar = new Chart(bCanvas, {
      type: "bar",
      data: {
        labels: sel.map(function (s) { return shortTitle(s.title, 14); }),
        datasets: [{
          label: "AI 종합 평가",
          data: sel.map(function (s) { return engine.supplyScore(s).overall; }),
          backgroundColor: sel.map(function (s, i) { return palette[i % palette.length]; }),
          borderRadius: 6,
          maxBarThickness: 46
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { beginAtZero: true, max: 100, grid: { color: "#eef2f9" }, ticks: { color: "#9aa6bd", font: { size: 10 } } },
          x: { grid: { display: false }, ticks: { color: "#6b7891", font: { size: 9.5 } } }
        },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: function (c) { return "종합 " + c.parsed.y + "점"; } } }
        }
      }
    });

    if (legend) {
      legend.innerHTML = AXIS_META.map(function (a) {
        return '<span><i style="background:' + a.color + '"></i>' + a.label + "</span>";
      }).join("");
    }

    if (body) {
      body.innerHTML = sel.map(function (s) {
        var sp = engine.supplyScore(s);
        return "<tr>" +
          '<td><div class="t-title" style="font-size:.85rem;max-width:230px;white-space:normal">' + TM.esc(s.title) + "</div></td>" +
          '<td style="font-size:.82rem">' + TM.esc(shortTitle(s.university, 18)) + "</td>" +
          "<td>" + trlBadge(s.trl) + "</td>" +
          '<td class="num">' + sp.tech + "</td>" +
          '<td class="num">' + sp.maturity + "</td>" +
          '<td class="num">' + sp.market + "</td>" +
          '<td class="num">' + sp.business + "</td>" +
          '<td class="num"><strong>' + sp.overall + "</strong></td>" +
        "</tr>";
      }).join("");
    }
  }

  /* ---------- 상세 ---------- */
  function showDetail(id) {
    var all = TM.store.supplies();
    var s = all.filter(function (x) { return x.id === id; })[0];
    if (!s) return;

    var sp = engine.supplyScore(s);
    var evalObj = s.evaluations || {};
    var demands = TM.store.demands();

    /* 이 기술이 잘 맞는 수요 Top 3 (수요 정보를 함께 보관) */
    var fits = demands.map(function (d) {
      var m = engine.matchOne(d, s);
      m.demandTitle = d.title;
      m.demandCompany = d.company;
      return m;
    }).sort(function (a, b) { return b.score - a.score; }).slice(0, 3);

    var detail = document.getElementById("detailView");
    ["panel-list", "panel-register", "panel-compare"].forEach(function (pid) {
      var p = document.getElementById(pid);
      if (p) p.hidden = true;
    });
    detail.hidden = false;

    var pats = s.patents || [];

    detail.innerHTML =
      '<div class="flex-between" style="margin-bottom:20px">' +
        '<button class="btn btn--ghost btn--sm" type="button" data-back>← 목록으로</button>' +
        '<span class="badge badge--teal">' + TM.esc(s.id) + "</span>" +
      "</div>" +

      '<div class="grid g2" style="gap:24px;align-items:start">' +
        '<div class="stack">' +
          '<div class="card">' +
            '<div class="doc-item__org" style="margin-bottom:6px">' + TM.esc(s.university) + " · " + TM.esc(s.tlo || "") + "</div>" +
            '<h2 style="font-size:1.32rem;margin-bottom:14px">' + TM.esc(s.title) + "</h2>" +
            '<div class="flex" style="gap:6px;flex-wrap:wrap;margin-bottom:18px">' +
              trlBadge(s.trl) +
              '<span class="badge badge--outline">' + TM.esc(TM.fieldLabel(s.field)) + "</span>" +
              '<span class="badge badge--outline">' + TM.esc(s.licenseType || "-") + "</span>" +
              (s.exclusiveAvailable ? '<span class="badge badge--violet">독점 협의 가능</span>' : "") +
            "</div>" +
            '<dl class="kv">' +
              "<div><dt>발명자</dt><dd style=\"font-size:.84rem\">" + TM.esc(s.inventor) + "</dd></div>" +
              "<div><dt>라이선스 조건</dt><dd style=\"font-size:.84rem\">" + TM.esc(s.licenseFee || "-") + "</dd></div>" +
              "<div><dt>등록일</dt><dd>" + TM.fmt.date(s.createdAt) + "</dd></div>" +
              "<div><dt>평가 상태</dt><dd>" + TM.esc(s.status) + "</dd></div>" +
            "</dl>" +
            '<div class="divider-label">기술 개요</div>' +
            '<p style="font-size:.9rem;line-height:1.78;margin:0">' + TM.esc(s.summary) + "</p>" +
            '<div class="divider-label">TRL 검증 근거</div>' +
            '<p style="font-size:.9rem;line-height:1.75;margin:0">' + TM.esc(s.trlEvidence || "-") + "</p>" +
            '<div class="divider-label">응용 분야</div>' +
            '<p style="font-size:.9rem;line-height:1.75;margin:0">' + TM.esc(s.application || "-") + "</p>" +
            '<div class="pill-row" style="margin-top:16px">' +
              (s.keywords || []).map(function (k) { return '<span class="tag tag--supply">' + TM.esc(k) + "</span>"; }).join("") +
            "</div>" +
          "</div>" +

          '<div class="card">' +
            '<h3 class="card__title" style="margin-bottom:12px">특허 · 첨부</h3>' +
            (pats.length
              ? '<div class="stack" style="gap:8px">' + pats.map(function (p) {
                  return '<div style="display:flex;gap:10px;align-items:flex-start;font-size:.86rem;padding:10px 12px;background:var(--bg);border:1px solid var(--line);border-radius:9px">' +
                    '<span class="badge ' + (p.status === "등록" ? "badge--ok" : "badge--warn") + '" style="flex:0 0 auto">' + TM.esc(p.status) + "</span>" +
                    '<div style="min-width:0"><div style="font-weight:700;color:var(--ink);line-height:1.45">' + TM.esc(p.name) + "</div>" +
                    '<div style="color:var(--muted);font-size:.78rem;margin-top:2px">' + TM.esc(p.no) + "</div></div>" +
                  "</div>";
                }).join("") + "</div>"
              : '<p style="font-size:.86rem;color:var(--muted);margin:0">등록된 특허 정보가 없습니다.</p>') +
            ((s.files || []).length
              ? '<ul class="file-list" style="margin-top:12px">' + s.files.map(function (f) {
                  return "<li>" + TM.icon("file") +
                    '<span style="flex:1;min-width:0;word-break:break-all">' + TM.esc(f.name) + "</span>" +
                    '<span class="fk">' + TM.esc(f.size || "") + "</span></li>";
                }).join("") + "</ul>"
              : "") +
          "</div>" +
        "</div>" +

        '<div class="stack">' +
          '<div class="card">' +
            '<div class="flex-between" style="margin-bottom:6px">' +
              '<h3 class="card__title">AI 평가 요약</h3>' +
              '<span class="badge badge--teal">종합 ' + sp.overall + "점</span>" +
            "</div>" +
            '<p class="card__sub">기술성·성숙도·시장성·사업성 4축 가중합</p>' +
            '<div class="flex" style="gap:16px;margin:18px 0;align-items:center">' +
              TM.ring(sp.overall, { lg: true, label: "종합", teal: true }) +
              '<div class="bar-list" style="flex:1;gap:9px">' +
                AXIS_META.map(function (a) {
                  return '<div class="bar-item">' +
                    '<div class="bar-item__top" style="font-size:.78rem"><span>' + a.label + "</span><b>" + sp[a.key] + "</b></div>" +
                    '<div class="bar-track" style="height:5px"><div class="bar-fill" data-bar="' + sp[a.key] + '" style="background:' + a.color + '"></div></div>' +
                  "</div>";
                }).join("") +
              "</div>" +
            "</div>" +
            (s.evalSummary
              ? '<div class="analysis-box analysis-box--teal"><div class="analysis-box__head">' + TM.icon("spark") + "AI 분석부 서술</div>" +
                '<p class="analysis-text" style="margin:0">' + TM.esc(s.evalSummary) + "</p></div>"
              : "") +
            (evalObj.tech
              ? '<div class="stack" style="margin-top:14px;font-size:.84rem">' +
                  AXIS_META.map(function (a) {
                    var e = evalObj[a.key];
                    if (!e) return "";
                    return '<div style="padding:10px 12px;border:1px solid var(--line);border-radius:9px;background:#fff">' +
                      '<div style="display:flex;justify-content:space-between;margin-bottom:3px">' +
                        '<strong style="font-size:.82rem">' + a.label + "</strong>" +
                        '<b style="color:' + a.color + '">' + e.score + "</b>" +
                      "</div>" +
                      '<div style="color:var(--body);line-height:1.6;font-size:.82rem">' + TM.esc(e.note) + "</div>" +
                    "</div>";
                  }).join("") +
                "</div>"
              : "") +
          "</div>" +

          '<div class="card">' +
            '<h3 class="card__title" style="margin-bottom:4px">이 기술에 적합한 수요</h3>' +
            '<p class="card__sub">등록된 기술수요신청서 기준 적합도 순위</p>' +
            '<div class="stack" style="margin-top:14px;gap:10px">' +
              (fits.length
                ? fits.map(function (f) {
                    return '<a href="matching.html?demand=' + encodeURIComponent(f.demandId) + '" class="card card--flat" style="display:block;padding:12px 14px;text-decoration:none">' +
                      '<div class="flex-between" style="gap:10px;align-items:flex-start">' +
                        '<div style="min-width:0">' +
                          '<div style="font-weight:700;color:var(--ink);font-size:.86rem;line-height:1.45">' + TM.esc(shortTitle(f.demandTitle, 34)) + "</div>" +
                          '<div style="font-size:.78rem;color:var(--muted);margin-top:2px">' + TM.esc(f.demandCompany || "") + " · " + TM.esc(f.demandId) + "</div>" +
                        "</div>" +
                        '<span class="badge ' + f.gradeClass + '">' + f.score.toFixed(1) + "</span>" +
                      "</div>" +
                    "</a>";
                  }).join("")
                : '<p style="font-size:.86rem;color:var(--muted);margin:0">등록된 수요가 없습니다.</p>') +
            "</div>" +
          "</div>" +

          '<div class="flex no-print" style="gap:8px">' +
            '<a class="btn btn--block" href="matching.html">매칭 화면으로</a>' +
            '<button class="btn btn--ghost" type="button" data-print>인쇄</button>' +
          "</div>" +
        "</div>" +
      "</div>";

    detail.querySelector("[data-back]").addEventListener("click", function () {
      detail.hidden = true;
      document.getElementById("panel-list").hidden = false;
      document.getElementById("tab-list").click();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    var pb = detail.querySelector("[data-print]");
    if (pb) pb.addEventListener("click", function () { window.print(); });

    TM.animateBars(detail);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- AI 평가 & 등록 ---------- */
  function submitSupply(e) {
    e.preventDefault();
    var g = function (id) { return (document.getElementById(id).value || "").trim(); };
    var required = [["sUniv", "대학 산학협력단"], ["sInventor", "발명자"], ["sTitle", "기술명"],
      ["sSummary", "기술 개요"], ["sField", "기술 분야"], ["sKeywords", "핵심 키워드"]];
    for (var i = 0; i < required.length; i++) {
      if (!g(required[i][0])) {
        TM.toast(required[i][1] + "을(를) 입력해 주세요.", "warn");
        document.getElementById(required[i][0]).focus();
        return;
      }
    }

    var keywords = g("sKeywords").split(/[,·\/]/).map(function (x) { return x.trim(); }).filter(Boolean);
    var patents = [];
    if (g("sPatentNo")) patents.push({ no: g("sPatentNo"), name: g("sPatentName") || "명칭 미기재", status: "등록" });

    var draft = {
      university: g("sUniv"),
      tlo: g("sTlo") || "산학협력단",
      inventor: g("sInventor"),
      title: g("sTitle"),
      summary: g("sSummary"),
      keywords: keywords,
      field: g("sField"),
      trl: Number(g("sTrl")) || 5,
      trlEvidence: g("sTrlEvidence") || "",
      patents: patents,
      licenseType: g("sLicenseType"),
      exclusiveAvailable: document.getElementById("sExclusive").checked,
      application: g("sApplication") || "",
      licenseFee: g("sFee") || "협의"
    };

    var ai = engine.autoEvaluate(draft);

    /* 미리보기 렌더 */
    var host = document.getElementById("sPreview");
    var sp = engine.supplyScore({ evaluations: { tech: { score: ai.tech.score }, maturity: { score: ai.maturity.score }, market: { score: ai.market.score }, business: { score: ai.business.score } }, trl: draft.trl });

    host.innerHTML =
      '<div class="flex-between" style="margin-bottom:12px">' +
        '<span class="badge badge--ok">AI 평가 완료</span>' +
        trlBadge(draft.trl) +
      "</div>" +
      "<h3 style=\"font-size:1.02rem;margin-bottom:8px\">" + TM.esc(draft.title) + "</h3>" +
      '<p class="card__sub" style="margin-bottom:14px">' + TM.esc(draft.university) + " · " + TM.esc(TM.fieldLabel(draft.field)) + "</p>" +

      '<div class="flex" style="gap:14px;align-items:center;margin-bottom:16px">' +
        TM.ring(ai.tech.score, { label: "기술성" }) +
        '<div class="bar-list" style="flex:1;gap:9px">' +
          [
            { l: "기술성", v: ai.tech.score, c: "#2b59ff" },
            { l: "성숙도", v: ai.maturity.score, c: "#00a37f" },
            { l: "시장성", v: ai.market.score, c: "#6b4bff" },
            { l: "사업성", v: ai.business.score, c: "#e8a317" }
          ].map(function (a) {
            return '<div class="bar-item"><div class="bar-item__top" style="font-size:.76rem"><span>' + a.l + "</span><b>" + a.v + "</b></div>" +
              '<div class="bar-track" style="height:5px"><div class="bar-fill" style="width:' + a.v + "%;background:" + a.c + '"></div></div></div>';
          }).join("") +
        "</div>" +
      "</div>" +

      '<div class="analysis-box analysis-box--teal"><div class="analysis-box__head">' + TM.icon("spark") + "AI 서술 평가</div>" +
        '<p class="analysis-text" style="margin:0">' + TM.esc(ai.summary) + "</p></div>" +

      '<div class="stack" style="margin-top:12px;font-size:.8rem">' +
        [["기술성", ai.tech.note], ["성숙도", ai.maturity.note], ["시장성", ai.market.note], ["사업성", ai.business.note]].map(function (p) {
          return '<div style="color:var(--body);line-height:1.6"><strong style="font-size:.79rem">' + p[0] + "</strong> — " + TM.esc(p[1]) + "</div>";
        }).join("") +
      "</div>" +

      '<div class="callout callout--info" style="margin-top:14px">' + TM.icon("info") +
        "<div>평가를 수용하면 기술이 등록되고, 이후 등록되는 기술수요와 자동으로 매칭 대상이 됩니다.</div></div>" +

      '<div class="flex" style="gap:8px;margin-top:16px">' +
        '<button class="btn btn--teal btn--block" type="button" data-accept>평가 수용하고 등록</button>' +
      "</div>" +
      '<p style="font-size:.76rem;color:var(--muted);margin:10px 0 0">시연 환경이므로 실제 평가 근거 데이터는 저장되지 않습니다.</p>';

    host.querySelector("[data-accept]").addEventListener("click", function () {
      var id = TM.store.nextId("TM-S");
      var record = Object.assign({}, draft, {
        id: id,
        evaluations: {
          tech: ai.tech, maturity: ai.maturity, market: ai.market, business: ai.business
        },
        evalSummary: ai.summary,
        files: pendingFiles.slice(),
        createdAt: new Date().toISOString().slice(0, 10),
        status: "평가완료"
      });
      TM.store.addSupply(record);
      TM.toast("공급기술이 등록되었습니다. (" + id + ")");

      pendingFiles = [];
      document.getElementById("supplyForm").reset();
      document.getElementById("sFileList").innerHTML = "";
      host.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 6L9 17l-5-5"/></svg><div>등록이 완료되었습니다. 목록에서 확인하세요.</div></div>';
      renderList();
      document.getElementById("tab-list").click();
      setTimeout(function () { showDetail(id); }, 200);
    });

    TM.animateBars(host);
    TM.toast("AI 평가가 완료되었습니다. 결과를 확인하세요.");
    host.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------- 업로드 ---------- */
  function bindUpload() {
    var input = document.getElementById("sFiles");
    var zone = document.getElementById("sUploadZone");
    var listEl = document.getElementById("sFileList");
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
        pendingFiles.push({ name: f.name, size: (f.size / 1024).toFixed(0) + " KB", type: "설명서" });
      });
      sync(); input.value = "";
    });

    ["dragover", "dragenter"].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add("is-drag"); });
    });
    ["dragleave", "drop"].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove("is-drag"); });
    });
    zone.addEventListener("drop", function (e) {
      Array.prototype.forEach.call(e.dataTransfer.files || [], function (f) {
        pendingFiles.push({ name: f.name, size: (f.size / 1024).toFixed(0) + " KB", type: "설명서" });
      });
      sync();
    });
  }

  /* ---------- 필터 & 탭 ---------- */
  function bindFilters() {
    var box = document.getElementById("supplyFilters");
    if (!box) return;
    box.querySelectorAll("[data-field]").forEach(function (b) {
      b.addEventListener("click", function () {
        box.querySelectorAll("[data-field]").forEach(function (x) {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
        state.field = b.getAttribute("data-field");
        renderList();
      });
    });
  }

  function bindTabEvents() {
    document.querySelectorAll("[data-goto-tab]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = document.getElementById("tab-" + b.getAttribute("data-goto-tab"));
        if (t) t.click();
      });
    });
    var tabCompare = document.getElementById("tab-compare");
    if (tabCompare) tabCompare.addEventListener("click", function () { setTimeout(drawCharts, 40); });
    var tabList = document.getElementById("tab-list");
    if (tabList) tabList.addEventListener("click", function () {
      document.getElementById("detailView").hidden = true;
    });

    var reset = document.getElementById("compareReset");
    if (reset) {
      reset.addEventListener("click", function () {
        state.selected = [];
        renderList();
        renderCompareChips();
        drawCharts();
      });
    }

    var hash = (location.hash || "").replace("#", "");
    if (hash === "register") {
      var t = document.getElementById("tab-register");
      if (t) setTimeout(function () { t.click(); }, 60);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    fillSelects();
    renderList();
    renderCompareChips();
    bindFilters();
    bindUpload();
    bindTabEvents();

    var form = document.getElementById("supplyForm");
    if (form) form.addEventListener("submit", submitSupply);

    /* 기본 비교 대상 2건 */
    var all = TM.store.supplies();
    if (all.length >= 2) {
      state.selected = [all[0].id, all[1].id];
      renderCompareChips();
    }
  });
})();
