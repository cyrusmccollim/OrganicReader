/**
 * Release smoke test. Builds the release app, installs it on an Android emulator,
 * then opens and plays one document of each type using the real voice engine,
 * which the Jest suite replaces with a fake. Also kills the app halfway through a
 * voice download, since loading a damaged voice crashes the whole app.
 *
 *   npm run smoke:android                start an emulator first
 *   npm run smoke:android -- --no-build  reuse the last release build
 *
 * Needs internet, to download a voice. CLEARS the app's data on the emulator, so
 * it refuses to run on a physical device.
 */
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { strToU8, zipSync } = require('fflate');

const APP = 'com.organicreader';
// Metro can't find files when Windows spells the drive letter in lower case.
const ROOT = fs.realpathSync.native(path.join(__dirname, '..'));
const APK = path.join(
  ROOT,
  'android/app/build/outputs/apk/release/app-release.apk',
);
const SDK =
  process.env.ANDROID_HOME ??
  (process.platform === 'win32'
    ? path.join(process.env.LOCALAPPDATA, 'Android/Sdk')
    : path.join(
        os.homedir(),
        process.platform === 'darwin' ? 'Library/Android/sdk' : 'Android/Sdk',
      ));
const ADB = path.join(SDK, 'platform-tools/adb');

const SENTENCES =
  'In this test we open a document in the app. It is read aloud, and in an ideal world nothing crashes.';

// ── Device ───────────────────────────────────────────────────────────────────

const adb = (...args) =>
  execFileSync(ADB, args, {
    encoding: 'utf8',
    timeout: 180_000,
    stdio: 'pipe',
  });

function findEmulator() {
  const serials = [...adb('devices').matchAll(/^(emulator-\d+)\tdevice/gm)].map(
    match => match[1],
  );
  if (serials.length !== 1) {
    throw new Error(
      `Start exactly one emulator first (found ${serials.length}).`,
    );
  }
  return serials[0];
}

let serial;
const device = (...args) => adb('-s', serial, ...args);
const shell = command => device('shell', command).trim();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const decode = text =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');

/** Everything on screen that has text or an accessibility label. */
function readScreen() {
  // Fails while something is animating; the caller tries again.
  const xml = shell(
    'rm -f /sdcard/smoke.xml; uiautomator dump /sdcard/smoke.xml >/dev/null 2>&1; cat /sdcard/smoke.xml 2>/dev/null || true',
  );
  return [...xml.matchAll(/<node [^>]*>/g)].flatMap(([node]) => {
    const attribute = name =>
      decode(node.match(new RegExp(` ${name}="([^"]*)"`))?.[1] ?? '');
    const label = attribute('text') || attribute('content-desc');
    const [x1, y1, x2, y2] = (attribute('bounds').match(/\d+/g) ?? []).map(
      Number,
    );
    return label && y2
      ? [{ label, x: Math.round((x1 + x2) / 2), y: Math.round((y1 + y2) / 2) }]
      : [];
  });
}

function assertRunning() {
  const crash = device('logcat', '-b', 'crash', '-d', '-v', 'raw');
  if (crash.includes(APP)) {
    const reason = crash.match(/^(?:Abort message|FATAL EXCEPTION).*/m)?.[0];
    throw new Error(`The app crashed. ${reason ?? crash.slice(0, 500)}`);
  }
}

/** Waits for a label (exact text, or a pattern) and returns where it is. */
async function waitFor(label, seconds = 30) {
  const matches = item =>
    label instanceof RegExp ? label.test(item.label) : item.label === label;
  const deadline = Date.now() + seconds * 1000;
  let screen = [];
  do {
    assertRunning();
    screen = readScreen();
    const found = screen.findLast(matches); // the topmost, if some overlap
    if (found) return found;
    await sleep(300);
  } while (Date.now() < deadline);
  const labels = screen.map(item => item.label.slice(0, 40)).join(' | ');
  throw new Error(`Waited ${seconds}s for ${label}. On screen: ${labels}`);
}

async function tap(label, seconds) {
  let target = await waitFor(label, seconds);
  let previous;
  do {
    previous = target; // it may still be sliding into place
    target = await waitFor(label);
  } while (target.x !== previous.x || target.y !== previous.y);
  shell(`input tap ${target.x} ${target.y}`);
  await sleep(700); // let the screen change before it is read again
}

const launch = () => shell(`am start -W -n ${APP}/.MainActivity`);

