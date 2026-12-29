export type ShapeId = "mountain" | "wave" | "none";

export const shapeIds: ShapeId[] = ["mountain", "wave", "none"];

export const shapeLabels: Record<ShapeId, string> = {
  mountain: "dashboard.verseShape_mountain",
  wave: "dashboard.verseShape_wave",
  none: "dashboard.verseShape_none",
};
