import type { ReactElement } from "react";
import type { ShapeId } from "./verseShapeOptions";

const fill = "var(--verse-ink)";

const layers: Record<ShapeId, ReactElement | null> = {
  mountain: (
    <>
      <path opacity=".14" d="M0 8 80 42 121 37 209 65 251 57 335 83 483 102 580 88 690 100 790 75 882 84 981 57 1011 62 1122 26 1200 13V140H0Z" />
      <path opacity=".24" d="M0 39 66 58 117 55 198 85 261 82 353 100 510 113 661 106 733 113 861 85 916 92 1040 61 1088 67 1200 39V140H0Z" />
      <path opacity=".32" d="M0 74 67 86 102 79 213 103 321 110 441 131 553 122 639 126 743 111 801 120 958 93 1012 97 1110 71 1200 67V140H0Z" />
    </>
  ),
  wave: (
    <>
      <path opacity=".16" d="M0 60C90 30 160 90 260 78 360 66 430 24 540 44 650 64 720 110 820 96 920 82 990 40 1090 50 1150 62 1180 70 1200 66V140H0Z" />
      <path opacity=".26" d="M0 84C80 60 150 104 250 96 350 88 420 56 530 70 640 84 710 122 810 112 910 102 980 70 1080 76 1150 86 1180 92 1200 90V140H0Z" />
      <path opacity=".36" d="M0 108C70 92 140 124 240 118 340 112 420 92 520 100 620 108 700 134 800 128 900 122 970 102 1070 104 1140 112 1180 116 1200 114V140H0Z" />
    </>
  ),
  none: null,
};

export function VerseShape({ shape }: { shape: ShapeId }): ReactElement | null {
  if (shape === "none") return null;
  return (
    <svg className="absolute bottom-0 w-full h-[42%]" viewBox="0 0 1200 140" preserveAspectRatio="none" fill={fill} aria-hidden="true">
      {layers[shape]}
    </svg>
  );
}
