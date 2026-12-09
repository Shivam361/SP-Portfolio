/* ====================================================
   SHIVAM PARAB PORTFOLIO — MAIN JS
   ==================================================== */

let heroTl, caseHeroTl, swup;

/**
 * CACHED UI SINGLETONS
 * Elements outside the #swup container that persist across page views.
 */
const UI = {
  nav: document.getElementById('nav'),
  navLinks: document.querySelectorAll('.nav__link'),
  backToTop: document.getElementById('backToTop'),
  hamburger: document.getElementById('hamburger'),
  mobileNav: document.getElementById('navLinks'),
  cursor: document.getElementById('cursor'),
  cursorFollower: document.getElementById('cursorFollower'),
  root: document.documentElement
};

// ─── MOTION PREFERENCE ─────────────────────────────────
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ─── PAGE LOADER ───────────────────────────────────────
// The loader used to wait for window 'load' plus 1s, which held the page
// behind it for 5s+ on a throttled phone. Now it shows only on the first
// visit to the home page, and for at most ~700ms. Case studies, repeat
// visits and reduced-motion users skip it.
(function initLoader() {
  const loader = document.getElementById('loader');
  let seen = false;
  try { seen = sessionStorage.getItem('sp-loader-seen') === '1'; } catch (e) {}
  const isHome = !!document.querySelector('.hero');
  const skip = !loader || REDUCED_MOTION || seen || !isHome;

  let released = false;
  function release() {
    if (released) return;
    released = true;
    if (loader) loader.classList.add('hidden');
    try { sessionStorage.setItem('sp-loader-seen', '1'); } catch (e) {}
    if (heroTl) heroTl.play();
    if (caseHeroTl) caseHeroTl.play();
  }
  if (skip) {
    if (loader) {
      loader.style.transition = 'none';
      loader.classList.add('hidden');
    }
    // Timelines are built later in this file; play them once they exist.
    window.__loaderSkipped = true;
    return;
  }
  const loaderText = loader.querySelector('.loader__text');
  if (loaderText && typeof gsap !== 'undefined') {
    const counter = { val: 0 };
    gsap.to(counter, {
      val: 100, duration: 0.6, ease: 'power2.out',
      onUpdate: () => { loaderText.innerText = Math.round(counter.val) + '%'; }
    });
  }
  // The CSS fail-safe fade ends ~0.75s after first paint; never hold the hero longer than that.
  const elapsed = (performance && performance.now) ? performance.now() : 0;
  setTimeout(release, Math.max(0, 700 - Math.max(0, elapsed - 500)));
})();

window.addEventListener('load', () => {
  // Bind Swup Framework — only on http/https (Swup uses fetch() which is blocked on file://)
  const isServed = window.location.protocol.startsWith('http');
  if (typeof Swup !== 'undefined' && isServed) {
    swup = new Swup({
      containers: ['#swup'],
      animationSelector: '[class*="transition-"]',
    });
    
    swup.hooks.on('visit:start', () => {
      try {
        // cleanup placeholder — nothing to destroy
      } catch (err) {
        console.warn('Silent cleanup error:', err);
      }
    });

    swup.hooks.on('content:replace', (visit) => {
      // If the user navigated to a #hash (e.g. index.html#about), scroll there instantly
      if (visit.to.hash) {
        const target = document.querySelector(visit.to.hash);
        if (target && typeof lenis !== 'undefined') {
          const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 80;
          lenis.scrollTo(target, { offset: -navH, immediate: true });
          return;
        }
      }
      // Otherwise, snap to the absolute top of the new page
      window.scrollTo(0, 0);
      if (typeof lenis !== 'undefined') lenis.scrollTo(0, { immediate: true });
    });

    swup.hooks.on('page:view', (visit) => {
      // Clean previous scroll states & listeners
      ScrollTrigger.getAll().forEach(t => t.kill());
      window.scrollTo(0, 0);

      initPage();  // Re-arm GSAP staggered entrances
      initPage2(); // Re-arm dynamic interactive DOM states

      // Refresh ScrollTrigger so in-viewport elements (e.g. first section
      // titles on case study pages) fire their animations immediately.
      setTimeout(() => { ScrollTrigger.refresh(); flushPassedTriggers(); }, 50);

      // Back/forward: show the page as it was left instead of replaying the
      // hero intro. Forward visits still play it (loader is bypassed by Swup).
      const isHistory = !!(visit && visit.history && visit.history.popstate);
      [heroTl, caseHeroTl].forEach(tl => {
        if (!tl) return;
        if (isHistory || REDUCED_MOTION) tl.progress(1);
        else tl.play();
      });
    });
  }

});

// ─── GSAP + SCROLLTRIGGER ─────────────────────────────
gsap.registerPlugin(ScrollTrigger);

