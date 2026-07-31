(() => {
  'use strict';

  const doc = document;
  const body = doc.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  const progress = doc.querySelector('.page-progress span');
  const updateProgress = () => {
    if (!progress) return;
    const max = Math.max(1, doc.documentElement.scrollHeight - window.innerHeight);
    progress.style.transform = `scaleX(${Math.min(1, Math.max(0, window.scrollY / max))})`;
  };
  updateProgress();
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });

  const sections = [...doc.querySelectorAll('main > section:not(.page-hero)')];
  sections.forEach((section, index) => {
    section.dataset.sectionIndex = String(index + 1).padStart(2, '0');
  });

  const revealTargets = new Set();
  doc.querySelectorAll(
    '.page-hero-grid > *, .section-head, .card, .stack-item, .product-banner, .community-panel, .cta-band, .form-card, .docs-card, .doc-group, .article, .flow > li, .table-wrap, .slot, .notfound > *'
  ).forEach(element => {
    if (element.closest('footer, header, .utility')) return;
    element.classList.add('reveal');
    revealTargets.add(element);
  });

  const revealPassed = () => {
    revealTargets.forEach(item => {
      if (item.classList.contains('is-visible')) return;
      if (item.getBoundingClientRect().top < window.innerHeight * .94) item.classList.add('is-visible');
    });
  };

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealTargets.forEach(item => item.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: .06 });
    revealTargets.forEach(item => observer.observe(item));
    revealPassed();
    window.addEventListener('scroll', revealPassed, { passive: true });
  }

  doc.querySelectorAll('.button, .nav-cta').forEach(element => element.classList.add('magnetic'));
  if (!reduceMotion && finePointer) {
    doc.querySelectorAll('.magnetic').forEach(element => {
      element.addEventListener('pointermove', event => {
        const rect = element.getBoundingClientRect();
        const x = event.clientX - rect.left - rect.width / 2;
        const y = event.clientY - rect.top - rect.height / 2;
        element.style.transform = `translate(${x * .065}px, ${y * .09}px)`;
      });
      element.addEventListener('pointerleave', () => { element.style.transform = ''; });
    });

    doc.querySelectorAll('.card').forEach(card => {
      card.dataset.tilt = '';
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.transform = `perspective(1000px) translateY(-6px) rotateX(${-y * 1.2}deg) rotateY(${x * 1.5}deg)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }

  const articleHeadings = [...doc.querySelectorAll('.prose h2[id], .article h2[id], .docs-main h2[id]')];
  const tocLinks = [...doc.querySelectorAll('.toc a[href^="#"]')];
  if (articleHeadings.length && tocLinks.length && 'IntersectionObserver' in window) {
    const headingObserver = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (!visible) return;
      tocLinks.forEach(link => link.classList.toggle('is-current', link.getAttribute('href') === `#${visible.target.id}`));
    }, { rootMargin: '-18% 0px -72% 0px', threshold: 0 });
    articleHeadings.forEach(heading => headingObserver.observe(heading));
  }

  requestAnimationFrame(() => body.classList.add('is-ready'));
})();
