function time(s) {
  if (!Number.isFinite(s)) return "0:00";
  return Math.floor(s/60) + ":" + String(Math.floor(s%60)).padStart(2,"0");
}
