import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { color } from "@/design/tokens";

const LABEL: Record<string, string> = {
  cognitive_load: "Cognitive Load",
  feedback: "Feedback",
  flow: "Flow",
  safety: "Safety",
  ontology: "Ontology",
  coordination: "Coordination",
};

const DISPLAY_ORDER = [
  "cognitive_load",
  "feedback",
  "flow",
  "safety",
  "ontology",
];

interface Props {
  pillars: Record<string, number>;
  weakest?: string;
}

export function PillarRadar({ pillars }: Props) {
  const data = DISPLAY_ORDER.filter((p) => pillars[p] != null).map((p) => ({
    pillar: LABEL[p] ?? p,
    score: pillars[p],
  }));
  return (
    <div
      role="figure"
      aria-label="pillar radar"
      style={{ width: "100%", height: 280 }}
    >
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius={100}>
          <PolarGrid stroke="rgba(255,255,255,0.18)" />
          <PolarAngleAxis
            dataKey="pillar"
            tick={{ fill: color.textSecondary, fontSize: 12 }}
          />
          <PolarRadiusAxis
            domain={[0, 100]}
            tick={{ fill: color.textMuted, fontSize: 10 }}
            stroke="rgba(255,255,255,0.18)"
          />
          <Radar
            dataKey="score"
            stroke={color.accentStrong}
            fill={color.accentPrimary}
            fillOpacity={0.35}
          />
          <Tooltip
            contentStyle={{
              background: color.bgSurfaceRaised,
              border: `1px solid ${color.borderDefault}`,
              borderRadius: 6,
              color: color.textPrimary,
            }}
            labelStyle={{ color: color.textPrimary }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
