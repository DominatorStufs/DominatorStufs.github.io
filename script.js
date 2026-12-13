(() => {
  document.getElementById('year').textContent = new Date().getFullYear();
  const canvas = document.getElementById('scene');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, angle = 0, tilt = 0, targetTilt = 0;
  let motion = { smooth: (a, b, t) => a + (b - a) * t, advance: (a, s) => (a + s) % (Math.PI * 2) };
  // The site stays usable when opened directly or when WebAssembly is unavailable.
  if (location.protocol !== 'file:' && typeof WebAssembly !== 'undefined') {
    fetch('portfolio_motion.wasm').then(response => {
      if (!response.ok) throw new Error('Motion module unavailable');
      return response.arrayBuffer();
    }).then(bytes => WebAssembly.instantiate(bytes)).then(result => { motion = result.instance.exports; }).catch(() => {});
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width; height = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduced.matches) draw();
  }
  function draw() {
    if (canvas.dataset.hidden === "true") return;
    ctx.clearRect(0, 0, width, height);
    const size = Math.min(width, height) * .33;
    const cx = width * .51, cy = height * .49;
    // Layered, rotating wireframe torus. Perspective projection gives real depth
    // without requiring a heavyweight 3D library.
    const project = (u, v) => {
      const R = 1, r = .38;
      let x = (R + r * Math.cos(v)) * Math.cos(u);
      let y = r * Math.sin(v);
      let z = (R + r * Math.cos(v)) * Math.sin(u);
      const a = angle, b = -.55 + tilt;
      const x1 = x * Math.cos(a) - z * Math.sin(a);
      const z1 = x * Math.sin(a) + z * Math.cos(a);
      const y1 = y * Math.cos(b) - z1 * Math.sin(b);
      const z2 = y * Math.sin(b) + z1 * Math.cos(b);
      const perspective = 3.8 / (3.8 + z2);
      return [cx + x1 * size * perspective, cy + y1 * size * perspective];
    };
    ctx.lineWidth = 1;
    for (let ring = 0; ring < 40; ring++) {
      const u = ring * Math.PI * 2 / 40;
      ctx.beginPath();
      for (let j = 0; j <= 64; j++) {
        const point = project(u, j * Math.PI * 2 / 64);
        j ? ctx.lineTo(...point) : ctx.moveTo(...point);
      }
      ctx.strokeStyle = `rgba(245, ${30 + ring % 4 * 8}, 39, .68)`; ctx.stroke();
    }
    for (let ring = 0; ring < 18; ring++) {
      const v = ring * Math.PI * 2 / 18; ctx.beginPath();
      for (let j = 0; j <= 100; j++) {
        const point = project(j * Math.PI * 2 / 100, v);
        j ? ctx.lineTo(...point) : ctx.moveTo(...point);
      }
      ctx.strokeStyle = 'rgba(240, 42, 45, .34)'; ctx.stroke();
    }
  }
  let last = 0;
  function frame(time) {
    if (reduced.matches) { draw(); last = 0; return; }
    const delta = Math.min((time - (last || time)) / 16.67, 3); last = time;
    angle = motion.advance(angle, .004 * delta);
    tilt = motion.smooth(tilt, targetTilt, .04);
    draw(); requestAnimationFrame(frame);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', event => { targetTilt = (event.clientY / window.innerHeight - .5) * .35; }, { passive: true });
  reduced.addEventListener('change', () => { if (reduced.matches) draw(); else requestAnimationFrame(frame); });
  resize(); requestAnimationFrame(frame);
})();

