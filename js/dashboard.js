/* ============================================================
   TechMatch — 대시보드
   ============================================================ */
(function () {
  "use strict";

  var engine = TM.engine;
  var charts = {};

  function shorten(t, n) {
    t = String(t || "");
    return t.length > n ? t.slice(0, n - 1) + "…" : t;
  }

  /* ---------- KPI ---------- */
  function renderKpi() {
    var host = document.getElementById("kpiGrid");
    if (!host) return;

    var demands = TM.store.demands();
    var supplies = TM.store.supplies();
    var diagnoses = TM.store.diagnoses();

    /* 전체 매칭 실행 */
    var allMatches = [];
    demands.forEach(function (d) {
      var top = engine.run(d, supplies)[0];
      if (top) allMatches.push({ demand: d, top: top });
    });

    var aCount = allMatches.filter(function (x) { return x.top.grade === "A"; }).length;
    var avgTop = allMatches.length
      ? allMatches.reduce(function (a, x) { return a + x.top.score; }, 0) / allMatches.length
      : 0;

    var completed = allMatches.filter(function (x) { return x.demand.status === "매칭완료"; }).length;
    var matchRate = demands.length ? Math.round((completed / demands.length) * 100) : 0;
    var univs = {};
    supplies.forEach(function (s) { univs[s.university] = true; });
    var experts = {};
    diagnoses.forEach(function (d) { experts[d.expertId] = true; });

    host.innerHTML = [
      { label: "등록 기술수요", value: demands.length, unit: "건", meta: "이 중 진단 기반 " + diagnoses.length + "건", icon: "doc", color: "#2b59ff" },
      { label: "등록 공급기술", value: supplies.length, unit: "건", meta: Object.keys(univs).length + "개 대학 산학협력단", icon: "cap", color: "#00a37f" },
      { label: "평균 1순위 적합도", value: avgTop.toFixed(1), unit: "점", meta: "A등급 " + aCount + "건", icon: "target", color: "#6b4bff" },
      { label: "매칭 확정률", value: matchRate, unit: "%", meta: "확정 " + completed + "건 / 전체 " + demands.length + "건", icon: "check", color: "#e8a317" }
    ].map(function (k) {
      return '<div class="kpi">' +
        '<div class="kpi__label"><span>' + k.label + '</span>' +
          '<span style="color:' + k.color + ';display:grid;place-items:center">' + TM.icon(k.icon) + "</span>" +
        "</div>" +
        '<div class="kpi__value">' + k.value + "<small>" + k.unit + "</small></div>" +
        '<div style="font-size:.78rem;color:var(--muted)">' + TM.esc(k.meta) + "</div>" +
      "</div>";
    }).join("");

    /* 아이콘 크기 보정 */
    host.querySelectorAll(".kpi__label svg").forEach(function (s) {
      s.style.width = "16px"; s.style.height = "16px";
    });
  }

  /* ---------- 분야별 분포 ---------- */
  function drawFieldChart() {
    var canvas = document.getElementById("fieldChart");
    if (!canvas || typeof Chart === "undefined") return;

    var demands = TM.store.demands();
    var supplies = TM.store.supplies();

    var counts = {};
    TM.fields.forEach(function (f) { counts[f.id] = { d: 0, s: 0, label: f.short }; });
    demands.forEach(function (d) { if (counts[d.field]) counts[d.field].d++; });
    supplies.forEach(function (s) { if (counts[s.field]) counts[s.field].s++; });

    var ids = Object.keys(counts).filter(function (id) { return counts[id].d + counts[id].s > 0; });
    ids.sort(function (a, b) { return (counts[b].d + counts[b].s) - (counts[a].d + counts[a].s); });

    if (charts.field) charts.field.destroy();
    charts.field = new Chart(canvas, {
      type: "bar",
      data: {
        labels: ids.map(function (id) { return counts[id].label; }),
        datasets: [
          {
            label: "기술수요",
            data: ids.map(function (id) { return counts[id].d; }),
            backgroundColor: "#2b59ff",
            borderRadius: 5,
            maxBarThickness: 26
          },
          {
            label: "공급기술",
            data: ids.map(function (id) { return counts[id].s; }),
            backgroundColor: "#00a37f",
            borderRadius: 5,
            maxBarThickness: 26
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: "y",
        scales: {
          x: { beginAtZero: true, ticks: { stepSize: 1, color: "#9aa6bd", font: { size: 10 } }, grid: { color: "#eef2f9" } },
          y: { grid: { display: false }, ticks: { color: "#3d4a61", font: { size: 11, weight: "600" } } }
        },
        plugins: {
          legend: { position: "bottom", labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { size: 10.5 }, color: "#3d4a61" } }
        }
      }
    });
  }

  /* ---------- 평가 점수 분포 ---------- */
  function drawScoreChart() {
    var canvas = document.getElementById("scoreChart");
    if (!canvas || typeof Chart === "undefined") return;
    var supplies = TM.store.supplies().slice(0, 10);

    if (charts.score) charts.score.destroy();
    charts.score = new Chart(canvas, {
      type: "bar",
      data: {
        labels: supplies.map(function (s) { return shorten(s.title, 16); }),
        datasets: [{
          label: "AI 종합 평가",
          data: supplies.map(function (s) { return engine.supplyScore(s).overall; }),
          backgroundColor: supplies.map(function (s) {
            var v = engine.supplyScore(s).overall;
            return v >= 80 ? "#00a37f" : v >= 70 ? "#2b59ff" : v >= 60 ? "#6b4bff" : "#e8a317";
          }),
          borderRadius: 5,
          maxBarThickness: 30
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: "y",
        scales: {
          x: { beginAtZero: true, max: 100, grid: { color: "#eef2f9" }, ticks: { color: "#9aa6bd", font: { size: 10 } } },
          y: { grid: { display: false }, ticks: { color: "#3d4a61", font: { size: 10 } } }
        },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: function (c) { return "종합 " + c.parsed.x + "점"; } } }
        }
      }
    });
  }

  /* ---------- TRL 분포 ---------- */
  function drawTrlChart() {
    var canvas = document.getElementById("trlChart");
    if (!canvas || typeof Chart === "undefined") return;
    var supplies = TM.store.supplies();

    var buckets = [
      { label: "TRL 4 이하", min: 0, max: 4, count: 0 },
      { label: "TRL 5", min: 5, max: 5, count: 0 },
      { label: "TRL 6", min: 6, max: 6, count: 0 },
      { label: "TRL 7", min: 7, max: 7, count: 0 },
      { label: "TRL 8 이상", min: 8, max: 9, count: 0 }
    ];
    supplies.forEach(function (s) {
      var t = Number(s.trl) || 0;
      buckets.forEach(function (b) { if (t >= b.min && t <= b.max) b.count++; });
    });

    if (charts.trl) charts.trl.destroy();
    charts.trl = new Chart(canvas, {
      type: "doughnut",
      data: {
        labels: buckets.map(function (b) { return b.label; }),
        datasets: [{
          data: buckets.map(function (b) { return b.count; }),
          backgroundColor: ["#e8a317", "#6b4bff", "#4c7dff", "#2b59ff", "#00a37f"],
          borderWidth: 2,
          borderColor: "#fff"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "58%",
        plugins: {
          legend: { position: "right", labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { size: 10.5 }, color: "#3d4a61" } }
        }
      }
    });
  }

  /* ---------- 매칭 적합도 ---------- */
  function drawMatchChart() {
    var canvas = document.getElementById("matchChart");
    if (!canvas || typeof Chart === "undefined") return;

    var demands = TM.store.demands();
    var supplies = TM.store.supplies();
    var rows = demands.map(function (d) {
      var top = engine.run(d, supplies)[0];
      return {
        label: shorten(d.company, 12),
        score: top ? top.score : 0,
        diagnosed: d.source === "expert"
      };
    }).sort(function (a, b) { return b.score - a.score; });

    if (charts.match) charts.match.destroy();
    charts.match = new Chart(canvas, {
      type: "bar",
      data: {
        labels: rows.map(function (r) { return r.label; }),
        datasets: [{
          label: "1순위 적합도",
          data: rows.map(function (r) { return r.score; }),
          backgroundColor: rows.map(function (r) { return r.diagnosed ? "#2b59ff" : "#9aa6bd"; }),
          borderRadius: 5,
          maxBarThickness: 34
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { beginAtZero: true, max: 100, grid: { color: "#eef2f9" }, ticks: { color: "#9aa6bd", font: { size: 10 } } },
          x: { grid: { display: false }, ticks: { color: "#6b7891", font: { size: 9.5 }, maxRotation: 40, minRotation: 0 } }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (c) {
                return "적합도 " + c.parsed.y.toFixed(1) + (rows[c.dataIndex].diagnosed ? " · 전문가 진단 기반" : " · 진단 없음");
              }
            }
          }
        }
      }
    });
  }

  /* ---------- 진단 효과 ---------- */
  function renderDiagEffect() {
    var host = document.getElementById("diagEffect");
    if (!host) return;
    var demands = TM.store.demands();
    var supplies = TM.store.supplies();

    var groups = { expert: [], other: [] };
    demands.forEach(function (d) {
      var top = engine.run(d, supplies)[0];
      if (!top) return;
      if (d.source === "expert") groups.expert.push(top.score);
      else groups.other.push(top.score);
    });

    function avg(arr) {
      return arr.length ? arr.reduce(function (a, b) { return a + b; }, 0) / arr.length : 0;
    }

    var eAvg = avg(groups.expert);
    var oAvg = avg(groups.other);
    var diff = eAvg - oAvg;

    host.innerHTML =
      '<div class="grid g2" style="gap:14px;margin-bottom:16px">' +
        '<div style="padding:16px;border:1px solid #dbe3ff;background:var(--brand-050);border-radius:12px">' +
          '<div style="font-size:.78rem;color:var(--brand-600);font-weight:700">전문가 진단 기반</div>' +
          '<div class="mono" style="font-size:1.9rem;font-weight:800;color:var(--ink);letter-spacing:-.04em">' + eAvg.toFixed(1) + "</div>" +
          '<div style="font-size:.76rem;color:var(--muted)">' + groups.expert.length + "건 평균 1순위 적합도</div>" +
        "</div>" +
        '<div style="padding:16px;border:1px solid var(--line);background:var(--bg);border-radius:12px">' +
          '<div style="font-size:.78rem;color:var(--muted);font-weight:700">진단 없이 등록</div>' +
          '<div class="mono" style="font-size:1.9rem;font-weight:800;color:var(--ink);letter-spacing:-.04em">' + oAvg.toFixed(1) + "</div>" +
          '<div style="font-size:.76rem;color:var(--muted)">' + groups.other.length + "건 평균 1순위 적합도</div>" +
        "</div>" +
      "</div>" +
      (diff !== 0
        ? '<div class="callout ' + (diff > 0 ? "callout--ok" : "callout--warn") + '">' + TM.icon(diff > 0 ? "check" : "alert") +
          "<div>진단 기반 신청서가 <strong>" + Math.abs(diff).toFixed(1) + "점 " + (diff > 0 ? "높습니다" : "낮습니다") + "</strong>. " +
          (diff > 0
            ? "과제가 정확히 재정의되어 공급기술과의 정합도가 향상된 결과입니다."
            : "표본이 적어 편차일 수 있습니다. 진단 품질 점검을 권장합니다.") + "</div></div>"
        : '<div class="empty" style="padding:20px">비교할 데이터가 부족합니다.</div>') +
      '<p style="font-size:.78rem;color:var(--muted);margin:12px 0 0">※ 진단 유무는 매칭 점수에 직접 가산되지 않습니다. 진단을 거친 신청서는 요구사항이 구체화되어 결과적으로 정합도가 높아집니다.</p>';
  }

  /* ---------- 상위 기술 ---------- */
  function renderTopSupplies() {
    var host = document.getElementById("topSupplies");
    if (!host) return;

    var demands = TM.store.demands();
    var supplies = TM.store.supplies();
    var tally = {};

    demands.forEach(function (d) {
      var top = engine.run(d, supplies)[0];
      if (top) tally[top.supplyId] = (tally[top.supplyId] || 0) + 1;
    });

    var rows = Object.keys(tally).map(function (id) {
      var s = supplies.filter(function (x) { return x.id === id; })[0];
      return { s: s, n: tally[id] };
    }).filter(function (r) { return r.s; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 5);

    if (!rows.length) {
      host.innerHTML = '<div class="empty" style="padding:20px">데이터가 없습니다.</div>';
      return;
    }

    var max = rows[0].n;
    host.innerHTML = rows.map(function (r, i) {
      return '<div style="display:flex;gap:12px;align-items:center;padding:10px 0;' + (i < rows.length - 1 ? "border-bottom:1px solid var(--line)" : "") + '">' +
        '<span class="rank-chip rank-chip--' + Math.min(3, i + 1) + '">' + (i + 1) + "</span>" +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-weight:700;color:var(--ink);font-size:.85rem;line-height:1.4">' + TM.esc(shorten(r.s.title, 40)) + "</div>" +
          '<div style="font-size:.76rem;color:var(--muted);margin-top:2px">' + TM.esc(shorten(r.s.university, 20)) + " · TRL " + r.s.trl + "</div>" +
          '<div class="bar-track" style="height:4px;margin-top:6px"><div class="bar-fill" style="width:' + (r.n / max * 100) + '%"></div></div>' +
        "</div>" +
        '<span class="badge badge--teal" style="flex:0 0 auto">' + r.n + "회</span>" +
      "</div>";
    }).join("");
  }

  /* ---------- 활동 ---------- */
  function renderActivity() {
    var host = document.getElementById("activityList");
    if (!host) return;

    var items = TM.activity.slice(0, 8);
    var typeMeta = {
      demand: { cls: "badge--brand", label: "수요 접수" },
      analysis: { cls: "badge--violet", label: "AI 분석" },
      diagnosis: { cls: "badge--warn", label: "현장 진단" },
      match: { cls: "badge--ok", label: "매칭 확정" }
    };

    host.innerHTML = items.map(function (it, i) {
      var m = typeMeta[it.type] || { cls: "badge--outline", label: it.type };
      return '<div style="display:flex;gap:12px;align-items:center;padding:11px 0;' + (i < items.length - 1 ? "border-bottom:1px solid var(--line)" : "") + '">' +
        '<span class="mono" style="font-size:.78rem;color:var(--muted);flex:0 0 46px">' + TM.esc(it.date) + "</span>" +
        '<span class="badge ' + m.cls + '" style="flex:0 0 auto">' + m.label + "</span>" +
        '<span style="font-size:.86rem;color:var(--body);flex:1;min-width:0">' + TM.esc(it.label) + "</span>" +
      "</div>";
    }).join("");
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderKpi();
    drawFieldChart();
    drawScoreChart();
    drawTrlChart();
    drawMatchChart();
    renderDiagEffect();
    renderTopSupplies();
    renderActivity();
  });
})();
