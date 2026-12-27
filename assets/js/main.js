async function fetchJSON(path) {
  const res = await fetch(path, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
  return res.json();
}

function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

function safeText(s) {
  return String(s ?? "").replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  }[m]));
}

function setYear() {
  const y = document.getElementById("year");
  if (y) y.textContent = String(new Date().getFullYear());
}

function setupMobileNav() {
  const btn = document.querySelector(".nav-toggle");
  const menu = document.getElementById("nav-menu");
  if (!btn || !menu) return;

  btn.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
  });
  // 같은 페이지 안의 링크(#students 등)를 눌러도 모바일 메뉴가 닫히도록
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a") && menu.classList.contains("open")) {
      menu.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("open")) {
      menu.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
      btn.focus();
    }
  });
}

// 헤더 오른쪽 끝 해/달 버튼: 라이트 ↔ 다크 전환, 선택은 브라우저에 저장
// (처음 방문 시 테마는 각 페이지 <head>의 짧은 스크립트가 OS 설정을 보고 먼저 정함)
function setupThemeToggle() {
  const nav = document.querySelector(".nav");
  if (!nav) return;
  const root = document.documentElement;
  if (!root.dataset.theme) root.dataset.theme = "light";

  const btn = el("button", "theme-toggle",
    '<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
    '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>');
  btn.type = "button";
  const headerLogo = document.querySelector(".brand-mark img");
  const label = () => {
    const dark = root.dataset.theme === "dark";
    btn.title = dark ? "Light mode" : "Dark mode";
    btn.setAttribute("aria-label", btn.title);
    btn.setAttribute("aria-pressed", String(dark));
    if (headerLogo) {
      headerLogo.src = dark
        ? "assets/img/acalab-logo-header-dark.png?v=20261227-18"
        : "assets/img/acalab-logo-header.png?v=20261227-5";
    }
  };
  btn.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) { /* 저장 불가(사생활 보호 모드 등)면 이번 페이지에만 적용 */ }
    label();
  });
  label();
  const menu = document.getElementById("nav-menu");
  if (menu) menu.after(btn); else nav.appendChild(btn);
}

