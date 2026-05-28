import { color, radius, space } from "@/design/tokens";

export function SkeletonRepoCard() {
  return (
    <div
      style={{
        padding: space.lg,
        background: color.bgSurface,
        border: `1px dashed ${color.borderDefault}`,
        borderRadius: radius.card,
        minHeight: 110,
        display: "flex",
        flexDirection: "column",
        gap: space.sm,
        opacity: 0.5,
      }}
    >
      <div style={{ height: 16, width: "60%", background: color.bgSurfaceRaised, borderRadius: 4 }} />
      <div style={{ height: 10, width: "80%", background: color.bgSurfaceRaised, borderRadius: 4 }} />
    </div>
  );
}