// Public GitHub archive: live data where available, checked-in snapshot as fallback.
(() => {
  const grid = document.getElementById('repo-grid');
  if (!grid) return;
  const search = document.getElementById('repo-search');
  const count = document.getElementById('repo-count');
  const buttons = [...document.querySelectorAll('.repo-filters button')];
  let repos = [], filter = 'all';
  const render = () => {
    const query = search.value.trim().toLowerCase();
    const visible = repos.filter(repo => (filter === 'all' || (filter === 'fork' ? repo.fork : !repo.fork)) && `${repo.name} ${repo.description || ''} ${repo.language || ''}`.toLowerCase().includes(query));
    count.textContent = String(repos.length);
    grid.replaceChildren();
    if (!visible.length) { const message = document.createElement('p'); message.className = 'repo-message'; message.textContent = 'No repositories match your search.'; grid.append(message); return; }
    visible.forEach(repo => {
      const card = document.createElement('a'); card.className = 'repo-card tilt-card';
      // Only allow links to the expected GitHub account.
      card.href = `https://github.com/DominatorStufs/${encodeURIComponent(repo.name)}`;
      card.target = '_blank'; card.rel = 'noopener noreferrer';
      const top = document.createElement('div'); top.className = 'repo-card-top';
      const kind = document.createElement('span'); kind.textContent = repo.fork ? 'FORK' : 'REPOSITORY';
      const arrow = document.createElement('span'); arrow.className = 'arrow'; arrow.textContent = '↗'; top.append(kind, arrow);
      const title = document.createElement('h4'); title.textContent = repo.name;
      const description = document.createElement('p'); description.textContent = repo.description || 'Explore this repository on GitHub.';
      const bottom = document.createElement('div'); bottom.className = 'repo-card-bottom';
      const language = document.createElement('span'); language.className = 'language'; language.textContent = repo.language || 'GITHUB';
      const stars = document.createElement('span'); stars.textContent = `★ ${repo.stargazers_count || 0}`; bottom.append(language, stars);
      card.append(top, title, description, bottom); grid.append(card);
    });
  };
  buttons.forEach(button => button.addEventListener('click', () => { filter = button.dataset.filter; buttons.forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-pressed', String(active)); }); render(); }));
  search.addEventListener('input', render);
  const read = url => fetch(url).then(response => { if (!response.ok) throw new Error('Could not load repositories'); return response.json(); }).then(data => { if (!Array.isArray(data)) throw new Error('Invalid repository data'); return data; });
  // GitHub currently has fewer than 100 public repositories; snapshot remains useful offline/rate-limited.
  read('https://api.github.com/users/DominatorStufs/repos?per_page=100&sort=updated').catch(() => read('repos.json')).then(data => { repos = data; render(); }).catch(() => { grid.textContent = 'Repositories could not be loaded. Visit the GitHub profile to see them.'; });
})();

// Scroll reveals and pointer-driven perspective; no motion for users who opt out.
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!reduced.matches && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-reveal');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); } }), { threshold: .1 });
    document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
  }
  document.addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType === 'touch') return;
    const card = event.target.closest('.tilt-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    card.style.transform = `perspective(900px) rotateX(${-y * 7}deg) rotateY(${x * 7}deg) translateY(-4px)`;
  }, { passive: true });
  document.addEventListener('pointerout', event => {
    const card = event.target.closest('.tilt-card');
    if (card && !card.contains(event.relatedTarget)) card.style.transform = '';
  });
})();

// A subtle page progress indicator and active navigation state on every page.
(() => {
  const page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.site-header nav a').forEach(link => { if (link.getAttribute('href') === page) link.setAttribute('aria-current', 'page'); });
  const bar = document.createElement('div'); bar.className = 'scroll-progress'; bar.setAttribute('aria-hidden', 'true'); document.body.append(bar);
  let queued = false;
  const update = () => { const distance = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${distance > 0 ? Math.min(1, Math.max(0, scrollY / distance)) : 0})`; queued = false; };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update); update();
})();

// A small pointer ripple is decorative; native links and keyboard behavior stay intact.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('pointerdown', event => {
    if (reduced.matches) return;
    const button = event.target.closest('.button, .header-cta, .repo-filters button, .contact-circle');
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const ripple = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    ripple.className = 'button-ripple';
    ripple.setAttribute('aria-hidden', 'true');
    Object.assign(ripple.style, { width: `${size}px`, height: `${size}px`, left: `${event.clientX - rect.left}px`, top: `${event.clientY - rect.top}px` });
    button.append(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    setTimeout(() => ripple.remove(), 800);
  });
})();

// Pointer-relative depth and lighting on primary buttons, without changing clicks or focus.
(() => {
  const motionAllowed = matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)');
  document.addEventListener('pointermove', event => {
    if (!motionAllowed.matches) return;
    const button = event.target.closest('.button-red');
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    button.style.setProperty('--button-x', `${(0.5 - y) * 12}deg`);
    button.style.setProperty('--button-y', `${(x - 0.5) * 12}deg`);
    button.style.setProperty('--shine-x', `${x * 100}%`);
    button.style.setProperty('--shine-y', `${y * 100}%`);
  }, { passive: true });
  document.addEventListener('pointerout', event => {
    const button = event.target.closest('.button-red');
    if (!button || button.contains(event.relatedTarget)) return;
    ['--button-x', '--button-y', '--shine-x', '--shine-y'].forEach(property => button.style.removeProperty(property));
  });
})();
