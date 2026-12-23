// REPO only ever resolves on this page, never inside the worker, so a plain relative path is safe.
export const REPO = "../repo";

// Each template is itself a scenario, so it builds like one.
export const TEMPLATES: Record<"scenario" | "campaign", { path: string; title: string }> = {
  scenario: { path: "templates/default.typ", title: "Blank scenario" },
  campaign: { path: "templates/campaign.typ", title: "Blank Campaign scenario" },
};

// Different grouping than scenarioHeading's "kind" (prose, not a stable category).
export const CATEGORY_LABELS: Record<string, string> = {
  coops: "Coop",
  clash: "Clash",
  campaigns: "Campaign",
  alliances: "Alliance",
};
export const CATEGORY_ORDER: string[] = ["Coop", "Clash", "Campaign", "Alliance"];
