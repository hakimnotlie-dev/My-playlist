function sampleSmoothButterflyPath(controlPoints, samplesPerSegment=12) {
  const points = [];
  for (let segment = 0; segment < controlPoints.length - 1; segment++) {
    const p0 = controlPoints[Math.max(0, segment - 1)];
    const p1 = controlPoints[segment];
    const p2 = controlPoints[segment + 1];
    const p3 = controlPoints[Math.min(controlPoints.length - 1, segment + 2)];
    for (let sample = 0; sample < samplesPerSegment; sample++) {
      const t = sample / samplesPerSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      points.push({
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t
          + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2
          + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t
          + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2
          + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
      });
    }
  }
  points.push(controlPoints[controlPoints.length - 1]);
  return points;
}

function createNaturalButterflyPath(start, target) {
  const dx = target.x - start.x;
  const dy = target.y - start.y;
  const distance = Math.max(1, Math.hypot(dx, dy));
  const directionX = dx / distance;
  const directionY = dy / distance;
  const perpendicularX = -directionY;
  const perpendicularY = directionX;
  const segmentCount = clamp(Math.ceil(distance / 190) + 1, 3, 7);
  const maxBend = Math.min(170, Math.max(32, distance * 0.3));
  const phase = Math.random() * Math.PI * 2;
  const waveCount = 2 + Math.floor(Math.random() * 3);
  const controlPoints = [start];

  for (let index = 1; index < segmentCount; index++) {
    const progress = index / segmentCount;
    const envelope = Math.sin(progress * Math.PI);
    const wave = Math.sin(progress * Math.PI * waveCount + phase);
    const lateral = ((Math.random() - 0.5) * 1.4 + wave * 0.35) * maxBend * envelope;
    const forward = Math.cos(progress * Math.PI * 2 + phase) * Math.min(52, distance * 0.1) * envelope;
    controlPoints.push({
      x: start.x + dx * progress + perpendicularX * lateral + directionX * forward,
      y: start.y + dy * progress + perpendicularY * lateral + directionY * forward
    });
  }
  controlPoints.push(target);
  return sampleSmoothButterflyPath(controlPoints);
}