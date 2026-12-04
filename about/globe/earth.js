import { geoOrthographic, geoPath } from './projection.js';
import { drawNetwork, drawRearNodes, globeRadiusRatio } from './network.js';
import { connectLogos } from './paths.js';

const canvas = document.querySelector('#about-earth');
const section = canvas.closest('.about-earth-section');
const context = canvas.getContext('2d');

async function createEarth() {
  if (!context) return;

  const response = await fetch(new URL('./land.json', import.meta.url));
  if (!response.ok) return;

  const land = await response.json();
  const projection = geoOrthographic().precision(0.75);
  const path = geoPath(projection, context);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // 放慢地球自转，让跨区域线路有足够时间保持在画面中。
  const rotationSpeed = 3.8; // 度/秒
  const rotationDelay = 6000;
  let latitude = 18;
  let longitude = 84;
  let visible = false;
  let pointerId = null;
  let lastX = 0;
  let lastY = 0;
  let resumeAt = 0;
  let frame = 0;
  let lastFrame = 0;
  let size = 0;
  let time = 0;

  function draw() {
    const center = size / 2;
    const radius = size * globeRadiusRatio;
    context.clearRect(0, 0, size, size);
    context.beginPath();
    context.arc(center, center, radius, 0, 2 * Math.PI);
    context.fillStyle = '#ffffffae';
    context.fill();
    context.strokeStyle = '#b2bbc54d';
    context.lineWidth = 1;
    context.stroke();

    // 投影到相反的半球，再水平翻转，从正面透过海洋看向背面。
    context.save();
    context.translate(size, 0);
    context.scale(-1, 1);
    projection.rotate([180 - longitude, latitude]);
    context.beginPath();
    path(land);
    context.fillStyle = '#69727c56';
    context.fill();
    context.restore();
    drawRearNodes(context, size, longitude, latitude);

    projection.rotate([-longitude, -latitude]);
    context.beginPath();
    path(land);
    context.fillStyle = '#363b40';
    context.fill();

    drawNetwork(context, size, longitude, latitude, time);
  }

  function resize() {
    size = canvas.clientWidth;
    if (!size) return;
    const pixels = Math.round(size * Math.min(devicePixelRatio, 2));
    canvas.width = pixels;
    canvas.height = pixels;
    context.setTransform(pixels / size, 0, 0, pixels / size, 0, 0);
    const center = size / 2;
    const radius = size * globeRadiusRatio;
    projection.scale(radius).translate([center, center]);

    draw();
    section.classList.add('has-earth');
  }

  function animate(now) {
    if (lastFrame) {
      const elapsed = Math.min(now - lastFrame, 50) / 1000;
      if (pointerId === null && now >= resumeAt) {
        longitude = (longitude + elapsed * rotationSpeed) % 360;
      }
      time += elapsed;
      draw();
    }
    lastFrame = now;
    frame = requestAnimationFrame(animate);
  }

  function updateAnimation() {
    cancelAnimationFrame(frame);
    lastFrame = 0;
    if (visible && !document.hidden && !reducedMotion.matches) {
      frame = requestAnimationFrame(animate);
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (pointerId !== null || event.button !== 0) return;
    pointerId = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointerId) return;
    longitude = (longitude - (event.clientX - lastX) * 140 / size) % 360;
    latitude = Math.max(-85, Math.min(85, latitude + (event.clientY - lastY) * 140 / size));
    lastX = event.clientX;
    lastY = event.clientY;
    draw();
  });
  canvas.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
    resumeAt = performance.now() + rotationDelay;
  });

  reducedMotion.addEventListener('change', updateAnimation);
  document.addEventListener('visibilitychange', updateAnimation);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateAnimation();
  }).observe(canvas);
  updateAnimation();
}

connectLogos(section);
createEarth().catch((error) => console.warn('地球仪加载失败', error));
