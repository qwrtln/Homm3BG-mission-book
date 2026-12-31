// The names of the pictures in assets/maps/, each with the file of
// assets/map-files/ it was drawn in, or null. The book-maps plugin in
// vite.config.ts builds them into the app.

declare module "virtual:book-maps" {
  const layouts: Readonly<Record<string, string | null>>;
  export default layouts;
}
