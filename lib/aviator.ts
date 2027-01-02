// Aviator, our app for the desktop. Its downloads are on GitHub, and the page asks there for the newest ones.

export const AVIATOR_REPO = 'https://github.com/DHIMANvivek/opensky-voice';
const LATEST = 'https://api.github.com/repos/DHIMANvivek/opensky-voice/releases/latest';

export interface Download { url: string; megabytes?: number }
export interface Release { version: string; page: string; mac?: Download; windows?: Download; appImage?: Download; archive?: Download; sums?: string }

interface Asset { name: string; size: number; state: string; browser_download_url: string }

const ask = (url: string, headers?: HeadersInit) => fetch(url, { headers, next: { revalidate: 300 }, signal: AbortSignal.timeout(8000) });

/** The newest published release, or null if GitHub doesn't answer. Asked again after five minutes, so that a new version soon shows up. */
export async function getRelease(): Promise<Release | null> {
    return await fromApi().catch(() => null) ?? await fromUpdateFile().catch(() => null);
}

async function fromApi(): Promise<Release | null> {
    const response = await ask(LATEST, { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' });
    if (!response.ok) return null;
    const { tag_name, html_url, assets } = await response.json() as { tag_name: string; html_url: string; assets: Asset[] };
    const ready = assets.filter(({ state, browser_download_url }) => state === 'uploaded' && browser_download_url.startsWith(`${AVIATOR_REPO}/releases/download/`));
    const find = (ending: string): Download | undefined => {
        const asset = ready.find(({ name }) => name.endsWith(ending));
        return asset && { url: asset.browser_download_url, megabytes: Math.round(asset.size / 1e6) };
    };
    return {
        version: tag_name.replace(/^v/, ''), page: html_url,
        mac: find('-mac-arm64.dmg'), windows: find('-win-x64-Setup.exe'), appImage: find('-linux-x64.AppImage'), archive: find('-linux-x64.tar.gz'), sums: find('SHA256SUMS')?.url,
    };
}

/** GitHub's API only answers a few requests per hour and address, and our host shares its address. This file for Aviator's own updates has no such limit. */
async function fromUpdateFile(): Promise<Release | null> {
    const response = await ask(`${AVIATOR_REPO}/releases/latest/download/latest.yml`);
    const version = response.ok && /^version: (\d+\.\d+\.\d+)\s*$/m.exec(await response.text())?.[1];
    if (!version) return null;
    const file = (ending: string) => ({ url: `${AVIATOR_REPO}/releases/download/v${version}/Aviator-${version}-${ending}` });
    return {
        version, page: `${AVIATOR_REPO}/releases/tag/v${version}`,
        mac: file('mac-arm64.dmg'), windows: file('win-x64-Setup.exe'), appImage: file('linux-x64.AppImage'), archive: file('linux-x64.tar.gz'), sums: `${AVIATOR_REPO}/releases/download/v${version}/SHA256SUMS`,
    };
}
