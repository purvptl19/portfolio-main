// ===================================
// Portfolio JavaScript — "Ink & Ember"
// ===================================
document.addEventListener('DOMContentLoaded', () => {
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // ---------- Scroll reveal ----------
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(e => {
            if (e.isIntersecting) { e.target.classList.add('revealed'); revealObserver.unobserve(e.target); }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal, .reveal-left, .reveal-right, .reveal-scale').forEach(el => revealObserver.observe(el));

    // ---------- Scroll progress bar ----------
    const progress = document.createElement('div');
    progress.className = 'scroll-progress';
    document.body.appendChild(progress);

    // ---------- Cursor spotlight ----------
    if (finePointer && !reduceMotion) {
        let raf = null;
        window.addEventListener('pointermove', (e) => {
            if (raf) return;
            raf = requestAnimationFrame(() => {
                document.documentElement.style.setProperty('--mx', e.clientX + 'px');
                document.documentElement.style.setProperty('--my', e.clientY + 'px');
                raf = null;
            });
        });
    }

    // ---------- Text scramble (hero title) ----------
    class Scramble {
        constructor(el) { this.el = el; this.chars = '!<>-_\\/[]{}—=+*^?#________'; }
        run(finalText) {
            return new Promise(resolve => {
                const len = finalText.length;
                const queue = [...finalText].map((to, i) => ({
                    to, start: Math.floor(Math.random() * 20), end: 20 + Math.floor(Math.random() * 25) + i, char: ''
                }));
                let frame = 0;
                const tick = () => {
                    let out = '', done = 0;
                    queue.forEach(q => {
                        if (frame >= q.end) { done++; out += q.to; }
                        else if (frame >= q.start) {
                            if (!q.char || Math.random() < 0.28) q.char = this.chars[Math.floor(Math.random() * this.chars.length)];
                            out += q.to === ' ' ? ' ' : q.char;
                        } else out += q.to === ' ' ? ' ' : '';
                    });
                    this.el.textContent = out;
                    if (done === len) return resolve();
                    frame++; requestAnimationFrame(tick);
                };
                tick();
            });
        }
    }
    const heroTitle = $('.hero-title');
    if (heroTitle && !reduceMotion) {
        const text = heroTitle.textContent.trim();
        heroTitle.style.minHeight = heroTitle.offsetHeight + 'px';
        setTimeout(() => new Scramble(heroTitle).run(text), 350);
        heroTitle.addEventListener('mouseenter', () => new Scramble(heroTitle).run(text));
    }

    // ---------- Typing effect ----------
    const typedEl = $('#typedText');
    if (typedEl) {
        const phrases = (typedEl.getAttribute('data-phrases') || 'Student').split('|').filter(Boolean);
        let p = 0, c = 0, deleting = false;
        const type = () => {
            const word = phrases[p];
            c += deleting ? -1 : 1;
            typedEl.textContent = word.substring(0, c);
            let delay = deleting ? 35 : 75 + Math.random() * 50;
            if (!deleting && c === word.length) { delay = 1900; deleting = true; }
            else if (deleting && c === 0) { deleting = false; p = (p + 1) % phrases.length; delay = 350; }
            setTimeout(type, delay);
        };
        setTimeout(type, 1200);
    }

    // ---------- Counters ----------
    const counters = $$('.stat-number[data-target]');
    if (counters.length) {
        const co = new IntersectionObserver((entries) => {
            if (!entries[0].isIntersecting) return;
            co.disconnect();
            counters.forEach(el => {
                const target = parseInt(el.dataset.target, 10) || 0;
                const t0 = performance.now(), dur = 1800;
                const step = (now) => {
                    const k = Math.min((now - t0) / dur, 1);
                    // ease-out-expo
                    const eased = k === 1 ? 1 : 1 - Math.pow(2, -10 * k);
                    el.textContent = Math.round(eased * target) + '+';
                    if (k < 1) requestAnimationFrame(step);
                };
                requestAnimationFrame(step);
            });
        }, { threshold: 0.5 });
        co.observe(counters[0].closest('.hero-stats'));
    }

    // ---------- Skill bars ----------
    const bars = $$('.skill-progress[data-width]');
    const barObs = new IntersectionObserver((entries) => {
        entries.forEach(e => {
            if (!e.isIntersecting) return;
            const bar = e.target;
            const delay = (bar.closest('.skill-item')?.offsetTop || 0) / 6;
            setTimeout(() => { bar.style.width = bar.dataset.width; }, delay);
            barObs.unobserve(bar);
        });
    }, { threshold: 0.3 });
    bars.forEach(b => { b.style.width = '0%'; barObs.observe(b); });

    // ---------- Mobile menu ----------
    const mobileToggle = $('#mobileToggle'), navMenu = $('#navMenu'), navOverlay = $('#navOverlay');
    const setMenu = (open) => {
        mobileToggle?.classList.toggle('active', open);
        navMenu?.classList.toggle('active', open);
        navOverlay?.classList.toggle('active', open);
        document.body.style.overflow = open ? 'hidden' : '';
    };
    mobileToggle?.addEventListener('click', () => setMenu(!navMenu.classList.contains('active')));
    navOverlay?.addEventListener('click', () => setMenu(false));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
    const navLinks = $$('.nav-link');
    navLinks.forEach(l => l.addEventListener('click', () => setMenu(false)));

    // ---------- Scroll handler ----------
    const navbar = $('#navbar'), backToTop = $('#backToTop'), sections = $$('section[id]');
    let ticking = false;
    const onScroll = () => {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
        navbar.classList.toggle('scrolled', y > 50);
        backToTop?.classList.toggle('visible', y > 500);
        let current = '';
        sections.forEach(s => { if (y >= s.offsetTop - 220) current = s.id; });
        navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href').slice(1) === current));
        ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
    onScroll();
    backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // ---------- Theme (respects OS preference on first visit) ----------
    const themeToggle = $('#themeToggle'), icon = themeToggle.querySelector('i');
    const applyTheme = (dark) => {
        document.body.classList.toggle('dark-mode', dark);
        icon.className = dark ? 'fas fa-sun' : 'fas fa-moon';
    };
    let saved = null;
    try { saved = localStorage.getItem('theme'); } catch (_) {}
    applyTheme(saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches);
    themeToggle.addEventListener('click', () => {
        const dark = !document.body.classList.contains('dark-mode');
        applyTheme(dark);
        try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (_) {}
    });

    // ---------- Smooth anchor scroll ----------
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const t = $(a.getAttribute('href'));
        if (!t) return;
        e.preventDefault();
        window.scrollTo({ top: t.offsetTop - 70, behavior: 'smooth' });
    }));

    // ---------- Interactive cards: glow follows cursor + 3D tilt ----------
    if (finePointer && !reduceMotion) {
        $$('.skill-category, .project-card').forEach(card => {
            card.addEventListener('pointermove', e => {
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
                card.style.setProperty('--gx', x * 100 + '%');
                card.style.setProperty('--gy', y * 100 + '%');
                card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 7}deg) rotateY(${(x - 0.5) * 9}deg) translateY(-6px)`;
            });
            card.addEventListener('pointerleave', () => { card.style.transform = ''; });
        });

        // magnetic buttons & social icons
        $$('.btn, .social-link, .back-to-top').forEach(el => {
            el.addEventListener('pointermove', e => {
                const r = el.getBoundingClientRect();
                const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
                el.style.translate = `${dx * 0.22}px ${dy * 0.3}px`;
            });
            el.addEventListener('pointerleave', () => { el.style.translate = ''; });
        });
    }

    // ---------- Toast ----------
    const toast = (msg, ok = true) => {
        const t = document.createElement('div');
        t.setAttribute('role', 'status');
        t.innerHTML = `<i class="fas ${ok ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i> ${msg}`;
        Object.assign(t.style, {
            position: 'fixed', left: '50%', bottom: '2rem', transform: 'translate(-50%, 140%)', zIndex: 2000,
            padding: '.9rem 1.5rem', borderRadius: '999px', font: '600 .95rem var(--font-primary)',
            background: 'var(--ink)', color: 'var(--lime)', border: '2px solid var(--lime)',
            boxShadow: '5px 5px 0 var(--ember)', transition: 'transform .6s cubic-bezier(.22,1,.36,1)'
        });
        document.body.appendChild(t);
        requestAnimationFrame(() => requestAnimationFrame(() => t.style.transform = 'translate(-50%, 0)'));
        setTimeout(() => { t.style.transform = 'translate(-50%, 160%)'; setTimeout(() => t.remove(), 700); }, 3600);
    };

    // ---------- Contact form ----------
    const form = $('#contactForm');
    form?.addEventListener('submit', function (e) {
        e.preventDefault();
        const btn = this.querySelector('button[type="submit"]');
        const original = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
        btn.disabled = true;
        // Simulated send — replace with Formspree / your backend endpoint
        setTimeout(() => {
            toast('Message sent! I\'ll get back to you soon.');
            this.reset();
            btn.innerHTML = original;
            btn.disabled = false;
        }, 1400);
    });

    // ---------- Console easter egg ----------
    console.log('%c Hey there, curious dev 👋 ', 'background:#ff5a1f;color:#fff;font:700 14px monospace;padding:6px 10px;border-radius:6px');
});
