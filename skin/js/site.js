'use strict';

const serviceDialog = document.querySelector('#local-service-dialog');
const dialogTitle = document.querySelector('#local-dialog-title');
const dialogMessage = document.querySelector('#local-dialog-message');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const localScroll = () => reducedMotion.matches ? 'instant' : 'smooth';
let modalMedia;

function openDialog(title, message, media) {
  modalMedia?.remove();
  modalMedia = media;
  dialogTitle.textContent = title;
  dialogMessage.textContent = message;
  if (media) dialogMessage.after(media);
  serviceDialog.classList.toggle('has-media', Boolean(media));
  serviceDialog.showModal();
}

serviceDialog?.addEventListener('close', () => {
  modalMedia?.remove();
  modalMedia = undefined;
});
serviceDialog?.addEventListener('click', event => {
  if (event.target === serviceDialog) serviceDialog.close();
});

function showDemo(type) {
  const messages = {
    '登录/注册': '这是本地静态演示。账号登录与注册服务未连接。',
    '在线客服': '这是本地静态演示。此入口不会发送消息或拨打电话。',
    '产品咨询': '这是本地静态演示。此入口不会提交咨询或个人信息。'
  };
  openDialog(type, messages[type] || messages['在线客服']);
}

const mobileButton = document.querySelector('.navbar-mobile-toggle');
const mobileMenu = document.querySelector('#mobile-menu');
function setNavigation(button, list, open) {
  if (!button || !list) return;
  list.hidden = !open;
  button.setAttribute('aria-expanded', String(open));
}
function toggleNavigation(button, list) {
  setNavigation(button, list, list.hidden);
}

function stateNode(key) {
  return document.querySelector('#section-state-' + key)?.content.firstElementChild?.cloneNode(true);
}
function swap(selector, key) {
  const element = document.querySelector(selector);
  const replacement = stateNode(key);
  if (!element || !replacement) return null;
  replacement.querySelectorAll('[class*="motion-item"], [class*="motion-trigger"]').forEach(x => x.classList.add('scroll-reveal--visible'));
  element.replaceWith(replacement);
  return replacement;
}
function indexIn(control, list) {
  return [...document.querySelectorAll(list)].indexOf(control);
}
function setSelected(nodes, active, activeClass, attr) {
  [...nodes].forEach((node, i) => {
    node.classList.toggle(activeClass, i === active);
    node.setAttribute(attr, String(i === active));
    if (attr === 'aria-selected') node.tabIndex = i === active ? 0 : -1;
  });
}

const scenes = [
  "阿里云国际版，国内领先的云服务平台，赋能互联网、电商与企业数字化转型。",
  "腾讯云国际版，领先的云服务提供商，依托强大的电竞与社交生态，提供高效云计算解决方案，帮助企业实现云服务器部署与数字化转型。",
  "华为云国际版，国内领先的云平台，专注政企合规，助力企业数字化转型和智能升级。",
  "亚马逊云（AWS），全球领先的云计算服务平台，适合跨境电商、国际企业与全球化业务部署。",
  "谷歌云（Google Cloud），全球领先的云计算平台，擅长数据分析、人工智能与跨境业务创新。"
];
let currentProvider = 0;
const providerNav = document.querySelector('.home-tabs .el-tabs__nav');
const providerTabs = providerNav ? [...providerNav.querySelectorAll('.el-tabs__item')] : [];
const providerIndicator = providerNav?.querySelector('.el-tabs__active-bar');
const providerScroller = providerNav?.parentElement;
const providerContent = document.querySelector('.home-tabs .provider-content');
let finishProviderTransition;

function updateProviderIndicator() {
  const tab = providerTabs[currentProvider];
  if (!tab || !providerIndicator) return;
  const label = document.createRange();
  label.selectNodeContents(tab);
  const bounds = label.getBoundingClientRect();
  providerIndicator.style.width = `${bounds.width}px`;
  providerIndicator.style.transform = `translateX(${bounds.left - providerNav.getBoundingClientRect().left}px)`;
}

function revealProviderTab(tab, behavior) {
  const bounds = tab.getBoundingClientRect();
  const viewport = providerScroller.getBoundingClientRect();
  const offset = bounds.left < viewport.left
    ? bounds.left - viewport.left
    : Math.max(0, bounds.right - viewport.right);
  providerScroller.scrollTo({
    left: providerScroller.scrollLeft + offset,
    behavior: offset ? behavior : 'instant'
  });
}

