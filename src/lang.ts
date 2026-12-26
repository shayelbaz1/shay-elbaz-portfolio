/** The page's own <html lang> decides: / is English, /he/ is Hebrew. */
export const he = document.documentElement.lang === 'he'
/** Right-to-left pages mirror the whole composition, including the 3D poses. */
export const SIDE = he ? -1 : 1
