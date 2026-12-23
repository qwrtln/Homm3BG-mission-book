// The glyph catalog vite.config.ts builds into the app; see web/glyph-usage.ts.
declare module "virtual:glyphs" {
  const glyphs: { names: string[]; usage: Record<string, number> };
  export default glyphs;
}