function applySiteBranding(site) {
  const mark = document.getElementById("brandMark");
  const name = document.getElementById("brandName");
  if (mark) mark.textContent = site.lab.shortName || "ACA";
  if (name) name.textContent = site.lab.name || "Algorithm, Circuits, Architecture";

  const footerOrg = document.getElementById("footerOrg");
  const footerLabName = document.getElementById("footerLabName");
  if (footerOrg) footerOrg.textContent = site.lab.org || site.lab.name || "";
  if (footerLabName) footerLabName.textContent = site.lab.name || "";

  const footerLinks = document.getElementById("footerLinks");
  if (footerLinks && Array.isArray(site.footerLinks)) {
    footerLinks.innerHTML = "";
    site.footerLinks.forEach((l) => {
      const a = el("a", "", safeText(l.label));
      a.href = l.href;
      if (/^https?:\/\//.test(l.href)) { a.target = "_blank"; a.rel = "noopener"; }
      footerLinks.appendChild(a);
    });
  }
}

function renderHero(site) {
  const { lab, hero } = site;

  const kicker = document.getElementById("heroKicker");
  const title = document.getElementById("heroTitle");
  const lead = document.getElementById("heroLead");
  const badge = document.getElementById("heroBadge");
  const note = document.getElementById("heroNote");

  if (kicker) kicker.textContent = lab.kicker || "";
  if (title) title.textContent = lab.name || "";
  if (lead) lead.textContent = lab.lead || "";
  if (badge) badge.textContent = lab.heroBadge || "Highlights";
  if (note) note.textContent = lab.heroNote || "";

  const chips = document.getElementById("heroChips");
  if (chips) {
    chips.innerHTML = "";
    (lab.keywords || []).forEach((k) => chips.appendChild(el("li", "", safeText(k))));
  }

  const cta = document.getElementById("heroCta");
  if (cta) {
    cta.innerHTML = "";
    (hero.cta || []).forEach((c) => {
      const a = el("a", `btn ${c.style === "primary" ? "primary" : ""}`, safeText(c.label));
      a.href = c.href;
      cta.appendChild(a);
    });
  }

  const stats = document.getElementById("heroStats");
  if (stats) {
    stats.innerHTML = "";
    (hero.stats || []).forEach((s) => {
      const box = el("div", "stat");
      box.appendChild(el("div", "stat-num", safeText(s.value)));
      box.appendChild(el("div", "stat-label", safeText(s.label)));
      stats.appendChild(box);
    });
  }

  const hg = document.getElementById("highlightsGrid");
  if (hg) {
    hg.innerHTML = "";
    (hero.highlights || []).forEach((h) => {
      if (!h.img) return;
      
      const link = document.createElement("a");
      link.href = h.id ? `research.html#${h.id}` : "research.html";
      link.className = "highlight-link";
      link.dataset.highlight = h.title || "";
      link.setAttribute("aria-label", `${h.title || "Research"} 연구 보기`);

      // 라이트 모드용 그림(imgLight)이 있으면 두 장을 넣고 CSS가 테마에 맞는 한 장만 보여준다
      const variants = h.imgLight ? [[h.imgLight, "theme-img-light"], [h.img, "theme-img-dark"]] : [[h.img, ""]];
      variants.forEach(([src, cls]) => {
        const img = document.createElement("img");
        img.src = src;
        img.alt = h.title;
        img.className = ("highlight-img-only " + cls).trim();
        img.loading = "lazy";
        img.decoding = "async";
        link.appendChild(img);
      });
      hg.appendChild(link);
    });
  }
}

// ===== Research 팝업 (홈 하이라이트와 Research 카드가 같이 씀) =====
// 내용은 모두 data/research.json에서 온다. "highlight" 값이 분류(AI Accelerator 등)다.
// 태그(테두리 칩, 예: Algorithm co-design). 학회 배지(venues)는 데이터에만 두고 화면에는 안 보임
function researchVenuesHtml(it) {
  const t = (it.tags || []).map((x) => `<span class="rs-tag">${safeText(x)}</span>`).join("");
  return t ? `<span class="rs-venues">${t}</span>` : "";
}

function researchBodyHtml(it) {
  if (it.kind === "topic") {
    const pts = (it.points || []).map((x) => `<li>${safeText(x)}</li>`).join("");
    const rel = (it.related || []).map((r) => `<li><button type="button" class="rh-goto" data-goto="${r.idx}">${safeText(r.name)} →</button></li>`).join("");
    return `<p class="rh-lead">${safeText(it.desc || "")}</p>
      ${pts ? `<h4 class="rh-sub">What we do</h4><ul class="rh-list">${pts}</ul>` : ""}
      ${rel ? `<h4 class="rh-sub">Related research</h4><ul class="rh-list rh-related">${rel}</ul>` : ""}`;
  }
  const li = (arr) => (arr || []).map((x) => `<li>${safeText(x)}</li>`).join("");
  const summary = li(it.summary);
  const refs = li(it.refs);
  return `${researchVenuesHtml(it)}
    ${summary ? `<h4 class="rh-sub">Summary</h4><ul class="rh-list">${summary}</ul>` : `<p class="muted">${safeText(it.caption || "")}</p>`}
    ${refs ? `<h4 class="rh-sub">Reference</h4><ul class="rh-list rh-refs">${refs}</ul>` : ""}`;
}

let researchModal = null;
function getResearchModal() {
  if (researchModal) return researchModal;

  const modal = el("div", "rh-modal");
  modal.setAttribute("aria-hidden", "true");
  modal.innerHTML = `
    <div class="rh-backdrop" data-close="1"></div>
    <div class="rh-panel" role="dialog" aria-modal="true" aria-labelledby="rhTitle">
      <div class="rh-top">
        <div class="rh-kicker"><span id="rhCategory"></span><span class="rh-count" id="rhCount"></span></div>
        <button class="rh-close" type="button" aria-label="닫기" data-close="1">×</button>
      </div>
      <div class="rh-slide" id="rhSlide">
        <div class="rh-media"><img id="rhImg" alt="" /></div>
        <div class="rh-text">
          <div class="rh-group" id="rhGroup"></div>
          <h3 class="rh-title" id="rhTitle"></h3>
          <div class="rh-body" id="rhBody"></div>
          <a class="rh-more" id="rhMore" href="research.html"></a>
        </div>
      </div>
      <div class="rh-nav">
        <button class="rh-arrow" id="rhPrev" type="button" aria-label="이전 연구">←</button>
        <div class="rh-dots" id="rhDots"></div>
        <button class="rh-arrow" id="rhNext" type="button" aria-label="다음 연구">→</button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  const $ = (id) => modal.querySelector("#" + id);
  const slide = $("rhSlide");
  const panel = modal.querySelector(".rh-panel");
  let items = [];
  let current = 0;
  let lastFocus = null;

  const show = (idx, animate) => {
    current = (idx + items.length) % items.length;
    const it = items[current];
    $("rhImg").src = it.img;
    $("rhImg").alt = it.name || it.title || "";
    $("rhGroup").textContent = it.kicker || it.group || "";
    $("rhTitle").textContent = it.name || it.title || "";
    $("rhBody").innerHTML = researchBodyHtml(it);
    $("rhCount").textContent = items.length > 1 ? `${current + 1} / ${items.length}` : "";
    [...$("rhDots").children].forEach((d, i) => d.classList.toggle("active", i === current));
    panel.scrollTop = 0;
    if (animate) {
      slide.classList.remove("rh-enter");
      void slide.offsetWidth; // 애니메이션 다시 시작
      slide.classList.add("rh-enter");
    }
  };

  // category: 위쪽에 보일 분류 이름, list: 보여줄 연구들, more: {href, label} (없으면 링크 숨김)
  const open = (category, list, startIdx, opener, more) => {
    items = list;
    lastFocus = opener || document.activeElement;
    $("rhCategory").textContent = category;
    const moreEl = $("rhMore");
    moreEl.hidden = !more;
    if (more) { moreEl.href = more.href; moreEl.textContent = more.label; }
    const dots = $("rhDots");
    dots.innerHTML = "";
    items.forEach((_, i) => {
      const b = el("button", "rh-dot");
      b.type = "button";
      b.setAttribute("aria-label", `${i + 1}번째 연구`);
      b.addEventListener("click", () => show(i, true));
      dots.appendChild(b);
    });
    modal.classList.toggle("single", items.length < 2);
    show(startIdx || 0, false);
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    modal.querySelector(".rh-close").focus();
  };

  const close = () => {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };

  modal.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) close();
  });
  $("rhMore").addEventListener("click", close);
  $("rhBody").addEventListener("click", (e) => {
    const g = e.target.closest("[data-goto]");
    if (g) show(Number(g.dataset.goto), true);
  });
  $("rhPrev").addEventListener("click", () => show(current - 1, true));
  $("rhNext").addEventListener("click", () => show(current + 1, true));
  document.addEventListener("keydown", (e) => {
    if (!modal.classList.contains("open")) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft" && items.length > 1) show(current - 1, true);
    else if (e.key === "ArrowRight" && items.length > 1) show(current + 1, true);
  });
  // 휴대폰: 좌우로 밀어서 넘기기
  let touchX = null;
  slide.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  slide.addEventListener("touchend", (e) => {
    if (touchX === null || items.length < 2) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1), true);
  });

  researchModal = { open };
  return researchModal;
}

// 홈 하단 Research Highlights: 누르면 그 분류의 연구를 팝업으로
function initHighlightModal(research) {
  const grid = document.getElementById("highlightsGrid");
  if (!grid || !Array.isArray(research)) return;
  grid.addEventListener("click", (e) => {
    const link = e.target.closest(".highlight-link");
    if (!link || !link.dataset.highlight) return;
    const cat = link.dataset.highlight;
    const items = research.filter((r) => r.highlight === cat);
    if (!items.length) return; // 연구가 없으면 그냥 Research 페이지로 이동
    e.preventDefault();
    getResearchModal().open(cat, items, 0, link, { href: link.getAttribute("href"), label: "View all in Research →" });
  });
}

// Research 페이지: 분류(Algorithm / Circuits / Architecture) 그림을 세로로 놓고,
// 박스에 마우스를 올리면 연구 키워드 가지(ASIC, ANNS, VLA 등, data/site.json의 branches)가 뻗는다.
// 가지를 누르면 팝업: 첫 장은 그 키워드 소개, 다음 장부터 관련 연구(research.json의 topics에 그 키워드가 있는 것).
function renderResearchPage(research, site) {
  const wrap = document.getElementById("researchCats");
  if (!wrap || !Array.isArray(research)) return;

  const cats = ((site && site.hero && site.hero.highlights) || [])
    .map((h) => ({ ...h, items: research.filter((r) => r.highlight === h.title) }))
    .filter((c) => c.items.length || (c.branches || []).length);

  wrap.innerHTML = "";
  cats.forEach((c) => {
    const row = el("section", "rt-row");
    row.id = c.id || "";
    row.innerHTML = `
      <div class="rt-visual">${c.imgLight
        ? `<img class="theme-img-light" src="${safeText(c.imgLight)}" alt="${safeText(c.title)}" loading="lazy" decoding="async"><img class="theme-img-dark" src="${safeText(c.img || "")}" alt="" loading="lazy" decoding="async">`
        : `<img src="${safeText(c.img || "")}" alt="${safeText(c.title)}" loading="lazy" decoding="async">`}</div>
      <div class="rt-side">
        <div class="rt-head">
          <h2>${safeText(c.title)}</h2>
          <p>${safeText(c.desc || "")}</p>
          <span class="rt-hint" aria-hidden="true">Hover to explore</span>
        </div>
        <ul class="rt-branches"></ul>
      </div>`;
    const ul = row.querySelector(".rt-branches");
    (c.branches || []).forEach((b, bi) => {
      const li = el("li", "rt-branch");
      li.style.setProperty("--i", bi);
      const link = el("a", "rt-node");
      const qs = new URLSearchParams({ cat: c.id || "", topic: b.name || "" });
      link.href = `research-detail.html?${qs.toString()}`;
      link.target = "_blank";
      link.rel = "noopener";
      link.innerHTML = `
        <span class="rt-node-name">${safeText(b.name)}</span>
        <span class="rt-node-sub">${safeText(b.desc || "")}</span>
        <span class="rt-arrow" aria-hidden="true">→</span>`;
      li.appendChild(link);
      ul.appendChild(li);
    });
    row.addEventListener("mouseenter", () => {
      const active = document.activeElement;
      const activeRow = active && active.closest(".rt-row");
      if (activeRow && activeRow !== row) active.blur();
    });
    wrap.appendChild(row);
  });

  if (location.hash) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView();
  }
}
function renderResearchDetailPage(research, site) {
  const root = document.getElementById("researchDetailRoot");
  if (!root) return;

  const highlights = (site && site.hero && site.hero.highlights) || [];
  const allTopics = [];
  highlights.forEach((h) => {
    (h.branches || []).forEach((b) => {
      allTopics.push({ cat: h, branch: b });
    });
  });

  const params = new URLSearchParams(location.search);
  const reqTopic = (params.get("topic") || "").trim().toLowerCase();
  const reqCat = (params.get("cat") || "").trim().toLowerCase();

  let current = allTopics.find((t) => (t.branch.name || "").toLowerCase() === reqTopic);
  if (!current && reqCat) {
    current = allTopics.find((t) => (t.cat.id || "").toLowerCase() === reqCat);
  }
  if (!current) current = allTopics[0];
  if (!current) {
    root.innerHTML = `<p class="muted">No research topic found.</p>`;
    return;
  }

  const { cat, branch } = current;
  document.title = `${branch.name} | Research | ACA Lab`;

  const rel = (Array.isArray(research) ? research : [])
    .filter((r) => (r.topics || []).includes(branch.name))
    .sort((x, y) => (y.highlight === cat.title) - (x.highlight === cat.title));

  // Topic switcher tabs (all 6 topics, underline style matching Publications/Gallery)
  const tabsHtml = allTopics.map((t) => {
    const active = t.branch.name === branch.name;
    const qs = new URLSearchParams({ cat: t.cat.id || "", topic: t.branch.name || "" });
    return `<a class="seg-btn${active ? " active" : ""}" href="research-detail.html?${qs.toString()}"${active ? ' aria-current="page"' : ""}>${safeText(t.branch.name)}</a>`;
  }).join("");

  // What we do bullets
  const ptsHtml = (branch.points || []).map((p) => `<li>${safeText(p)}</li>`).join("");

  // Related projects stacked cleanly on one page
  const projectsHtml = rel.length
    ? rel.map((r, idx) => {
        const title = r.name || r.title || "";
        const imgSrc = r.img || r.thumb || "";
        const summaryHtml = Array.isArray(r.summary) && r.summary.length
          ? `<ul class="rd-list">${r.summary.map((s) => `<li>${safeText(s)}</li>`).join("")}</ul>`
          : (r.caption ? `<p class="muted">${safeText(r.caption)}</p>` : "");
        const refsHtml = Array.isArray(r.refs) && r.refs.length
          ? `<div class="rd-sub">Reference</div><ul class="rd-refs">${r.refs.map((ref) => `<li>${safeText(ref)}</li>`).join("")}</ul>`
          : "";
        return `
          <article class="rd-project">
            <div class="rd-project-head">
              <div class="rd-project-meta">
                <span class="rd-idx">${String(idx + 1).padStart(2, "0")}</span>
                ${r.group ? `<span class="rd-group">${safeText(r.group)}</span>` : ""}
              </div>
              <h3 class="rd-project-title">${safeText(title)}</h3>
              ${researchVenuesHtml(r)}
            </div>
            <div class="rd-project-grid${imgSrc ? "" : " rd-no-media"}">
              ${imgSrc ? `<figure class="rd-media"><img src="${safeText(imgSrc)}" alt="${safeText(title)}" loading="lazy" decoding="async" /></figure>` : ""}
              <div class="rd-project-body">
                <div class="rd-sub">Summary</div>
                ${summaryHtml}
                ${refsHtml}
              </div>
            </div>
          </article>`;
      }).join("")
    : `<div class="rd-empty">
         <p class="muted">Hardware prototypes and evaluation platforms under <strong>${safeText(branch.name)}</strong> support our ongoing accelerator projects across the lab.</p>
         <a class="link" href="publications.html">View related publications →</a>
       </div>`;

  root.innerHTML = `
    <div class="rd-breadcrumb">
      <a class="rd-back" href="research.html">← Back to Research</a>
      <span class="rd-sep" aria-hidden="true">/</span>
      <span class="rd-cat-label">${safeText(cat.title)}</span>
    </div>

    <div class="page-head">
      <h1>${safeText(branch.name)}</h1>
      ${branch.desc ? `<p class="muted">${safeText(branch.desc)}</p>` : ""}
    </div>

    <nav class="filters rd-tabs" aria-label="Research topics">
      <div class="seg">${tabsHtml}</div>
    </nav>

    ${ptsHtml ? `
      <section class="rd-section rd-overview">
        <h2 class="rd-section-title">What We Do</h2>
        <ul class="rd-overview-list">${ptsHtml}</ul>
      </section>` : ""}

    <section class="rd-section rd-projects">
      <div class="rd-section-head">
        <h2 class="rd-section-title">Featured Projects</h2>
        ${rel.length ? `<span class="muted small">${rel.length} project${rel.length > 1 ? "s" : ""}</span>` : ""}
      </div>
      <div class="rd-project-list">${projectsHtml}</div>
    </section>
  `;
}
function renderNews(news) {
  const list = document.getElementById("newsList");
  if (!list) return;

  list.innerHTML = "";
  const SHOW = 10; // 처음엔 최근 10개만, 나머지는 "More news"로 펼침
  news.forEach((n, idx) => {
    const card = el("article", "card glass news-card");

    // desc 안에 포함된 날짜([YYYY-MM-DD])를 분리해서 날짜/내용을 독립적으로 사용
    let raw = n.desc || "";
    let dateText = "";
    let bodyHtml = raw;

    const m = raw.match(/^<b>\[(.*?)\]<\/b>&nbsp;&nbsp;(.*)$/);
    if (m) {
      dateText = m[1];
      bodyHtml = m[2];
    }

    // 날짜와 본문을 가로 정렬하는 행 컨테이너
    const row = el("div", "news-row");

    if (dateText) {
      // 2026-10-12 → "October 12" / "2026" 두 줄 (형식이 다르면 원문 그대로)
      const dm = dateText.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      const dateHtml = dm && MONTHS[+dm[2] - 1]
        ? `<span class="news-md">${MONTHS[+dm[2] - 1]} ${+dm[3]}</span><span class="news-y">${dm[1]}</span>`
        : `<span class="pill"><b>${safeText(dateText)}</b></span>`;
      const dateEl = el("div", "news-date", dateHtml);
      row.appendChild(dateEl);
    }

    // 내용(desc)이 있을 때만 문단 추가
    if (bodyHtml && bodyHtml.trim() !== "") {
      const bodyEl = el("p", "muted news-body", bodyHtml); // bold 등 HTML 태그 허용
      row.appendChild(bodyEl);
    }

    card.appendChild(row);

    if (n.link?.href) {
      const a = el("a", "link", safeText(n.link.label || "More →"));
      a.href = n.link.href;
      card.appendChild(a);
    }
    if (idx >= SHOW) { card.classList.add("news-extra"); card.hidden = true; }
    list.appendChild(card);
  });

  // "More news" / "Show less" 토글
  document.getElementById("newsMore")?.remove();
  if (news.length > SHOW) {
    const btn = el("button", "news-more", `More news (${news.length - SHOW})`);
    btn.type = "button";
    btn.id = "newsMore";
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      list.querySelectorAll(".news-extra").forEach(c => { c.hidden = !open; });
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Show less" : `More news (${news.length - SHOW})`;
      if (!open) list.scrollIntoView({ block: "start" });
    });
    list.after(btn);
  }
}

function renderResearch(research) {
  const list = document.getElementById("researchList");
  if (!list) return;

  // fill tag dropdown
  const tagSelect = document.getElementById("researchTag");
  const allTags = new Set();
  research.forEach(p => (p.tags || []).forEach(t => allTags.add(t)));
  if (tagSelect) {
    [...allTags].sort().forEach(t => {
      const opt = document.createElement("option");
      opt.value = t; opt.textContent = t;
      tagSelect.appendChild(opt);
    });
  }

  const render = (q, tag) => {
    list.innerHTML = "";
    const qq = (q || "").trim().toLowerCase();
    const tt = (tag || "").trim();

    research
      .filter(p => {
        const hay = `${p.title} ${p.summary} ${(p.tags || []).join(" ")}`.toLowerCase();
        const matchQ = !qq || hay.includes(qq);
        const matchT = !tt || (p.tags || []).includes(tt);
        return matchQ && matchT;
      })
      .forEach(p => {
        const card = el("article", "card glass");
        card.appendChild(el("div", "card-title", safeText(p.title)));
        card.appendChild(el("p", "muted", safeText(p.summary || "")));

        const tagRow = el("div", "tag-row");
        (p.tags || []).forEach(t => tagRow.appendChild(el("span", "tag", safeText(t))));
        card.appendChild(tagRow);

        if (Array.isArray(p.links) && p.links.length) {
          const row = el("div", "link-row");
          p.links.forEach(l => {
            const a = el("a", "link", safeText(l.label));
            a.href = l.href;
            if (/^https?:\/\//.test(l.href)) { a.target = "_blank"; a.rel = "noopener"; }
            row.appendChild(a);
          });
          card.appendChild(row);
        }
        list.appendChild(card);
      });
  };

  const search = document.getElementById("researchSearch");
  const tag = document.getElementById("researchTag");
  const update = () => render(search?.value, tag?.value);

  search?.addEventListener("input", update);
  tag?.addEventListener("change", update);
  render("", "");
}

function normalizePub(p) {
  const year = Number(p.year) || 0;
  const dateStr = (p.date || "").trim();
  const time = dateStr ? Date.parse(dateStr.length === 7 ? `${dateStr}-01` : dateStr) : NaN;
  return { ...p, year, _time: Number.isFinite(time) ? time : null};
}

const MARK_LABEL = {
  "top-tier": "Top-tier",
  "major": "Major",
  "cs": "CS Outstanding",
  "scie-q1": "SCIE Q1",
  "scie": "SCIE",
  "best-paper-award": "Best Paper Award",
  "outstanding-student-paper-award": "Outstanding Student Paper Award",
  "outstanding-paper-award": "Outstanding Paper Award",
  "oral": "Oral"
};

// "A, B* and C" → ["a", "b", "c"] (공동 1저자 * / "and" 제거)
function normalizeAuthorName(s) {
  return String(s || "").replace(/^and\s+/i, "").replace(/\*/g, "").trim().toLowerCase();
}
function splitAuthors(authors) {
  return String(authors || "").split(/,\s*|\s+and\s+/).map(normalizeAuthorName).filter(Boolean);
}

// highlightNames: 저자 목록에서 굵게 표시할 이름들 (normalizeAuthorName 기준)
function buildPubItem(p, highlightNames) {
  const item = document.createElement("li");
  item.className = "pub-item";

  const title = document.createElement("div");
  title.className = "pub-title";
  title.innerHTML = p.title || "";

  const meta = document.createElement("div");
  meta.className = "pub-meta";
  if (highlightNames && highlightNames.length) {
    // 구분자를 유지하면서 이름만 <strong>으로 감싼다
    String(p.authors || "").split(/(,\s*|\s+and\s+)/).forEach((part, i) => {
      const isName = i % 2 === 0;
      if (isName && highlightNames.includes(normalizeAuthorName(part))) {
        const b = document.createElement("strong");
        b.className = "pub-author-self";
        b.textContent = part;
        meta.appendChild(b);
      } else {
        meta.appendChild(document.createTextNode(part));
      }
    });
  } else {
    meta.textContent = `${p.authors || ""}`;
  }

  const where = document.createElement("div");
  where.className = "pub-where";
  const venuePart = p.venueDisplay || p.venue || "";
  let metaPart = "";
  if (p.type === "journal") {
    const bits = [];
    if (p.volume) bits.push(`vol. ${p.volume}`);
    if (p.issue) bits.push(`no. ${p.issue}`);
    if (p.pages) bits.push(`p. ${p.pages}`);
    if (p.pubDate) bits.push(p.pubDate);
    else if (p.year) bits.push(String(p.year));
    if (p.earlyAccess) bits.push("early access");
    if (bits.length) metaPart = ", " + bits.join(", ");
  } else {
    const bits = [];
    if (p.pages) bits.push(`pp. ${p.pages}`);
    if (p.year) bits.push(String(p.year));
    if (bits.length) metaPart = ", " + bits.join(", ");
  }
  where.innerHTML = `<b>${venuePart}</b><span class="pub-where-meta">${safeText(metaPart)}</span>`;

  // marks (venue 아래 줄에)
  const marksRow = document.createElement("div");
  marksRow.className = "mark-row pub-marks";
  (p.marks || []).forEach(mk => {
    const span = document.createElement("span");
    mk = String(mk).toLowerCase();
    span.className = `mark mark-${mk}`;
    span.textContent = MARK_LABEL[mk] || mk;
    marksRow.appendChild(span);
  });

  // links (venue 옆 끝에)
  const linksRow = document.createElement("div");
  linksRow.className = "pub-links inline";
  (p.links || []).forEach(l => {
    const a = document.createElement("a");
    a.className = "pub-link";
    a.textContent = l.label || "Link";
    a.href = l.href || "#";
    if (/^https?:\/\//.test(a.href)) { a.target = "_blank"; a.rel = "noopener"; }
    linksRow.appendChild(a);
  });

  // venue 한 줄, 그 아래 줄에 marks(왼쪽) + DOI 등 links(오른쪽 끝)
  const whereRow = document.createElement("div");
  whereRow.className = "pub-where-row";
  whereRow.appendChild(where);

  const badgeRow = document.createElement("div");
  badgeRow.className = "pub-badge-row";
  if (marksRow.childNodes.length) badgeRow.appendChild(marksRow);
  if (linksRow.childNodes.length) badgeRow.appendChild(linksRow);

  item.appendChild(title);
  item.appendChild(meta);
  item.appendChild(whereRow);
  if (badgeRow.childNodes.length) item.appendChild(badgeRow);
  return item;
}

// year 내림차순 → date 내림차순 → JSON 순서
function sortPubs(items) {
  return items
    .map((p, i) => ({ p, i }))
    .sort((a, b) => {
      if (b.p.year !== a.p.year) return b.p.year - a.p.year;
      const bt = b.p._time ?? -Infinity;
      const at = a.p._time ?? -Infinity;
      if (bt !== at) return bt - at;
      return a.i - b.i;
    })
    .map(({ p }) => p);
}

function renderPublications(itemsRaw) {
  const container = document.getElementById("pubContainer");
  if (!container) return;

  const items = (itemsRaw || []).map(normalizePub);

  // 위쪽 버튼(All / Conference / Journal)으로 종류를 고른다
  const typeSeg = document.getElementById("pubType");
  const searchIn = document.getElementById("pubSearch");

  let state = { type: "", q: "" };

  const setActiveSeg = (type) => {
    if (!typeSeg) return;
    [...typeSeg.querySelectorAll(".seg-btn")].forEach(btn => {
      const active = (btn.dataset.type || "") === type;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  };

  const apply = () => {
    const q = (state.q || "").trim().toLowerCase();

    const filtered = items.filter(p => {
      // All: 국제 논문 전체 / Conference·Journal: 국제 논문 / Domestic: 국내 논문(종류 무관)
      const isDomestic = p.region === "domestic";
      const matchType = state.type === "domestic"
        ? isDomestic
        : (!isDomestic && (!state.type || p.type === state.type));

      const hay = [
        p.title, p.authors, p.venueDisplay, p.venue, p.detail,
        String(p.year),
        (p.marks || []).join(" "),
        p.region, p.type
      ].join(" ").toLowerCase();

      const matchQ = !q || hay.includes(q);
      return matchType && matchQ;
    });

    // group by year desc
    const byYear = new Map();
    sortPubs(filtered).forEach((p) => {
      if (!byYear.has(p.year)) byYear.set(p.year, []);
      byYear.get(p.year).push(p);
    });

    container.innerHTML = "";

    if (byYear.size === 0) {
      const empty = document.createElement("div");
      empty.className = "card";
      empty.innerHTML = state.type === "domestic" && !state.q
        ? `<div class="card-title">Coming soon</div><p class="muted">Domestic publications will be listed here.</p>`
        : `<div class="card-title">No results</div><p class="muted">필터/검색 조건을 바꿔보세요.</p>`;
      container.appendChild(empty);
      return;
    }

    for (const [year, pubs] of byYear.entries()) {
      const sec = document.createElement("section");
      sec.className = "pub-year";

      const h = document.createElement("div");
      h.className = "pub-year-head";
      h.innerHTML = `<h2>${year}</h2><div class="muted small">${pubs.length} item(s)</div>`;
      sec.appendChild(h);

      const list = document.createElement("ul");
      list.className = "pub-list";
      
      pubs.forEach(p => list.appendChild(buildPubItem(p)));
      
      sec.appendChild(list);
      container.appendChild(sec);
    }
  };

  // events
  typeSeg?.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    state.type = btn.dataset.type || "";
    setActiveSeg(state.type);
    apply();
  });

  searchIn?.addEventListener("input", () => {
    state.q = searchIn.value || "";
    apply();
  });

  // init
  setActiveSeg("");
  apply();
}

// 멤버 상세 패널용 id: members.json의 "id"가 있으면 우선, 없으면 이름으로 생성 (Myeongjin Kim → myeongjin-kim)
function memberSlug(m) {
  return String(m.id || m.name || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
// members.json의 bio("• Topic: \nAI accelerator design, ...")에서 머리말을 떼어 연구 분야만 반환 ("topic" 필드가 있으면 우선)
// 연구 분야 목록. interests가 없으면 예전 방식(bio의 "• Topic: A, B")에서 읽는다
function memberInterests(m) {
  if (Array.isArray(m.interests)) return m.interests;
  const old = String(m.bio || "").match(/^\s*•?\s*topic\s*:\s*([\s\S]*)$/i);
  return old ? old[1].split(",").map((x) => x.trim()).filter(Boolean) : [];
}

// Members 목록 카드에 보일 연구 분야(최대 2개). 고른 것이 없으면 앞의 2개
function memberCardInterests(m) {
  const all = memberInterests(m);
  const picked = all.filter((x) => (m.cardInterests || []).includes(x));
  return (picked.length ? picked : all).slice(0, 2);
}

const CARD_ICONS = {
  contact: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>',
  interests: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/></svg>'
};

function memberDetailHref(m) {
  return `#${encodeURIComponent(memberSlug(m))}`;
}

// 상세 카드 이름 옆 아이콘 링크: members.json에 값이 있는 것만 표시
const MEMBER_SOCIALS = [
  { key: "homepage", label: "Homepage", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>' },
  { key: "github", label: "GitHub", svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3"/></svg>' },
  { key: "linkedin", label: "LinkedIn", svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>' },
  { key: "scholar", label: "Google Scholar", svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5.24 13.77 0 9.5 12 0l12 9.5-5.24 4.27A7.5 7.5 0 0 0 12 9.5a7.5 7.5 0 0 0-6.76 4.27zM12 10a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"/></svg>' },
  { key: "email", label: "Email", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>' }
];

// 멤버 상세 카드: 사진 + 이름/아이콘 링크 / Research Interests / Introduction / Education / Publications(자동 수집)
function buildMemberDetail(m, pubsRaw, onClose) {
  // 논문 저자 매칭용 이름 (aliases: 논문에 다르게 표기된 이름)
  const names = [m.name, ...(m.aliases || [])].map(normalizeAuthorName);
  const pubs = sortPubs((pubsRaw || []).map(normalizePub).filter((p) => splitAuthors(p.authors).some((a) => names.includes(a))));

  const card = el("article", "card member-detail");

  const close = el("button", "member-detail-close", "&times;");
  close.type = "button";
  close.setAttribute("aria-label", "Close");
  close.addEventListener("click", onClose);
  card.appendChild(close);

  if (m.photo) {
    const img = document.createElement("img");
    img.className = "member-detail-photo";
    img.src = m.photo;
    img.alt = `${m.name} photo`;
    card.appendChild(img);
  } else {
    card.appendChild(el("div", "avatar member-detail-photo"));
  }

  const body = el("div", "member-detail-body");
  card.appendChild(body);

  const name = el("h2", "member-detail-name");
  name.textContent = m.name || "";
  name.tabIndex = -1;
  body.appendChild(name);
  if (m.role) body.appendChild(el("div", "member-role", safeText(m.role)));

  const socials = el("div", "member-socials");
  MEMBER_SOCIALS.forEach(({ key, label, svg }) => {
    const value = String(m[key] || "").trim();
    if (!value) return;
    const a = el("a", "member-social", svg);
    a.href = key === "email" ? `mailto:${value}` : value;
    a.title = key === "email" ? value : label;
    a.setAttribute("aria-label", a.title);
    if (key !== "email") { a.target = "_blank"; a.rel = "noopener"; }
    socials.appendChild(a);
  });
  if (socials.childNodes.length) body.appendChild(socials);

  const section = (title) => {
    const sec = el("section", "member-detail-section");
    sec.appendChild(el("h3", "", safeText(title)));
    body.appendChild(sec);
    return sec;
  };

  // ---- Research Interests ----
  const interests = memberInterests(m);
  if (interests.length) {
    const ul = el("ul", "member-detail-list");
    interests.forEach((x) => ul.appendChild(el("li", "", safeText(x))));
    section("Research Interests").appendChild(ul);
  }

  // ---- Introduction (적은 사람만) ----
  if (m.about) {
    const p = el("p", "member-about");
    p.textContent = m.about;
    section("Introduction").appendChild(p);
  }

  // ---- Education ----
  if (Array.isArray(m.education) && m.education.length) {
    const ul = el("ul", "member-detail-list");
    m.education.forEach((r) => {
      const li = document.createElement("li");
      li.textContent = r.desc || "";
      if (r.period) li.appendChild(el("span", "muted", ` (${safeText(r.period)})`));
      ul.appendChild(li);
    });
    section("Education").appendChild(ul);
  }

  // ---- Publications (publications.json에서 자동 수집) ----
  if (pubs.length) {
    const ul = el("ul", "pub-list member-detail-pubs");
    pubs.forEach((p) => {
      const item = buildPubItem(p, names);
      item.querySelector(".pub-where")?.insertAdjacentHTML("beforeend", `<span class="pub-where-meta">, ${p.year}</span>`);
      ul.appendChild(item);
    });
    section("Publications").appendChild(ul);
  }

  return card;
}

// 이름/사진 클릭 → URL이 #myeongjin-kim 으로 바뀌고, 클릭한 멤버가 있는 줄 바로 위에 상세 패널 표시 (링크 공유 가능)
function initMemberDetail(members, pubs) {
  const all = [...(members.students || []), ...(members.alumni || [])];
  let host = null;   // 패널을 감싸는 요소 (그리드 안에서는 div, alumni 목록 안에서는 li)
  let current = "";

  // 열기: 높이 0 → 실제 높이로 펼침 / 닫기: 반대로 접은 뒤 제거
  // 그리드 gap만큼 음수 margin에서 시작해야 줄 간격이 갑자기 생기지 않음
  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rowGap = (node) => parseFloat(getComputedStyle(node.parentElement).rowGap) || 0;
  const expand = (node) => {
    if (reduceMotion()) return;
    const gap = rowGap(node);
    node.style.overflow = "hidden";
    node.animate(
      [{ height: "0px", opacity: 0, marginBottom: `${-gap}px` }, { height: `${node.scrollHeight}px`, opacity: 1, marginBottom: "0px" }],
      { duration: 420, easing: "cubic-bezier(.2, .7, .2, 1)" }
    ).finished.then(() => { node.style.overflow = ""; }).catch(() => {});
  };
  const collapse = (node) => {
    if (!node) return;
    if (reduceMotion()) { node.remove(); return; }
    const gap = rowGap(node);
    node.style.overflow = "hidden";
    node.style.pointerEvents = "none";
    node.animate(
      [{ height: `${node.offsetHeight}px`, opacity: 1, marginBottom: "0px" }, { height: "0px", opacity: 0, marginBottom: `${-gap}px` }],
      { duration: 280, easing: "cubic-bezier(.4, 0, .6, 1)", fill: "forwards" }
    ).finished.then(() => node.remove()).catch(() => node.remove());
  };

  const hide = () => {
    collapse(host);
    host = null;
    current = "";
    document.querySelectorAll("[data-member].is-selected").forEach((n) => n.classList.remove("is-selected"));
  };
  const close = () => {
    history.pushState(null, "", location.pathname + location.search);
    hide();
  };

  // 같은 줄(화면상 같은 높이)에 있는 마지막 카드 뒤에 패널을 넣는다 → 클릭한 줄은 그대로, 아래 줄 멤버들만 패널 아래로
  const place = () => {
    const target = document.querySelector(`[data-member="${CSS.escape(current)}"]`);
    if (!host || !target) return;
    host.remove();
    const container = target.parentElement;
    const top = target.getBoundingClientRect().top;
    const rowEnd = [...container.children].filter((c) => !c.classList.contains("member-detail-panel") && Math.abs(c.getBoundingClientRect().top - top) < 2).pop() || target;
    container.insertBefore(host, rowEnd.nextSibling);
  };

  const show = (scroll) => {
    const id = decodeURIComponent(location.hash.slice(1));
    const m = id && all.find((x) => memberSlug(x) === id);
    const target = m && document.querySelector(`[data-member="${CSS.escape(id)}"]`);
    if (!target) { hide(); return; }

    host?.remove();
    host = el(target.tagName === "LI" ? "li" : "div", "member-detail-panel");
    host.appendChild(buildMemberDetail(m, pubs, close));
    current = id;
    place();
    expand(host);
    document.querySelectorAll("[data-member]").forEach((n) => n.classList.toggle("is-selected", n.dataset.member === id));
    if (scroll) {
      // 펼쳐진 패널이 화면 아래로 잘리면, 클릭한 카드가 화면 위쪽에 오도록 스크롤
      const headerGap = 24;
      const panelBottom = host.getBoundingClientRect().top + host.scrollHeight;
      if (panelBottom > window.innerHeight) {
        const y = window.scrollY + target.getBoundingClientRect().top - headerGap;
        window.scrollTo({ top: Math.min(y, window.scrollY + panelBottom - window.innerHeight + headerGap), behavior: "smooth" });
      }
      host.querySelector(".member-detail-name")?.focus({ preventScroll: true });
    }
  };

  // 화면 폭이 바뀌어 한 줄의 카드 수가 달라지면 위치 다시 계산
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(place, 150);
  });
  // 카드 어디를 눌러도 열기 / 이미 열린 멤버를 다시 누르면 닫기
  // (이메일 등 카드 안의 다른 링크는 원래 동작 유지, 글자를 드래그해 선택한 경우는 무시)
  document.addEventListener("click", (e) => {
    const item = e.target.closest("[data-member]");
    if (!item) return;
    const link = e.target.closest("a");
    if (link && !link.matches(".member-photo-link, .member-name-link")) return;
    if (String(window.getSelection?.() || "")) return;
    e.preventDefault();
    if (item.dataset.member === current) close();
    else location.hash = encodeURIComponent(item.dataset.member);
  });
  window.addEventListener("hashchange", () => show(true));
  show(Boolean(location.hash));
}

function renderMembers(members) {
  const piGrid = document.getElementById("piGrid");
  const phdStudentGrid = document.getElementById("phdStudentGrid");
  const msStudentGrid = document.getElementById("msStudentGrid");
  const alumniGrid = document.getElementById("alumniGrid");

  // type: "pi" | "student" | "alumni"
  const renderCard = (m, type) => {
    const roleClass = `member-${type}`;
    const card = el("article", `member card glass ${roleClass}`);
    if (type === "student") card.dataset.member = memberSlug(m);

    // Left avatar/photo (alumni - no)
    if (type !== "alumni") {
      let left = null;

      if (m.photo && String(m.photo).trim().length > 0) {
        const img = document.createElement("img");
        img.className = "avatar-img";
        img.src = m.photo;
        img.alt = `${m.name || "Member"} photo`;
        img.loading = "lazy";
        img.decoding = "async";
        left = img;
      } else {
        left = el("div", "avatar"); // 사진 없음 → CSS로 사람 실루엣 표시
      }

      // 학생은 사진 클릭 시 상세 패널 열림
      if (type === "student") {
        const photoLink = el("a", "member-photo-link");
        photoLink.href = memberDetailHref(m);
        photoLink.setAttribute("aria-label", `${m.name} details`);
        photoLink.appendChild(left);
        left = photoLink;
      }

      card.appendChild(left);
    }

    // Body
    const body = el("div", "");
    const titleEl = el("div", "card-title");
    if (type === "student") {
      const nameLink = el("a", "member-name-link", safeText(m.name));
      nameLink.href = memberDetailHref(m);
      titleEl.appendChild(nameLink);
    } else {
      titleEl.textContent = m.name || "";
    }
    body.appendChild(titleEl);

    if (m.role) {
      const roleLine = document.createElement("div");
      roleLine.className = "member-role";
      roleLine.textContent = m.role;   // safeText 말고 textContent
      body.appendChild(roleLine);
    }
    if (type === "student") {
      // 역할 아래: 아이콘 + 제목, 그 아래 들여쓴 내용
      const cardSection = (icon, label, content) => {
        const sec = el("div", "member-card-section");
        sec.appendChild(el("div", "member-card-label", `${icon}<span>${safeText(label)}</span>`));
        content.classList.add("member-card-value");
        sec.appendChild(content);
        body.appendChild(sec);
      };
      const interests = memberCardInterests(m);
      if (interests.length) {
        const p = el("p");
        interests.forEach((item) => p.appendChild(el("span", "member-interest", safeText(item))));
        cardSection(CARD_ICONS.interests, "Research Interests", p);
      }
      if (m.email) {
        // 이메일은 "아이디" / "@도메인" 덩어리로만 줄바꿈 (주소 중간에서 끊기지 않게)
        const at = String(m.email).indexOf("@");
        const a = el("a", "member-email-link", at > 0
          ? `<span>${safeText(m.email.slice(0, at))}</span><wbr><span>${safeText(m.email.slice(at))}</span>`
          : safeText(m.email));
        a.href = `mailto:${m.email}`;
        cardSection(CARD_ICONS.contact, "Contact", a);
      }
    }
    if (type !== "student" && m.bio) {
      const bioLine = document.createElement("p");
      bioLine.className = "muted member-bio";
      bioLine.textContent = m.bio;     // \n / • / 공백 들여쓰기 그대로
      body.appendChild(bioLine);
    }
    if (type !== "student" && m.email) {
      const emailRow = document.createElement("div");
      emailRow.className = "member-email";
      const a = document.createElement("a");
      //a.className = "email-link"; //If email link
      a.href = `mailto:${m.email}`;
      a.textContent = m.email;
      emailRow.appendChild(a);
      body.appendChild(emailRow);
    }
//    body.appendChild(
//      el("p", "muted", safeText(`${m.role || ""}${m.bio ? "\n" + m.bio : ""}`))
//    );

    if (Array.isArray(m.links) && m.links.length) {
      const row = el("div", "link-row");
      m.links.forEach((l) => {
        const a = el("a", "link", safeText(l.label));
        a.href = l.href;
        if (/^https?:\/\//.test(l.href)) {
          a.target = "_blank";
          a.rel = "noopener";
        }
        row.appendChild(a);
      });
      body.appendChild(row);
    }

    card.appendChild(body);
    return card;
  };

  if (piGrid) {
    piGrid.innerHTML = "";
    (members.pi || []).forEach((m) => piGrid.appendChild(renderCard(m, "pi")));
  }

  // role 예: "Ph.D. Student", "M.S. Student", "M.S./Ph.D. Integrated"
  // Ph.D가 들어가면(Integrated 포함) Ph.D. 섹션, 아니면 M.S. 섹션
  const isPhdStudent = (m) => /ph\.?\s*d/i.test(m.role || "");
  const isMsStudent = (m) =>
    /m\.?\s*s/i.test(m.role || "") && !isPhdStudent(m);

  if (phdStudentGrid) {
    phdStudentGrid.innerHTML = "";
    (members.students || [])
      .filter(isPhdStudent)
      .forEach((m) => phdStudentGrid.appendChild(renderCard(m, "student")));
  }

  if (msStudentGrid) {
    msStudentGrid.innerHTML = "";
    (members.students || [])
      .filter(isMsStudent)
      .forEach((m) => msStudentGrid.appendChild(renderCard(m, "student")));
  }

  if (alumniGrid) {
    alumniGrid.innerHTML = "";
    (members.alumni || []).forEach((m) => {
      const li = document.createElement("li");
      li.className = "alumni-item";

      const top = document.createElement("div");
      top.className = "alumni-top";
  
      const name = document.createElement("div");
      name.className = "alumni-name";
      name.textContent = m.name || ""; // 알럼나이는 상세 정보 없이 이름과 졸업 정보만
  
      const meta = document.createElement("div");
      meta.className = "alumni-meta muted";
      // role / bio는 줄바꿈 허용 (bio에 \n, • 등 사용 가능)
      meta.textContent = `${m.role || ""}${m.bio ? "\t\t -" + m.bio : ""}`;
  
      top.appendChild(name);
      top.appendChild(meta);
      li.appendChild(top);
  
      if (Array.isArray(m.links) && m.links.length) {
        const row = document.createElement("div");
        row.className = "alumni-links";
        m.links.forEach((l) => {
          const a = document.createElement("a");
          a.className = "pub-link"; // 기존 링크 pill 스타일 재사용 원하면
          a.textContent = l.label || "Link";
          a.href = l.href || "#";
          if (/^https?:\/\//.test(a.href)) {
            a.target = "_blank";
            a.rel = "noopener";
          }
          row.appendChild(a);
        });
        li.appendChild(row);
      }
  
      alumniGrid.appendChild(li);
    });
  }
}

// 같은 사진의 다른 크기: thumb/(카드), large/(확대). tools/gallery/resize.ps1로 생성
const photoIn = (dir, src = "") => src.replace(/([^/]+)$/, dir + "/$1");

// 카드에는 thumb/의 작은 사진을 쓰고, 아직 없으면 원래 사진을 보여준다
function setThumb(img, src = "") {
  img.addEventListener("error", () => { img.src = src; }, { once: true });
  img.src = photoIn("thumb", src);
}

function renderGallery(items) {
  const grid = document.getElementById("galleryGrid");
  if (!grid) return;

  const tagSelect = document.getElementById("galleryTag");
  const search = document.getElementById("gallerySearch");
  const segCtrl = document.getElementById("gallerySeg");

  // tags
  const allTags = new Set();
  items.forEach(it => (it.tags || []).forEach(t => allTags.add(t)));
  if (tagSelect) {
    [...allTags].sort().forEach(t => {
      const opt = document.createElement("option");
      opt.value = t; opt.textContent = t;
      tagSelect.appendChild(opt);
    });
  }

  // lightbox refs
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightboxImg");
  const lbTitle = document.getElementById("lightboxTitle");
  const lbDesc = document.getElementById("lightboxDesc");
  const lbTags = document.getElementById("lightboxTags");
  const lbPanel = lb?.querySelector(".lightbox-panel");
  const lbCount = document.getElementById("lightboxCount");
  const btnPrev = document.getElementById("lbPrev");
  const btnNext = document.getElementById("lbNext");
  const syncOrientation = () => {
    if (!lbPanel || !lbImg || !lbImg.naturalWidth || !lbImg.naturalHeight) return;
    const portrait = lbImg.naturalHeight > lbImg.naturalWidth;
    lbPanel.classList.toggle("is-portrait", portrait);
    lbPanel.classList.toggle("is-landscape", !portrait);
  };
  lbImg?.addEventListener("load", syncOrientation);

  let current = 0;
  let filtered = [...items];
  let photos = []; // 화면 순서대로 펼친 모든 사진. 팝업에서 앨범 안을 넘기고, 끝나면 다음 앨범으로 이어진다
  let activeCategory = "academic";
  const imagesOf = (it) => it.images && it.images.length > 0 ? it.images : [it.src || it.thumb];

  // 팝업 사진 확대: 누르면 2배, Ctrl+휠이나 Ctrl +/-로 조절, 확대한 뒤에는 끌어서 이동
  const view = { s: 1, x: 0, y: 0 };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  // 확대할 때만 고화질을 받아서 바꾼다. 원래 작은 사진은 large/가 없으니 그대로 둔다
  const loadLarge = () => {
    const { src } = photos[current];
    const large = new Image();
    large.src = photoIn("large", src);
    large.decode().then(() => {
      if (lb.classList.contains("open") && photos[current]?.src === src) lbImg.src = large.src;
    }, () => {});
  };
  const setView = (s, x, y) => {
    if (view.s === 1 && s > 1 && !lbImg.src.includes("/large/")) loadLarge();
    view.s = clamp(s, 1, 4);
    view.x = clamp(x, lbImg.offsetWidth * (1 - view.s), 0);
    view.y = clamp(y, lbImg.offsetHeight * (1 - view.s), 0);
    lbImg.style.transform = view.s > 1 ? `translate(${view.x}px, ${view.y}px) scale(${view.s})` : "";
    lbImg.classList.toggle("zoomed", view.s > 1);
  };
  // (cx, cy) 아래에 있는 부분이 제자리에 있도록 확대한다. 위치가 없으면 사진 가운데 기준
  const zoomTo = (s, cx, cy) => {
    const box = lbImg.parentElement.getBoundingClientRect();
    const px = cx === undefined ? box.width / 2 : cx - box.left;
    const py = cy === undefined ? box.height / 2 : cy - box.top;
    const k = clamp(s, 1, 4) / view.s;
    setView(s, px - (px - view.x) * k, py - (py - view.y) * k);
  };
  // 팝업이 열려 있는 동안에는 항상 막아서 뒤의 사이트가 같이 확대·축소되지 않게 한다
  const zoomBy = (e, factor, cx, cy) => {
    e.preventDefault();
    zoomTo(view.s * factor, cx, cy);
  };

  const openLB = (idx) => {
    setView(1, 0, 0);
    current = (idx + photos.length) % photos.length;
    const { it, src, n, total } = photos[current];

    lbImg.src = src || "";
    if (lbImg.complete && lbImg.naturalWidth) syncOrientation();
    lbCount.textContent = total > 1 ? `${n + 1} / ${total}` : "";
    new Image().src = photos[(current + 1) % photos.length].src || ""; // 다음 사진 미리 받기
    lbImg.alt = it.title ? it.title : "gallery image";
    lbTitle.textContent = it.title || "";
    lbDesc.textContent = it.desc || (it.date ? it.date : "");
    lbTags.innerHTML = "";
    (it.tags || []).forEach(t => {
      const s = document.createElement("span");
      s.className = "tag";
      s.textContent = t;
      lbTags.appendChild(s);
    });

    lb.classList.add("open");
    lb.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  };

  const closeLB = () => {
    lb.classList.remove("open");
    lb.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    // prevent flicker on next open
    lbImg.src = "";
  };

  const go = (delta) => openLB(current + delta);

  // close handlers
  lb?.addEventListener("click", (e) => {
    if (e.target && e.target.dataset && e.target.dataset.close === "1") closeLB();
  });
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("open")) return;
    if (e.ctrlKey || e.metaKey) {
      if (e.key === "+" || e.key === "=") zoomBy(e, 1.25);
      if (e.key === "-") zoomBy(e, 0.8);
      if (e.key === "0") zoomBy(e, 1 / view.s);
      return;
    }
    if (e.key === "Escape") closeLB();
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
  });
  btnPrev?.addEventListener("click", () => go(-1));
  btnNext?.addEventListener("click", () => go(1));

  lb?.addEventListener("wheel", (e) => {
    if (e.ctrlKey) zoomBy(e, Math.exp(-clamp(e.deltaY, -25, 25) * 0.01), e.clientX, e.clientY);
  }, { passive: false });
  let drag = null;
  lbImg?.addEventListener("pointerdown", (e) => {
    drag = { cx: e.clientX, cy: e.clientY, x: view.x, y: view.y, moved: false };
    lbImg.setPointerCapture(e.pointerId);
  });
  lbImg?.addEventListener("pointermove", (e) => {
    if (!drag || !e.buttons) return;
    const dx = e.clientX - drag.cx, dy = e.clientY - drag.cy;
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    if (drag.moved && view.s > 1) setView(view.s, drag.x + dx, drag.y + dy);
  });
  lbImg?.addEventListener("click", (e) => {
    if (drag?.moved) return;
    if (view.s > 1) setView(1, 0, 0);
    else zoomTo(2, e.clientX, e.clientY);
  });
  window.addEventListener("resize", () => setView(view.s, view.x, view.y));

  const render = () => {
    const q = (search?.value || "").trim().toLowerCase();
    const tag = (tagSelect?.value || "").trim();

    filtered = items.filter(it => {
      const hay = `${it.title || ""} ${it.desc || ""} ${it.date || ""} ${(it.tags || []).join(" ")}`.toLowerCase();
      const matchQ = !q || hay.includes(q);
      const matchT = !tag || (it.tags || []).includes(tag);
      const matchCat = !activeCategory || it.category === activeCategory;
      return matchQ && matchT && matchCat;
    });
    // 최신순 정렬 (라이트박스 이전/다음 순서도 화면 순서와 같게)
    filtered.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    photos = filtered.flatMap(it => imagesOf(it).map((src, n, all) => ({ it, src, n, total: all.length })));

    grid.innerHTML = "";
    // Publications처럼 연도별 섹션으로 묶기
    const yearGrids = new Map();
    const gridFor = (it) => {
      const year = String(it.date || "").slice(0, 4) || "Etc.";
      if (!yearGrids.has(year)) {
        const sec = document.createElement("section");
        sec.className = "pub-year gallery-year";
        const h = document.createElement("div");
        h.className = "pub-year-head";
        h.innerHTML = `<h2>${safeText(year)}</h2>`;
        const g = document.createElement("div");
        g.className = "gallery-grid";
        sec.appendChild(h);
        sec.appendChild(g);
        grid.appendChild(sec);
        yearGrids.set(year, g);
      }
      return yearGrids.get(year);
    };
    filtered.forEach((it) => {
      const card = document.createElement("div");
      card.className = "gallery-item";
      const open = (n) => openLB(photos.findIndex(p => p.it === it && p.n === n));

      const media = document.createElement("div");
      media.className = "gallery-media";
      
      const images = imagesOf(it);

      if (images.length <= 1) {
        const img = document.createElement("img");
        img.className = "gallery-thumb";
        img.alt = it.title || "Gallery photo";
        img.loading = "lazy";
        img.decoding = "async";
        setThumb(img, images[0]);
        img.addEventListener("click", () => open(0));
        media.appendChild(img);
      } else {
        const slider = document.createElement("div");
        slider.className = "gallery-mini-slider";
        
        const track = document.createElement("div");
        track.className = "gallery-mini-track";
        
        images.forEach((imgSrc, n) => {
          const img = document.createElement("img");
          img.className = "gallery-thumb";
          img.style.display = "block"; // img 태그의 기본 inline 속성 여백 제거
          img.loading = "lazy";
          img.decoding = "async";
          setThumb(img, imgSrc);
          img.addEventListener("click", () => open(n));
          track.appendChild(img);
        });
        
        slider.appendChild(track);
        
        const prev = document.createElement("button");
        prev.className = "mini-nav prev";
        prev.innerHTML = "&#10094;";
        prev.onclick = (e) => {
          e.stopPropagation();
          track.scrollBy({ left: -track.clientWidth, behavior: "smooth" });
        };
        
        const next = document.createElement("button");
        next.className = "mini-nav next";
        next.innerHTML = "&#10095;";
        next.onclick = (e) => {
          e.stopPropagation();
          track.scrollBy({ left: track.clientWidth, behavior: "smooth" });
        };
        
        slider.appendChild(prev);
        slider.appendChild(next);
        
        const dots = document.createElement("div");
        dots.className = "mini-dots";
        images.forEach((_, i) => {
          const d = document.createElement("div");
          d.className = "mini-dot" + (i === 0 ? " active" : "");
          dots.appendChild(d);
        });
        
        track.addEventListener("scroll", () => {
          const w = track.clientWidth;
          const index = Math.round(track.scrollLeft / w);
          [...dots.children].forEach((d, i) => d.classList.toggle("active", i === index));
        });
        
        slider.appendChild(dots);
        media.appendChild(slider);
      }

      const cap = document.createElement("div");
      cap.className = "gallery-cap";
      cap.innerHTML = `
        <div class="gallery-title">${safeText(it.title || "")}</div>
        <div class="gallery-sub muted">${safeText(it.date || "")}</div>
      `;

      card.appendChild(media);
      card.appendChild(cap);
      gridFor(it).appendChild(card);
    });

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "card";
      empty.innerHTML = `<div class="card-title">No results</div><p class="muted">검색 조건을 바꿔보세요.</p>`;
      grid.appendChild(empty);
    }
  };

  search?.addEventListener("input", render);
  tagSelect?.addEventListener("change", render);

  segCtrl?.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    [...segCtrl.querySelectorAll(".seg-btn")].forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    activeCategory = btn.dataset.category || "";
    render();
  });

  render();
}

