const SCALE_STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];

export const MIN_SCALE = SCALE_STEPS[0];
export const MAX_SCALE = SCALE_STEPS[SCALE_STEPS.length - 1];

// Browsers refuse or blank out canvases much larger than this.
const MAX_CANVAS_PIXELS = 2 ** 24;

export const clampScale = (scale: number) =>
  Number.isNaN(scale) ? 1 : Math.min(Math.max(scale, MIN_SCALE), MAX_SCALE);

// A fitted zoom can sit just beside a step. Moving to that step would show no change.
const SAME_SCALE = 0.005;

export const nextScaleUp = (scale: number) => SCALE_STEPS.find((step) => step > scale + SAME_SCALE) ?? MAX_SCALE;

export const nextScaleDown = (scale: number) =>
  [...SCALE_STEPS].reverse().find((step) => step < scale - SAME_SCALE) ?? MIN_SCALE;

// One notch of a mouse wheel reports about 100, which would be far too much. Trackpads report a few at a time.
const MAX_WHEEL_STEP = 10;

/** What to multiply the zoom by after a wheel or pinch movement. */
export const wheelZoomFactor = (deltaY: number) =>
  Math.exp(-Math.min(Math.max(deltaY, -MAX_WHEEL_STEP), MAX_WHEEL_STEP) / 100);

export const clampPage = (pageNumber: number, totalPages = Infinity) =>
  Math.max(Math.min(Math.trunc(pageNumber) || 1, totalPages), 1);

export const normalizeRotation = (degrees: number) => (((Math.round(degrees / 90) * 90) % 360) + 360) % 360 || 0;

/** Canvas pixels to draw per CSS pixel: the screen's own density, unless the canvas would get too large. */
export const canvasPixelRatio = (width: number, height: number, screenRatio: number) =>
  Math.min(screenRatio, Math.sqrt(MAX_CANVAS_PIXELS / (width * height)));
