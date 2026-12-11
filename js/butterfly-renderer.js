function renderButterfly(butterfly, point, wingData) {
  // Update position and rotation
  butterfly.style.left = `${point.x + (point.pathAdjustment || 0)}px`;
  butterfly.style.top = `${point.y}px`;
  butterfly.style.transform = `rotate(${point.heading}rad)`;

  // Apply wing transformations
  const wingState = wingData.wingState;
  const amplitude = wingData.amplitude || 1;
  butterfly.dataset.wingState = wingState;
  butterfly.style.setProperty('--wing-amplitude', amplitude);
}

// CSS-driven wing animation (add to styles.css)
/*
.butterfly {
  --wing-amplitude: 1;
}
.butterfly[data-wing-state="up"] {
  --wing-angle: -45deg;
}
.butterfly[data-wing-state="mid-up"] {
  --wing-angle: -22.5deg;
}
.butterfly[data-wing-state="down"] {
  --wing-angle: 0deg;
}
.butterfly[data-wing-state="mid-down"] {
  --wing-angle: 22.5deg;
}
.wing {
  transform: rotate(calc(var(--wing-angle) * var(--wing-amplitude)));
  transition: transform 0.05s ease-in-out;
}*/