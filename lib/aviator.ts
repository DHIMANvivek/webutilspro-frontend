// Aviator, our app for the desktop. Its downloads are on GitHub, and the page asks there for the newest ones.

export const AVIATOR_REPO = 'https://github.com/DHIMANvivek/opensky-voice';
const LATEST = 'https://api.github.com/repos/DHIMANvivek/opensky-voice/releases/latest';

export interface Download { url: string; megabytes: number }
export interface Release { version: string; page: string; mac?: Download; windows?: Download; appImage?: Download; archive?: Download; sums?: string }

interface Asset { name: string; size: number; state: string; browser_download_url: string }

/** The newest published release, or null while there is none or GitHub doesn't answer. Asked again once an hour. */
export async function getRelease(): Promise<Release | null> {
    try {
        const response = await fetch(LATEST, { headers: { Accept: 'application/vnd.github+json' }, next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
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
    } catch {
        return null;
    }
}
