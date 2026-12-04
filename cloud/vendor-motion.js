// 逐项观察，让长列表在手机上也能随阅读进度呈现。
(() => {
  const page = document.querySelector('.vendor-page');
  if (!page || !('IntersectionObserver' in window)) return;

  const targets = page.querySelectorAll([
    '.intro > :is(.brand, h1, p, .actions)',
    '.overview > :is(h2, p)',
    '.catalog > h2', '.catalog li', '.catalog-source',
    '.process > h2', '.process li', '.process > a',
    '.questions > :is(h2, details)',
    '.contact > :is(h2, p)', '.contact dl > div'
  ].join(', '));

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08 });

  for (const target of targets) observer.observe(target);
})();
