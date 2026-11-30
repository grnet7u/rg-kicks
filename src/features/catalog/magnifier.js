// Round lens that shows the photo `zoom` times larger around the cursor (x, y inside a width×height box).
export function lensStyle(x, y, width, height, zoom, size) {
  return {
    width: size,
    height: size,
    left: x - size / 2,
    top: y - size / 2,
    backgroundSize: `${width * zoom}px ${height * zoom}px`,
    backgroundPosition: `${size / 2 - x * zoom}px ${size / 2 - y * zoom}px`,
  };
}
