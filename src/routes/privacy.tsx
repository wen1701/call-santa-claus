import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead } from "../components/LegalPage";
export const Route = createFileRoute("/privacy")({
  head: () => legalHead("privacy"),
  component: () => <LegalPage kind="privacy" />,
});
