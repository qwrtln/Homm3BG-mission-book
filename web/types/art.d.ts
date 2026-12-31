// The names of the pictures in assets/art/, which the art plugin in
// vite.config.ts builds into the app.

declare module "virtual:art" {
  const names: readonly string[];
  export default names;
}
