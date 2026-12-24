// 멤버 프로필 편집 페이지 (edit.html)
// 홈페이지 멤버 카드(main.js의 buildMemberDetail)를 그대로 그린 뒤, 소개/학력/링크 자리만 입력칸으로 바꾼다.
// 제출하면 data/member-edit.json의 endpoint(구글 Apps Script)로 보내고, 승인된 것만 자동으로 members.json에 반영된다.
(function () {
  const LINKS = {
    homepage: "https://example.com",
    github: "https://github.com/아이디",
    linkedin: "https://www.linkedin.com/in/아이디",
    scholar: "https://scholar.google.com/citations?user=...",
    email: "name@yonsei.ac.kr"
  };
  const MAX = { about: 3000, interest: 80, interests: 8, picks: 2, interestsText: 200, desc: 200, period: 60, link: 300, education: 10 };

  // "github.com/abc"처럼 앞부분을 빼고 적어도 주소로 만들어 준다. 주소가 아니면 null
  function cleanLink(key, value) {
    const v = String(value || "").trim();
    if (!v) return "";
    if (key === "email") return /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(v) ? v : null;
    const full = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
    try {
      const u = new URL(full);
      return /^https?:$/.test(u.protocol) && u.hostname.includes(".") && !/\s/.test(v) ? u.href : null;
    } catch (e) { return null; }
  }

  // 현재 members.json 내용 → 편집용 초안
  function toDraft(m, interests, picked) {
    const d = { interests: interests.map((text) => ({ text, card: picked.includes(text) })), about: m.about || "", education: (m.education || []).map((e) => ({ desc: e.desc || "", period: e.period || "" })) };
    Object.keys(LINKS).forEach((k) => { d[k] = m[k] || ""; });
    return d;
  }

  // 연구 분야는 시트에서 읽기 쉽게 한 줄로 보낸다: "*LLM acceleration; *RAG; KV cache" (* = 목록 카드에 표시)
  const packInterests = (p) => p.interests.map((x) => (p.cardInterests.includes(x) ? "*" : "") + x).join("; ");

  // 초안 → 제출할 내용. 잘못된 칸은 errors에 담는다
  function toProfile(d, alumni) {
    const errors = [];
    const rows = alumni ? [] : d.interests.map((r) => ({ text: r.text.replace(/[;|]/g, ",").replace(/^[*\s]+/, "").replace(/\s+/g, " ").trim(), card: r.card })).filter((r) => r.text);
    const p = {
      interests: [...new Set(rows.map((r) => r.text))],
      cardInterests: [...new Set(rows.filter((r) => r.card).map((r) => r.text))].slice(0, MAX.picks),
      about: String(d.about || "").trim().slice(0, MAX.about),
      education: (d.education || []).map((e) => ({ desc: String(e.desc || "").trim(), period: String(e.period || "").trim() })).filter((e) => e.desc || e.period)
    };
    if (!alumni) {
      if (!p.interests.length) errors.push("interestsEmpty");
      else if (!p.cardInterests.length) errors.push("interestsPick");
      else if (packInterests(p).length > MAX.interestsText) errors.push("interestsLong");
    }
    if (p.education.some((e) => !e.desc)) errors.push("education");
    Object.keys(LINKS).forEach((k) => {
      const v = cleanLink(k, d[k]);
      if (v === null) errors.push(k);
      p[k] = v || "";
    });
    return { profile: p, errors };
  }

  if (typeof module !== "undefined") module.exports = { cleanLink, toDraft, toProfile, packInterests };
  if (typeof document === "undefined") return;
  const root = document.getElementById("memberEdit");
  if (!root) return;

  const store = {
    key: (id) => `aca-profile:${id}`,
    get(id) { try { return JSON.parse(localStorage.getItem(this.key(id))); } catch (e) { return null; } },
    set(id, d) { try { localStorage.setItem(this.key(id), JSON.stringify(d)); } catch (e) { /* 저장 불가면 이번 화면에서만 유지 */ } },
    del(id) { try { localStorage.removeItem(this.key(id)); } catch (e) { /* 무시 */ } }
  };
  const LABEL = Object.fromEntries(MEMBER_SOCIALS.map((s) => [s.key, s.label]));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  function field(tag, value, placeholder, max, label, onInput) {
    const f = el(tag, "me-field");
    f.value = value;
    f.placeholder = placeholder;
    f.maxLength = max;
    f.setAttribute("aria-label", label);
    f.addEventListener("input", () => { f.classList.remove("is-bad"); onInput(f.value); });
    return f;
  }
  const section = (title) => {
    const s = el("section", "member-detail-section");
    s.appendChild(el("h3", "", safeText(title)));
    return s;
  };

  function renderPicker(groups) {
    root.innerHTML = "";
    groups.forEach(([title, list]) => {
      if (!list.length) return;
      const alumni = title === "Alumni";
      const box = alumni ? el("details", "me-fold") : root;
      if (alumni) root.appendChild(box);
      box.appendChild(el(alumni ? "summary" : "h2", alumni ? "" : "me-group", safeText(title)));
      const grid = el("div", "me-picker");
      list.forEach((m) => {
        const b = el("button", "me-pick");
        b.type = "button";
        b.innerHTML = `${alumni ? "" : m.photo ? `<img src="${safeText(m.photo)}" alt="" loading="lazy" decoding="async">` : `<span class="avatar"></span>`}
          <span><strong>${safeText(m.name)}</strong><br><span class="muted small">${safeText(m.role || "")}</span></span>`;
        b.addEventListener("click", () => { location.hash = memberSlug(m); });
        grid.appendChild(b);
      });
      box.appendChild(grid);
    });
  }

  function renderEditor(m, pubs, endpoint, alumni) {
    const id = memberSlug(m);
    // 졸업생의 bio는 연구 분야가 아니라 졸업 연도라서 건드리지 않는다
    const current = () => toDraft(m, alumni ? [] : memberInterests(m), memberCardInterests(m));
    const original = current();
    let draft = store.get(id) || current();
    // 예전 화면에서 저장된 초안은 연구 분야가 한 줄 글자였다
    if (!Array.isArray(draft.interests)) draft.interests = alumni ? [] : String(draft.interests || "").split(",").map((x) => x.trim()).filter(Boolean).map((text, i) => ({ text, card: i < MAX.picks }));
    let preview = false;
    let sending = false;
    const back = () => { location.hash = ""; };
    const changed = () => {
      if (same(draft, original)) store.del(id); else store.set(id, draft);
      setStatus(same(draft, original) ? "" : "작성 중인 내용은 이 브라우저에 자동 저장됩니다.");
    };

    root.innerHTML = "";
    const holder = el("div", "");
    const bar = el("div", "me-bar");
    root.append(holder, bar);

    const status = el("p", "me-status");
    status.setAttribute("role", "status");
    const setStatus = (text, kind) => { status.className = `me-status ${kind || ""}`.trim(); status.textContent = text; };
    const button = (text, cls, fn) => { const b = el("button", `me-btn ${cls}`.trim(), safeText(text)); b.type = "button"; b.addEventListener("click", fn); return b; };

    const resetBtn = button("처음 내용으로", "", () => {
      if (!window.confirm("작성한 내용을 지우고 지금 홈페이지에 있는 내용으로 되돌릴까요?")) return;
      draft = current();
      store.del(id);
      draw();
      setStatus("");
    });
    const previewBtn = button("미리보기", "", () => { preview = !preview; previewBtn.textContent = preview ? "계속 편집" : "미리보기"; draw(); });
    const code = el("input", "me-field me-code");
    code.type = "password";
    code.placeholder = "연구실 코드";
    code.autocomplete = "off";
    code.setAttribute("aria-label", "연구실 코드");
    const sendBtn = button(endpoint ? "제출" : "파일로 저장", "primary", submit);
    bar.append(status, resetBtn, previewBtn);
    if (endpoint) bar.appendChild(code);
    bar.appendChild(sendBtn);

    function draw() {
      holder.innerHTML = "";
      holder.appendChild(preview ? drawPreview() : drawForm());
      holder.querySelectorAll("textarea").forEach(grow);
    }
    const grow = (t) => { t.style.height = "auto"; t.style.height = `${t.scrollHeight + 2}px`; };

    function drawPreview() {
      const { profile } = toProfile(draft, alumni);
      return buildMemberDetail({ ...m, ...profile }, pubs, back);
    }

    function drawForm() {
      // 이름/사진/직함/논문 목록은 홈페이지 카드를 그대로 쓰고, 나머지는 입력칸으로 채운다
      const card = buildMemberDetail({ name: m.name, role: m.role, photo: m.photo, aliases: m.aliases }, pubs, back);
      if (alumni) { card.querySelector(".member-detail-photo").remove(); card.classList.add("me-nophoto"); }
      const body = card.querySelector(".member-detail-body");
      const pubSec = body.querySelector(".member-detail-section");
      const add = (node) => body.insertBefore(node, pubSec);

      // ---- 링크 아이콘: 누르면 아래에 주소 칸이 열린다 ----
      const icons = el("div", "member-socials");
      const linkBox = el("div", "me-link");
      linkBox.hidden = true;
      MEMBER_SOCIALS.forEach(({ key, label, svg }) => {
        const b = el("button", "member-social me-social", svg);
        b.type = "button";
        b.dataset.key = key;
        b.title = label;
        b.setAttribute("aria-label", `${label} 입력`);
        b.setAttribute("aria-expanded", "false");
        b.classList.toggle("is-empty", !draft[key]);
        b.addEventListener("click", () => openLink(key, b.getAttribute("aria-expanded") !== "true"));
        icons.appendChild(b);
      });
      const openLink = (key, show) => {
        icons.querySelectorAll("button").forEach((b) => b.setAttribute("aria-expanded", String(show && b.dataset.key === key)));
        linkBox.hidden = !show;
        linkBox.innerHTML = "";
        if (!show) return;
        const input = field("input", draft[key], LINKS[key], MAX.link, LABEL[key], (v) => {
          draft[key] = v;
          icons.querySelector(`[data-key="${key}"]`).classList.toggle("is-empty", !v.trim());
          changed();
        });
        input.id = "meLinkInput";
        input.type = key === "email" ? "email" : "url";
        input.classList.toggle("is-bad", cleanLink(key, draft[key]) === null);
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") openLink(key, false); });
        const lab = el("label", "", safeText(LABEL[key]));
        lab.htmlFor = input.id;
        linkBox.append(lab, input);
        input.focus();
      };
      card.openLink = openLink;
      add(icons);
      add(linkBox);
      add(el("p", "me-note", "아이콘을 눌러 주소를 입력하세요. 비워 두면 홈페이지에 보이지 않습니다."));

      const interests = section("Research Interests");
      const list = el("ul", "me-edu me-interests");
      const drawInterests = () => {
        list.innerHTML = "";
        const full = draft.interests.filter((r) => r.card).length >= MAX.picks;
        draft.interests.forEach((r, i) => {
          const li = el("li", "");
          const pick = el("label", "me-check");
          const box = el("input", "");
          box.type = "checkbox";
          box.checked = r.card;
          box.disabled = full && !r.card; // 2개를 골랐으면 나머지는 잠근다
          box.setAttribute("aria-label", `연구 분야 ${i + 1} 목록에 표시`);
          box.addEventListener("change", () => { r.card = box.checked; drawInterests(); list.children[i].querySelector("input").focus(); changed(); });
          pick.append(box, el("span", "", "목록에 표시"));
          pick.classList.toggle("is-off", box.disabled);
          const text = field("input", r.text, "예: LLM acceleration", MAX.interest, `연구 분야 ${i + 1}`, (v) => { r.text = v; changed(); });
          text.classList.add("me-interest");
          const del = el("button", "me-del", "&times;");
          del.type = "button";
          del.setAttribute("aria-label", `연구 분야 ${i + 1} 삭제`);
          del.addEventListener("click", () => { draft.interests.splice(i, 1); drawInterests(); changed(); });
          li.append(pick, text, del);
          list.appendChild(li);
        });
        addInterest.hidden = draft.interests.length >= MAX.interests;
      };
      const addInterest = button("+ 연구 분야 추가", "me-add", () => {
        draft.interests.push({ text: "", card: !draft.interests.some((r) => r.card) });
        drawInterests();
        list.lastElementChild.querySelector(".me-interest").focus();
      });
      drawInterests();
      interests.append(list, addInterest, el("p", "me-note", "적은 내용은 모두 상세 프로필에 나옵니다. Members 목록에는 체크한 것만 나옵니다 (1~2개)."));
      if (!alumni) add(interests);

      const intro = section("Introduction");
      const about = field("textarea", draft.about, "자기소개를 적어 주세요. 줄바꿈은 그대로 보입니다.", MAX.about, "Introduction", (v) => { draft.about = v; grow(about); changed(); });
      intro.append(about, el("p", "me-note", "안 적으면 홈페이지에 Introduction 항목이 나오지 않습니다."));
      add(intro);

      const edu = section("Education");
      const ul = el("ul", "me-edu");
      const drawEdu = () => {
        ul.innerHTML = "";
        draft.education.forEach((r, i) => {
          const li = el("li", "");
          const desc = field("input", r.desc, "예: M.S., Electrical and Electronic Engineering, Yonsei University", MAX.desc, `학력 ${i + 1}`, (v) => { r.desc = v; changed(); });
          desc.classList.add("me-desc");
          const del = el("button", "me-del", "&times;");
          del.type = "button";
          del.setAttribute("aria-label", `학력 ${i + 1} 삭제`);
          del.addEventListener("click", () => { draft.education.splice(i, 1); drawEdu(); changed(); });
          li.append(desc, field("input", r.period, "Mar 2025 – Present", MAX.period, `기간 ${i + 1}`, (v) => { r.period = v; changed(); }), del);
          ul.appendChild(li);
        });
        addBtn.hidden = draft.education.length >= MAX.education;
      };
      const addBtn = button("+ 학력 추가", "me-add", () => {
        draft.education.push({ desc: "", period: "" });
        drawEdu();
        ul.lastElementChild.querySelector("input").focus();
      });
      drawEdu();
      edu.append(ul, addBtn, el("p", "me-note", "안 적으면 홈페이지에 Education 항목이 나오지 않습니다."));
      add(edu);

      if (pubSec) pubSec.appendChild(el("p", "me-note", "논문 목록은 Publications에서 자동으로 채워집니다."));
      return card;
    }

    function showErrors(errors) {
      if (preview) { preview = false; previewBtn.textContent = "미리보기"; draw(); }
      const interestError = {
        interestsEmpty: "연구 분야를 하나 이상 적어 주세요.",
        interestsPick: "Members 목록에 보일 연구 분야를 1~2개 체크해 주세요.",
        interestsLong: "연구 분야가 너무 깁니다. 전체를 조금 줄여 주세요."
      }[errors[0]];
      if (interestError) {
        holder.querySelector(".me-interests").scrollIntoView({ block: "center" });
        setStatus(interestError, "bad");
      } else if (errors[0] === "education") {
        holder.querySelectorAll(".me-desc").forEach((n, i) => n.classList.toggle("is-bad", !n.value.trim() && !!draft.education[i].period.trim()));
        setStatus("학력에서 기간만 적힌 줄이 있습니다.", "bad");
      } else {
        holder.querySelector(".member-detail").openLink(errors[0], true);
        setStatus(`${LABEL[errors[0]]} 주소를 확인해 주세요.`, "bad");
      }
    }

    async function submit() {
      if (sending) return;
      const { profile, errors } = toProfile(draft, alumni);
      if (errors.length) { showErrors(errors); return; }
      const payload = { id, name: m.name, profile: { ...profile, interests: packInterests(profile), cardInterests: undefined } };
      if (!endpoint) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
        a.download = `profile-${id}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        setStatus("파일로 저장했습니다. 홈페이지 담당자에게 보내 주세요.", "ok");
        return;
      }
      if (!code.value.trim()) { code.classList.add("is-bad"); code.focus(); setStatus("연구실 코드를 입력해 주세요.", "bad"); return; }
      sending = true;
      sendBtn.disabled = true;
      setStatus("제출하는 중입니다…");
      try {
        // 문자열 그대로 보내면 구글 Apps Script가 별도 설정 없이 받을 수 있다
        const res = await fetch(endpoint, { method: "POST", body: JSON.stringify({ ...payload, code: code.value.trim() }) });
        const out = await res.json();
        if (!out.ok) throw new Error(out.error || "");
        setStatus("제출했습니다. 담당자가 확인하면 홈페이지에 반영됩니다.", "ok");
      } catch (e) {
        const known = { code: "연구실 코드가 맞지 않습니다.", busy: "잠시 후 다시 시도해 주세요.", setup: "아직 제출을 받을 준비가 되지 않았습니다. 담당자에게 알려 주세요." };
        if (e.message === "code") { code.classList.add("is-bad"); code.focus(); }
        setStatus(known[e.message] || "제출하지 못했습니다. 작성한 내용은 저장되어 있으니 잠시 후 다시 시도해 주세요.", "bad");
      } finally {
        sending = false;
        sendBtn.disabled = false;
      }
    }
    code.addEventListener("input", () => code.classList.remove("is-bad"));
    code.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });

    draw();
    if (!same(draft, original)) setStatus("전에 작성하던 내용을 불러왔습니다.");
  }

  async function start() {
    const [members, pubs, config] = await Promise.all([
      fetchJSON("data/members.json"), fetchJSON("data/publications.json"), fetchJSON("data/member-edit.json")
    ]);
    const groups = [["Students", members.students || []], ["Alumni", members.alumni || []]];
    const all = groups.flatMap(([, list]) => list);
    const lead = document.getElementById("meLead");
    const leadText = lead.textContent;
    const route = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const m = id && all.find((x) => memberSlug(x) === id);
      lead.textContent = m ? "칸을 눌러 바로 고치고, 아래에서 미리 본 뒤 제출하세요." : leadText;
      if (m) renderEditor(m, pubs, config.endpoint || "", (members.alumni || []).includes(m)); else renderPicker(groups);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", route);
    route();
  }
  start().catch((e) => {
    console.error(e);
    root.innerHTML = `<p class="muted">내용을 불러오지 못했습니다. 새로고침해 주세요.</p>`;
  });
})();
