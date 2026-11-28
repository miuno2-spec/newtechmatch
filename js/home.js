/* ============================================================
   TechMatch — 홈(랜딩) 페이지 스크립트
   ============================================================ */
(function () {
  "use strict";

  var engine = TM.engine;

  /* ---------- 매칭 가중치 바 ---------- */
  function renderWeights() {
    var el = document.getElementById("weightBars");
    if (!el) return;
    var meta = {
      tech: { label: "기술 적합도", cls: "" },
      industry: { label: "산업 적용성", cls: "" },
      maturity: { label: "기술성숙도 적합성", cls: "bar-fill--teal" },
      market: { label: "시장성", cls: "bar-fill--teal" },
      business: { label: "사업성", cls: "bar-fill--violet" },
      condition: { label: "협력 조건 적합성", cls: "bar-fill--warn" }
    };
    el.innerHTML = Object.keys(engine.WEIGHTS).map(function (k) {
      var w = engine.WEIGHTS[k];
      var m = meta[k] || { label: k, cls: "" };
      return '<div class="bar-item">' +
        '<div class="bar-item__top"><span style="color:#c3d3f7">' + m.label + '</span><b style="color:#fff">' + w + '%</b></div>' +
        '<div class="bar-track" style="background:#1f2941">' +
          '<div class="bar-fill ' + m.cls + '" style="width:' + w + '%"></div>' +
        '</div>' +
      '</div>';
    }).join("");
  }

  /* ---------- 최근 수요 + 1순위 매칭 ---------- */
  function renderRecent() {
    var tbody = document.getElementById("recentRows");
    if (!tbody) return;

    var demands = TM.store.demands().slice(0, 6);
    var supplies = TM.store.supplies();

    if (!demands.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty">등록된 기술수요가 없습니다.</td></tr>';
      return;
    }

    var rows = demands.map(function (d) {
      var top = engine.run(d, supplies)[0];
      var dg = TM.store.diagnoses().filter(function (x) { return x.id === d.diagnosisId; })[0];
      var badgeCls = d.status === "매칭완료" ? "badge--ok"
        : d.status === "AI분석완료" ? "badge--brand" : "badge--warn";

      var topCell = top
        ? '<div class="t-title" style="font-size:.86rem;max-width:280px;white-space:normal">' + TM.esc(shortTitle(top.supplyTitle)) + "</div>" +
          '<div class="t-sub">' + TM.esc(top.university) + " · TRL " + top.trl + "</div>"
        : '<span style="color:var(--muted)">-</span>';

      var scoreCell = top
        ? '<span class="badge ' + top.gradeClass + '" style="font-size:.8rem">' + top.score.toFixed(1) + "</span>"
        : "-";

      return "<tr>" +
        '<td><div class="t-title">' + TM.esc(d.company) + "</div>" +
          '<div class="t-sub" style="max-width:280px;white-space:normal">' + TM.esc(shortTitle(d.title)) + "</div></td>" +
        '<td><span class="badge badge--outline">' + TM.esc(d.industry) + "</span></td>" +
        "<td>" + (dg
          ? '<span class="badge badge--violet">전문가 진단</span>'
          : '<span class="badge badge--outline">' + (d.source === "ai" ? "AI 초안" : "기업 직접") + "</span>") + "</td>" +
        "<td>" + topCell + "</td>" +
        '<td style="text-align:right">' + scoreCell + "</td>" +
        '<td><span class="badge ' + badgeCls + '">' + TM.esc(d.status) + "</span></td>" +
      "</tr>";
    }).join("");

    tbody.innerHTML = rows;
  }

  function shortTitle(t) {
    t = String(t || "");
    return t.length > 42 ? t.slice(0, 41) + "…" : t;
  }

  /* ---------- FAQ ---------- */
  var FAQ = [
    {
      q: "기존 기술거래 플랫폼과 무엇이 다른가요?",
      a: "기존 플랫폼은 공급기술 목록을 검색하는 방식입니다. 테크매치는 기술이전거래 전문가의 현장 수요진단을 먼저 수행해 기업이 호소하는 증상과 실제 기술 요구를 분리하고, 그 결과를 바탕으로 작성된 신청서를 AI가 구조화합니다. 즉 탐색이 아니라 진단이 출발점입니다."
    },
    {
      q: "수요신청서와 공급기술설명서는 누가 작성하나요?",
      a: "기업과 TLO가 직접 작성하는 것을 원칙으로 합니다. 다만 양측 모두 핵심 키워드와 간단한 입력만으로 AI 초안을 생성해 활용할 수 있으며, 기존에 작성한 문서(PDF·DOCX·HWP)를 업로드하는 방식도 지원합니다."
    },
    {
      q: "AI는 공급기술을 어떤 기준으로 평가하나요?",
      a: "기술성, 기술성숙도(TRL), 시장성, 사업성 4개 축으로 평가합니다. 각 축은 점수와 함께 산출 근거 서술을 제공하며, TRL은 검증 근거(파일럿 운전, 시험성적서 등)의 구체성에 따라 보정됩니다."
    },
    {
      q: "매칭 점수는 어떻게 계산되나요?",
      a: "기술 적합도 36%, 산업 적용성 14%, 기술성숙도 적합성 14%, 시장성 12%, 사업성 12%, 협력 조건 적합성 12%의 가중합으로 산출합니다. 80점 이상 A등급(즉시 검토 권장), 68점 이상 B등급(조건 협의)으로 구분하며, 모든 점수에 산출 근거와 리스크를 함께 제공합니다."
    },
    {
      q: "이 사이트에서 실제 계약까지 진행되나요?",
      a: "아닙니다. 본 사이트는 서비스 구조와 AI 분석·매칭 화면을 확인하기 위한 시연 데모입니다. 기업·대학·기술 정보는 모두 가상 데이터이며, 등록한 문서는 사용 중인 브라우저에만 저장됩니다. 실제 계약·기술이전의 법적 효력이 없습니다."
    },
    {
      q: "왜 기술수요기업을 '연구역량을 갖춘' 중소기업으로 한정하나요?",
      a: "기술이전은 도입 이후 자체적으로 공정을 운영·개선할 역량이 필요합니다. 연구소나 연구부서를 보유한 기업을 전제로 진단·매칭을 설계하면, 기술 적용 후 사후 개선까지 이어질 가능성이 높아집니다. 연구 인력이 없는 기업은 별도 컨설팅 트랙으로 안내합니다."
    }
  ];

  function renderFaq() {
    var host = document.getElementById("faqList");
    if (!host) return;
    host.innerHTML = FAQ.map(function (item, i) {
      return '<details class="card card--flat" style="padding:0;overflow:hidden"' + (i === 0 ? " open" : "") + ">" +
        '<summary style="cursor:pointer;padding:18px 22px;font-weight:700;color:var(--ink);font-size:.96rem;list-style:none;display:flex;justify-content:space-between;gap:14px;align-items:center">' +
          "<span>" + TM.esc(item.q) + "</span>" +
          '<span aria-hidden="true" style="color:var(--muted);font-size:1.1rem;flex:0 0 auto">+</span>' +
        "</summary>" +
        '<div style="padding:0 22px 20px;font-size:.9rem;line-height:1.72;color:var(--body)">' + TM.esc(item.a) + "</div>" +
      "</details>";
    }).join("");

    host.querySelectorAll("details").forEach(function (d) {
      d.addEventListener("toggle", function () {
        var icon = d.querySelector("summary span:last-child");
        if (icon) icon.textContent = d.open ? "−" : "+";
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderWeights();
    renderRecent();
    renderFaq();
  });
})();