function renderContact(site) {
  const contactCard = document.getElementById("contactCard");
  const recruitCard = document.getElementById("recruitCard");
  if (!contactCard || !recruitCard) return;

  const addr = (site.contact.addressLines || []).map(l => `<div>${safeText(l)}</div>`).join("");

  const links = (site.contact.links || []).map(l => {
    const ext = /^https?:\/\//.test(l.href);
    return `<a class="link" href="${l.href}" ${ext ? 'target="_blank" rel="noopener"' : ""}>${safeText(l.label)}</a>`;
  }).join("");

  contactCard.innerHTML = `
    <div class="card-title">Address</div>
    <div class="muted">${addr}</div>
    <div class="spacer"></div>
    <div class="card-title">Email</div>
    <div class="muted"><a class="link" href="mailto:${safeText(site.contact.email)}">${safeText(site.contact.email)}</a></div>
    <div class="spacer"></div>
    <div class="card-title">Links</div>
    <div class="link-row">${links || '<span class="muted">-</span>'}</div>
  `;

  // Join Us: lead / positions / areas / how to apply (all from data/site.json "recruiting")
  const r = site.recruiting || {};
  const list = (items) => `<ul class="bullets">${(items || []).map(it => `<li>${safeText(it)}</li>`).join("")}</ul>`;
  const apply = r.apply || {};
  const mail = `mailto:${safeText(site.contact.email)}${apply.subject ? `?subject=${encodeURIComponent(apply.subject)}` : ""}`;
  recruitCard.innerHTML = `
    <div class="card-title">${safeText(r.title || "Join Us")}</div>
    ${r.lead ? `<p class="muted">${safeText(r.lead)}</p>` : ""}
    ${r.body ? `<p class="muted">${safeText(r.body)}</p>` : ""}
    ${r.positions ? `<div class="recruit-head">Open positions</div>${list(r.positions)}` : ""}
    ${r.areas ? `<div class="recruit-head">What you will work on</div>
      <ul class="bullets recruit-areas">${r.areas.map(a => `<li><strong>${safeText(a.name)}</strong> · ${safeText(a.desc)}</li>`).join("")}</ul>` : ""}
    ${r.items ? list(r.items) : ""}
    ${apply.items ? `<div class="recruit-head">How to apply</div>
      <p class="muted">${safeText(apply.text || "")}</p>${list(apply.items)}
      ${apply.button ? `<a class="recruit-btn" href="${mail}">${safeText(apply.button)}</a>` : ""}` : ""}
  `;
}

