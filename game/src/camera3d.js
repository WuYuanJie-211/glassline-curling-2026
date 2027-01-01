const radians = degrees => degrees * Math.PI / 180;

// x crosses the sheet, y runs from hack to house, and z is height in metres.
export function createBroadcastCamera(width, height, {
  yaw = 22, elevation = 38, distance = 41, pixelsPerMetre = 66,
  centerX = 0, centerY = -6.9, anchorX = .485, anchorY = .515,
} = {}) {
  const a = radians(yaw), e = radians(elevation);
  return { width, height, centerX, centerY, distance,
    u: width * anchorX, v: height * anchorY,
    focal: distance * pixelsPerMetre * Math.min(width / 1280, height / 800),
    sinA: Math.sin(a), cosA: Math.cos(a), sinE: Math.sin(e), cosE: Math.cos(e) };
}

export function projectWorldPoint(c, wx, wy, wz = 0) {
  const x = wx - c.centerX, y = wy - c.centerY;
  const right = x * c.sinA + y * c.cosA;
  const away = -x * c.cosA + y * c.sinA;
  const depth = c.distance + away * c.cosE - wz * c.sinE;
  const scale = c.focal / Math.max(.01, depth);
  return { sx: c.u + right * scale, sy: c.v - (away * c.sinE + wz * c.cosE) * scale,
    scale, depth, visible: depth > .01 };
}

export function projectWorldQuad(camera, corners) {
  return corners.map(corner => projectWorldPoint(camera, ...corner));
}

export function projectEllipseOnIce(camera, cx, cy, rx, ry, segments = 48) {
  return Array.from({ length: segments }, (_, i) => {
    const a = i * Math.PI * 2 / segments;
    return projectWorldPoint(camera, cx + rx * Math.cos(a), cy + ry * Math.sin(a));
  });
}

// Larger camera-space z is further away. Array.sort is stable for equal depths.
export const sortByDepth = items => [...items].sort((a, b) => b.depth - a.depth);

export function screenToIcePoint(c, sx, sy) {
  const up = (c.v - sy) / c.focal;
  const denominator = c.sinE - up * c.cosE;
  if (denominator <= 0) return null; // Ray is above the ice horizon.
  const away = up * c.distance / denominator;
  const right = (sx - c.u) * (c.distance + away * c.cosE) / c.focal;
  return { wx: c.centerX + right * c.sinA - away * c.cosA,
    wy: c.centerY + right * c.cosA + away * c.sinA };
}
