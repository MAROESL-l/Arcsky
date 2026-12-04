const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const targets = '.about-main .about-motion-item--observe, .about-main .future-heading, .about-footer-reveal';

function countUp(element) {
  const text = element.textContent.trim();
  const value = Number(text.replaceAll(',', ''));
  const decimals = text.includes('.') ? text.split('.')[1].length : 0;
  const format = new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
  const finalValue = document.createElement('span');
  finalValue.textContent = text;
  const animatedValue = document.createElement('span');
  animatedValue.className = 'about-count-animation';
  animatedValue.setAttribute('aria-hidden', 'true');
  // 保留最终数字供辅助技术读取，同时固定数字区域的宽度。
  element.replaceChildren(finalValue, animatedValue);
  element.classList.add('about-count-running');

  const start = performance.now();
  function tick(now) {
    const progress = Math.min(1, (now - start) / 850);
    if (progress === 1 || motionPreference.matches) {
      element.textContent = text;
      element.classList.remove('about-count-running');
      return;
    }
    animatedValue.textContent = format.format(value * (1 - (1 - progress) ** 3));
    requestAnimationFrame(tick);
  }
  tick(start);
}

if (!motionPreference.matches && 'IntersectionObserver' in window) {
  const pending = new Set(document.querySelectorAll(targets));

  function reveal(target, animate) {
    if (!pending.delete(target)) return;
    observer.unobserve(target);
    target.classList.add('scroll-reveal--visible');
    if (animate) {
      target.classList.remove('about-motion-no-transition');
      target.classList.add('about-motion-played');
      target.querySelectorAll('[data-about-count]').forEach(countUp);
    }
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) reveal(entry.target, !motionPreference.matches);
    }
  }, { rootMargin: '0px 0px -16px' });

  for (const target of pending) {
    const bounds = target.getBoundingClientRect();
    // 已经读到的内容保持可见，避免刷新或恢复滚动位置时闪动。
    if (bounds.top < innerHeight - 24) {
      pending.delete(target);
      continue;
    }
    target.classList.add('about-motion-no-transition');
    target.classList.remove('scroll-reveal--visible');
    observer.observe(target);
  }

  // 键盘跳到页脚链接时立即显示对应板块。
  document.addEventListener('focusin', (event) => {
    for (const target of pending) {
      if (target.contains(event.target)) reveal(target, false);
    }
  });
  motionPreference.addEventListener('change', (event) => {
    if (event.matches) pending.forEach((target) => reveal(target, false));
  });
}

const futureGrid = document.querySelector('.future-grid');
const cardPointer = matchMedia('(hover: hover) and (pointer: fine)');

function positionCardLight(card, event) {
  const bounds = card.getBoundingClientRect();
  card.style.setProperty('--card-pointer-x', `${event.clientX - bounds.left}px`);
  card.style.setProperty('--card-pointer-y', `${event.clientY - bounds.top}px`);
}

futureGrid.addEventListener('pointermove', (event) => {
  if (!cardPointer.matches || motionPreference.matches || event.pointerType === 'touch') return;
  const card = event.target.closest('.future-card');
  if (card) positionCardLight(card, event);
});

futureGrid.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'touch') return;
  const card = event.target.closest('.future-card');
  if (!card) return;
  positionCardLight(card, event);
  card.classList.add('is-pressed');
});

for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  futureGrid.addEventListener(type, (event) => {
    event.target.closest('.future-card')?.classList.remove('is-pressed');
  });
}
