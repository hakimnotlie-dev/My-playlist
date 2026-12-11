function updateButterflyPosition(butterfly, routePoints, startTime) {
  let currentSegment = 0;
  let currentPosition = 0;
  const totalDistance = measureButterflyPath(routePoints).totalLength;
  let lastTimestamp = startTime;

  return {
    completed: currentSegment >= routePoints.length - 1,
    point: pointOnButterflyPath(routePoints, segmentData.cumulativeLengths, currentPosition),
  };
}