function initHeroCarousel(items) {
  const root = document.getElementById("heroCarousel");
  if (!root) return;

  const img = document.getElementById("heroCarouselImg");
  const title = document.getElementById("heroCarouselTitle");
  const cap = document.getElementById("heroCarouselCap");
  const link = document.getElementById("heroCarouselLink");
  const dots = document.getElementById("heroCarouselDots");
  const btnPrev = root.querySelector(".carousel-btn.prev");
  const btnNext = root.querySelector(".carousel-btn.next");

  if (!Array.isArray(items) || items.length === 0) return;

  const selectedItems = items;
  let idx = 0;

  const render = () => {
    const it = selectedItems[idx];
    
    // 그림 전환 효과 (Fade-in)
    img.classList.remove("fade-anim");
    void img.offsetWidth; // 브라우저 리플로우 강제 발생 (애니메이션 재시작)
    img.classList.add("fade-anim");

    img.src = it.img;
    img.alt = it.title || "highlight";
    title.textContent = it.title || "";
    cap.textContent = it.caption || "";
    link.href = it.link || "gallery.html";

    // dots
    dots.innerHTML = "";
    selectedItems.forEach((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dot" + (i === idx ? " active" : "");
      b.setAttribute("aria-current", String(i === idx));
      b.setAttribute("aria-label", `Go to slide ${i + 1}`);
      b.addEventListener("click", () => { idx = i; render(); });
      dots.appendChild(b);
    });
  };

  const go = (delta) => {
    idx = (idx + delta + selectedItems.length) % selectedItems.length;
    render();
  };

  if (btnPrev) {
    btnPrev.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault(); // 버튼 클릭 시 링크 이동 방지
      go(-1);
    });
  }
  
  if (btnNext) {
    btnNext.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault(); // 버튼 클릭 시 링크 이동 방지
      go(1);
    });
  }

  // keyboard support
  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
  });

  // swipe (touch)
  let startX = null;
  root.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
  root.addEventListener("touchend", (e) => {
    if (startX == null) return;
    const endX = e.changedTouches[0].clientX;
    const dx = endX - startX;
    startX = null;
    if (Math.abs(dx) > 40) go(dx > 0 ? -1 : 1);
  }, { passive: true });

  // Pause motion for keyboard users and reduced-motion preferences.
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let timer = null;
  const stop = () => { clearInterval(timer); timer = null; };
  const start = () => {
    stop();
    if (!reducedMotion.matches && !document.hidden &&
        !root.matches(":hover") && !root.contains(document.activeElement) &&
        !dots.contains(document.activeElement)) timer = setInterval(() => go(1), 6500);
  };
  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", start);
  root.addEventListener("focusin", stop);
  root.addEventListener("focusout", () => setTimeout(start, 0));
  dots.addEventListener("focusin", stop);
  dots.addEventListener("focusout", () => setTimeout(start, 0));
  document.addEventListener("visibilitychange", start);
  reducedMotion.addEventListener("change", start);
  start();

  render();
}

