// ===================================
// Hero Particle Network
// Canvas animation for the hero section: particles drift, connect with
// lines, repel from the cursor/touch, and burst on click.
// Theme-aware (follows body.dark-mode), pauses off-screen, and honours
// prefers-reduced-motion.
// ===================================
(() => {
    'use strict';

    const hero = document.getElementById('home');
    const holder = hero && hero.querySelector('.hero-particles');
    if (!hero || !holder) return;

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    holder.append(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // ---------- Config ----------
    const LINK_DIST = 120;
    const MOUSE_RADIUS = 140;
    const MAX_PARTICLES = 160;       // hard cap, including click bursts
    const BURST_SIZE = 10;
    const PALETTES = {
        light: ['#3b5bff', '#8a3ffc', '#ff7a3d'],   // cobalt, violet, tangerine
        dark:  ['#7f93ff', '#b58cff', '#ff9a66']
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let W = 0, H = 0;
    let particles = [];
    let running = false;
    let rafId = 0;
    let palette = PALETTES.light;
    const mouse = { x: null, y: null };

    const readTheme = () => {
        palette = document.body.classList.contains('dark-mode') ? PALETTES.dark : PALETTES.light;
        particles.forEach((p, i) => { p.color = palette[p.colorIndex]; });
    };

    class Particle {
        constructor(x, y) {
            this.x = x ?? Math.random() * W;
            this.y = y ?? Math.random() * H;
            this.vx = (Math.random() - 0.5) * 0.8;
            this.vy = (Math.random() - 0.5) * 0.8;
            this.r = Math.random() * 2 + 1.2;
            this.colorIndex = Math.floor(Math.random() * palette.length);
            this.color = palette[this.colorIndex];
        }

        update() {
            if (mouse.x !== null) {
                const dx = this.x - mouse.x;
                const dy = this.y - mouse.y;
                const d = Math.hypot(dx, dy);
                if (d < MOUSE_RADIUS && d > 0) {
                    const force = (MOUSE_RADIUS - d) / MOUSE_RADIUS;
                    this.vx += (dx / d) * force * 0.6;
                    this.vy += (dy / d) * force * 0.6;
                }
            }

            this.vx *= 0.97;
            this.vy *= 0.97;
            this.x += this.vx;
            this.y += this.vy;

            if (this.x < 0) this.x = W; else if (this.x > W) this.x = 0;
            if (this.y < 0) this.y = H; else if (this.y > H) this.y = 0;

            // gentle random drift so it never stops
            this.vx += (Math.random() - 0.5) * 0.05;
            this.vy += (Math.random() - 0.5) * 0.05;
        }

        draw() {
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    const targetCount = () => Math.min(90, Math.floor((W * H) / 14000));

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = hero.clientWidth;
        H = hero.clientHeight;
        if (!W || !H) return;

        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const want = targetCount();
        while (particles.length < want) particles.push(new Particle());
        if (particles.length > want) particles.length = want;

        if (!running) drawFrame();   // keep static frame correct (reduced motion / paused)
    }

    function connect() {
        ctx.lineWidth = 0.8;
        for (let i = 0; i < particles.length; i++) {
            const a = particles[i];
            for (let j = i + 1; j < particles.length; j++) {
                const b = particles[j];
                const dx = a.x - b.x;
                if (dx > LINK_DIST || dx < -LINK_DIST) continue;
                const dy = a.y - b.y;
                const d = Math.hypot(dx, dy);
                if (d < LINK_DIST) {
                    ctx.globalAlpha = (1 - d / LINK_DIST) * 0.5;
                    ctx.strokeStyle = a.color;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();
                }
            }
        }
    }

    function drawFrame() {
        // clearRect (no translucent trails) so the hero's aurora background shows through
        ctx.clearRect(0, 0, W, H);
        particles.forEach((p) => p.draw());
        connect();
        ctx.globalAlpha = 1;
    }

    function loop() {
        if (!running) return;
        particles.forEach((p) => p.update());
        drawFrame();
        rafId = requestAnimationFrame(loop);
    }

    function start() {
        if (running || reducedMotion.matches) return;
        running = true;
        rafId = requestAnimationFrame(loop);
    }

    function stop() {
        running = false;
        cancelAnimationFrame(rafId);
    }

    // ---------- Pointer interaction (listens on the hero, canvas stays click-through) ----------
    function setPointer(event) {
        const point = event.touches ? event.touches[0] : event;
        if (!point) return;
        const rect = hero.getBoundingClientRect();
        mouse.x = point.clientX - rect.left;
        mouse.y = point.clientY - rect.top;
    }

    const clearPointer = () => { mouse.x = mouse.y = null; };

    hero.addEventListener('mousemove', setPointer);
    hero.addEventListener('mouseleave', clearPointer);
    hero.addEventListener('touchmove', setPointer, { passive: true });
    hero.addEventListener('touchstart', setPointer, { passive: true });
    hero.addEventListener('touchend', clearPointer);
    hero.addEventListener('touchcancel', clearPointer);

    hero.addEventListener('click', (event) => {
        if (reducedMotion.matches) return;
        if (event.target.closest('a, button, input, textarea')) return;   // don't burst on links/buttons

        const rect = hero.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        for (let i = 0; i < BURST_SIZE; i++) {
            const p = new Particle(x, y);
            p.vx = (Math.random() - 0.5) * 8;
            p.vy = (Math.random() - 0.5) * 8;
            particles.push(p);
        }
        if (particles.length > MAX_PARTICLES) {
            particles.splice(0, particles.length - MAX_PARTICLES);
        }
    });

    // ---------- Lifecycle ----------
    new ResizeObserver(resize).observe(hero);

    // Only animate while the hero is on screen
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
            entries.forEach((entry) => (entry.isIntersecting ? start() : stop()));
        }, { threshold: 0 }).observe(hero);
    } else {
        start();
    }

    // Follow the light/dark theme toggle
    new MutationObserver(readTheme).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    reducedMotion.addEventListener('change', () => {
        if (reducedMotion.matches) { stop(); drawFrame(); } else { start(); }
    });

    readTheme();
    resize();
    drawFrame();
})();
