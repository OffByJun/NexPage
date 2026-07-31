(() => {
  'use strict';
  const root = document.documentElement;
  const getLang = () => localStorage.getItem('nex-language') || 'en';
  const dict = () => {
    const all = window.NEX_CONTENT?.translations || {};
    return {...(all.en||{}), ...(all[getLang()]||{})};
  };
  const applyTheme = value => {
    const theme = value === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : value;
    root.dataset.theme = theme;
    root.dataset.themePreference = value;
    document.querySelectorAll('[data-theme-toggle]').forEach(b => {
      // One glyph per preference, so cycling through system/dark/light is always visible.
      b.textContent = value === 'system' ? '◐' : value === 'dark' ? '☾' : '☀';
      b.setAttribute('aria-label', dict().themeLabel || 'Theme');
      b.setAttribute('title', `${dict().themeLabel || 'Theme'}: ${dict()['theme'+value[0].toUpperCase()+value.slice(1)] || value}`);
    });
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#101116' : '#f4f3ef');
  };
  // Every themed surface has its own transition duration, so a theme swap would
  // otherwise cross-fade the page in ragged stages. Cut transitions for one frame.
  const swapTheme = value => {
    root.dataset.themeSwitching = '';
    applyTheme(value);
    // rAF does not fire in a backgrounded tab, so a timer clears the flag too.
    const done = () => delete root.dataset.themeSwitching;
    requestAnimationFrame(() => requestAnimationFrame(done));
    setTimeout(done, 120);
  };
  let pref = localStorage.getItem('nex-theme') || 'system';
  applyTheme(pref);
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if(pref==='system') swapTheme(pref); });
  document.addEventListener('click', e => {
    const b=e.target.closest('[data-theme-toggle]'); if(!b) return;
    pref = pref === 'system' ? 'dark' : pref === 'dark' ? 'light' : 'system';
    localStorage.setItem('nex-theme', pref); swapTheme(pref);
  });
  window.addEventListener('nex:language', () => applyTheme(pref));

  const toolbar=document.createElement('div'); toolbar.className='comfort-toolbar';
  toolbar.innerHTML='<button type="button" data-font-minus aria-label="Smaller text" title="Smaller text">A−</button><button type="button" data-font-plus aria-label="Larger text" title="Larger text">A+</button><button type="button" data-motion-toggle aria-pressed="false" aria-label="Reduce motion" title="Reduce motion">◫</button>';
  document.body.append(toolbar);
  let scale=Number(localStorage.getItem('nex-font-scale')||1);
  const setScale=v=>{scale=Math.min(1.18,Math.max(.9,v)); root.style.setProperty('--user-font-scale',scale); localStorage.setItem('nex-font-scale',scale);
    toolbar.querySelector('[data-font-minus]').disabled = scale<=.9; toolbar.querySelector('[data-font-plus]').disabled = scale>=1.18;};
  // These settings persist across visits, so the button has to advertise when it
  // is on — otherwise a stuck "reduced" reads as the animations being broken.
  const setMotion=v=>{root.dataset.motion=v; localStorage.setItem('nex-motion',v);
    toolbar.querySelector('[data-motion-toggle]').setAttribute('aria-pressed', String(v==='reduced'));};
  setScale(scale);
  setMotion(localStorage.getItem('nex-motion')||'full');
  toolbar.addEventListener('click',e=>{if(e.target.matches('[data-font-minus]'))setScale(scale-.06);if(e.target.matches('[data-font-plus]'))setScale(scale+.06);if(e.target.matches('[data-motion-toggle]'))setMotion(root.dataset.motion==='reduced'?'full':'reduced')});

  const top=document.createElement('button'); top.className='back-to-top'; top.type='button'; top.setAttribute('aria-label',dict().backToTop||'Back to top'); top.textContent='↑'; document.body.append(top);
  addEventListener('scroll',()=>top.classList.toggle('show',scrollY>600),{passive:true}); top.addEventListener('click',()=>scrollTo({top:0,behavior:root.dataset.motion==='reduced'?'auto':'smooth'}));
  window.addEventListener('nex:language',()=>top.setAttribute('aria-label',dict().backToTop||'Back to top'));

  document.querySelectorAll('pre, .code').forEach(block=>{if(block.querySelector('.copy-code'))return;const b=document.createElement('button');b.className='copy-code';b.type='button';b.textContent=dict().copyCode||'Copy';b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(block.innerText.replace(b.innerText,''));b.textContent=dict().copiedCode||'Copied';setTimeout(()=>b.textContent=dict().copyCode||'Copy',1400)}catch{}});block.append(b)});
})();