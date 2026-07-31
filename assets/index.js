(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const body = doc.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const header = doc.querySelector('.site-header');
  const progress = doc.querySelector('.page-progress span');
  const updateProgress = () => {
    if (!progress) return;
    const max = Math.max(1, doc.documentElement.scrollHeight - window.innerHeight);
    progress.style.transform = `scaleX(${Math.min(1, Math.max(0, window.scrollY / max))})`;
  };
  updateProgress();
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });
  // Mobile navigation remains owned by the existing assets/site.js so the page
  // keeps the same behavior as the rest of the multi-page site.

  const revealItems = [...doc.querySelectorAll('.reveal')];
  const revealPassedItems = () => {
    revealItems.forEach(item => {
      if (item.classList.contains('is-visible')) return;
      const rect = item.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94) item.classList.add('is-visible');
    });
  };

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(item => item.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealItems.forEach(item => revealObserver.observe(item));
    revealPassedItems();
    window.addEventListener('scroll', revealPassedItems, { passive: true });
  }

  const counter = doc.querySelector('[data-counter]');
  if (counter) {
    const target = Number(counter.dataset.counter || 0);
    const runCounter = () => {
      if (reduceMotion) {
        counter.textContent = String(target).padStart(2, '0');
        return;
      }
      const start = performance.now();
      const duration = 900;
      const tick = now => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        counter.textContent = String(Math.round(target * eased)).padStart(2, '0');
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if ('IntersectionObserver' in window) {
      const counterObserver = new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting) return;
        runCounter();
        counterObserver.disconnect();
      }, { threshold: 0.5 });
      counterObserver.observe(counter);
    } else {
      runCounter();
    }
  }

  const tabs = [...doc.querySelectorAll('.stage-tab')];
  const scenes = [...doc.querySelectorAll('.stage-scene')];
  const stageWindow = doc.querySelector('.stage-window');
  const stageNumber = doc.querySelector('.stage-number');
  const stageTitle = doc.querySelector('[data-stage-title]');
  const stageCopy = doc.querySelector('[data-stage-copy]');
  const stageLink = doc.querySelector('[data-stage-link]');

  const stageData = {
    designer: {
      title: 'NexUI Designer',
      copy: 'Design, animate, and export Unity interfaces without leaving the editor.',
      href: 'products-nexui-designer.html'
    },
    core: {
      title: 'NexUI Core',
      copy: 'Compose runtime UI with predictable screen flow and backend-independent architecture.',
      href: 'products-nexui-core.html'
    },
    world: {
      title: 'WorldBuilder',
      copy: 'Place, shape, and maintain production-scale Unity environments with editor-native tools.',
      href: 'products-worldbuilder.html'
    }
  };

  let activeStage = 0;
  let stageTimer = null;

  const setStage = (key, userInitiated = false) => {
    const index = tabs.findIndex(tab => tab.dataset.stage === key);
    if (index < 0) return;
    activeStage = index;

    tabs.forEach(tab => {
      const active = tab.dataset.stage === key;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    scenes.forEach(scene => scene.classList.toggle('is-visible', scene.dataset.scene === key));
    if (stageWindow) stageWindow.dataset.stageView = key;

    const info = stageData[key];
    if (stageNumber) stageNumber.textContent = `${String(index + 1).padStart(2, '0')} / 03`;
    if (stageTitle) stageTitle.textContent = info.title;
    if (stageCopy) stageCopy.textContent = info.copy;
    if (stageLink) stageLink.href = info.href;

    if (userInitiated) restartStageTimer();
  };

  const restartStageTimer = () => {
    if (stageTimer) window.clearInterval(stageTimer);
    if (reduceMotion || tabs.length < 2) return;
    stageTimer = window.setInterval(() => {
      activeStage = (activeStage + 1) % tabs.length;
      setStage(tabs[activeStage].dataset.stage);
    }, 6500);
  };

  tabs.forEach(tab => tab.addEventListener('click', () => setStage(tab.dataset.stage, true)));
  if (tabs.length) {
    setStage(tabs[0].dataset.stage);
    restartStageTimer();
  }

  const productStage = doc.querySelector('.product-stage');
  if (productStage && !reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    let raf = 0;
    productStage.addEventListener('pointermove', event => {
      const rect = productStage.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        productStage.style.transform = `perspective(1200px) rotateX(${-y * 2.8}deg) rotateY(${x * 3.5}deg) translateZ(0)`;
      });
    });
    productStage.addEventListener('pointerleave', () => {
      cancelAnimationFrame(raf);
      productStage.style.transform = '';
    });
  }

  if (!reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    doc.querySelectorAll('.magnetic').forEach(element => {
      element.addEventListener('pointermove', event => {
        const rect = element.getBoundingClientRect();
        const x = event.clientX - rect.left - rect.width / 2;
        const y = event.clientY - rect.top - rect.height / 2;
        element.style.transform = `translate(${x * 0.08}px, ${y * 0.12}px)`;
      });
      element.addEventListener('pointerleave', () => {
        element.style.transform = '';
      });
    });
  }

  doc.querySelectorAll('[data-coming-soon]').forEach(link => {
    link.addEventListener('click', event => {
      event.preventDefault();
      const toast = doc.querySelector('.toast');
      if (!toast) return;
      toast.textContent = 'Unity Asset Store release is coming soon.';
      toast.classList.add('show');
      window.clearTimeout(toast._hideTimer);
      toast._hideTimer = window.setTimeout(() => toast.classList.remove('show'), 2600);
    });
  });
})();