if (providerIndicator && providerTabs.length) {
  updateProviderIndicator();
  const providerResize = new ResizeObserver(entries => {
    updateProviderIndicator();
    if (entries.some(entry => entry.target === providerScroller)) {
      revealProviderTab(providerTabs[currentProvider], 'instant');
    }
  });
  providerTabs.forEach(tab => providerResize.observe(tab));
  providerResize.observe(providerScroller);
}

function switchProviderContent(i) {
  const current = providerContent?.querySelector('.provider-content-current');
  if (!current) return false;
  const animate = i !== currentProvider && !reducedMotion.matches;
  const outgoing = animate ? current.cloneNode(true) : null;
  const previousHeight = animate ? providerContent.offsetHeight : 0;
  const previousStyle = animate ? getComputedStyle(current) : null;
  const from = previousStyle ? {opacity: previousStyle.opacity, transform: previousStyle.transform} : null;
  finishProviderTransition?.();
  if (!swap('.home-apply', 'scene-' + i + '-0')) return false;
  current.querySelector('.home-title-text').textContent = scenes[i];
  if (!outgoing) return true;

  const nextHeight = providerContent.offsetHeight;
  outgoing.classList.add('provider-content-outgoing');
  outgoing.inert = true;
  outgoing.setAttribute('aria-hidden', 'true');
  outgoing.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
  providerContent.append(outgoing);
  providerContent.classList.add('is-switching');

  const timing = {duration: 280, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both'};
  const exit = outgoing.animate([from, {opacity: 0, transform: 'translateY(-8px)'}], timing);
  const enter = current.animate([{opacity: 0, transform: 'translateY(8px)'}, {opacity: 1, transform: 'none'}], timing);
  const resize = previousHeight === nextHeight ? null : providerContent.animate(
    [{height: `${previousHeight}px`}, {height: `${nextHeight}px`}], timing
  );
  finishProviderTransition = () => {
    enter.onfinish = null;
    outgoing.remove();
    exit.cancel();
    enter.cancel();
    resize?.cancel();
    providerContent.classList.remove('is-switching');
    finishProviderTransition = undefined;
  };
  enter.onfinish = finishProviderTransition;
  return true;
}

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) finishProviderTransition?.();
});

function selectProvider(i) {
  if (!switchProviderContent(i)) return;
  currentProvider = i;
  setSelected(providerTabs, i, 'is-active', 'aria-selected');
  providerIndicator?.classList.add('is-animated');
  updateProviderIndicator();
  revealProviderTab(providerTabs[i], localScroll());
  document.querySelectorAll('.el-tab-pane').forEach((pane, ix) => {
    pane.setAttribute('aria-hidden', String(ix !== i));
    pane.style.display = ix === i ? '' : 'none';
  });
}

const faq = document.querySelector('.question-faq-list');
const faqItems = faq ? [...faq.querySelectorAll('.question-faq-item')] : [];
const originalFirstAnswer = faqItems[0]?.querySelector('.question-faq-answer')?.cloneNode(true);
function toggleAnswer(control) {
  const current = faqItems.indexOf(control.closest('.question-faq-item'));
  const show = control.getAttribute('aria-expanded') !== 'true';
  faqItems.forEach((item, i) => {
    const button = item.querySelector('button');
    button.setAttribute('aria-expanded', String(i === current && show));
    item.classList.toggle('question-faq-item--active', i === current && show);
    item.querySelector('.question-faq-answer')?.remove();
    if (show && i === current) {
      const answer = i === 0 ? originalFirstAnswer?.cloneNode(true) : stateNode('faq-' + i)?.querySelector('.question-faq-answer');
      if (answer) item.append(answer);
    }
  });
}

