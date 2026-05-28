import { color, space } from "@/design/tokens";

interface Props {
  children: React.ReactNode;
}

export function PromptPage({ children }: Props) {
  return (
    <div
      style={{
        minHeight: "calc(100vh - 56px)",
        background: color.bgCanvas,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        padding: `${space["4xl"]}px ${space["2xl"]}px`,
      }}
    >
      <div style={{ width: "100%", maxWidth: 880 }}>{children}</div>
    </div>
  );
}