// ─── COUNTER ANIMATION ────────────────────────────────
function animateCounter(el, target, suffix = '') {
  let start = 0;
  const duration = target < 20 ? 800 : 1500;
  const step = (timestamp) => {
    if (!start) start = timestamp;
    const progress = Math.min((timestamp - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 4);
    if (typeof target === 'number') el.textContent = Math.floor(eased * target) + suffix;
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = target + suffix;
  };
  requestAnimationFrame(step);
}


// ─── LENIS SMOOTH SCROLL ───────────────────────────────
const lenis = new Lenis({
  duration: REDUCED_MOTION ? 0 : 1.3,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: !REDUCED_MOTION,
  smoothTouch: false,
});

// Single authoritative tick loop — drives both Lenis and ScrollTrigger
gsap.ticker.add((time) => { lenis.raf(time * 1000); });
gsap.ticker.lagSmoothing(0);
lenis.on('scroll', () => {
  ScrollTrigger.update();
});

// Safety net: catch native scroll events (keyboard, programmatic, browser back/forward)
// that bypass Lenis so ScrollTrigger never misses a trigger position.
window.addEventListener('scroll', () => ScrollTrigger.update(), { passive: true });

// After any refresh, force-complete animations for elements whose trigger is
// already past the current scroll position so they don't stay invisible.
function flushPassedTriggers() {
  const scrollBottom = window.scrollY + window.innerHeight;
  ScrollTrigger.getAll().forEach(st => {
    if (st.progress === 0 && st.start != null && st.start <= scrollBottom) {
      st.animation?.progress(1, true);
    }
  });
}

// Reduced motion: build the page in its final state. Every reveal is jumped
// to its end and its trigger removed, so no text is ever left hidden or
// half-faded waiting for a scroll position.
function settleForReducedMotion() {
  if (!REDUCED_MOTION) return;
  ScrollTrigger.getAll().forEach(st => {
    if (st.animation) st.animation.progress(1);
    st.kill();
  });
  [heroTl, caseHeroTl].forEach(tl => { if (tl) tl.progress(1); });
}

// Keyboard users can tab into a block whose reveal hasn't fired yet (focus
// moves the page without the scroll events ScrollTrigger listens for).
// Finish any pending reveal that contains the focused element.
document.addEventListener('focusin', (e) => {
  ScrollTrigger.getAll().forEach(st => {
    const trig = st.trigger;
    if (st.animation && trig && trig.contains && trig.contains(e.target) && st.animation.progress() < 1) {
      st.animation.progress(1);
    }
  });
});

// Refresh ScrollTrigger once everything is loaded.
// Two passes: immediate + delayed to catch case study pages where the first
// section is already partially in viewport (hero is only 56vh tall).
window.addEventListener('load', () => {
  ScrollTrigger.refresh();
  setTimeout(() => { ScrollTrigger.refresh(); flushPassedTriggers(); }, 200);
});

// ─── GSAP SCROLL ANIMATIONS ────────────────────────────
function initPage() {
  // Kill previous timelines so stale inline styles don't poison "to" captures
  if (heroTl) { heroTl.kill(); heroTl = null; }
  if (caseHeroTl) { caseHeroTl.kill(); caseHeroTl = null; }

  // Hero entrance — stagger in on page load
  // Pause by default, will be played by loader event listener
  heroTl = gsap.timeline({ delay: 0.2, paused: true });

  // Split Type for Hero Name
  let heroNameSplit;
if (typeof SplitType !== 'undefined' && document.querySelector('.hero__name')) {
  heroNameSplit = new SplitType('.hero__name', { types: 'chars' });
}

heroTl
  .fromTo('.hero__eyebrow',    { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out' });

if (heroNameSplit) {
  heroTl.fromTo(heroNameSplit.chars, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.05 }, '-=0.4');
} else {
  heroTl.fromTo('.hero__name', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' }, '-=0.4');
}

heroTl
  .fromTo('.hero__roles',      { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, '-=0.4')
  .fromTo('.hero__summary',    { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, '-=0.3')
  .fromTo('.hero__cta',        { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, '-=0.3')
  .fromTo('.hero__socials',    { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 }, '-=0.2')
  .fromTo('.hero__scroll-hint',{ opacity: 0 },        { opacity: 1, duration: 0.5 }, '-=0.1');

// ─── CASE STUDY HERO ANIMATION ─────────────────────────
  if (document.querySelector('.case-hero')) {
    caseHeroTl = gsap.timeline({ delay: 0.2, paused: true });

  let caseTitleSplit;
  if (typeof SplitType !== 'undefined' && document.querySelector('.case-hero__title')) {
    caseTitleSplit = new SplitType('.case-hero__title', { types: 'chars' });
  }

  caseHeroTl
    .fromTo('.case-breadcrumb', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' });

  if (caseTitleSplit) {
    caseHeroTl.fromTo(caseTitleSplit.chars, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.03 }, '-=0.4');
  } else {
    caseHeroTl.fromTo('.case-hero__title', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' }, '-=0.4');
  }

  caseHeroTl
    .fromTo('.case-hero__icon',    { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(1.7)' }, '-=0.6')
    .fromTo('.case-hero__lead',    { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, '-=0.4')
    .fromTo('.case-hero__actions .btn', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.1, ease: 'power3.out' }, '-=0.3')
    .fromTo('.case-meta .tag',     { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, stagger: 0.05, ease: 'power2.out' }, '-=0.3');

  // Hero preview image reveal (clip-path wipe from top)
  const heroPreview = document.getElementById('caseHeroPreview');
  if (heroPreview) {
    caseHeroTl
      .fromTo(heroPreview,
        { opacity: 0, y: 48, clipPath: 'inset(8% 0% 0% 0% round 14px)' },
        { opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0% round 14px)', duration: 1.0, ease: 'power3.out' },
        '-=0.2'
      );
    // Subtle float after load
    if (!REDUCED_MOTION) gsap.to(heroPreview, { y: -8, duration: 4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.4 });
  }

  // Animate case-hero stats numbers counting up
  document.querySelectorAll('.case-hero__stat-n').forEach(el => {
    const text = el.textContent.trim();
    const match = text.match(/^(\d+)(.*)$/);
    if (!match) return;
    const target = parseInt(match[1]);
    const suffix = match[2];
    caseHeroTl.add(() => animateCounter(el, target, suffix), '-=0.4');
  });
}

// Hero background parallax — subtle depth on scroll
if (!REDUCED_MOTION && document.querySelector('.hero__bg')) {
  gsap.to('.hero__bg', {
    yPercent: 25,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });
}
if (!REDUCED_MOTION && document.querySelector('.case-hero__bg')) {
  gsap.to('.case-hero__bg', {
    yPercent: 18,
    ease: 'none',
    scrollTrigger: { trigger: '.case-hero', start: 'top top', end: 'bottom top', scrub: true }
  });
}

// Section titles slide up as they enter viewport.
// Skip animation for elements already in the viewport on init — gsap.from() sets
// opacity:0 immediately and toggleActions only fires play on SCROLL, so pre-visible
// elements would stay permanently invisible.
const vh = window.innerHeight;
gsap.utils.toArray('.section__title').forEach(title => {
  if (title.getBoundingClientRect().top < vh * 0.92) return; // already visible
  if (typeof SplitType !== 'undefined') {
    const splitTitle = new SplitType(title, { types: 'chars' });
    gsap.from(splitTitle.chars, {
      y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.02,
      scrollTrigger: { trigger: title, start: 'top 88%', toggleActions: 'play none none none' }
    });
  } else {
    gsap.from(title, {
      y: 40, opacity: 0, duration: 0.8, ease: 'power3.out',
      scrollTrigger: { trigger: title, start: 'top 88%', toggleActions: 'play none none none' }
    });
  }
});

gsap.utils.toArray('.section__eyebrow').forEach(el => {
  if (el.getBoundingClientRect().top < vh * 0.92) return; // already visible
  gsap.from(el, {
    y: 40, opacity: 0, duration: 0.8, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none none' }
  });
});

// Project cards stagger in from below
gsap.utils.toArray('.project-card').forEach((card, i) => {
  if (card.getBoundingClientRect().top < vh * 0.95) return;
  gsap.from(card, {
    y: 60, opacity: 0, duration: 0.75, ease: 'power3.out', delay: (i % 2) * 0.12,
    scrollTrigger: { trigger: card, start: 'top 90%', toggleActions: 'play none none none' }
  });
});

// Timeline items slide in from the left
gsap.utils.toArray('.timeline__item').forEach((item, i) => {
  if (item.getBoundingClientRect().top < vh * 0.95) return;
  gsap.from(item, {
    x: -40, opacity: 0, duration: 0.7, ease: 'power2.out', delay: i * 0.06,
    scrollTrigger: { trigger: item, start: 'top 90%', toggleActions: 'play none none none' }
  });
});

// Skill groups and edu cards fade + scale up
gsap.utils.toArray('.skill-group, .edu-card').forEach((el, i) => {
  if (el.getBoundingClientRect().top < vh * 0.95) return;
  gsap.from(el, {
    y: 30, opacity: 0, scale: 0.97, duration: 0.65, ease: 'power2.out', delay: (i % 3) * 0.08,
    scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' }
  });
});

// Case study panels — clip-path wipe reveal (more cinematic than plain fade)
// Skip panels inside .case-two-col — those are handled by the two-col stagger below
gsap.utils.toArray('.case-panel').forEach((el) => {
  if (el.closest('.case-two-col')) return;
  if (el.getBoundingClientRect().top < vh * 0.95) return;
  gsap.fromTo(el,
    { opacity: 0, y: 32, clipPath: 'inset(6% 0% 0% 0% round 10px)' },
    { opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0% round 10px)', duration: 0.75, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 92%', toggleActions: 'play none none none' } }
  );
});

gsap.utils.toArray('.case-prose, .case-cta-bar').forEach((el) => {
  if (el.getBoundingClientRect().top < vh * 0.95) return;
  gsap.fromTo(el,
    { y: 40, opacity: 0 },
    { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 92%', toggleActions: 'play none none none' } }
  );
});

// Case flow list items stagger in from left
gsap.utils.toArray('.case-flow').forEach(list => {
  const items = list.querySelectorAll('li');
  if (!items.length) return;
  if (list.getBoundingClientRect().top < vh * 0.95) return;
  gsap.fromTo(items,
    { x: -30, opacity: 0 },
    { x: 0, opacity: 1, duration: 0.6, ease: 'power2.out', stagger: 0.1,
      scrollTrigger: { trigger: list, start: 'top 90%', toggleActions: 'play none none none' } }
  );
});

// Case two-col children stagger in (handles all .case-panel children inside grids)
gsap.utils.toArray('.case-two-col').forEach(grid => {
  const children = Array.from(grid.children);
  if (!children.length) return;
  if (grid.getBoundingClientRect().top < vh * 0.95) return;
  gsap.fromTo(children,
    { y: 40, opacity: 0, clipPath: 'inset(6% 0% 0% 0% round 10px)' },
    { y: 0, opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 10px)', duration: 0.65, ease: 'power2.out', stagger: 0.12,
      scrollTrigger: { trigger: grid, start: 'top 88%', toggleActions: 'play none none none' } }
  );
});

// Scrubbing word-opacity reveal across a whole block of paragraphs: one
// timeline and one trigger per block, so the words light up in reading order
// from the first paragraph to the last instead of each <p> running its own.
function scrubWordReveal(paras, { start, end, stagger }) {
  if (!paras.length) return;
  const first = paras[0];
  const last = paras[paras.length - 1];
  if (first.getBoundingClientRect().top < vh * 0.92) return;
  const words = paras.flatMap(p => new SplitType(p, { types: 'words' }).words || []);
  if (!words.length) return;
  gsap.fromTo(words,
    { opacity: 0.12 },
    {
      opacity: 1,
      ease: 'none',
      stagger,
      scrollTrigger: {
        trigger: first,
        start,
        endTrigger: last,
        end,
        scrub: 0.6,
      }
    }
  );
}

if (typeof SplitType !== 'undefined') {
  // About bio — all .about__bio paragraphs in a block share one reveal
  const bioGroups = new Set();
  document.querySelectorAll('.about__bio').forEach(bio => bioGroups.add(bio.parentElement));
  bioGroups.forEach(group => {
    const paras = Array.from(group.children).filter(el => el.classList.contains('about__bio'));
    scrubWordReveal(paras, { start: 'top 90%', end: 'bottom 50%', stagger: 0.05 });
  });

  // Case study prose — every <p> in a .case-prose block shares one reveal
  document.querySelectorAll('.case-prose').forEach(prose => {
    const paras = Array.from(prose.querySelectorAll('p'));
    scrubWordReveal(paras, { start: 'top 90%', end: 'bottom 50%', stagger: 0.04 });
  });
}

// Image scale-in entrance for project card images (0.85 → 1 as card scrolls up)
gsap.utils.toArray('.project-card__media').forEach(media => {
  const imgWrap = media.querySelector('.project-card__img-wrap');
  if (!imgWrap) return;
  const card = media.closest('.project-card');
  if (!card || card.getBoundingClientRect().top < vh * 0.95) return;
  gsap.fromTo(imgWrap,
    { scale: 0.85 },
    {
      scale: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: card,
        start: 'top bottom',
        end: 'top 35%',
        scrub: true,
      }
    }
  );
});

// Screenshot cards pop up with scale
gsap.utils.toArray('.ss-card').forEach((card, i) => {
  if (card.getBoundingClientRect().top < vh * 0.95) return;
  gsap.fromTo(card,
    { y: 50, opacity: 0, scale: 0.96 },
    { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: 'power3.out', delay: i * 0.1,
      scrollTrigger: { trigger: card, start: 'top 90%', toggleActions: 'play none none none' } }
  );
});

initQpDemo();

// Reduced motion: jump every animation created above to its end state.
settleForReducedMotion();

} // <--- END initPage()

// ─── NAV & SCROLL EFFECTS ────────────────────────────
lenis.on('scroll', ({ scroll }) => {
  if (UI.nav) UI.nav.classList.toggle('scrolled', scroll > 60);
  if (UI.backToTop) {
    // Hide once the footer is on screen so the button never covers the
    // footer's social links or the last lines of text.
    const footer = document.querySelector('.footer');
    const footerTop = footer ? footer.getBoundingClientRect().top : Infinity;
    const footerInView = footerTop < window.innerHeight - 40;
    UI.backToTop.classList.toggle('visible', scroll > 400 && !footerInView);
  }

  const progressRing = document.getElementById('progressRingFill');
  if (progressRing) {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(scroll / maxScroll, 1) : 0;
    progressRing.style.strokeDashoffset = 119.38 * (1 - pct);
  }
});

if (UI.backToTop) {
  UI.backToTop.addEventListener('click', () => {
    lenis.scrollTo(0, { duration: 1.4 });
  });
}

// ─── MOBILE NAV ────────────────────────────────────────
if (UI.hamburger && UI.mobileNav) {
  UI.hamburger.addEventListener('click', () => {
    UI.mobileNav.classList.toggle('open');
    UI.hamburger.classList.toggle('active');
    const bars = UI.hamburger.querySelectorAll('span');
    if (UI.mobileNav.classList.contains('open')) {
      bars[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
      bars[1].style.opacity = '0';
      bars[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
    } else {
      bars.forEach(b => { b.style.transform = ''; b.style.opacity = ''; });
    }
  });

  UI.mobileNav.querySelectorAll('.nav__link').forEach(link => {
    link.addEventListener('click', () => {
      UI.mobileNav.classList.remove('open');
      UI.hamburger.classList.remove('active');
      UI.hamburger.querySelectorAll('span').forEach(b => {
        b.style.transform = '';
        b.style.opacity = '';
      });
    });
  });
}



// ─── CUSTOM CURSOR ─────────────────────────────────────
const cursor = document.getElementById('cursor');
const cursorFollower = document.getElementById('cursorFollower');

let mouseX = 0, mouseY = 0;
let followerX = 0, followerY = 0;

if (UI.cursor && UI.cursorFollower && window.matchMedia("(pointer: fine)").matches) {
  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    UI.cursor.style.left = mouseX + 'px';
    UI.cursor.style.top = mouseY + 'px';
  });

  let velX = 0, velY = 0;
  const spring = 0.08, friction = 0.82;

  function animateCursor() {
    velX += (mouseX - followerX) * spring;
    velY += (mouseY - followerY) * spring;
    velX *= friction;
    velY *= friction;
    followerX += velX;
    followerY += velY;
    UI.cursorFollower.style.left = followerX + 'px';
    UI.cursorFollower.style.top = followerY + 'px';
    requestAnimationFrame(animateCursor);
  }

  animateCursor();

  const interactableSelector = 'a, button, .project-card, .skill-group, .edu-card, .case-panel';
  
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(interactableSelector)) {
      UI.cursorFollower.style.transform = 'translate(-50%, -50%) scale(1.8)';
      UI.cursorFollower.style.borderColor = 'rgba(255, 255, 255, 0.7)';
    }
  });

  document.addEventListener('mouseout', (e) => {
    const parentContainer = e.target.closest(interactableSelector);
    if (parentContainer) {
      if (!e.relatedTarget || !parentContainer.contains(e.relatedTarget)) {
        UI.cursorFollower.style.transform = 'translate(-50%, -50%) scale(1)';
        UI.cursorFollower.style.borderColor = 'rgba(255, 255, 255, 0.35)';
      }
    }
  });

}

// ─── DYNAMIC INTERACTABLES INIT ────────────────────────
function initPage2() {

// ─── MAGNETIC BUTTONS ──────────────────────────────────
document.querySelectorAll('.btn, .social-icon, .nav__link').forEach(btn => {
  if (btn.dataset.magBound) return;
  btn.dataset.magBound = 'true';
  
  let magRafId = null;
  let mx = 0, my = 0;
  let isMagHovered = false;

  btn.addEventListener('mouseenter', () => {
    isMagHovered = true;
    btn.style.transition = 'none';
  });

  btn.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    if (!magRafId) {
      magRafId = requestAnimationFrame(function updateMagnetic() {
        if (!isMagHovered) {
          magRafId = null;
          return;
        }
        const rect = btn.getBoundingClientRect();
        const x = (mx - rect.left - rect.width / 2) * 0.18;
        const y = (my - rect.top - rect.height / 2) * 0.18;
        btn.style.transform = `translate(${x}px, ${y}px)`;
        magRafId = requestAnimationFrame(updateMagnetic);
      });
    }
  });

  btn.addEventListener('mouseleave', () => {
    isMagHovered = false;
    btn.style.transition = 'transform 0.4s cubic-bezier(0.23, 1, 0.32, 1)';
    btn.style.transform = `translate(0px, 0px)`;
  });
});

// ─── SPOTLIGHT CARDS ───────────────────────────────────
document.querySelectorAll('.project-card, .skill-card, .case-panel, .stat-card').forEach(card => {
  if (card.dataset.spotBound) return;
  card.dataset.spotBound = 'true';
  
  let spotlightRafId = null;
  let mx = 0, my = 0;
  let isSpotHovered = false;

  card.addEventListener('mouseenter', () => isSpotHovered = true);
  card.addEventListener('mouseleave', () => isSpotHovered = false);

  card.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    if (!spotlightRafId) {
      spotlightRafId = requestAnimationFrame(function updateSpotlight() {
        if (!isSpotHovered) {
          spotlightRafId = null;
          return;
        }
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', `${mx - rect.left}px`);
        card.style.setProperty('--spot-y', `${my - rect.top}px`);
        spotlightRafId = requestAnimationFrame(updateSpotlight);
      });
    }
  });
});


