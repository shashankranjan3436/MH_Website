/* Overview pages (Mutual Funds, SIF, GIFT City Funds): shared behaviour.
   1. Pins the section bar (.mfo-nav) just below the site header, whatever the header's height.
   2. Highlights the section in view in the bar, and keeps that link scrolled into view on phones.
   3. Table filters: [data-filter-table] wires a search box and chip groups to a table's rows. */
(() => {
  const head = document.querySelector('.sr-head');
  const setHead = () => { if (head) document.documentElement.style.setProperty('--mfo-head', head.offsetHeight + 'px'); };
  setHead();
  window.addEventListener('resize', setHead);

  const links = [...document.querySelectorAll('.mfo-nav a')];
  if (links.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(a => a.classList.toggle('is-active', a.hash === '#' + en.target.id));
      const act = links.find(a => a.classList.contains('is-active'));
      if (act) { const ul = act.closest('ul'); ul.scrollLeft = act.offsetLeft - ul.clientWidth / 2 + act.offsetWidth / 2; }
    }), { rootMargin: '-40% 0px -55% 0px' });
    links.forEach(a => { const t = document.querySelector(a.hash); if (t) spy.observe(t); });
  }

  /* Table filters. Markup:
     <div data-filter-table="#tableId">
       <input type="search" data-filter-q>
       <div data-filter-group="category"><button data-value="">All</button><button data-value="Equity Long-Short">…</button></div>
       <p data-filter-count></p>
     </div>
     Rows carry data-category="…" etc.; the search matches the row's text. */
  document.querySelectorAll('[data-filter-table]').forEach(box => {
    const table = document.querySelector(box.dataset.filterTable);
    if (!table) return;
    const rows = [...table.tBodies[0].rows];
    const q = box.querySelector('[data-filter-q]');
    const groups = [...box.querySelectorAll('[data-filter-group]')];
    const count = box.querySelector('[data-filter-count]');
    const empty = box.parentElement.querySelector('[data-filter-empty]');
    const state = {};
    function render() {
      const term = q ? q.value.trim().toLowerCase() : '';
      let shown = 0;
      rows.forEach(r => {
        let on = !term || r.textContent.toLowerCase().includes(term);
        for (const k in state) if (state[k] && r.dataset[k] !== state[k]) on = false;
        r.hidden = !on;
        if (on) shown++;
      });
      if (count) count.textContent = shown === rows.length ? `Showing all ${rows.length}` : `Showing ${shown} of ${rows.length}`;
      if (empty) empty.hidden = shown !== 0;
    }
    groups.forEach(g => {
      const key = g.dataset.filterGroup;
      state[key] = '';
      g.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        state[key] = b.dataset.value;
        g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
        render();
      });
    });
    if (q) q.addEventListener('input', render);
    box.hidden = false;
    render();
  });

  /* Step-by-step tabs (the Mutual Funds page's "Start investing in 5 steps", reusable):
     <ol class="mfo-steps" data-steps="#json-id"></ol><div class="mfo-step"></div>, with the steps as JSON:
     [{ "t": tab label, "h": heading, "p": text, "li": [points], "tip": [title, text] (optional) }] */
  document.querySelectorAll('ol.mfo-steps[data-steps]').forEach((list, n) => {
    const src = document.querySelector(list.dataset.steps);
    const panel = list.nextElementSibling;
    if (!src || !panel) return;
    const STEPS = JSON.parse(src.textContent);
    const id = 'mfo-steps' + n;
    list.setAttribute('role', 'tablist');
    panel.setAttribute('role', 'tabpanel');
    panel.tabIndex = 0;
    function showStep(i, focus) {
      const s = STEPS[i];
      list.querySelectorAll('button').forEach((b, j) => { b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1; if (j === i && focus) b.focus(); });
      panel.setAttribute('aria-labelledby', `${id}-${i}`);
      panel.classList.toggle('mfo-step--solo', !s.tip);
      panel.innerHTML = `<div><p class="mfo-eyebrow">Step ${i + 1} of ${STEPS.length}</p><h3>${s.h}</h3><p>${s.p}</p><ul>${s.li.map(x => `<li>${x}</li>`).join('')}</ul></div>` +
        (s.tip ? `<div class="mfo-tip"><b>${s.tip[0]}</b>${s.tip[1]}</div>` : '');
    }
    STEPS.forEach((s, i) => {
      const li = document.createElement('li');
      li.innerHTML = `<button type="button" role="tab" id="${id}-${i}"><span class="mfo-dot">${i + 1}</span><span class="mfo-lbl">${s.t}</span></button>`;
      const b = li.firstChild;
      b.addEventListener('click', () => showStep(i));
      b.addEventListener('keydown', e => {
        const d = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 0;
        if (d) { e.preventDefault(); showStep((i + d + STEPS.length) % STEPS.length, true); }
      });
      list.appendChild(li);
    });
    showStep(0);
  });

  /* Reviews carousel: [data-rslider] holds .mfo-review cards. One is in front; the previous and next wait behind it.
     Arrows, dots, keyboard arrows, a click on a side card and a swipe all move it; it wraps around in both directions. */
  document.querySelectorAll('[data-rslider]').forEach(sl => {
    const cards = [...sl.querySelectorAll('.mfo-review')], n = cards.length;
    if (n < 2) return;
    const dotsBox = sl.querySelector('[data-rdots]'), live = sl.querySelector('[data-rlive]');
    const dots = cards.map((c, j) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Show review ${j + 1} of ${n}`);
      b.addEventListener('click', () => show(j));
      dotsBox.appendChild(b);
      return b;
    });
    let i = 0;
    function show(k) {
      i = (k + n) % n;
      cards.forEach((c, j) => {
        const d = (j - i + n) % n;
        c.classList.toggle('is-active', d === 0);
        c.classList.toggle('is-next', d === 1 && n > 2);
        c.classList.toggle('is-prev', d === n - 1);
        c.setAttribute('aria-hidden', d === 0 ? 'false' : 'true');
      });
      dots.forEach((b, j) => b.setAttribute('aria-current', j === i ? 'true' : 'false'));
      if (live) live.textContent = `Review ${i + 1} of ${n}`;
    }
    sl.querySelector('[data-rprev]').addEventListener('click', () => show(i - 1));
    sl.querySelector('[data-rnext]').addEventListener('click', () => show(i + 1));
    cards.forEach(c => c.addEventListener('click', () => {
      if (c.classList.contains('is-prev')) show(i - 1);
      else if (c.classList.contains('is-next')) show(i + 1);
    }));
    sl.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(i - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(i + 1); }
    });
    let x0 = null;
    sl.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    sl.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) show(dx < 0 ? i + 1 : i - 1);
      x0 = null;
    });
    show(0);
  });
})();
