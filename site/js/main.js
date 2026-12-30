/* ==========================================================================
   Hartman Fortress Oy — Käyttöliittymä ja hillitty liikekieli (natiivi JS)
   - Saavutettava mobiilivalikko (<dialog> + pyyhkäisy / scroll-snap + vararatkaisut)
   - Yksisivuisen ankkurinavigaation aktiivisen osion seuranta
   - Porrastetut arkkitehtoniset paljastukset (IntersectionObserver)
   - Vierityksen edistymishiusviiva & parallaksivararatkaisu selaimille ilman
     natiivia CSS scroll-timeline / view-timeline -tukea
   - Sijoituskohteiden kategoriasuodatus sulavalla siirtymällä
   ========================================================================== */

(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Mobile Navigation Drawer (<dialog> + scroll-snap + fallbacks)
     ------------------------------------------------------------------------ */
  const drawer = document.getElementById('nav-drawer');
  const openBtn = document.getElementById('drawer-open');

  if (drawer && openBtn) {
    const scroller = drawer.querySelector('.Drawer-scroller');
    const sheet = drawer.querySelector('.Drawer-sheet');
    const closeBtn = document.getElementById('drawer-close');
    const hasScrollTimeline = CSS.supports('animation-timeline: scroll()');
    let drawerState = 'closed';
    let closeSafetyTimer = null;

    async function openDrawer() {
      if (drawer.open) return;
      clearTimeout(closeSafetyTimer);
      drawerState = 'opening';
      drawer.showModal();

      if (!CSS.supports('scroll-initial-target', 'nearest')) {
        scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        );
      }

      if (!hasScrollTimeline) {
        drawer.style.setProperty('--drawer-backdrop', '1');
      }
      scroller.scrollTo({ left: 0, behavior: 'auto' });

      setTimeout(() => {
        if (drawerState === 'opening' && drawer.open) {
          onDrawerOpened();
        }
      }, 320);
    }

    function closeDrawer() {
      if (!drawer.open) return;
      drawerState = 'closing';
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
      clearTimeout(closeSafetyTimer);
      closeSafetyTimer = setTimeout(() => {
        if (drawerState === 'closing' && drawer.open) {
          onDrawerClosed();
        }
      }, 420);
    }

    function onDrawerOpened() {
      drawerState = 'open';
      openBtn.setAttribute('aria-expanded', 'true');
    }

    function onDrawerClosed() {
      clearTimeout(closeSafetyTimer);
      drawerState = 'closed';
      if (drawer.open) drawer.close();
      if (!hasScrollTimeline) {
        drawer.style.setProperty('--drawer-backdrop', '0');
      }
      openBtn.setAttribute('aria-expanded', 'false');
    }

    const visibleThreshold = 1 / Math.max(window.innerWidth, 320);
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry || !drawer.open) return;
        if (entry.intersectionRatio >= 0.95 && drawerState === 'opening') {
          onDrawerOpened();
        } else if (
          entry.intersectionRatio < visibleThreshold &&
          (drawerState === 'open' || drawerState === 'closing')
        ) {
          onDrawerClosed();
        }
      },
      { root: drawer, threshold: [visibleThreshold, 0.95, 1] }
    );
    observer.observe(sheet);

    if (!hasScrollTimeline) {
      scroller.addEventListener(
        'scroll',
        () => {
          const width = sheet.offsetWidth || 1;
          const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width));
          drawer.style.setProperty('--drawer-backdrop', String(ratio));
        },
        { passive: true }
      );
    }

    openBtn.addEventListener('click', openDrawer);
    closeBtn?.addEventListener('click', closeDrawer);

    drawer.addEventListener('click', (event) => {
      if (!sheet.contains(event.target)) closeDrawer();
    });

    drawer.addEventListener('cancel', (event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeDrawer();
      } else {
        onDrawerClosed();
      }
    });

    drawer.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', closeDrawer);
    });
  }

  /* ------------------------------------------------------------------------
     2. Architectural Staggered Reveals (IntersectionObserver — progressive)
     ------------------------------------------------------------------------ */
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('motion-ready');

    const revealNodes = [...document.querySelectorAll('.reveal, .photo-reveal')];

    // Stagger sibling items subtly inside grids (team portraits, portfolio cells)
    document.querySelectorAll('.team-gallery .person, .portfolio-ledger .holding').forEach((node, idx) => {
      const colDelay = (idx % 3) * 85;
      node.style.setProperty('--reveal-delay', `${colDelay}ms`);
    });

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    revealNodes.forEach((node) => {
      const rect = node.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94) {
        node.classList.add('is-visible');
      } else {
        revealObserver.observe(node);
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Reading-Progress Hairline & Parallax Fallback (only if CSS Scroll-Driven
        Animations are unsupported, while respecting prefers-reduced-motion)
     ------------------------------------------------------------------------ */
  if (!prefersReducedMotion) {
    const progressEl = document.querySelector('.scroll-progress');
    const needsProgressFallback = progressEl && !CSS.supports('animation-timeline: scroll()');
    const parallaxFrames = [...document.querySelectorAll('.parallax-frame')];
    const needsParallaxFallback =
      parallaxFrames.length > 0 &&
      !CSS.supports('(animation-timeline: view()) and (animation-range: entry)');

    if (needsProgressFallback || needsParallaxFallback) {
      let ticking = false;

      const updateScrollVisuals = () => {
        ticking = false;
        const vh = window.innerHeight || 1;

        if (needsProgressFallback) {
          const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
          const pct = Math.max(0, Math.min(1, window.scrollY / maxScroll));
          progressEl.style.setProperty('--scroll-progress', pct.toFixed(4));
        }

        if (needsParallaxFallback) {
          parallaxFrames.forEach((frame) => {
            const img = frame.querySelector('.parallax-img');
            if (!img) return;
            const rect = frame.getBoundingClientRect();
            if (rect.bottom < 0 || rect.top > vh) return;
            const ratio = (vh - rect.top) / (vh + rect.height);
            const offsetPx = (ratio - 0.5) * 28;
            img.style.setProperty('--parallax-y', `${offsetPx.toFixed(1)}px`);
          });
        }
      };

      const onScroll = () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateScrollVisuals);
        }
      };

      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      updateScrollVisuals();
    }
  }

  /* ------------------------------------------------------------------------
     4. Single-Page Anchor Scroll-Spy (active underline in nav)
     ------------------------------------------------------------------------ */
  const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
  if (navLinks.length > 0) {
    const sections = navLinks
      .map((link) => ({
        link,
        section: document.querySelector(link.getAttribute('href'))
      }))
      .filter((item) => item.section);

    if (sections.length > 0) {
      const setActive = (id) => {
        sections.forEach(({ link, section }) => {
          link.classList.toggle('is-active', section.id === id);
        });
      };

      const spy = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
          if (visible[0]) {
            setActive(visible[0].target.id);
          }
        },
        { rootMargin: '-28% 0px -58% 0px', threshold: [0, 0.25, 0.5] }
      );

      sections.forEach(({ section }) => spy.observe(section));
    }
  }

  /* ------------------------------------------------------------------------
     5. Portfolio Category Filtering (with smooth entrance)
     ------------------------------------------------------------------------ */
  const filterGroup = document.querySelector('[data-portfolio-filters]');
  const portfolioGrid = document.querySelector('[data-portfolio-grid]');
  const filterStatus = document.querySelector('[data-portfolio-status]');

  if (filterGroup && portfolioGrid) {
    const buttons = [...filterGroup.querySelectorAll('[data-filter]')];
    const items = [...portfolioGrid.querySelectorAll('[data-category]')];
    const ctaCell = portfolioGrid.querySelector('.holding--cta');

    function applyFilter(category) {
      let visibleCount = 0;
      items.forEach((item) => {
        const match = category === 'all' || item.dataset.category === category;
        item.hidden = !match;
        if (match) {
          visibleCount += 1;
          item.classList.add('is-visible');
          if (!prefersReducedMotion) {
            item.classList.remove('is-filtered-in');
            void item.offsetWidth;
            item.classList.add('is-filtered-in');
          }
        }
      });

      if (ctaCell) {
        ctaCell.classList.toggle('holding--span', visibleCount % 2 === 0);
        ctaCell.classList.add('is-visible');
      }

      buttons.forEach((btn) => {
        btn.setAttribute('aria-pressed', btn.dataset.filter === category ? 'true' : 'false');
      });

      if (filterStatus) {
        filterStatus.textContent = `${visibleCount} / ${items.length}`;
      }
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => applyFilter(btn.dataset.filter));
    });
  }
})();
