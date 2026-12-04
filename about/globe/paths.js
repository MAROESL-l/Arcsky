const svgNamespace = 'http://www.w3.org/2000/svg';

function svgElement(tag, className) {
  const element = document.createElementNS(svgNamespace, tag);
  element.setAttribute('class', className);
  return element;
}

export function connectLogos(section) {
  const overlay = section.querySelector('.about-earth-paths');
  const brand = section.querySelector('.about-earth-brand');
  const mobile = matchMedia('(max-width: 767px)');
  const routes = Array.from(section.querySelectorAll('.about-earth-logos li'), (logo, index) => {
    const group = svgElement('g', 'about-earth-route');
    group.style.color = logo.style.getPropertyValue('--path-color');
    group.style.setProperty('--flow-delay', `${-index * 0.46}s`);

    const base = svgElement('path', 'about-earth-path-base');
    const light = svgElement('path', 'about-earth-path-light');
    light.setAttribute('pathLength', '100');
    const endpoint = svgElement('circle', 'about-earth-path-end');
    endpoint.setAttribute('r', '2.4');
    group.append(base, light, endpoint);
    overlay.append(group);
    return { logo, base, light, endpoint };
  });

  function positionRoutes() {
    const box = section.getBoundingClientRect();
    const target = brand.getBoundingClientRect();
    const centerX = target.left - box.left + target.width / 2;
    const centerY = target.top - box.top + target.height / 2;
    overlay.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);

    routes.forEach(({ logo, base, light, endpoint }, index) => {
      const tile = logo.getBoundingClientRect();
      const offset = index - (routes.length - 1) / 2;
      let x, y, endX, endY, controls;
      if (mobile.matches) {
        x = tile.left - box.left + tile.width / 2;
        y = tile.bottom - box.top;
        endX = centerX + offset * 9;
        endY = target.top - box.top;
        const bend = (endY - y) * 0.6;
        controls = `${x} ${y + bend}, ${endX} ${endY - bend}`;
      } else {
        x = tile.right - box.left;
        y = tile.top - box.top + tile.height / 2;
        endX = target.left - box.left;
        endY = centerY + offset * 7;
        const bend = (endX - x) * 0.46;
        controls = `${x + bend} ${y}, ${endX - bend} ${endY}`;
      }

      const path = `M ${x} ${y} C ${controls}, ${endX} ${endY}`;
      base.setAttribute('d', path);
      light.setAttribute('d', path);
      endpoint.setAttribute('cx', endX);
      endpoint.setAttribute('cy', endY);
    });
  }

  if ('ResizeObserver' in window) {
    const layoutObserver = new ResizeObserver(positionRoutes);
    layoutObserver.observe(section);
    layoutObserver.observe(brand);
  } else {
    window.addEventListener('resize', positionRoutes);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      overlay.classList.toggle('is-visible', entry.isIntersecting);
    }).observe(section);
  } else {
    overlay.classList.add('is-visible');
  }

  positionRoutes();
}
