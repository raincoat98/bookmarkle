export type ShapeId = "mountain" | "none" | "wave" | "arch" | "circle" | "rays" | "dots";

export const shapeIds: ShapeId[] = ["mountain", "wave", "arch", "circle", "rays", "dots", "none"];

export const shapeLabels: Record<ShapeId, string> = {
  mountain: "dashboard.verseShape_mountain",
  wave: "dashboard.verseShape_wave",
  arch: "dashboard.verseShape_arch",
  circle: "dashboard.verseShape_circle",
  rays: "dashboard.verseShape_rays",
  dots: "dashboard.verseShape_dots",
  none: "dashboard.verseShape_none",
};
