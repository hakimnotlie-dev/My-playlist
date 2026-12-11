function createOrganicOrbitPath(center, radiusX, radiusY) {
  const phaseA = Math.random() * Math.PI * 2;
  const phaseB = Math.random() * Math.PI * 2;
  const lobes = 2 + Math.floor(Math.random() * 3);
  return phase => {
    const xRadius = 1 + Math.sin(phase * lobes + phaseA) * 0.13
      + Math.cos(phase * (lobes + 2) + phaseB) * 0.06;
    const yRadius = 1 + Math.cos(phase * (lobes - 1) + phaseB) * 0.13
      + Math.sin(phase * (lobes + 1) + phaseA) * 0.06;
    return {
      x: center.x + Math.cos(phase) * radiusX * xRadius
        + Math.sin(phase * 2 + phaseB) * radiusX * 0.06,
      y: center.y + Math.sin(phase) * radiusY * yRadius
        + Math.cos(phase * 3 + phaseA) * radiusY * 0.06
    };
  };
}