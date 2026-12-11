function measureButterflyPath(points) {
  const cumulativeLengths = [0];
  for (let index = 1; index < points.length; index++) {
    const previous = points[index - 1];
    const currentPoint = points[index];
    cumulativeLengths.push(cumulativeLengths[index - 1]
      + Math.hypot(currentPoint.x - previous.x, currentPoint.y - previous.y));
  }
  return { cumulativeLengths, totalLength: cumulativeLengths[cumulativeLengths.length - 1] || 0 };
}

function pointOnButterflyPath(points, cumulativeLengths, distance) {
  let segment = 1;
  while (segment < cumulativeLengths.length - 1 && cumulativeLengths[segment] < distance) segment++;
  const segmentLength = cumulativeLengths[segment] - cumulativeLengths[segment - 1];
  const progress = segmentLength
    ? clamp((distance - cumulativeLengths[segment - 1]) / segmentLength, 0, 1)
    : 1;
  const from = points[segment - 1];
  const to = points[segment];
  return {
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
    heading: Math.atan2(to.y - from.y, to.x - from.x)
  };
}