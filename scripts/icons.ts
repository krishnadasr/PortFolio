// Favicon set + web manifest from the monogram (week-5 Task 4), at `npm run content` time.
// The mark is the header's: Geist Mono 600 on the amber tile. Satori turns the letters into paths,
// so the SVG favicon needs no font. Output goes to public/ (git-ignored, copied by the build).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import { loadFonts } from './share-images';

/** Token values (CLAUDE.md §6): --amber/--on-amber; light tabs get --acc on --bg (AA contrast). */
export const ICON_COLOURS = {
  amber: '#F5B544',
  onAmber: '#1A1204',
  accLight: '#9A5B00',
  bgLight: '#F7F6F3',
  bgDark: '#0B0B0D',
} as const;

/** PNG files: name, size, and whether the tile is full-bleed with the mark in the safe zone. */
export const ICON_PNGS = [
  { file: 'favicon-32.png', size: 32, maskable: false },
  { file: 'apple-touch-icon.png', size: 180, maskable: true },
  { file: 'icon-192.png', size: 192, maskable: true },
  { file: 'icon-512.png', size: 512, maskable: true },
] as const;

/** 64-unit tile; `maskable`: square, letters inside the inner 60 % (maskable safe zone is 80 %). */
async function tile(monogram: string, maskable: boolean): Promise<string> {
  const node = {
    type: 'div',
    props: {
      style: {
        width: 64,
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: ICON_COLOURS.amber,
        color: ICON_COLOURS.onAmber,
        borderRadius: maskable ? 0 : 17, // the header's 9/34 radius
        fontFamily: 'Geist Mono',
        fontWeight: 600,
        fontSize: (maskable ? 20 : 26) * (monogram.length > 2 ? 0.8 : 1),
        letterSpacing: -0.5,
      },
      children: monogram,
    },
  };
  return satori(node as never, { width: 64, height: 64, fonts: loadFonts() });
}

/** The SVG favicon: dark tabs get the header's amber tile, light tabs the darker --acc tile. */
export async function faviconSvg(monogram: string): Promise<string> {
  const svg = await tile(monogram, false);
  const style = `<style>.b{fill:${ICON_COLOURS.amber}}.t{fill:${ICON_COLOURS.onAmber}}@media (prefers-color-scheme:light){.b{fill:${ICON_COLOURS.accLight}}.t{fill:${ICON_COLOURS.bgLight}}}</style>`;
  return svg
    .replace(/fill="#F5B544"/gi, 'class="b"')
    .replace(/fill="#1A1204"/gi, 'class="t"')
    .replace(/(<svg[^>]*>)/, `$1${style}`);
}

/** A one-image .ico that wraps a PNG (supported by every browser since Vista-era IE). */
export function icoFromPng(png: Buffer, size: number): Buffer {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0); // reserved
  head.writeUInt16LE(1, 2); // type: icon
  head.writeUInt16LE(1, 4); // one image
  head.writeUInt8(size >= 256 ? 0 : size, 6);
  head.writeUInt8(size >= 256 ? 0 : size, 7);
  head.writeUInt16LE(1, 10); // colour planes
  head.writeUInt16LE(32, 12); // bits per pixel
  head.writeUInt32LE(png.length, 14);
  head.writeUInt32LE(22, 18); // image offset
  return Buffer.concat([head, png]);
}

export interface Manifest {
  name: string;
  short_name: string;
  start_url: string;
  display: string;
  background_color: string;
  theme_color: string;
  icons: { src: string; sizes: string; type: string; purpose?: string }[];
}

export function manifest(name: string, monogram: string): Manifest {
  return {
    name,
    // Home-screen label: the name if it fits (≤ 12 characters), else the monogram.
    short_name: name.length <= 12 ? name : monogram,
    start_url: '/',
    display: 'browser',
    background_color: ICON_COLOURS.bgDark,
    theme_color: ICON_COLOURS.bgDark,
    icons: [
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}

/** Writes favicon.svg, favicon.ico, the PNGs and manifest.webmanifest into `out`. */
export async function writeIcons(out: string, name: string, monogram: string): Promise<string[]> {
  mkdirSync(out, { recursive: true });
  const written: string[] = [];
  const put = (file: string, data: string | Buffer) => {
    writeFileSync(join(out, file), data);
    written.push(file);
  };
  put('favicon.svg', await faviconSvg(monogram));
  const svgs = { round: await tile(monogram, false), square: await tile(monogram, true) };
  for (const p of ICON_PNGS) {
    const png = new Resvg(p.maskable ? svgs.square : svgs.round, {
      fitTo: { mode: 'width', value: p.size },
    })
      .render()
      .asPng();
    put(p.file, png);
    if (p.size === 32) put('favicon.ico', icoFromPng(png, 32));
  }
  put('manifest.webmanifest', `${JSON.stringify(manifest(name, monogram), null, 2)}\n`);
  return written;
}
