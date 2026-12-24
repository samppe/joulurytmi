/** esbuild turns imported images into data URLs. */
declare module '*.png' {
  const dataUrl: string;
  export default dataUrl;
}