function setupCaseCarousel(carousel) {
  const track = carousel.querySelector('.home-company-content');
  const cards = [...track.querySelectorAll(':scope > .home-company-box')];
  if (cards.length < 2) return;

  function copyCards() {
    return cards.map(card => {
      const copy = card.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
      copy.querySelectorAll('button, a[href], [tabindex]').forEach(element => {
        element.tabIndex = -1;
      });
      return copy;
    });
  }

  const canHover = matchMedia('(hover: hover)');
  const leading = copyCards();
  const trailing = copyCards();
  track.prepend(...leading);
  track.append(...trailing);

  let cycleWidth = 0;
  let timer;

  function measure() {
    const width = trailing[0].offsetLeft - cards[0].offsetLeft;
    if (!width || width === cycleWidth) return;
    const progress = cycleWidth ? track.scrollLeft / cycleWidth : 1;
    cycleWidth = width;
    track.scrollTo({left: progress * cycleWidth, behavior: 'instant'});
  }

  function centerTrack() {
    const left = track.scrollLeft;
    if (!cycleWidth || (left >= cycleWidth && left < 2 * cycleWidth)) return left;
    const centered = cycleWidth + (left % cycleWidth);
    track.scrollTo({left: centered, behavior: 'instant'});
    return centered;
  }

  function advance(direction) {
    measure();
    if (!cycleWidth) return;
    const start = centerTrack();
    const spacing = cards[1].offsetLeft - cards[0].offsetLeft;
    const index = Math.round((start - cycleWidth) / spacing);
    track.scrollTo({left: cycleWidth + (index + direction) * spacing, behavior: localScroll()});
  }

  carousel.querySelector('.scroll-nav-btn--left').addEventListener('click', () => advance(-1));
  carousel.querySelector('.scroll-nav-btn--right').addEventListener('click', () => advance(1));
  track.addEventListener('scrollend', () => {
    if (!track.contains(document.activeElement)) centerTrack();
  });
  new ResizeObserver(measure).observe(track);

  new IntersectionObserver(([entry]) => {
    clearInterval(timer);
    if (!entry.isIntersecting) return;
    timer = setInterval(() => {
      if (document.hidden || reducedMotion.matches || serviceDialog?.open) return;
      const interacting = carousel.matches(':focus-within') || (canHover.matches && carousel.matches(':hover'));
      if (!interacting) advance(1);
    }, 3200);
  }).observe(track);

  measure();
}

document.querySelectorAll('.home-company').forEach(setupCaseCarousel);

const newsForm = document.querySelector('.news-search');
function searchArticles() {
  const term = newsForm.elements.keywords.value.trim().toLocaleLowerCase();
  const grid = document.querySelector('.news-grid');
  const pagination = document.querySelector('.news-pagination');
  let results = document.querySelector('.local-search-results');
  if (!results) {
    results = document.createElement('section');
    results.className = 'local-search-results';
    results.setAttribute('aria-live','polite');
    grid.before(results);
  }
  grid.hidden = Boolean(term);
  if (pagination) pagination.hidden = Boolean(term);
  results.hidden = !term;
  if (!term) return;
  results.replaceChildren();
  const matches = (window.arcskyCloudArticles || []).filter(article => {
    const title = article.title.toLocaleLowerCase();
    return title.includes(term) || title.replace(/(阿里云|腾讯云|华为云|火山云)国际版/g, '$1').includes(term);
  });
  const count = document.createElement('p');
  count.textContent = matches.length ? `找到 ${matches.length} 篇文章` : '没有找到匹配的文章';
  results.append(count);
  const list = document.createElement('ul');
  for (const match of matches) {
    const entry = document.createElement('li');
    const a = document.createElement('a');
    a.href = match.url;
    a.textContent = match.title;
    entry.append(a);
    list.append(entry);
  }
  results.append(list);
}

const backToTop = document.querySelector('.side-menu__back-top');
if (backToTop) {
  const update = () => { backToTop.style.display = scrollY >= 450 ? '' : 'none'; };
  window.addEventListener('scroll', update, {passive:true});
  update();
}
const mobileLayout = matchMedia('(max-width: 768px)');
function updateMobileLayout() {
  document.querySelector('.side-menu')?.classList.toggle('side-menu--mobile',mobileLayout.matches);
  if (!mobileLayout.matches) setNavigation(mobileButton,mobileMenu,false);
}
mobileLayout.addEventListener('change',updateMobileLayout);
updateMobileLayout();