async function main() {
  setYear();
  setupMobileNav();
  setupThemeToggle();

  const site = await fetchJSON("data/site.json");
  applySiteBranding(site);

  const page = document.body.getAttribute("data-page");
  if (page === "home") {
    renderHero(site);
    const news = await fetchJSON("data/news.json");
    renderNews(news);
    
    const [galleryRaw, researchRaw] = await Promise.all([
      fetchJSON("data/gallery.json"), fetchJSON("data/research.json")
    ]);
    initHeroCarousel(selectHeroSlides(researchRaw, galleryRaw));
    initHighlightModal(researchRaw);
  } else if (page === "members") {
    const [members, pubs] = await Promise.all([
      fetchJSON("data/members.json"), fetchJSON("data/publications.json")
    ]);
    renderMembers(members);
    initMemberDetail(members, pubs);
    // members.html#alumni 처럼 섹션 id로 들어오면, 그려진 뒤 그 섹션으로 이동
    const sec = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (sec && !sec.dataset.member) sec.scrollIntoView();
  } else if (page === "research") {
    const research = await fetchJSON("data/research.json");
    renderResearchPage(research, site);
  } else if (page === "research-detail") {
    const research = await fetchJSON("data/research.json");
    renderResearchDetailPage(research, site);
  } else if (page === "publications") {
    const pubs = await fetchJSON("data/publications.json");
    renderPublications(pubs);
  } else if (page === "gallery") {
    const items = await fetchJSON("data/gallery.json");
    renderGallery(items);
  } else if (page === "contact") {
    renderContact(site);
  }
}

main().catch((e) => {
  console.error(e);
  const mainEl = document.querySelector("main");
  if (mainEl) {
    const err = document.createElement("div");
    err.className = "container page";
    err.innerHTML = `<div class="card glass"><div class="card-title">Error</div><p class="muted">${safeText(e.message)}</p></div>`;
    mainEl.prepend(err);
  }
});






























