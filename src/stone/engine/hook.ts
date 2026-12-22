/** The hook the test tools drive (window.__museum); see StoneApp.tsx. */
declare global {
  interface Window { __museum?: { gl?: { getContext(): WebGL2RenderingContext | WebGLRenderingContext }; store: { getState(): { tier?: string } & Record<string, unknown> } } }
}
export {}
