(() => {
  // Header shadow on scroll
  const hdr = document.querySelector('[data-header]');
  const onScroll = () => hdr && hdr.classList.toggle('scrolled', window.scrollY > 10);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Mobile nav
  const t = document.querySelector('.nav-toggle'), n = document.getElementById('nav');
  if (t && n) t.addEventListener('click', () => {
    const open = n.classList.toggle('open');
    t.setAttribute('aria-expanded', open); document.body.classList.toggle('menu-open', open);
  });
  document.querySelectorAll('.has-menu > a').forEach(a => a.addEventListener('click', e => {
    if (matchMedia('(max-width:1020px)').matches) {
      const li = a.parentElement; if (!li.classList.contains('open')) { e.preventDefault(); li.classList.add('open'); }
    }
  }));

  // Reveal on scroll
  const els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((el, i) => { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });
    document.querySelectorAll('.steps li').forEach(li => io.observe(li));
  } else els.forEach(el => el.classList.add('in'));

  // Pause hero/film video when off-screen or reduced motion
  const vid = document.querySelector('.film-video');
  if (vid) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { vid.removeAttribute('autoplay'); vid.pause(); }
    else if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => e.isIntersecting ? vid.play().catch(() => {}) : vid.pause()).observe(vid);
  }

  // Gallery filters
  document.querySelectorAll('.filter').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.filter').forEach(x => x.classList.toggle('on', x === b));
    const f = b.dataset.filter;
    document.querySelectorAll('.g-item').forEach(g => g.classList.toggle('hide', f !== 'all' && !g.dataset.tags.split(' ').includes(f)));
  }));

  // Lightbox
  const lb = document.querySelector('[data-lightbox]');
  if (lb) {
    const im = lb.querySelector('img'), cap = lb.querySelector('.lb-cap');
    let list = [], idx = 0;
    const show = i => { idx = (i + list.length) % list.length; const b = list[idx]; im.src = b.dataset.full; im.alt = b.dataset.cap || ''; cap.textContent = b.dataset.cap || ''; };
    const close = () => { lb.hidden = true; document.body.style.overflow = ''; };
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-full]'); if (!b) return;
      const g = b.closest('[data-gallery]');
      list = [...(g ? g.querySelectorAll('[data-full]') : [b])].filter(x => !x.classList.contains('hide'));
      show(list.indexOf(b)); lb.hidden = false; document.body.style.overflow = 'hidden'; lb.querySelector('.lb-close').focus();
    });
    lb.querySelector('.lb-close').onclick = close;
    lb.querySelector('.lb-prev').onclick = () => show(idx - 1);
    lb.querySelector('.lb-next').onclick = () => show(idx + 1);
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
  }

  // Lead forms: AJAX submit, inline success
  document.querySelectorAll('[data-lead-form]').forEach(f => f.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = f.querySelector('.form-msg'); msg.className = 'form-msg'; msg.textContent = '';
    const name = f.name.value.trim(), phone = f.phone.value.trim(), email = f.email ? f.email.value.trim() : '';
    if (!name || phone.replace(/\D/g, '').length < 10) { msg.className = 'form-msg err'; msg.textContent = 'Please add your name and a 10-digit phone number.'; (name ? f.phone : f.name).focus(); return; }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) { msg.className = 'form-msg err'; msg.textContent = 'That email address doesn’t look right.'; f.email.focus(); return; }
    const data = new URLSearchParams(new FormData(f));
    f.classList.add('sending'); f.querySelector('button[type=submit] span').textContent = 'Sending…';
    try {
      const r = await fetch(f.action, { method: 'POST', headers: { Accept: 'application/json' }, body: data });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || 'Something went wrong.');
      f.innerHTML = '<div class="sent-box"><div class="check-big">✓</div><p class="hc-title">Thanks, ' + name.split(' ')[0].replace(/[<>&]/g, '') + '! We got it.</p><p class="hc-sub">David will reach out shortly — usually the same business day.</p></div>';
      f.classList.add('sent');
      if (window.gtag) gtag('event', 'generate_lead');
    } catch (err) {
      f.classList.remove('sending'); f.querySelector('button[type=submit] span').textContent = 'Request my free estimate';
      msg.className = 'form-msg err'; msg.textContent = err.message + ' You can also call (508) 317-0362.';
    }
  }));
})();
