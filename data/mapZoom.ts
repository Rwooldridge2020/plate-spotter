// Zoom state math for the Map view (Task 24: Google Maps-style + / -
// buttons with drag-to-pan). Pure functions, no React — the zoom is a
// scale + translation applied to the whole map inside its SVG frame,
// in viewBox units: a map point p renders at (tx + scale * p.x,
// ty + scale * p.y). The one invariant: at any scale above 1 the
// scaled map must always cover the whole frame, so no empty ocean can
// be dragged into view and no region can be panned out of reach.

import { MAP_VIEWBOX } from "./mapPaths";

export interface MapZoom {
  scale: number;
  tx: number;
  ty: number;
}

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;
/** Each + / - press multiplies or divides the scale by this factor. */
export const ZOOM_STEP = 1.5;

export const IDENTITY_ZOOM: MapZoom = { scale: 1, tx: 0, ty: 0 };

const [VB_X, VB_Y, VB_W, VB_H] = MAP_VIEWBOX.split(" ").map(Number);

/** The map's frame in viewBox coordinates. */
export const MAP_FRAME = {
  minX: VB_X,
  minY: VB_Y,
  maxX: VB_X + VB_W,
  maxY: VB_Y + VB_H,
  centerX: VB_X + VB_W / 2,
  centerY: VB_Y + VB_H / 2,
  width: VB_W,
  height: VB_H,
};

/** Clamp a zoom so the scaled map always covers the frame. */
export function clampZoom(zoom: MapZoom): MapZoom {
  const scale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom.scale));
  if (scale === MIN_ZOOM) {
    return { ...IDENTITY_ZOOM };
  }
  // Coverage: tx + scale * minX <= minX and tx + scale * maxX >= maxX.
  const tx = Math.min(
    MAP_FRAME.minX * (1 - scale),
    Math.max(MAP_FRAME.maxX * (1 - scale), zoom.tx)
  );
  const ty = Math.min(
    MAP_FRAME.minY * (1 - scale),
    Math.max(MAP_FRAME.maxY * (1 - scale), zoom.ty)
  );
  return { scale, tx, ty };
}

/**
 * One + (direction 1) or - (direction -1) button press. Zooming keeps
 * the frame's center point fixed, the way map apps zoom around the
 * middle of the screen.
 */
export function zoomStep(zoom: MapZoom, direction: 1 | -1): MapZoom {
  const nextScale =
    direction === 1 ? zoom.scale * ZOOM_STEP : zoom.scale / ZOOM_STEP;
  const clamped = clampZoom({ ...zoom, scale: nextScale });
  if (clamped.scale === zoom.scale) {
    return clampZoom(zoom);
  }
  const ratio = clamped.scale / zoom.scale;
  return clampZoom({
    scale: clamped.scale,
    tx: MAP_FRAME.centerX - ratio * (MAP_FRAME.centerX - zoom.tx),
    ty: MAP_FRAME.centerY - ratio * (MAP_FRAME.centerY - zoom.ty),
  });
}

/** Drag-to-pan by a delta in viewBox units, clamped to the frame. */
export function panZoom(zoom: MapZoom, dxUnits: number, dyUnits: number): MapZoom {
  return clampZoom({
    scale: zoom.scale,
    tx: zoom.tx + dxUnits,
    ty: zoom.ty + dyUnits,
  });
}
