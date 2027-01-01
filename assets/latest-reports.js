// The published archive is grouped by topic. Rank all report cards by publication date.
(() => {
  const list = document.querySelector('#latest-reports .reports');
  if (!list) return;
  const months = ['jan feb mar apr may jun jul aug sep oct nov dec','gen feb mar apr mag giu lug ago set ott nov dic'].map(s=>s.split(' '));
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());
  function published(card) {
    const meta = card.querySelector('.report-meta');
    const iso = card.dataset.published || meta?.querySelector('time')?.dateTime || '';
    if (/^\d{4}-\d\d-\d\d/.test(iso)) return iso.slice(0,10);
    const text = meta?.textContent.toLowerCase() || '';
    const parts = text.match(/\b(\d{1,2})\s+([a-z]+)\s+(\d{4})\b/);
    if (!parts) return text.match(/\d{4}-\d\d-\d\d/)?.[0];
    const month = Math.max(...months.map(names=>names.indexOf(parts[2].slice(0,3))))+1;
    if (month) return [parts[3],String(month).padStart(2,'0'),parts[1].padStart(2,'0')].join('-');
  }
  function show(root) {
    const reports = new Map();
    for (const card of root.querySelectorAll('a.report[href]')) {
      const url = new URL(card.getAttribute('href'),location.href);
      const date = published(card);
      if (url.origin!==location.origin || !/^\/reports\/[^/]+\.html$/.test(url.pathname) ||
          !date || date>today || card.matches('[hidden],.draft,[data-draft="true"],[data-status="draft"]') ||
          /\b(draft|bozza)\b/i.test(card.querySelector('.report-meta')?.textContent || '') ||
          !card.querySelector('.report-title')) continue;
      reports.set(url.pathname,{date,card});
    }
    const newest = [...reports.values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
    if (newest.length<5) return;
    const cards = newest.map(({card})=>card.cloneNode(true));
    list.replaceChildren(...cards);
    const lead=cards[0];
    const panel=document.querySelector('.market-panel');
    const meta = lead.querySelector('.report-meta');
    if (meta) panel.querySelector('.eyebrow').replaceChildren(...meta.cloneNode(true).childNodes);
    for (const [selector,field] of [['h2','title'],['.lead-summary','desc'],['.news-more','cta']]) {
      const value=lead.querySelector('.report-'+field)?.textContent;
      if (value) panel.querySelector(selector).textContent=value;
    }
    panel.querySelector('.news-more').href=lead.href;
    const alert=document.querySelector('#site-alert .sa-link');
    if(alert){
      alert.href=lead.href;
      alert.firstChild.textContent=lead.querySelector('.report-title').textContent+' ';
    }
  }
  show(list);
  fetch('research.html',{cache:'no-cache'}).then(r=>{
    if (!r.ok) throw Error(r.status);
    return r.text();
  }).then(html=>show(new DOMParser().parseFromString(html,'text/html'))).catch(()=>{}); // Keep static cards offline.
})();