// ─── SCROLL SPY NAVIGATION ─────────────────────────────
let spyObserver;
if (typeof IntersectionObserver !== 'undefined') {
  spyObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        UI.navLinks.forEach(link => {
          link.classList.remove('active');
          const href = link.getAttribute('href');
          if (href === `#${id}` || href === `index.html#${id}`) link.classList.add('active');
        });
      }
    });
  // A thin band through the middle of the viewport: the section that owns
  // the middle of the screen is the active one. The old band (20-30% from
  // the top) lit the previous section while the next one filled the screen.
  }, { rootMargin: '-45% 0px -50% 0px' });
}


// ─── STATS OBSERVER ────────────────────────────────────
let statsObserver;
if (typeof IntersectionObserver !== 'undefined') {
  statsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.querySelectorAll('.stat-card__num').forEach(num => {
          const text = num.textContent.trim();
          const match = text.match(/^(\d+)(.*)$/);
          if (match) animateCounter(num, parseInt(match[1]), match[2]);
        });
        statsObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });
}


// ─── IMAGE PARALLAX ────────────────────────────────────
if (typeof gsap !== 'undefined') {
  gsap.utils.toArray('.project-card__media').forEach(media => {
    const imgWrap = media.querySelector('.project-card__img-wrap');
    if (imgWrap) {
      gsap.to(imgWrap, {
        yPercent: 15,
        ease: 'none',
        scrollTrigger: {
          trigger: media,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true
        }
      });
    }
  });
}





