/* ==========================================================================
   Hartman Fortress Oy — Käyttöliittymätoiminnot (natiivi JS, ei riippuvuuksia)
   - Saavutettava mobiilivalikko (<dialog> + pyyhkäisy / scroll-snap + vararatkaisut)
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
     2. Portfolio Category Filtering (sijoituskohteet.html & en/portfolio.html)
     ------------------------------------------------------------------------ */
  const filterGroup = document.querySelector('[data-portfolio-filters]');
  const portfolioGrid = document.querySelector('[data-portfolio-grid]');
  const filterStatus = document.querySelector('[data-portfolio-status]');

  if (filterGroup && portfolioGrid) {
    const buttons = [...filterGroup.querySelectorAll('[data-filter]')];
    const items = [...portfolioGrid.querySelectorAll('[data-category]')];
    const isEnglish = document.documentElement.lang.toLowerCase().startsWith('en');

    function applyFilter(category) {
      let visibleCount = 0;
      items.forEach((item) => {
        const match = category === 'all' || item.dataset.category === category;
        item.hidden = !match;
        if (match) visibleCount += 1;
      });

      buttons.forEach((btn) => {
        btn.setAttribute('aria-pressed', btn.dataset.filter === category ? 'true' : 'false');
      });

      if (filterStatus) {
        filterStatus.textContent = isEnglish
          ? `Showing ${visibleCount} of ${items.length} investments`
          : `Näytetään ${visibleCount} / ${items.length} sijoituskohdetta`;
      }
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => applyFilter(btn.dataset.filter));
    });
  }

  /* ------------------------------------------------------------------------
     3. Light-dismiss fallback for <dialog closedby="any">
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
