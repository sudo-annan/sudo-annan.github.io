/** Address of a picture or film. The one-file preview carries its own copies; the real site loads them from media/. */
const carried = (globalThis as { __files?: Record<string, string> }).__files;
export const file = (path: string): string => carried?.[path] ?? `./media/${path}`;
