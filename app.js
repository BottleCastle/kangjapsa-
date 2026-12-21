/* 강잡사 — 1분 생활·AI 꿀팁 모음
 * data/tips.json 하나만 바꾸고 push 하면 사이트 전체가 자동으로 갱신됩니다.
 */
(function () {
  "use strict";

  var DATA_URL = "data/tips.json";
  var FALLBACK_CATEGORIES = ["전체", "스마트폰·보안", "AI·부업", "추천템"];

  var state = {
    data: null,
    filter: "전체"
  };

  function $(id) { return document.getElementById(id); }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(iso) {
    if (!iso) return "";
    var m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[1] + "." + m[2] + "." + m[3];
    return String(iso);
  }

  function badgeClass(category) {
    if (category === "스마트폰·보안") return "badge--security";
    if (category === "AI·부업") return "badge--ai";
    if (category === "추천템") return "badge--product";
    return "badge--default";
  }

  function getTips() {
    return (state.data && Array.isArray(state.data.tips)) ? state.data.tips : [];
  }
  function getProducts() {
    return (state.data && Array.isArray(state.data.products)) ? state.data.products : [];
  }

  function countFor(category) {
    if (category === "전체") return getTips().length + getProducts().length;
    if (category === "추천템") return getProducts().length;
    return getTips().filter(function (t) { return t.category === category; }).length;
  }

  function renderFilters() {
    var nav = $("filters");
    var cats = (state.data && Array.isArray(state.data.categories) && state.data.categories.length)
      ? state.data.categories
      : FALLBACK_CATEGORIES;
    nav.innerHTML = "";
    cats.forEach(function (cat) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-chip" + (cat === state.filter ? " is-active" : "");
      btn.setAttribute("aria-pressed", cat === state.filter ? "true" : "false");
      btn.innerHTML =
        '<span class="filter-name">' + escapeHtml(cat) + "</span>" +
        '<span class="filter-count">' + countFor(cat) + "</span>";
      btn.addEventListener("click", function () {
        if (state.filter === cat) return;
        state.filter = cat;
        render();
      });
      nav.appendChild(btn);
    });
  }

  function tipCardHtml(tip) {
    var cat = tip.category || "";
    var items = Array.isArray(tip.summary) ? tip.summary : [];
    var list = items.map(function (item) {
      var label = "";
      var text = "";
      if (item && typeof item === "object") {
        label = item.label || "";
        text = item.text || "";
      } else {
        text = String(item || "");
      }
      return (
        "<li>" +
          '<span class="check" aria-hidden="true">✓</span>' +
          '<span class="summary-body">' +
            (label ? '<span class="summary-label">' + escapeHtml(label) + "</span>" : "") +
            (text ? '<span class="summary-text">' + escapeHtml(text) + "</span>" : "") +
          "</span>" +
        "</li>"
      );
    }).join("");

    return (
      '<article class="card card-tip" data-category="' + escapeHtml(cat) + '" data-id="' + escapeHtml(tip.id || "") + '">' +
        '<div class="card-top">' +
          '<span class="badge ' + badgeClass(cat) + '">' + escapeHtml(cat) + "</span>" +
          (tip.date ? '<span class="card-date">' + escapeHtml(formatDate(tip.date)) + "</span>" : "") +
        "</div>" +
        '<div class="card-head">' +
          (tip.icon ? '<span class="card-icon" aria-hidden="true">' + escapeHtml(tip.icon) + "</span>" : "") +
          '<h2 class="card-title">' + escapeHtml(tip.title || "") + "</h2>" +
        "</div>" +
        (list ? '<ul class="summary">' + list + "</ul>" : "") +
        (tip.source ? '<p class="card-source">' + escapeHtml(tip.source) + "</p>" : "") +
      "</article>"
    );
  }

  function productCardHtml(p) {
    var cat = p.category || "추천템";
    var note = p.note || "기준가 · 가격 변동 가능";
    var ctaLabel = p.cta_label || "";
    if (!ctaLabel && p.url) {
      ctaLabel = (/naver\.me|naver\.com/i.test(p.url)) ? "네이버에서 현재가 확인" : "쿠팡에서 현재가 확인";
    }
    var cta = p.url
      ? '<a class="cta" href="' + escapeHtml(p.url) + '" target="_blank" rel="sponsored nofollow noopener noreferrer">' + escapeHtml(ctaLabel) + ' <span aria-hidden="true">→</span></a>'
      : "";
    return (
      '<article class="card card-product" data-category="' + escapeHtml(cat) + '" data-id="' + escapeHtml(p.id || "") + '">' +
        '<div class="card-top">' +
          '<span class="badge ' + badgeClass(cat) + '">' + escapeHtml(cat) + "</span>" +
          (p.date ? '<span class="card-date">' + escapeHtml(formatDate(p.date)) + " 기준</span>" : "") +
        "</div>" +
        '<div class="card-head">' +
          (p.icon ? '<span class="card-icon" aria-hidden="true">' + escapeHtml(p.icon) + "</span>" : "") +
          '<h2 class="card-title">' + escapeHtml(p.title || "") + "</h2>" +
        "</div>" +
        (p.description ? '<p class="product-desc">' + escapeHtml(p.description) + "</p>" : "") +
        '<div class="product-bottom">' +
          '<div class="price-block">' +
            (p.price ? '<span class="price">' + escapeHtml(p.price) + "</span>" : "") +
            '<span class="price-note">' + escapeHtml(note) + "</span>" +
          "</div>" +
          cta +
        "</div>" +
      "</article>"
    );
  }

  function renderCards() {
    var container = $("cards");
    var empty = $("empty");
    var html = "";
    var count = 0;

    if (state.filter === "전체") {
      // 최신 꿀팁이 위로 오도록 날짜 내림차순 정렬
      var tips = getTips().slice().sort(function (a, b) {
        return String(b.date || "").localeCompare(String(a.date || ""));
      });
      tips.forEach(function (t) { html += tipCardHtml(t); count++; });
      getProducts().forEach(function (p) { html += productCardHtml(p); count++; });
    } else if (state.filter === "추천템") {
      getProducts().forEach(function (p) { html += productCardHtml(p); count++; });
    } else {
      getTips()
        .filter(function (t) { return t.category === state.filter; })
        .forEach(function (t) { html += tipCardHtml(t); count++; });
    }

    container.innerHTML = html;
    empty.hidden = count !== 0;
  }

  function renderHeader() {
    var site = (state.data && state.data.site) || {};
    if (site.disclosure) {
      var el = $("disclosure-text");
      // 최상단 고지 문구는 항상 정확한 문구를 유지합니다.
      if (el && !el.textContent.trim()) el.textContent = site.disclosure;
    }
    var updated = (state.data && (state.data.updated_at || state.data.updated)) || "";
    var dateEl = $("updated-date");
    if (dateEl && updated) dateEl.textContent = formatDate(updated);
  }

  function render() {
    renderFilters();
    renderCards();
  }

  function showError() {
    $("error").hidden = false;
    $("cards").innerHTML = "";
    $("filters").innerHTML = "";
  }

  function load() {
    // 매번 새 데이터를 받아오도록 캐시를 피합니다. (한 번 열면 최신 tips.json 반영)
    var url = DATA_URL + "?t=" + Date.now();
    fetch(url, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        state.data = data || {};
        renderHeader();
        render();
      })
      .catch(function (err) {
        if (window.console && console.error) console.error("tips.json load failed:", err);
        showError();
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", load);
  } else {
    load();
  }
})();
