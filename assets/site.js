(() => {
  "use strict";
  const header = document.querySelector("header");
  const nav = document.querySelector(".nav");
  const navRight = document.querySelector(".nav-right");
  const toggle = document.querySelector(".nav-toggle");
  const select = document.querySelector("#languageSelect");
  const availableLocales = new Set(["en", "ko"]);

  select?.querySelectorAll("option").forEach(option => {
    if (availableLocales.has(option.value)) return;
    option.disabled = true;
    option.hidden = true;
  });

  function closeNav(){
    header?.classList.remove("nav-open");
    toggle?.setAttribute("aria-expanded","false");
  }
  toggle?.addEventListener("click",()=>{
    const open=!header.classList.contains("nav-open");
    header.classList.toggle("nav-open",open);
    toggle.setAttribute("aria-expanded",String(open));
  });
  navRight?.querySelectorAll("a").forEach(a=>a.addEventListener("click",closeNav));
  document.addEventListener("click",e=>{if(header?.classList.contains("nav-open")&&!nav.contains(e.target))closeNav()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeNav()});
  window.addEventListener("resize",()=>{if(innerWidth>840)closeNav()});
  const headerState=()=>header?.classList.toggle("is-scrolled",scrollY>18);
  headerState();addEventListener("scroll",headerState,{passive:true});

  const current=(location.pathname.split("/").pop()||"index.html");
  document.querySelectorAll(".nav-links a").forEach(a=>{
    if((a.getAttribute("href")||"").split("#")[0]===current)a.classList.add("active")
  });

  function normalize(lang){
    if(availableLocales.has(lang)&&window.NEX_CONTENT.translations[lang])return lang;
    const short=(lang||"").split("-")[0];
    return availableLocales.has(short)&&window.NEX_CONTENT.translations[short]?short:"en";
  }
  function apply(lang){
    const code=normalize(lang), base=window.NEX_CONTENT.translations.en, chosen=window.NEX_CONTENT.translations[code]||{};
    document.documentElement.lang=code;
    if(select)select.value=code;
    document.querySelectorAll("[data-i18n]").forEach(el=>{
      const key=el.dataset.i18n;
      const value=chosen[key]??base[key];
      if(value)el.textContent=value;
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>{
      const key=el.dataset.i18nPlaceholder;
      const value=chosen[key]??base[key];
      if(value)el.setAttribute("placeholder",value);
    });
    document.querySelectorAll("[data-content]").forEach(el=>{
      const key=el.dataset.content; const value=chosen[key]??base[key]; if(value!==undefined) el.textContent=value;
    });
    const scopedSources=[window.HOME_CONTENT,window.PAGE_CONTENT].filter(Boolean);
    const homeBase=Object.assign({},...scopedSources.map(source=>source.en||{}));
    const homeChosen=Object.assign({},...scopedSources.map(source=>source[code]||{}));
    document.querySelectorAll("[data-copy]").forEach(el=>{
      const key=el.dataset.copy;
      const value=homeChosen[key]??homeBase[key];
      if(value!==undefined) el.textContent=value;
    });
    ["aria-label","title","placeholder"].forEach(attr=>{
      const dataName="data-content-"+attr; document.querySelectorAll("["+dataName+"]").forEach(el=>{
        const key=el.getAttribute(dataName); const value=chosen[key]??base[key]; if(value!==undefined) el.setAttribute(attr,value);
      });
    });
    const meta = window.NEX_CONTENT.config.pages[location.pathname.split("/").pop() || "index.html"];
    if(meta){
      const values = meta[code] || meta.en;
      if(values){
        document.title = values[0];
        document.querySelector('meta[name="description"]')?.setAttribute('content', values[1]);
        document.querySelector('meta[property="og:title"]')?.setAttribute('content', values[0]);
        document.querySelector('meta[property="og:description"]')?.setAttribute('content', values[1]);
      }
    }
    window.dispatchEvent(new CustomEvent("nex:language", {detail:{code, dictionary:{...base,...chosen}}}));
    localStorage.setItem("nex-language",code);
  }
  apply(localStorage.getItem("nex-language")||navigator.language||"en");
  select?.addEventListener("change",e=>apply(e.target.value));

  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const items=[...document.querySelectorAll(".card,.section-head,.product-banner,.community-panel,.cta-band,.stack-item,.article,.form-card")];
  items.forEach(x=>x.classList.add("reveal"));
  if(!reduce&&"IntersectionObserver" in window){
    const obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");obs.unobserve(e.target)}}),{threshold:.1,rootMargin:"0px 0px -7% 0px"});
    items.forEach(x=>obs.observe(x));
  }else items.forEach(x=>x.classList.add("visible"));

  const toast=document.querySelector(".toast");
  function showToast(message){
    if(!toast)return;
    toast.textContent=message;toast.classList.add("show");
    clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.remove("show"),2800);
  }
  document.querySelectorAll("[data-coming-soon]").forEach(a=>a.addEventListener("click",e=>{
    e.preventDefault();
    const lang=normalize(localStorage.getItem("nex-language")||"en");
    showToast((window.NEX_CONTENT.translations[lang]||window.NEX_CONTENT.translations.en).comingSoon||window.NEX_CONTENT.translations.en.comingSoon);
  }));
  document.querySelectorAll("[data-placeholder-form]").forEach(a=>a.addEventListener("click",e=>{
    e.preventDefault();
    showToast("Connect your Google Form URL in contact.html.");
  }));

  const search=document.querySelector("#docsSearch");
  search?.addEventListener("input",()=>{
    const q=search.value.trim().toLowerCase();
    document.querySelectorAll(".docs-card").forEach(card=>{
      card.hidden=q&&!card.textContent.toLowerCase().includes(q);
    });
  });
})();