// ─── CONTACT FORM ──────────────────────────────────────
const contactForm = document.getElementById('contactForm');
const formSuccess = document.getElementById('formSuccess');

if (contactForm && formSuccess) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = contactForm.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';

    const formData = new FormData(contactForm);

    fetch('https://formsubmit.co/ajax/parabshivam@gmail.com', {
      method: 'POST',
      body: formData
    })
    .then(response => response.json())
    .then(data => {
      btn.innerHTML = '<span>Message Sent!</span> <i class="fas fa-check"></i>';
      btn.style.background = 'var(--success)';
      
      formSuccess.querySelector('span').innerHTML = 'Message sent securely via FormSubmit. I will get back to you soon!';
      formSuccess.classList.add('visible');
      contactForm.reset();

      setTimeout(() => {
        btn.disabled = false;
        btn.innerHTML = originalText;
        btn.style.background = '';
      }, 5000);
    })
    .catch(error => {
      btn.innerHTML = '<span>Error Sending</span> <i class="fas fa-times"></i>';
      btn.style.background = '#e53e3e';
      setTimeout(() => {
        btn.disabled = false;
        btn.innerHTML = originalText;
        btn.style.background = '';
      }, 4000);
    });
  });
}

// Custom Global Hash Routing Strategy
if (typeof Swup !== 'undefined') {
  document.querySelectorAll('a').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href) return;
      // The skip link uses a native jump so focus moves into <main>.
      if (anchor.classList.contains('skip-link')) return;

      const hashIndex = href.indexOf('#');
      if (hashIndex !== -1) {
        // Exclude external links immediately if target is _blank
        if (anchor.getAttribute('target') === '_blank') return;
        
        const hash = href.substring(hashIndex);
        const isHome = window.location.pathname === '/' || window.location.pathname.endsWith('index.html');
        
        // If the hash is ONLY #home, #about, etc. or index.html#about
        if (href.startsWith('#') || href.startsWith('index.html#')) {
          e.preventDefault();
          
          if (isHome) {
            // We are already on Home. Smooth scroll to the section.
            const target = document.querySelector(hash);
            if (target && typeof lenis !== 'undefined') {
              const navH = parseInt(getComputedStyle(UI.root).getPropertyValue('--nav-h')) || 80;
              lenis.scrollTo(target, { offset: -navH, duration: 1.4 });
            }
          } else {
            // We are on a project page trying to access a home section. Fire Swup to navigate there.
            if (typeof swup !== 'undefined') {
              swup.navigate('index.html' + hash);
            } else {
              window.location.href = 'index.html' + hash;
            }
          }
        }
      }
    });
  });
}

  const spySections = document.querySelectorAll('section[id]');
  if (spySections.length > 0 && spyObserver) {
    spySections.forEach(sec => spyObserver.observe(sec));
  }

  const statsSection = document.querySelector('.about__stats');
  if (statsSection && statsObserver) statsObserver.observe(statsSection);


  // Intercept inline JS routing from project cards and pass directly to Swup
  document.querySelectorAll('[onclick]').forEach(el => {
    const script = el.getAttribute('onclick');
    if (script && script.includes('window.location.href')) {
      const match = script.match(/window\.location\.href\s*=\s*['"]([^'"]+)['"]/);
      if (match && match[1]) {
        el.removeAttribute('onclick'); 
        el.addEventListener('click', (e) => {
          e.preventDefault();
          if (typeof swup !== 'undefined') swup.navigate(match[1]);
          else window.location.href = match[1];
        });
      }
    }
  });

  // Recalculate heights for the new DOM content
  if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();

  // Initialize GitHub Activity
  initGitHubActivity();

} // <--- END initPage2()

