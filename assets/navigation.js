(() => {
  const top = document.querySelector('.ds-top');
  const open = top.querySelector('#hamb'), panel = top.querySelector('dialog');
  const locales = top.querySelectorAll('.ds-locale');
  const original = top.querySelector('[data-language]');
  const mirror = top.querySelector('[data-mirror]');
  const sync = () => { mirror.href = original.href; };
  sync();
  new MutationObserver(sync).observe(original, {attributes:true, attributeFilter:['href']});
  function dismiss(target) {
    for (const item of locales) if (!item.contains(target)) item.open = false;
  }
  document.addEventListener('click', e => dismiss(e.target), true);
  document.addEventListener('focusin', e => dismiss(e.target));
  // Some market pages still register legacy click handlers on #hamb.
  open.addEventListener('click', e => {
    e.stopImmediatePropagation();
    for (const group of panel.querySelectorAll('nav > details')) group.open = false;
    panel.showModal();
    panel.scrollTop = 0;
    open.setAttribute('aria-expanded','true');
  }, true);
  panel.querySelector('button').onclick = () => panel.close();
  panel.addEventListener('click', e => {
    if (e.target === panel) panel.close();
  });
  panel.addEventListener('close', () => {
    dismiss(null);
    open.setAttribute('aria-expanded','false');
    open.focus({preventScroll:true});
  });
  top.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const item = top.querySelector('.ds-locale[open]');
      if (!item && !panel.open) return;
      e.preventDefault();
      e.stopPropagation();
      if (item) {
        item.open = false;
        item.querySelector('summary').focus();
      } else panel.close();
    }
    if (e.key !== 'Tab' || !panel.open) return;
    const nodes = [...panel.querySelectorAll('a,button,summary')].filter(n => n.getClientRects().length && !n.matches("details:not([open]) a"));
    const first = nodes[0], last = nodes.at(-1);
    if (e.shiftKey && e.target === first || !e.shiftKey && e.target === last) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    }
  });
})();
