import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { postReconfigure } from "@/api/onboardingClient";
import { Button } from "@/components/Button";

interface Props {
  scanId: string;
  // Test seam.
  fetcher?: typeof fetch;
}

export function ReconfigureButton({ scanId, fetcher = fetch }: Props) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="ghost"
      disabled={busy}
      onClick={async () => {
        if (!confirm("Reconfigure will stop the current scan and let you re-pick repos. Continue?")) {
          return;
        }
        setBusy(true);
        try {
          await postReconfigure(scanId, fetcher);
          navigate(`/onboarding/${scanId}`);
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? "Stopping…" : "Reconfigure"}
    </Button>
  );
}
