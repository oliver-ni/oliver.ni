// Asks again for files that fail to load: OCF limits how fast the site can be asked for files, and phones lose signal.

const WAITS = [1, 3, 10, 30];
const tries = new WeakMap<object, number>();

/** Runs `again` after a wait that grows each time `file` fails. False once it has given up. */
function retry(file: object, again: () => void) {
  const tried = tries.get(file) ?? 0;
  if (tried === WAITS.length) return false;
  tries.set(file, tried + 1);
  // Spread out, so files that failed together don't all come back at once.
  setTimeout(again, WAITS[tried] * 1000 * (1 + Math.random() / 2));
  return true;
}

/** Hides the browser's broken-image icon until `image` loads. */
export function retryImage(image: HTMLImageElement) {
  image.style.visibility = 'hidden';
  image.addEventListener('load', () => { image.style.visibility = ''; }, { once: true });
  return retry(image, () => { image.src = image.src; });
}

/** Settles when `image` can be drawn, however many tries that takes. */
export async function loaded(image: HTMLImageElement) {
  if (!image.complete || !image.naturalWidth) await new Promise((done) => image.addEventListener('load', done, { once: true }));
  await image.decode().catch(() => {});
}

/** Retries the page's own images, scripts and fonts. Runs in the head, to catch the first failure. */
export function retryPage() {
  // A failed file's error event doesn't bubble, but it can be captured.
  addEventListener('error', ({ target }) => {
    if (target instanceof HTMLImageElement) retryImage(target);
    if (target instanceof HTMLScriptElement) retryScript(target);
  }, true);
  document.fonts.addEventListener('loadingerror', ({ fontfaces }) => fontfaces.forEach(retryFont));
}

// A script only runs once per element and address, so each try is a new one of both.
function retryScript(script: HTMLScriptElement) {
  const { type, src } = script;
  const address = new URL(src);
  const tried = Number(address.searchParams.get('try') ?? 0);
  tries.set(script, tried);
  address.searchParams.set('try', String(tried + 1));
  retry(script, () => script.replaceWith(Object.assign(document.createElement('script'), { type, src: address.href })));
}

function retryFont(font: FontFace) {
  const rule = [...document.styleSheets].flatMap(({ cssRules }) => [...cssRules])
    .find((rule) => rule instanceof CSSFontFaceRule && rule.style.getPropertyValue('font-family').replace(/["']/g, '') === font.family.replace(/["']/g, ''));
  if (!(rule instanceof CSSFontFaceRule)) return;
  const again = () => new FontFace(font.family, rule.style.getPropertyValue('src'), { display: 'swap' }).load()
    .then((face) => { document.fonts.add(face); }, () => { retry(font, again); });
  retry(font, again);
}
