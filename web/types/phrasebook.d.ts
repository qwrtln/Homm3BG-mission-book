// The phrases vite.config.ts builds into the app; see web/phrasebook-index.ts.
declare module "virtual:phrasebook" {
  const phrases: import("../shared/phrasebook.ts").Phrase[];
  export default phrases;
}
