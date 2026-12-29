(() => {
  const top = document.querySelector('.ds-top');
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
})();
