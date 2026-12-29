(() => {
  const top = document.querySelector('.ds-top');
  const open = top.querySelector('#hamb'), panel = top.querySelector('dialog');
  const close = panel.querySelector('button');
  const legacy = typeof panel.showModal !== 'function' || typeof panel.close !== 'function';
  function finish() {
    const lang = panel.querySelector('.ds-locale');
    if (lang) lang.open = false;
    document.documentElement.classList.remove('ds-lock');
    open.setAttribute('aria-expanded','false');
    open.focus();
  }
  function hide() {
    if (!legacy) return panel.close();
    panel.removeAttribute('open');
    panel.classList.remove('ds-fallback');
    finish();
  }
  // Some market pages still register legacy click handlers on #hamb.
  open.addEventListener('click', e => {
    e.stopImmediatePropagation();
    for (const group of panel.querySelectorAll('nav > details')) group.open = false;
    if (legacy) {
      panel.setAttribute('open','');
      panel.setAttribute('role','dialog');
      panel.setAttribute('aria-modal','true');
      panel.classList.add('ds-fallback');
      close.focus();
    } else panel.showModal();
    document.documentElement.classList.add('ds-lock');
    panel.scrollTop = 0;
    open.setAttribute('aria-expanded','true');
  }, true);
  close.onclick = hide;
  panel.addEventListener('click', e => {
    if (e.target === panel) hide();
  });
  panel.addEventListener('close', finish);
  top.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const item = top.querySelector('.ds-locale[open]');
      if (!item && !panel.hasAttribute('open')) return;
      e.preventDefault();
      e.stopPropagation();
      if (item) {
        item.open = false;
        item.querySelector('summary').focus();
      } else hide();
    }
    if (e.key !== 'Tab' || !panel.hasAttribute('open')) return;
    const nodes = [...panel.querySelectorAll('a,button,summary')].filter(n => n.getClientRects().length && (n.tagName === 'SUMMARY' || !n.closest('details:not([open])')));
    const first = nodes[0], last = nodes[nodes.length - 1];
    if (e.shiftKey && e.target === first || !e.shiftKey && e.target === last) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    }
  });
})();
