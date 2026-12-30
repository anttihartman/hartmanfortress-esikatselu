/* ==========================================================================
   Hartman Fortress Oy — Yhteydenottolomakkeen validointi ja esikatselu
   - :user-invalid + WeakMap-vararatkaisu + johdonmukainen ARIA-tilan synkronointi
   - Esikatselutila: tarkistaa kentät ja näyttää lähetyksen esikatselun
     ilman oikeaa sähköpostilähetystä
   ========================================================================== */

(() => {
  const form = document.getElementById('contact-form');
  const previewDialog = document.getElementById('contact-preview-dialog');
  const summaryError = document.getElementById('form-summary-error');

  if (!form) return;

  const isEn = document.documentElement.lang.toLowerCase().startsWith('en');
  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const dirtyState = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.classList.add('visually-hidden');
  document.body.append(announcer);

  let announceTimer = null;
  let announcedField = null;

  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy
      .querySelectorAll('[role="img"][aria-label]')
      .forEach((n) => n.replaceWith(`${n.getAttribute('aria-label')}: `));
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const announceError = (el) => {
    const errorEl = document.getElementById(el.dataset.error || '');
    if (!errorEl) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(errorEl);
    }, 450);
  };

  const validateEmailStrict = (el) => {
    if (el.type !== 'email') return;
    const val = el.value.trim();
    if (!val) {
      el.setCustomValidity('');
      return;
    }
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
    el.setCustomValidity(
      ok
        ? ''
        : isEn
          ? 'Enter a valid email address.'
          : 'Anna kelvollinen sähköpostiosoite.'
    );
  };

  const isFieldInvalidAfterInteraction = (el) => {
    validateEmailStrict(el);
    if (supportsUserInvalid) {
      return el.matches(':user-invalid') || el.classList.contains('user-invalid-fallback');
    }
    const state = dirtyState.get(el);
    if (!state || !state.hasBlurred) return false;
    return !el.validity.valid;
  };

  const syncFieldState = (el, announce = false, forceReveal = false) => {
    if (!el.matches?.('input:not([type="radio"]):not([type="hidden"]), textarea')) return;
    if (el.closest('.hp-field')) return;

    validateEmailStrict(el);
    const errorEl = document.getElementById(el.dataset.error || '');

    if (forceReveal) {
      dirtyState.set(el, { hasInteracted: true, hasBlurred: true });
      const valid = el.validity.valid;
      el.classList.toggle('user-invalid-fallback', !valid);
      el.classList.toggle('user-valid-fallback', valid && el.value.trim().length > 0);
    }

    const invalid = forceReveal ? !el.validity.valid : isFieldInvalidAfterInteraction(el);

    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      if (errorEl) errorEl.classList.add('is-visible');
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      if (errorEl) errorEl.classList.remove('is-visible');
      el.classList.remove('user-invalid-fallback');
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  const controls = [
    ...form.querySelectorAll('input:not([type="radio"]):not([type="hidden"]), textarea')
  ].filter((el) => !el.closest('.hp-field'));

  controls.forEach((el) => el.setAttribute('aria-invalid', 'false'));

  form.addEventListener(
    'blur',
    (e) => {
      const el = e.target;
      if (!controls.includes(el)) return;
      const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
      state.hasBlurred = true;
      dirtyState.set(el, state);
      if (state.hasInteracted || el.value.trim().length > 0) {
        syncFieldState(el, true, !supportsUserInvalid);
      }
    },
    true
  );

  form.addEventListener('input', (e) => {
    const el = e.target;
    if (!controls.includes(el)) return;
    const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
    state.hasInteracted = true;
    dirtyState.set(el, state);
    validateEmailStrict(el);
    if (el.getAttribute('aria-invalid') === 'true' || state.hasBlurred) {
      syncFieldState(el, false, !supportsUserInvalid && state.hasBlurred);
    }
    if (summaryError && !summaryError.hidden) {
      summaryError.hidden = true;
      summaryError.textContent = '';
    }
  });

  form.addEventListener('change', (e) => {
    const el = e.target;
    if (el.type === 'checkbox' && controls.includes(el)) {
      const state = dirtyState.get(el) || { hasInteracted: true, hasBlurred: true };
      state.hasInteracted = true;
      state.hasBlurred = true;
      dirtyState.set(el, state);
      syncFieldState(el, true, true);
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    // Silent honeypot check
    const hp = form.querySelector('input[name="website_url"]');
    if (hp && hp.value.trim() !== '') {
      return;
    }

    let firstInvalid = null;
    controls.forEach((el) => {
      validateEmailStrict(el);
      syncFieldState(el, false, true);
      if (!el.validity.valid && !firstInvalid) {
        firstInvalid = el;
      }
    });

    if (firstInvalid) {
      if (summaryError) {
        summaryError.hidden = false;
        summaryError.textContent = isEn
          ? 'Please review the highlighted fields before continuing.'
          : 'Tarkista merkityt kentät ennen esikatselua.';
      }
      firstInvalid.focus();
      return;
    }

    if (summaryError) {
      summaryError.hidden = true;
      summaryError.textContent = '';
    }

    const data = new FormData(form);
    const topicInput = form.querySelector('input[name="topic"]:checked');
    const topicLabel = topicInput?.labels?.[0]?.textContent?.trim() || String(data.get('topic') || '');

    const fillField = (id, value) => {
      const node = document.getElementById(id);
      if (node) node.textContent = value || (isEn ? '—' : '—');
    };

    fillField('preview-topic', topicLabel);
    fillField('preview-name', String(data.get('name') || '').trim());
    fillField('preview-org', String(data.get('organization') || '').trim() || (isEn ? 'Not specified' : 'Ei ilmoitettu'));
    fillField('preview-email', String(data.get('email') || '').trim());
    fillField('preview-phone', String(data.get('phone') || '').trim() || (isEn ? 'Not specified' : 'Ei ilmoitettu'));
    fillField('preview-message', String(data.get('message') || '').trim());

    if (previewDialog) {
      previewDialog.showModal();
    }
  });

  if (previewDialog) {
    const closeBtns = previewDialog.querySelectorAll('[data-close-preview]');
    closeBtns.forEach((btn) => {
      btn.addEventListener('click', () => previewDialog.close());
    });

    const resetBtn = previewDialog.querySelector('[data-reset-form]');
    resetBtn?.addEventListener('click', () => {
      form.reset();
      controls.forEach((el) => {
        dirtyState.delete(el);
        flagged.delete(el);
        announced.delete(el);
        el.setCustomValidity('');
        el.setAttribute('aria-invalid', 'false');
        el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
        linkError(el, false);
        const errorEl = document.getElementById(el.dataset.error || '');
        if (errorEl) errorEl.classList.remove('is-visible');
      });
      previewDialog.close();
    });
  }
})();