const dealsGrid = document.querySelector('.home > .aliyun-deals .deals-grid');
const stackedDeals = matchMedia('(width < 1024px)');
dealsGrid?.addEventListener('click', event => {
  if (event.defaultPrevented || !stackedDeals.matches || !(event.target instanceof Element)) return;
  const heading = event.target.closest('.deal-card-heading');
  const card = heading?.parentElement;
  // Keep the clicked heading in place when an open card above it collapses.
  if (!card?.matches('.deal-card[open] ~ .deal-card:not([open])')) return;

  event.preventDefault();
  const before = heading.getBoundingClientRect().top;
  card.open = true;
  const shift = heading.getBoundingClientRect().top - before;
  if (shift) window.scrollBy({top: shift, behavior: 'instant'});
});

function setupAdvantageSteps(section) {
  const panel = section.querySelector('.advantage-sticky');
  const content = panel.querySelector('.main-content');
  const viewport = panel.querySelector('.steps-viewport');
  const track = viewport.querySelector('.steps-track');
  const steps = [...track.querySelectorAll('.step-item')];
  const dots = steps.map(step => step.querySelector('.step-dot'));
  const images = [...panel.querySelectorAll('.image-section .step-image')];
  const desktop = matchMedia('(min-width: 769px) and (min-height: 560px)');
  let previous = 0;
  let frame;
  let finishImageTransition;

  section.classList.add('has-scroll-steps');

  function switchImage(active, animate) {
    const outgoing = images[previous];
    const incoming = images[active];
    if (!animate) {
      outgoing.hidden = true;
      incoming.hidden = false;
      incoming.removeAttribute('aria-hidden');
      return;
    }

    const offset = active > previous ? 44 : -44;

    // Continue from the current position when scrolling interrupts a transition.
    const outgoingStyle = getComputedStyle(outgoing);
    const fromOutgoing = {opacity: outgoingStyle.opacity, transform: outgoingStyle.transform};
    const incomingStyle = getComputedStyle(incoming);
    const fromIncoming = incoming.hidden
      ? {opacity: 0, transform: `translateX(${offset}px)`}
      : {opacity: incomingStyle.opacity, transform: incomingStyle.transform};
    finishImageTransition?.();

    incoming.hidden = false;
    incoming.removeAttribute('aria-hidden');
    outgoing.setAttribute('aria-hidden', 'true');
    const options = {duration: 360, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both'};
    const exit = outgoing.animate([fromOutgoing, {opacity: 0, transform: `translateX(${-offset}px)`}], options);
    const enter = incoming.animate([fromIncoming, {opacity: 1, transform: 'translateX(0)'}], options);
    finishImageTransition = () => {
      outgoing.hidden = true;
      exit.onfinish = null;
      exit.cancel();
      enter.cancel();
      finishImageTransition = undefined;
    };
    exit.onfinish = finishImageTransition;
  }

  function update() {
    frame = undefined;
    let active;
    if (desktop.matches) {
      const stickyTop = Number.parseFloat(getComputedStyle(panel).top);
      const scrollDistance = section.offsetHeight - panel.offsetHeight;
      const progress = Math.min(1, Math.max(0,
        (stickyTop - section.getBoundingClientRect().top) / scrollDistance
      ));
      const visibleHeight = Math.min(viewport.clientHeight,
        content.getBoundingClientRect().bottom - viewport.getBoundingClientRect().top
      );
      const trackDistance = Math.max(0, track.scrollHeight - visibleHeight);
      track.style.transform = `translateY(${-progress * trackDistance}px)`;
      active = Math.round(progress * (steps.length - 1));
    } else {
      track.style.removeProperty('transform');
      const focusLine = window.innerHeight * .45;
      active = Math.max(0, steps.findLastIndex(step => step.getBoundingClientRect().top <= focusLine));
    }

    const animateImage = !mobileLayout.matches && !reducedMotion.matches;
    if (!animateImage) finishImageTransition?.();
    if (active === previous) return;
    steps[previous].classList.remove('active');
    steps[previous].removeAttribute('aria-current');
    dots[previous].classList.remove('active');
    steps[active].classList.add('active');
    steps[active].setAttribute('aria-current', 'step');
    dots[active].classList.add('active');
    switchImage(active, animateImage);
    previous = active;
  }

  function scheduleUpdate() {
    if (frame === undefined) frame = requestAnimationFrame(update);
  }

  window.addEventListener('scroll', scheduleUpdate, {passive: true});
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('pageshow', scheduleUpdate);
  reducedMotion.addEventListener('change', scheduleUpdate);
  update();
}

const advantages = document.querySelector('.advantage-wrapper');
if (advantages) setupAdvantageSteps(advantages);

const serviceFlow = document.querySelector('.service-flow-grid');
serviceFlow?.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
  const bounds = serviceFlow.getBoundingClientRect();
  serviceFlow.style.setProperty('--spotlight-x', `${event.clientX - bounds.left}px`);
  serviceFlow.style.setProperty('--spotlight-y', `${event.clientY - bounds.top}px`);
  serviceFlow.classList.add('has-spotlight');
});
serviceFlow?.addEventListener('pointerleave', () => serviceFlow.classList.remove('has-spotlight'));

