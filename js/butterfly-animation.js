let pointerPosition = null;
let lastPointerUpdate = 0;
const pointerHistory = [];

function updatePointerPosition(event) {
  const now = Date.now();
  if (now - lastPointerUpdate > 100) {
    pointerHistory.length = 0;
  }
  lastPointerUpdate = now;
  pointerPosition = {
    x: event.clientX,
    y: event.clientY,
  };
  pointerHistory.push({ t: now, x: event.clientX, y: event.clientY });
  if (pointerHistory.length > 5) pointerHistory.shift();
}

document.addEventListener('mousemove', updatePointerPosition);
document.addEventListener('touchmove', (e) => {
  if (e.touches.length > 0) {
    updatePointerPosition(e.touches[0]);
  }
}, { passive: true });

document.addEventListener('mouseleave', () => { pointerPosition = null; });
document.addEventListener('touchend', () => { pointerPosition = null; });

function getPointerVelocity() {
  if (pointerHistory.length < 2) return 0;
  const last = pointerHistory[pointerHistory.length - 1];
  const first = pointerHistory[0];
  const deltaTime = (last.t - first.t) / 1000;
  if (deltaTime === 0) return 0;
  const deltaX = last.x - first.x;
  const deltaY = last.y - first.y;
  return Math.hypot(deltaX, deltaY) / deltaTime;
}

document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('butterflyRouteOverlay');
  const containerRect = container.getBoundingClientRect();
  const centerX = containerRect.left + containerRect.width / 2;
  const centerY = containerRect.top + containerRect.height / 2;

  const routePath = [
    { x: centerX - 50, y: centerY },
    { x: centerX + 50, y: centerY - 30 },
    { x: centerX + 100, y: centerY }
  ];
  const startPoint = { x: centerX - 50, y: centerY };
  const endPoint = { x: centerX + 100, y: centerY };
  initializeButterflyAnimation(routePath, startPoint, endPoint);
});

function initializeButterflyAnimation(routePath, startPoint, endPoint) {
  const butterfly = document.createElement('div');
  butterfly.className = 'butterfly';
  butterfly.style.left = `${startPoint.x}px`;
  butterfly.style.top = `${startPoint.y}px`;
  document.getElementById('butterflyRouteOverlay').appendChild(butterfly);

  const routePoints = sampleSmoothButterflyPath(routePath);
  let currentSegment = 0;
  let currentPosition = 0;
  const totalDistance = measureButterflyPath(routePoints).totalLength;

  function updatePosition(timestamp) {
    if (!butterfly.parentElement) return;
    const segmentData = measureButterflyPath(routePoints.slice(currentSegment));
    const segmentDistance = segmentData.totalLength;
    if (segmentDistance === 0) return;

    const speed = 0.002; // Pixels per millisecond
    const distanceToMove = speed * (timestamp - lastTimestamp);
    currentPosition += distanceToMove;

    if (currentPosition >= segmentDistance) {
      currentSegment++;
      currentPosition = 0;
      if (currentSegment >= routePoints.length - 1) {
        butterfly.remove();
        return;
      }
      const newSegmentData = measureButterflyPath(routePoints.slice(currentSegment));
      segmentDistance = newSegmentData.totalLength;
    }

    const point = pointOnButterflyPath(routePoints, segmentData.cumulativeLengths, currentPosition);
    butterfly.style.left = `${point.x}px`;
    butterfly.style.top = `${point.y}px`;
    butterfly.style.transform = `rotate(${point.heading}rad)`;

    lastTimestamp = timestamp;
    requestAnimationFrame(updatePosition);
  }

  const animationState = {
    butterfly,
    routePoints,
    currentSegment: 0,
    currentPosition: 0,
    lastTimestamp: performance.now(),
    lastWingUpdate: 0,
    wingStateIndex: 0,
    personality: initializeButterflyPersonality(),
  };

  const wingStates = ['up', 'mid-up', 'down', 'mid-down'];

  function updateAnimation(timestamp) {
    if (!butterfly.parentElement) return;

    // Flight position update
    const flightUpdate = updateButterflyPosition(animationState, timestamp);
    if (flightUpdate.completed) {
      butterfly.remove();
      return;
    }

    // Apply personality to wing animation
    const personality = animationState.personality;
    const baseFlapSpeed = 25;
    const flapInterval = baseFlapSpeed * (1 + personality.wingSpeedVariation);
    const timeSinceLastWingUpdate = timestamp - animationState.lastWingUpdate;
    if (timeSinceLastWingUpdate >= flapInterval) {
      animationState.wingStateIndex = (animationState.wingStateIndex + 1) % 4;
      animationState.lastWingUpdate = timestamp;
    }

    // Calculate wing amplitude variation
    const amplitude = 1 + personality.wingAmplitudeVariation * Math.sin(timestamp / 500);

    // Render with updated state
    renderButterfly(butterfly, flightUpdate.point, {
      wingState: wingStates[animationState.wingStateIndex],
      amplitude
    });

    animationState.lastTimestamp = timestamp;
    requestAnimationFrame(updateAnimation);
  }

  requestAnimationFrame(updateAnimation);
}

function initializeButterflyPersonality() {
  return {
    speedVariation: (Math.random() - 0.5) * 0.2,
    wanderStrength: Math.random() * 0.0005,
    wingSpeedVariation: (Math.random() - 0.5) * 0.3,
    wingAmplitudeVariation: (Math.random() - 0.5) * 0.3,
  };
}

// Additional animation engine functions will be added here.