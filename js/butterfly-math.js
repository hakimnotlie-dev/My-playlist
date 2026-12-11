function interpolateAngle(start, end, amount) {
  let delta = (end - start) % 360;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return start + delta * amount;
}