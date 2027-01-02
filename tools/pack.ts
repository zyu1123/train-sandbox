import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { type AfterPackContext, Arch, type Configuration, Platform, build } from 'electron-builder';

/**
 * Packs the application for whoever only wants to play: `npm run pack` builds the page and then calls this.
 * A Mac can make the packages for both systems, a PC only its own.
 */

const OUT = 'release';
const WORK = `${OUT}/work`;

/** Plain names: GitHub does not take Chinese ones, and with the version in them the links in the README would grow old. */
const PACKAGES = [
  { name: 'TrainSandbox-Windows.exe', targets: Platform.WINDOWS.createTarget('nsis', Arch.x64) },
  { name: 'TrainSandbox-Mac-AppleSilicon.dmg', targets: Platform.MAC.createTarget('dmg', Arch.arm64) },
  { name: 'TrainSandbox-Mac-Intel.dmg', targets: Platform.MAC.createTarget('dmg', Arch.x64) },
];

/** The languages besides Chinese that it speaks, each of them a file in src/lang. */
const SPOKEN = readdirSync('src/lang').flatMap((name) => (name.endsWith('.json') && name !== 'template.json' ? [name.slice(0, -5)] : []));

/** A language with its country, as the installer wants it: `ru` is ru_RU. */
function withCountry(code: string): string {
  const { language, region } = new Intl.Locale(code).maximize();
  return `${language}_${region}`;
}

/**
 * What a Mac calls it where no Chinese is read. The file keeps its name, and the Finder and the menu bar show the one that is
 * written down for the language, which has to be there for every one of them. desktop/installer.nsh does this for Windows.
 */
function nameIt({ electronPlatformName, appOutDir, packager }: AfterPackContext): void {
  if (electronPlatformName !== 'darwin') return;
  const { productName, productFilename } = packager.appInfo;
  const resources = `${appOutDir}/${productFilename}.app/Contents/Resources`;
  for (const folder of readdirSync(resources).filter((name) => name.endsWith('.lproj'))) {
    const name = folder.startsWith('zh') ? productName : 'Train Sandbox';
    writeFileSync(`${resources}/${folder}/InfoPlist.strings`, `CFBundleName = "${name}";\nCFBundleDisplayName = "${name}";\n`);
  }
}

/** A new one for every package, since electron-builder writes into it. */
const config = (artifactName: string): Configuration => ({
  artifactName,
  // the same as in desktop/main.ts
  appId: 'io.github.zyu1123.train-sandbox',
  copyright: 'Copyright © 2026 zyu1123',
  directories: { output: WORK },
  // the page has the code of its libraries in it already, but there is a little of its own that the application needs as well
  files: ['desktop/*.{ts,cjs}', '!desktop/*.test.ts', 'src/lang/{words.ts,*.json}', '!src/lang/template.json', 'src/core/own/bytes.ts', 'dist', '!node_modules'],
  extraResources: [
    { from: 'LICENSE', to: 'licenses/LICENSE.txt' },
    { from: 'dist/licenses.md', to: 'licenses/libraries.md' },
    { from: 'desktop/licenses', to: 'licenses' },
  ],
  afterPack: nameIt,
  compression: 'maximum',
  npmRebuild: false,
  publish: null,
  win: {
    icon: 'desktop/images/windows.ico',
    executableName: 'TrainSandbox',
    electronLanguages: ['zh-CN', 'zh-TW', 'ja', 'en-US', ...SPOKEN],
  },
  // asks where to put it, and installs it for this user, without asking for a password
  nsis: {
    oneClick: false,
    include: 'desktop/installer.nsh',
    // beside the words on its last page
    installerSidebar: 'desktop/images/installer.bmp',
    // the first one is for whoever has none of them, as in the application
    installerLanguages: [...new Set(['en_US', 'zh_CN', 'zh_TW', 'ja_JP', ...SPOKEN.map(withCountry)])],
    differentialPackage: false,
    packElevateHelper: false,
  },
  mac: {
    // has no pictures of its own for 16 and 32 pixels, which macOS 26 and later put on a grey plate
    icon: 'desktop/images/mac.icns',
    category: 'public.app-category.simulation-games',
    electronLanguages: ['zh_CN', 'zh_TW', 'ja', 'en', ...SPOKEN],
    extendInfo: { LSHasLocalizedDisplayName: true },
    // Signed by nobody in particular: a signature that a Mac trusts at once costs money every year,
    // and without any it would call the application damaged.
    identity: '-',
    hardenedRuntime: false,
  },
  // the window of the disk image, with a paper that says what to do; disk@2x.jpg is the same one for fine screens
  dmg: {
    title: '${productName}',
    background: 'desktop/images/disk.jpg',
    iconSize: 112,
    iconTextSize: 13,
    contents: [
      { x: 150, y: 176 },
      { x: 490, y: 176, type: 'link', path: '/Applications' },
    ],
    // not packed tightly yet, see below
    format: 'UDRO',
    writeUpdateInfo: false,
  },
});

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const { name, targets } of PACKAGES) {
  if (name.endsWith('.dmg') && process.platform !== 'darwin') continue;
  await build({ targets, config: config(name) });
  // electron-builder does not know the tightest kind of image
  if (name.endsWith('.dmg')) execFileSync('hdiutil', ['convert', '-quiet', `${WORK}/${name}`, '-format', 'ULMO', '-o', `${OUT}/${name}`]);
  else renameSync(`${WORK}/${name}`, `${OUT}/${name}`);
}
// The program that is in the installer for Windows once more, for whoever would rather not install anything.
// It lies in a folder, or all its files would be strewn about where somebody unzips it.
renameSync(`${WORK}/win-unpacked`, `${WORK}/TrainSandbox`);
execFileSync('tar', ['-c', '--format', 'zip', '-f', `${OUT}/TrainSandbox-Windows-Portable.zip`, '-C', WORK, 'TrainSandbox']);
// what was only made on the way
rmSync(WORK, { recursive: true });
rmSync('dist', { recursive: true });