// ── Documents ────────────────────────────────────────────────────────────────

function pdf(text) {
  const content = `BT /F1 9 Tf 40 700 Td (${text}) Tj ET`;
  const objects = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${content.length}>>stream\n${content}\nendstream`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
  ];
  let file = '%PDF-1.4\n';
  let table = 'xref\n0 6\n0000000000 65535 f \n';
  objects.forEach((object, i) => {
    table += `${String(file.length).padStart(10, '0')} 00000 n \n`;
    file += `${i + 1} 0 obj${object}endobj\n`;
  });
  const end = `trailer<</Size 6/Root 1 0 R>>\nstartxref\n${file.length}\n%%EOF`;
  return strToU8(file + table + end);
}

const zip = entries =>
  zipSync(
    Object.fromEntries(
      Object.entries(entries).map(([name, text]) => [name, strToU8(text)]),
    ),
  );

const DOCUMENTS = {
  'smoke-txt.txt': strToU8(SENTENCES),
  'smoke-pdf.pdf': pdf(SENTENCES),
  'smoke-docx.docx': zip({
    'word/document.xml': `<w:document xmlns:w="w"><w:body><w:p><w:r><w:t>${SENTENCES}</w:t></w:r></w:p></w:body></w:document>`,
  }),
  'smoke-epub.epub': zip({
    'META-INF/container.xml':
      '<container><rootfiles><rootfile full-path="book.opf"/></rootfiles></container>',
    'book.opf':
      '<package><manifest><item id="a" href="a.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="a"/></spine></package>',
    'a.xhtml': `<html><body><p>${SENTENCES}</p></body></html>`,
  }),
};

function pushDocuments() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'organicreader-'));
  try {
    for (const [name, contents] of Object.entries(DOCUMENTS)) {
      fs.writeFileSync(path.join(directory, name), contents);
      device('push', path.join(directory, name), `/sdcard/Download/${name}`);
    }
  } finally {
    fs.rmSync(directory, { recursive: true });
  }
}

// ── Steps ────────────────────────────────────────────────────────────────────

async function openFromFiles(name) {
  await tap('Add document');
  await tap('Choose a file');
  await tap('Show roots');
  await tap('Downloads');
  await tap(name);
}

/** A length in minutes only appears once the engine has produced audio. */
async function play() {
  await waitFor(/^In this test we open/);
  await tap('Play', 300); // the first voice is a large download
  await waitFor(/^\d+:\d\d$/);
}

async function killDuringVoiceDownload() {
  device('emu', 'network', 'speed', 'hsdpa'); // slow enough to interrupt
  try {
    await openFromFiles('smoke-txt.txt');
    await waitFor(/^Downloading the/);
    shell(`am force-stop ${APP}`);
  } finally {
    device('emu', 'network', 'speed', 'full');
  }
  launch();
  await tap('smoke-txt');
  await play();
  await tap('Close');
}

async function main() {
  serial = findEmulator();
  const steps = [
    ['recovers from a voice download cut short', killDuringVoiceDownload],
    ...Object.keys(DOCUMENTS)
      .slice(1)
      .map(name => [
        `opens and plays ${name}`,
        async () => {
          await openFromFiles(name);
          await play();
          await tap('Close');
        },
      ]),
  ];

  if (!process.argv.includes('--no-build')) {
    console.log('Building the release app…');
    const abi = shell('getprop ro.product.cpu.abi');
    const { status } = spawnSync(
      process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew',
      [':app:assembleRelease', `-PreactNativeArchitectures=${abi}`, '-q'],
      { cwd: path.join(ROOT, 'android'), stdio: 'inherit', shell: true },
    );
    if (status !== 0) throw new Error('The build failed.');
  }

  console.log(`Testing on ${serial}`);
  device('install', '-r', APK);
  shell(`pm clear ${APP}`);
  pushDocuments();
  device('logcat', '-b', 'crash', '-c');
  launch();

  try {
    for (const [name, run] of steps) {
      const start = Date.now();
      await run();
      assertRunning();
      console.log(`✓ ${name} (${Math.round((Date.now() - start) / 1000)}s)`);
    }
  } finally {
    shell('rm -f /sdcard/smoke.xml /sdcard/Download/smoke-*');
  }
}

main().catch(error => {
  console.error(`✗ ${error.message}`);
  process.exitCode = 1;
});
