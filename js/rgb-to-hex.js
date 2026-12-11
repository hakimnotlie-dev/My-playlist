function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map(value =>
    Math.round(value).toString(16).padStart(2, "0")
  ).join("");
}
