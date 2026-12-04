// 节点与线路用于展示跨区域传输动效。
const locations = {
  '北京': [116.38, 39.91],
  '香港': [114.17, 22.3],
  '新加坡': [103.81, 1.35],
  '东京': [139.65, 35.67],
  '孟买': [72.87, 19.07],
  '悉尼': [151.2, -33.86],
  '法兰克福': [8.68, 50.11],
  '硅谷': [-122.04, 37.37],
  '弗吉尼亚': [-78.65, 37.92]
};

export const globeRadiusRatio = 0.385;
const radians = Math.PI / 180;

function globeVector(longitude, latitude) {
  const lng = longitude * radians;
  const lat = latitude * radians;
  return [Math.cos(lat) * Math.cos(lng), Math.cos(lat) * Math.sin(lng), Math.sin(lat)];
}

const nodes = Object.fromEntries(
  Object.entries(locations).map(([name, coordinates]) => [name, globeVector(...coordinates)])
);

function createRoute(from, to, color, index) {
  const start = nodes[from];
  const end = nodes[to];
  const angle = Math.acos(start.reduce((dot, value, axis) => dot + value * end[axis], 0));
  const lift = 0.1 + angle * 0.085;

  const points = Array.from({ length: 65 }, (_, step) => {
    const progress = step / 64;
    const altitude = 1 + lift * Math.sin(progress * Math.PI);
    // 球面插值让较远的节点也沿正确方向连接。
    const a = altitude * Math.sin((1 - progress) * angle) / Math.sin(angle);
    const b = altitude * Math.sin(progress * angle) / Math.sin(angle);
    return start.map((value, axis) => value * a + end[axis] * b);
  });

  return { color, points, phase: index * 0.173, duration: 2.9 + angle * 1.4 };
}

const routes = [
  ['法兰克福', '北京', '#ef791c'],
  ['法兰克福', '新加坡', '#d99232'],
  ['北京', '东京', '#ed723e'],
  ['香港', '东京', '#d99232'],
  ['孟买', '香港', '#ef791c'],
  ['新加坡', '悉尼', '#ed723e'],
  ['东京', '硅谷', '#ef791c'],
  ['硅谷', '弗吉尼亚', '#d99232'],
  ['弗吉尼亚', '法兰克福', '#ed723e']
].map(([from, to, color], index) => createRoute(from, to, color, index));

function projector(size, longitude, latitude) {
  const center = size / 2;
  const radius = size * globeRadiusRatio;
  const [forwardX, forwardY, forwardZ] = globeVector(longitude, latitude);
  const eastX = -Math.sin(longitude * radians);
  const eastY = Math.cos(longitude * radians);
  const northX = -Math.sin(latitude * radians) * eastY;
  const northY = Math.sin(latitude * radians) * eastX;
  const northZ = Math.cos(latitude * radians);

  return ([x, y, z]) => {
    const horizontal = x * eastX + y * eastY;
    const vertical = x * northX + y * northY + z * northZ;
    const depth = x * forwardX + y * forwardY + z * forwardZ;
    return {
      x: center + horizontal * radius,
      y: center - vertical * radius,
      depth,
      visible: depth >= 0 || horizontal ** 2 + vertical ** 2 > 1
    };
  };
}

function circle(context, x, y, radius) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
}

function drawSignal(context, points, progress, color, scale) {
  const index = progress * (points.length - 1);
  const start = points[Math.floor(index)];
  const end = points[Math.min(Math.ceil(index), points.length - 1)];
  if (!start.visible || !end.visible) return;

  const fraction = index % 1;
  const x = start.x + (end.x - start.x) * fraction;
  const y = start.y + (end.y - start.y) * fraction;
  circle(context, x, y, 7 * scale);
  context.fillStyle = color + '35';
  context.fill();
  circle(context, x, y, 3.15 * scale);
  context.fillStyle = color;
  context.fill();
  circle(context, x, y, 1.3 * scale);
  context.fillStyle = '#fff';
  context.fill();
}

export function drawRearNodes(context, size, longitude, latitude) {
  const project = projector(size, longitude, latitude);
  const radius = Math.max(2.5, size * 0.006);
  context.fillStyle = '#f4792e65';
  for (const vector of Object.values(nodes)) {
    const { x, y, depth } = project(vector);
    if (depth >= 0) continue;
    circle(context, x, y, radius);
    context.fill();
  }
}

export function drawNetwork(context, size, longitude, latitude, time) {
  const project = projector(size, longitude, latitude);
  const scale = Math.max(0.76, Math.min(size / 500, 1.2));

  for (const { color, points, phase, duration } of routes) {
    const projected = points.map(project);
    context.beginPath();
    let penDown = false;
    for (const point of projected) {
      if (point.visible) {
        if (penDown) context.lineTo(point.x, point.y);
        else context.moveTo(point.x, point.y);
      }
      penDown = point.visible;
    }
    context.strokeStyle = color + '8c';
    context.lineWidth = scale * 1.2;
    context.stroke();

    const progress = (time / duration + phase) % 1;
    drawSignal(context, projected, progress, color, scale);
    drawSignal(context, projected, 1 - ((progress + 0.28) % 1), color, scale);
  }

  const labels = [];
  context.font = `600 ${Math.round(12 * scale)}px sans-serif`;
  context.textBaseline = 'middle';
  context.lineJoin = 'round';

  for (const [name, vector] of Object.entries(nodes)) {
    const { x, y, depth } = project(vector);
    if (depth <= 0.025) continue;
    circle(context, x, y, 7 * scale);
    context.fillStyle = '#ff690036';
    context.fill();
    circle(context, x, y, 3.65 * scale);
    context.fillStyle = '#ff6900';
    context.fill();

    if (depth < 0.22) continue;
    const width = context.measureText(name).width;
    const left = x < size / 2 ? x - 10 * scale - width : x + 10 * scale;
    const overlaps = labels.some((label) =>
      Math.abs(label.y - y) < 14 * scale && left < label.right + 4 && left + width + 4 > label.left
    );
    if (overlaps || left < 6 || left + width > size - 6) continue;

    labels.push({ left, right: left + width, y });
    context.lineWidth = 3;
    context.strokeStyle = '#fffffff0';
    context.strokeText(name, left, y);
    context.fillStyle = '#2d343d';
    context.fillText(name, left, y);
  }
}
