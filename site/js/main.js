/* ==========================================================================
   Hartman Fortress Oy — Käyttöliittymätoiminnot (natiivi JS, ei riippuvuuksia)
   - Saavutettava mobiilivalikko (<dialog> + pyyhkäisy / scroll-snap + vararatkaisut)
   - Yksisivuisen ankkurinavigaation aktiivisen osion seuranta (IntersectionObserver)
   - Sijoituskohteiden kategoriasuodatus (aria-pressed + live-ilmoitus)
   - <dialog closedby="any"> -tuki vanhemmille selaimille
   ========================================================================== */

(() => {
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
     2. Single-Page Anchor Scroll-Spy (subtle active underline in nav)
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
     3. Portfolio Category Filtering
     ------------------------------------------------------------------------ */
  const filterGroup = document.querySelector('[data-portfolio-filters]');
  const portfolioGrid = document.querySelector('[data-portfolio-grid]');
  const filterStatus = document.querySelector('[data-portfolio-status]');

  if (filterGroup && portfolioGrid) {
    const buttons = [...filterGroup.querySelectorAll('[data-filter]')];
    const items = [...portfolioGrid.querySelectorAll('[data-category]')];
    const ctaCell = portfolioGrid.querySelector('.holding--cta');
    const isEnglish = document.documentElement.lang.toLowerCase().startsWith('en');

    function applyFilter(category) {
      let visibleCount = 0;
      items.forEach((item) => {
        const match = category === 'all' || item.dataset.category === category;
        item.hidden = !match;
        if (match) visibleCount += 1;
      });

      if (ctaCell) {
        ctaCell.classList.toggle('holding--span', visibleCount % 2 === 0);
      }

      buttons.forEach((btn) => {
        btn.setAttribute('aria-pressed', btn.dataset.filter === category ? 'true' : 'false');
      });

      if (filterStatus) {
        filterStatus.textContent = isEnglish
          ? `${visibleCount} / ${items.length}`
          : `${visibleCount} / ${items.length}`;
      }
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => applyFilter(btn.dataset.filter));
    });
  }

  /* ------------------------------------------------------------------------
     4. Light-dismiss fallback for <dialog closedby="any">
     ------------------------------------------------------------------------ */
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (event, dialog) => {
      const r = dialog.getBoundingClientRect();
      return (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      );
    };

    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, dialog)) {
          dialog.close();
        }
      });
    });
  }
})();
