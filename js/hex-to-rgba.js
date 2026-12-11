function hexToRgba(hex, alpha) {
  const value = parseInt(hex.replace("#", ""), 16);
  return `rgba(${value >> 16},${(value >> 8) & 255},${value & 255},${alpha})`;
}
