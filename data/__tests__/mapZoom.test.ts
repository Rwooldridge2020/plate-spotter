// Tests for the Map view zoom math (data/mapZoom.ts, Task 24).

import {
  IDENTITY_ZOOM,
  MAP_FRAME,
  MAX_ZOOM,
  MIN_ZOOM,
  clampZoom,
  panZoom,
  zoomStep,
} from "../mapZoom";

/** The map point rendered at the frame's center under a zoom. */
function centerPoint(zoom: { scale: number; tx: number; ty: number }) {
  return {
    x: (MAP_FRAME.centerX - zoom.tx) / zoom.scale,
    y: (MAP_FRAME.centerY - zoom.ty) / zoom.scale,
  };
}

/** True when the scaled map still covers the whole frame. */
function coversFrame(zoom: { scale: number; tx: number; ty: number }) {
  return (
    zoom.tx + zoom.scale * MAP_FRAME.minX <= MAP_FRAME.minX + 1e-9 &&
    zoom.tx + zoom.scale * MAP_FRAME.maxX >= MAP_FRAME.maxX - 1e-9 &&
    zoom.ty + zoom.scale * MAP_FRAME.minY <= MAP_FRAME.minY + 1e-9 &&
    zoom.ty + zoom.scale * MAP_FRAME.maxY >= MAP_FRAME.maxY - 1e-9
  );
}

describe("clampZoom", () => {
  it("keeps the identity zoom at identity", () => {
    expect(clampZoom(IDENTITY_ZOOM)).toEqual(IDENTITY_ZOOM);
  });

  it("forces scale 1 back to a zero translation", () => {
    expect(clampZoom({ scale: 1, tx: -500, ty: -500 })).toEqual(IDENTITY_ZOOM);
  });

  it("clamps the scale into [MIN_ZOOM, MAX_ZOOM]", () => {
    expect(clampZoom({ scale: 99, tx: 0, ty: 0 }).scale).toBe(MAX_ZOOM);
    expect(clampZoom({ scale: 0.5, tx: 0, ty: 0 }).scale).toBe(MIN_ZOOM);
  });

  it("clamps translations so the map covers the frame", () => {
    const zoom = clampZoom({ scale: 2, tx: 100000, ty: -100000 });
    expect(zoom.tx).toBe(MAP_FRAME.minX * (1 - 2));
    expect(zoom.ty).toBe(MAP_FRAME.maxY * (1 - 2));
    expect(coversFrame(zoom)).toBe(true);
  });
});

describe("zoomStep", () => {
  it("zooms in by the step factor around the frame center", () => {
    const zoomed = zoomStep(IDENTITY_ZOOM, 1);
    expect(zoomed.scale).toBeCloseTo(1.5);
    const center = centerPoint(zoomed);
    expect(center.x).toBeCloseTo(MAP_FRAME.centerX);
    expect(center.y).toBeCloseTo(MAP_FRAME.centerY);
    expect(coversFrame(zoomed)).toBe(true);
  });

  it("does nothing when zooming out from the full map", () => {
    expect(zoomStep(IDENTITY_ZOOM, -1)).toEqual(IDENTITY_ZOOM);
  });

  it("stops at MAX_ZOOM", () => {
    let zoom = IDENTITY_ZOOM;
    for (let i = 0; i < 20; i += 1) zoom = zoomStep(zoom, 1);
    expect(zoom.scale).toBe(MAX_ZOOM);
    expect(coversFrame(zoom)).toBe(true);
  });

  it("zooming in then back out returns to the full map", () => {
    let zoom = zoomStep(IDENTITY_ZOOM, 1);
    zoom = zoomStep(zoom, -1);
    expect(zoom).toEqual(IDENTITY_ZOOM);
  });
});

describe("panZoom", () => {
  it("pans by the given delta when there is room", () => {
    const zoomed = zoomStep(IDENTITY_ZOOM, 1);
    const panned = panZoom(zoomed, -50, -25);
    expect(panned.tx).toBeCloseTo(zoomed.tx - 50);
    expect(panned.ty).toBeCloseTo(zoomed.ty - 25);
    expect(coversFrame(panned)).toBe(true);
  });

  it("cannot pan the map off the frame", () => {
    const zoomed = zoomStep(IDENTITY_ZOOM, 1);
    const panned = panZoom(zoomed, 100000, 100000);
    expect(coversFrame(panned)).toBe(true);
    expect(panned.tx).toBe(MAP_FRAME.minX * (1 - zoomed.scale));
    expect(panned.ty).toBe(MAP_FRAME.minY * (1 - zoomed.scale));
  });

  it("cannot pan at scale 1", () => {
    expect(panZoom(IDENTITY_ZOOM, 100, 100)).toEqual(IDENTITY_ZOOM);
  });
});
