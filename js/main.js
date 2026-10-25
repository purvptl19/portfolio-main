// ===================================
// Portfolio JavaScript — Advanced
// Drop-in replacement: same IDs and class names as before.
// ===================================

(() => {
    'use strict';

    // ---------- Config ----------
    const CONFIG = {
        // Put your Formspree / backend URL here, e.g. 'https://formspree.io/f/xxxxxx'
        // Leave empty to keep the simulated send.
        formEndpoint: '',
        navOffset: 80,
        mobileBreakpoint: 768,
        typingPhrases: [
            'Advanced Java Learner',
            'Servlets, JSP & Hibernate',
            'Oracle SQL & PL/SQL',
            'Computer Science Student'
        ]
    };

    // ---------- Helpers ----------
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const prefersReducedMotion = () => reducedMotionQuery.matches;

    // localStorage can throw (private mode, blocked cookies), so never touch it bare
    const storage = {
        get(key, fallback = null) {
            try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
        },
        set(key, value) {
            try { localStorage.setItem(key, value); } catch { /* ignore */ }
        }
    };

    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    // One tiny live region + toast, replaces alert()
    function showToast(message, type = 'success') {
        let region = $('#toastRegion');
        if (!region) {
            region = document.createElement('div');
            region.id = 'toastRegion';
            region.setAttribute('role', 'status');
            region.setAttribute('aria-live', 'polite');
            Object.assign(region.style, {
                position: 'fixed',
                insetInline: '1rem',
                insetBlockEnd: 'calc(1rem + env(safe-area-inset-bottom))',
                display: 'grid',
                justifyItems: 'center',
                gap: '0.5rem',
                zIndex: '2000',
                pointerEvents: 'none'
            });
            document.body.append(region);
        }

        const toast = document.createElement('div');
        toast.textContent = message;
        Object.assign(toast.style, {
            maxInlineSize: '32rem',
            padding: '0.85rem 1.25rem',
            borderRadius: '0.75rem',
            color: '#fff',
            background: type === 'error' ? '#b3261e' : '#1f7a4d',
            boxShadow: '0 8px 24px rgb(0 0 0 / 0.25)',
            pointerEvents: 'auto'
        });
        region.append(toast);
        setTimeout(() => toast.remove(), 5000);
    }

    // ===================================
    // Scroll Reveal
    // ===================================
    function initReveal() {
        const items = $$('.reveal, .reveal-left, .reveal-right, .reveal-scale');
        if (!items.length) return;

        if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
            items.forEach((el) => el.classList.add('revealed'));
            return;
        }

        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('revealed');
                obs.unobserve(entry.target);
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

        items.forEach((el) => observer.observe(el));
    }

    // ===================================
    // Typing Effect (pauses in background tabs, honours reduced motion)
    // ===================================
    function initTyping() {
        const el = $('#typedText');
        if (!el) return;

        const phrases = CONFIG.typingPhrases;
        if (prefersReducedMotion()) {
            el.textContent = phrases[0];
            return;
        }

        let phraseIndex = 0;
        let charIndex = 0;
        let deleting = false;

        async function tick() {
            // Don't burn CPU while the tab is hidden
            if (document.hidden) {
                await new Promise((resolve) =>
                    document.addEventListener('visibilitychange', resolve, { once: true }));
            }

            const phrase = phrases[phraseIndex];
            charIndex += deleting ? -1 : 1;
            el.textContent = phrase.slice(0, charIndex);

            let delay = deleting ? 40 : 80;

            if (!deleting && charIndex === phrase.length) {
                delay = 2000;
                deleting = true;
            } else if (deleting && charIndex === 0) {
                deleting = false;
                phraseIndex = (phraseIndex + 1) % phrases.length;
                delay = 400;
            }

            await wait(delay);
            tick();
        }

        wait(1000).then(tick);
    }

    // ===================================
    // Counters (supports data-suffix, defaults to "+")
    // ===================================
    function initCounters() {
        const counters = $$('.stat-number[data-target]');
        if (!counters.length) return;

        const format = (counter, value) => {
            const suffix = counter.dataset.suffix ?? '+';
            counter.textContent = value.toLocaleString() + suffix;
        };

        const run = () => {
            counters.forEach((counter) => {
                const target = parseInt(counter.dataset.target, 10) || 0;

                if (prefersReducedMotion()) {
                    format(counter, target);
                    return;
                }

                const duration = 1500;
                const start = performance.now();

                const frame = (now) => {
                    const progress = Math.min((now - start) / duration, 1);
                    format(counter, Math.round(easeOutCubic(progress) * target));
                    if (progress < 1) requestAnimationFrame(frame);
                };
                requestAnimationFrame(frame);
            });
        };

        // Observe the wrapper if it exists, otherwise the first counter
        const trigger = counters[0].closest('.hero-stats') || counters[0];

        if (!('IntersectionObserver' in window)) {
            run();
            return;
        }

        const observer = new IntersectionObserver((entries, obs) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                run();
                obs.disconnect();
            }
        }, { threshold: 0.5 });

        observer.observe(trigger);
    }

    // ===================================
    // Skill Bars
    // ===================================
    function initSkillBars() {
        const bars = $$('.skill-progress[data-width]');
        if (!bars.length) return;

        if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
            bars.forEach((bar) => { bar.style.width = bar.dataset.width; });
            return;
        }

        bars.forEach((bar) => { bar.style.width = '0%'; });

        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const bar = entry.target;
                // Double rAF so the browser paints 0% before animating
                requestAnimationFrame(() => requestAnimationFrame(() => {
                    bar.style.width = bar.dataset.width;
                }));
                obs.unobserve(bar);
            });
        }, { threshold: 0.3 });

        bars.forEach((bar) => observer.observe(bar));
    }

    // ===================================
    // Mobile Menu (ARIA, Escape, focus trap, auto-close on resize)
    // ===================================
    function initMobileMenu() {
        const toggle = $('#mobileToggle');
        const menu = $('#navMenu');
        const overlay = $('#navOverlay');
        if (!toggle || !menu) return;

        toggle.setAttribute('aria-controls', 'navMenu');
        toggle.setAttribute('aria-expanded', 'false');

        const isOpen = () => menu.classList.contains('active');
        const focusables = () => $$('a[href], button:not([disabled])', menu);

        function open() {
            toggle.classList.add('active');
            menu.classList.add('active');
            overlay?.classList.add('active');
            toggle.setAttribute('aria-expanded', 'true');
            document.body.style.overflow = 'hidden';
            focusables()[0]?.focus();
        }

        function close({ returnFocus = true } = {}) {
            if (!isOpen()) return;
            toggle.classList.remove('active');
            menu.classList.remove('active');
            overlay?.classList.remove('active');
            toggle.setAttribute('aria-expanded', 'false');
            document.body.style.overflow = '';
            if (returnFocus) toggle.focus();
        }

        toggle.addEventListener('click', () => (isOpen() ? close() : open()));
        overlay?.addEventListener('click', () => close());
        $$('.nav-link').forEach((link) =>
            link.addEventListener('click', () => close({ returnFocus: false })));

        document.addEventListener('keydown', (event) => {
            if (!isOpen()) return;

            if (event.key === 'Escape') {
                close();
                return;
            }

            // Keep Tab inside the open drawer
            if (event.key === 'Tab') {
                const items = focusables();
                if (!items.length) return;
                const first = items[0];
                const last = items[items.length - 1];

                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });

        // Rotating a tablet / resizing to desktop shouldn't leave scroll locked
        window.matchMedia(`(min-width: ${CONFIG.mobileBreakpoint + 1}px)`)
            .addEventListener('change', (e) => { if (e.matches) close({ returnFocus: false }); });
    }

    // ===================================
    // Navbar, Back-to-top (rAF-throttled, passive listener)
    // ===================================
    function initScrollUI() {
        const navbar = $('#navbar');
        const backToTop = $('#backToTop');

        let ticking = false;

        const update = () => {
            const y = window.scrollY;
            navbar?.classList.toggle('scrolled', y > 50);
            backToTop?.classList.toggle('visible', y > 500);
            ticking = false;
        };

        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(update);
        }, { passive: true });

        update();

        backToTop?.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        });
    }

    // ===================================
    // Scroll Spy (IntersectionObserver instead of measuring on every scroll)
    // ===================================
    function initScrollSpy() {
        const sections = $$('section[id]');
        const links = $$('.nav-link');
        if (!sections.length || !links.length || !('IntersectionObserver' in window)) return;

        const setActive = (id) => {
            links.forEach((link) => {
                const active = link.getAttribute('href') === `#${id}`;
                link.classList.toggle('active', active);
                if (active) link.setAttribute('aria-current', 'true');
                else link.removeAttribute('aria-current');
            });
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) setActive(entry.target.id);
            });
        }, { rootMargin: '-40% 0px -55% 0px' });

        sections.forEach((section) => observer.observe(section));
    }

    // ===================================
    // Theme (stored choice → system preference, reacts to OS changes)
    // ===================================
    function initTheme() {
        const toggle = $('#themeToggle');
        if (!toggle) return;

        const icon = $('i', toggle);
        const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

        const apply = (theme) => {
            const dark = theme === 'dark';
            document.body.classList.toggle('dark-mode', dark);
            document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
            toggle.setAttribute('aria-pressed', String(dark));
            toggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
            if (icon) {
                icon.classList.toggle('fa-sun', dark);
                icon.classList.toggle('fa-moon', !dark);
            }
        };

        const saved = storage.get('theme');
        apply(saved || (systemDark.matches ? 'dark' : 'light'));

        toggle.addEventListener('click', () => {
            const next = document.body.classList.contains('dark-mode') ? 'light' : 'dark';
            apply(next);
            storage.set('theme', next);
        });

        // Follow the OS only if the visitor never chose manually
        systemDark.addEventListener('change', (e) => {
            if (!storage.get('theme')) apply(e.matches ? 'dark' : 'light');
        });
    }

    // ===================================
    // Project Filtering (aria-pressed, hides from screen readers too)
    // ===================================
    function initProjectFilter() {
        const buttons = $$('.filter-btn');
        const cards = $$('.project-card');
        if (!buttons.length || !cards.length) return;

        const applyFilter = (filter) => {
            let visibleIndex = 0;

            cards.forEach((card) => {
                const category = card.dataset.category || '';
                const show = filter === 'all' || category.includes(filter);

                card.classList.toggle('hidden', !show);
                card.toggleAttribute('aria-hidden', !show);

                if (show && !prefersReducedMotion()) {
                    // restart the animation reliably
                    card.style.animation = 'none';
                    void card.offsetWidth;
                    card.style.animation = `fadeIn 0.5s ease ${visibleIndex * 0.1}s both`;
                } else {
                    card.style.animation = '';
                }
                if (show) visibleIndex++;
            });
        };

        buttons.forEach((btn) => {
            btn.setAttribute('aria-pressed', String(btn.classList.contains('active')));

            btn.addEventListener('click', () => {
                buttons.forEach((b) => {
                    const active = b === btn;
                    b.classList.toggle('active', active);
                    b.setAttribute('aria-pressed', String(active));
                });
                applyFilter(btn.dataset.filter || 'all');
            });
        });
    }

    // ===================================
    // Smooth Anchor Scrolling (updates URL, moves focus for keyboard users)
    // ===================================
    function initAnchors() {
        document.addEventListener('click', (event) => {
            const anchor = event.target.closest('a[href^="#"]');
            if (!anchor) return;

            const hash = anchor.getAttribute('href');
            if (hash.length < 2) return;

            let target;
            try { target = document.querySelector(hash); } catch { return; }
            if (!target) return;

            event.preventDefault();

            const top = target.getBoundingClientRect().top + window.scrollY - CONFIG.navOffset;
            window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });

            history.pushState(null, '', hash);

            if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
            target.focus({ preventScroll: true });
        });
    }

    // ===================================
    // Contact Form (validation, real submit, no alert())
    // ===================================
    function initContactForm() {
        const form = $('#contactForm');
        if (!form) return;

        const submitBtn = $('button[type="submit"]', form);

        const sendToServer = async (formData) => {
            if (!CONFIG.formEndpoint) {
                await wait(1500); // simulated send
                return;
            }
            const response = await fetch(CONFIG.formEndpoint, {
                method: 'POST',
                body: formData,
                headers: { Accept: 'application/json' }
            });
            if (!response.ok) throw new Error(`Request failed (${response.status})`);
        };

        form.addEventListener('submit', async (event) => {
            event.preventDefault();

            // Built-in browser validation first
            if (!form.checkValidity()) {
                form.reportValidity();
                return;
            }

            // Honeypot: bots fill hidden fields, humans don't
            if ($('[name="website"]', form)?.value) return;

            const originalHTML = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.setAttribute('aria-busy', 'true');
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';

            try {
                await sendToServer(new FormData(form));
                showToast('Thank you for your message! I will get back to you soon.');
                form.reset();
            } catch (error) {
                console.error(error);
                showToast('Could not send your message. Please try again.', 'error');
            } finally {
                submitBtn.innerHTML = originalHTML;
                submitBtn.disabled = false;
                submitBtn.removeAttribute('aria-busy');
            }
        });
    }

    // ===================================
    // Analytics (event delegation, safe if gtag is missing)
    // ===================================
    function initAnalytics() {
        document.addEventListener('click', (event) => {
            const link = event.target.closest('a[href*="resume"]');
            if (!link || typeof window.gtag !== 'function') return;

            window.gtag('event', 'download_resume', {
                event_category: 'engagement',
                event_label: 'Resume PDF'
            });
        });
    }

    // ===================================
    // Boot — each feature is isolated, so one failure can't break the rest
    // ===================================
    function init() {
        [
            initReveal,
            initTyping,
            initCounters,
            initSkillBars,
            initMobileMenu,
            initScrollUI,
            initScrollSpy,
            initTheme,
            initProjectFilter,
            initAnchors,
            initContactForm,
            initAnalytics
        ].forEach((feature) => {
            try {
                feature();
            } catch (error) {
                console.error(`[portfolio] ${feature.name} failed:`, error);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();