// ─── GITHUB ACTIVITY FETCHING ──────────────────────────
async function initGitHubActivity() {
  const GITHUB_USER = 'Shivam361';
  const repoContainer = document.getElementById('githubRepoList');
  const reposCountEl = document.getElementById('githubRepos');
  const followersCountEl = document.getElementById('githubFollowers');

  if (!repoContainer) return;

  // The unauthenticated GitHub API is rate-limited (403) for many visitors.
  // When it fails, hide the stats and skeletons instead of showing "--".
  function hideWidget() {
    const stats = document.querySelector('.footer__github-stats');
    if (stats) stats.hidden = true;
    repoContainer.innerHTML = '<a class="github-fallback" href="https://github.com/' + GITHUB_USER + '" target="_blank" rel="noopener">See my repositories on GitHub <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i></a>';
    repoContainer.style.opacity = '1';
  }

  try {
    // 1. Fetch Profile Stats
    const userRes = await fetch(`https://api.github.com/users/${GITHUB_USER}`);
    if (!userRes.ok) { hideWidget(); return; }
    const userData = await userRes.json();
    if (reposCountEl) reposCountEl.textContent = userData.public_repos;
    if (followersCountEl) followersCountEl.textContent = userData.followers;

    // 2. Fetch Latest Repos (Sorting by 'pushed' to get latest activity)
    const reposRes = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=pushed&per_page=3`);
    if (!reposRes.ok) { hideWidget(); return; }
    {
      const repos = await reposRes.json();
      repoContainer.style.opacity = '0';
      await new Promise(r => setTimeout(r, 180));
      repoContainer.innerHTML = ''; // Clear skeletons

      repos.forEach(repo => {
        const repoCard = document.createElement('a');
        repoCard.href = repo.html_url;
        repoCard.target = '_blank';
        repoCard.rel = 'noopener';
        repoCard.className = 'github-repo-card';
        
        repoCard.innerHTML = `
          <span class="github-repo-name">${repo.name}</span>
          <div class="github-repo-meta">
            <span class="github-repo-lang">
              <span class="lang-dot" style="background-color: ${getLanguageColor(repo.language)}"></span>
              ${repo.language || 'Code'}
            </span>
            <span class="github-repo-stars"><i class="fas fa-star"></i> ${repo.stargazers_count}</span>
          </div>
        `;
        repoContainer.appendChild(repoCard);
      });
      requestAnimationFrame(() => { repoContainer.style.opacity = '1'; });
    }
  } catch (err) {
    hideWidget();
  }
}

function getLanguageColor(lang) {
  const colors = {
    'C#': '#178600',
    'C++': '#f34b7d',
    'JavaScript': '#f1e05a',
    'Python': '#3572A5',
    'TypeScript': '#3178c6',
    'HTML': '#e34c26',
    'CSS': '#563d7c',
    'Kotlin': '#A97BFF',
    'ShaderLab': '#222c37'
  };
  return colors[lang] || 'var(--accent)';
}

// ─── QUERDLE LIVE DEMO ─────────────────────────────────
function initQpDemo() {
  var boardEl = document.getElementById('qp-board');
  if (!boardEl) return;

  var WORD = 'FLAME';
  var timers = [];
  var keyState = {};

  function later(fn, ms) {
    var t = setTimeout(fn, ms);
    timers.push(t);
    return t;
  }
  function clearAll() { timers.forEach(clearTimeout); timers = []; }

  function scoreGuess(guess, answer) {
    var res = ['absent','absent','absent','absent','absent'];
    var a = answer.split(''), g = guess.split('');
    for (var i = 0; i < 5; i++) {
      if (g[i] === a[i]) { res[i] = 'correct'; a[i] = null; g[i] = null; }
    }
    for (var i = 0; i < 5; i++) {
      if (g[i] !== null) {
        var j = a.indexOf(g[i]);
        if (j !== -1) { res[i] = 'present'; a[j] = null; }
      }
    }
    return res;
  }

  var PLAYERS = [
    { name: 'xXDragon99Xx',  color: '#fb923c', badge: 'Wordsmith' },
    { name: 'speedrunqueen', color: '#2dd4bf', badge: null         },
    { name: 'nachtfalter_',  color: '#a78bfa', badge: 'Legend'     },
    { name: 'turtleshell42', color: '#fbbf24', badge: null         },
  ];
  var BONUS = { name: 'pixelwitch_88', color: '#f472b6' };

  var CHAT = [
    [  0,  -1, 'Round 47 started! Type !join to queue'],
    [700,   3, '!join'],
    [1000,  4, 'PogChamp PogChamp'],
    [1300,  0, '!join'],
    [1700,  1, '!join'],
    [2000,  0, '!guess STONE'],
    [2300, -1, 'xXDragon99Xx guessed STONE'],
    [3900,  1, 'E is in position 5!'],
    [4400,  3, 'no S T O or N tho'],
    [5200,  1, '!guess MALES'],
    [5500, -1, 'speedrunqueen guessed MALES'],
    [7000,  0, 'M A L E all yellow !!!'],
    [7500,  3, 'need F at the start!!'],
    [7900,  2, 'I got it'],
    [8500,  2, '!guess FLAME'],
    [8800, -1, 'nachtfalter_ guessed FLAME'],
    [10100, 1, 'YESSS FLAME PogChamp'],
    [10400, 3, 'monkaS LETS GOOOO'],
    [10700, 0, 'nachtfalter_ with the W!!'],
  ];

  var PRIORITY = { correct: 3, present: 2, absent: 1 };
  var KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

  var playersEl, chatMsgsEl, queueCntEl, keyboardEl, captionEl, winBannerEl;

  function init() {
    boardEl     = document.getElementById('qp-board');
    playersEl   = document.getElementById('qp-players');
    chatMsgsEl  = document.getElementById('qp-chat-msgs');
    queueCntEl  = document.getElementById('qp-queue-cnt');
    keyboardEl  = document.getElementById('qp-keyboard');
    captionEl   = document.getElementById('qp-caption');
    winBannerEl = document.getElementById('qp-win-banner');
  }

  function buildBoard() {
    boardEl.innerHTML = '';
    for (var r = 0; r < 6; r++) {
      var row = document.createElement('div');
      row.className = 'qp-row';
      for (var c = 0; c < 5; c++) {
        var tile = document.createElement('div');
        tile.className = 'qp-tile qp-tile--empty';
        tile.id = 'qt-' + r + '-' + c;
        row.appendChild(tile);
      }
      boardEl.appendChild(row);
    }
  }

  function buildKeyboard() {
    keyboardEl.innerHTML = '';
    KEY_ROWS.forEach(function(keys) {
      var rowEl = document.createElement('div');
      rowEl.className = 'qp-key-row';
      keys.split('').forEach(function(k) {
        var key = document.createElement('div');
        key.className = 'qp-key';
        key.id = 'qk-' + k;
        key.textContent = k;
        rowEl.appendChild(key);
      });
      keyboardEl.appendChild(rowEl);
    });
  }

  function buildQueue(fromIdx) {
    playersEl.innerHTML = '';
    var remaining = PLAYERS.slice(fromIdx);
    queueCntEl.textContent = remaining.length;
    remaining.forEach(function(p, i) {
      var el = document.createElement('div');
      el.className = 'qp-player' + (i === 0 ? ' qp-player--active' : '');
      if (i === 0) {
        var dot = document.createElement('span');
        dot.className = 'qp-player__dot';
        el.appendChild(dot);
      }
      var posEl = document.createElement('span');
      posEl.className = 'qp-player__pos';
      posEl.textContent = i + 1;
      el.appendChild(posEl);
      var nameEl = document.createElement('span');
      nameEl.className = 'qp-player__name';
      nameEl.style.color = p.color;
      nameEl.textContent = p.name;
      el.appendChild(nameEl);
      if (p.badge) {
        var badgeEl = document.createElement('span');
        badgeEl.className = 'qp-player__badge';
        badgeEl.textContent = p.badge;
        el.appendChild(badgeEl);
      }
      playersEl.appendChild(el);
    });
  }

  function addMsg(pIdx, text) {
    var el = document.createElement('div');
    if (pIdx === -1) {
      el.className = 'qp-msg qp-msg--system';
      el.textContent = text;
    } else {
      var p = pIdx === 4 ? BONUS : PLAYERS[pIdx];
      el.className = 'qp-msg';
      var u = document.createElement('span');
      u.className = 'qp-msg__user';
      u.style.color = p.color;
      u.textContent = p.name + ': ';
      var t = document.createElement('span');
      t.className = 'qp-msg__text';
      t.textContent = text;
      el.appendChild(u);
      el.appendChild(t);
    }
    chatMsgsEl.appendChild(el);
    while (chatMsgsEl.children.length > 7) chatMsgsEl.removeChild(chatMsgsEl.firstChild);
  }

  function fillRow(rowIdx, word) {
    word.split('').forEach(function(letter, c) {
      var tile = document.getElementById('qt-' + rowIdx + '-' + c);
      tile.textContent = letter;
      tile.style.animation = 'none';
      void tile.offsetWidth;
      tile.className = 'qp-tile qp-tile--pending';
    });
  }

  function revealTile(rowIdx, c, letter, result, delay, isLast, onDone) {
    later(function() {
      var tile = document.getElementById('qt-' + rowIdx + '-' + c);
      tile.style.animation = 'none';
      void tile.offsetWidth;
      tile.style.animation = 'qp-close 0.18s ease-in forwards';
      later(function() {
        tile.className = 'qp-tile qp-tile--' + result;
        tile.style.animation = 'none';
        void tile.offsetWidth;
        tile.style.animation = 'qp-open 0.18s ease-out both';
        var cur = keyState[letter];
        if ((PRIORITY[result] || 0) > (PRIORITY[cur] || 0)) {
          keyState[letter] = result;
          var keyEl = document.getElementById('qk-' + letter);
          if (keyEl) keyEl.className = 'qp-key qp-key--' + result;
        }
        if (isLast && onDone) later(onDone, 200);
      }, 185);
    }, delay);
  }

  function revealRow(rowIdx, word, results, onDone) {
    word.split('').forEach(function(letter, c) {
      revealTile(rowIdx, c, letter, results[c], c * 230, c === 4, onDone);
    });
  }

  function startDemo() {
    init();
    if (!boardEl || !document.contains(boardEl)) { clearAll(); return; }

    clearAll();
    keyState = {};
    buildBoard();
    buildKeyboard();
    buildQueue(0);
    chatMsgsEl.innerHTML = '';
    captionEl.textContent = 'Live demo · Suggestion Mode · word: ????';
    captionEl.style.color = '';
    winBannerEl.classList.remove('visible');

    CHAT.forEach(function(entry) {
      (function(d, p, t) {
        later(function() { addMsg(p, t); }, d);
      })(entry[0], entry[1], entry[2]);
    });

    later(function() {
      fillRow(0, 'STONE');
      var res = scoreGuess('STONE', WORD);
      later(function() { revealRow(0, 'STONE', res, null); }, 280);
    }, 2000);

    later(function() { buildQueue(1); }, 5000);
    later(function() {
      fillRow(1, 'MALES');
      var res = scoreGuess('MALES', WORD);
      later(function() { revealRow(1, 'MALES', res, null); }, 280);
    }, 5200);

    later(function() { buildQueue(2); }, 8300);
    later(function() {
      fillRow(2, 'FLAME');
      var res = scoreGuess('FLAME', WORD);
      later(function() {
        revealRow(2, 'FLAME', res, function() {
          winBannerEl.classList.add('visible');
          captionEl.textContent = 'FLAME solved in 3 guesses — word: FLAME';
          captionEl.style.color = '#22c55e';
        });
      }, 280);
    }, 8500);

    later(startDemo, 14000);
  }

  startDemo();
}

// ─── YOUTUBE FACADES ──────────────────────────────────
// Each YouTube video starts as a plain link with a local poster. A click
// swaps in the no-cookie embed, so nothing loads from YouTube until the
// visitor asks for it. Delegated on document, so it survives Swup visits.
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-yt-id]');
  if (!link) return;
  // Modified clicks still open YouTube in a new tab
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const iframe = document.createElement('iframe');
  iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(link.dataset.ytId) + '?autoplay=1&rel=0';
  iframe.title = link.dataset.ytTitle || 'YouTube video';
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.allowFullscreen = true;
  iframe.className = 'video-frame__media';
  link.replaceWith(iframe);
  iframe.focus();
});

// Call initialization immediately on the first hard-load
initPage();
initPage2();
if (window.__loaderSkipped && !REDUCED_MOTION) {
  if (heroTl) heroTl.play();
  if (caseHeroTl) caseHeroTl.play();
}