document.addEventListener('click', event => {
  const element = event.target;
  if (!(element instanceof Element)) return;
  const control = element.closest('button, [role=tab], [role=button], a, [data-demo]');
  if (!element.closest('.navbar, #mobile-menu')) setNavigation(mobileButton,mobileMenu,false);
  if (!control) return;
  if (control === mobileButton) return toggleNavigation(mobileButton,mobileMenu);
  if (control === backToTop) return window.scrollTo({top:0, behavior:localScroll()});
  if (control.dataset.video) {
    const video = document.createElement('video');
    video.src = control.dataset.video;
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    return openDialog('Arcsky cloud 宣传视频','',video);
  }
  if (control.matches('.matrix-category')) {
    const i = indexIn(control,'.matrix-category');
    swap('.matrix-content','matrix-'+i)?.querySelectorAll('.matrix-category')[i]?.focus({preventScroll:true});
    return;
  }
  if (control.matches('.cost-categories button')) {
    const i = indexIn(control,'.cost-categories button');
    swap('.cost-panel table','cost-'+i);
    setSelected(document.querySelectorAll('.cost-categories button'),i,'cost-category--active','aria-pressed');
    return;
  }
  if (control.matches('.compare-link')) return document.querySelector('.cost-calculator')?.scrollIntoView({behavior:localScroll()});
  if (providerTabs.includes(control)) return selectProvider(providerTabs.indexOf(control));
  if (control.matches('.home-apply-menu-item')) {
    const i = indexIn(control,'.home-apply-menu-item');
    swap('.home-apply','scene-'+currentProvider+'-'+i)?.querySelectorAll('.home-apply-menu-item')[i]?.focus({preventScroll:true});
    return;
  }
  if (control.matches('.question-faq-item button')) return toggleAnswer(control);
  if (control.matches('.news-filter-row button')) {
    const label=control.textContent;
    const paths=[['aws','aws'],['阿里','aliyun'],['腾讯','tengxunyun'],['华为','huaweiyun'],['谷歌','gugeyun']];
    const category=paths.find(([part])=>label.toLowerCase().includes(part))?.[1];
    location.href=category?'/Arcsky/news/'+category+'/':'/Arcsky/news/';
    return;
  }
  if (control.dataset.demo) {
    event.preventDefault();
    showDemo(control.dataset.demo);
  }
});
document.addEventListener('submit', event => {
  if (event.target === newsForm) {
    event.preventDefault();
    searchArticles();
  }
});
document.addEventListener('keydown', event => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (event.key==='Escape' && !serviceDialog?.open) {
    if (mobileMenu && !mobileMenu.hidden) {setNavigation(mobileButton,mobileMenu,false);mobileButton.focus();}
  }
  if ((event.key==='Enter'||event.key===' ') && target.matches('[role=button]:not(button):not(a), .el-tabs__item')) {
    event.preventDefault();
    target.click();
  }
  if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
  const selector = ['.el-tabs__item','.home-apply-menu-item'].find(s=>target.matches(s));
  if (!selector) return;
  const items=[...document.querySelectorAll(selector)];
  const current=items.indexOf(target);
  const delta=event.key==='ArrowLeft'||event.key==='ArrowUp' ? -1 : 1;
  const next=event.key==='Home'?0:event.key==='End'?items.length-1:(current+delta+items.length)%items.length;
  event.preventDefault();
  items[next].click();
  document.querySelectorAll(selector)[next]?.focus({preventScroll: providerTabs.includes(target)});
});
