function getVisibleAxisBounds(start, end, viewportSize) {
  const padding = 12;
  if (end - start <= viewportSize - padding * 2) {
    return {
      min: padding - start,
      max: viewportSize - padding - end
    };
  }
  const visibleSize = Math.min(160, Math.max(24, (viewportSize - padding * 2) / 2));
  return {
    min: padding + visibleSize - end,
    max: viewportSize - padding - visibleSize - start
  };
}
