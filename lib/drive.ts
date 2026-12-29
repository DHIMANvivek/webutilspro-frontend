// Uploads from the browser straight to the reader's own Google Drive.

interface TokenReply { access_token?: string; expires_in?: number; error?: string }
interface GoogleAccounts { accounts: { oauth2: { initTokenClient: (options: { client_id: string; scope: string; callback: (reply: TokenReply) => void; error_callback: (error: { type: string }) => void }) => { requestAccessToken: () => void } } } }

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
/** Only covers files that this site creates. It can't list, open or change anything else. */
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const google = () => (globalThis as { google?: GoogleAccounts }).google;

let script: Promise<void> | undefined;
export const loadSignIn = () => (script ??= new Promise<void>((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = 'https://accounts.google.com/gsi/client';
    tag.onload = () => resolve();
    tag.onerror = () => { script = undefined; tag.remove(); reject(new Error('Google\'s sign-in could not be loaded. An ad blocker may be stopping it.')); };
    document.head.append(tag);
}));

let token: { value: string; until: number } | undefined;
export const signedIn = () => Boolean(token && token.until > Date.now());
export const signOut = () => { token = undefined; };

/** Opens Google's own window. Call it from a click, or the browser blocks the window. */
export async function signIn(): Promise<void> {
    if (signedIn()) return;
    await loadSignIn();
    await new Promise<void>((resolve, reject) => google()!.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPE,
        callback: ({ access_token: value, expires_in: seconds = 3600 }) => {
            if (!value) return reject(new Error('Google did not give access, so nothing was uploaded.'));
            token = { value, until: Date.now() + (Number(seconds) - 60) * 1000 };
            resolve();
        },
        error_callback: ({ type }) => reject(new Error(type === 'popup_failed_to_open' ? 'Your browser blocked Google\'s window. Allow pop-ups for this page and try again.' : 'Google\'s window was closed before you signed in.')),
    }).requestAccessToken());
}

const DOCUMENT = ['application/vnd.google-apps.document', 'Google Docs'] as const;
const SHEET = ['application/vnd.google-apps.spreadsheet', 'Google Sheets'] as const;
const SLIDES = ['application/vnd.google-apps.presentation', 'Google Slides'] as const;
const EDITABLE: Record<string, readonly [string, string]> = { doc: DOCUMENT, docx: DOCUMENT, odt: DOCUMENT, rtf: DOCUMENT, txt: DOCUMENT, html: DOCUMENT, xls: SHEET, xlsx: SHEET, ods: SHEET, csv: SHEET, tsv: SHEET, ppt: SLIDES, pptx: SLIDES, odp: SLIDES };
const extension = (name: string) => name.match(/\.([^.]+)$/)?.[1].toLowerCase() ?? '';
/** What Drive can turn a file into, going by its extension. */
export const editableAs = (name: string) => EDITABLE[extension(name)]?.[1];

export interface DriveFile { id: string; name: string; webViewLink: string }

const explain = (status: number) => {
    if (status === 401) return 'The sign-in has run out. Upload again to renew it.';
    if (status === 403) return 'Google Drive refused the file. Your Drive may be full.';
    return 'Google Drive did not accept the file. Try again in a moment.';
};

export async function upload(file: File, { convert, share, onProgress }: { convert: boolean; share: boolean; onProgress: (part: number) => void }): Promise<DriveFile> {
    const target = convert ? EDITABLE[extension(file.name)]?.[0] : undefined;
    const authorization = { Authorization: `Bearer ${token?.value}` };
    const type = file.type || 'application/octet-stream';
    const start = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,webViewLink', {
        method: 'POST',
        headers: { ...authorization, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': type, 'X-Upload-Content-Length': String(file.size) },
        body: JSON.stringify(target ? { name: file.name.replace(/\.[^.]+$/, ''), mimeType: target } : { name: file.name }),
    });
    const session = start.headers.get('Location');
    if (!start.ok || !session) {
        if (start.status === 401) signOut();
        throw new Error(explain(start.status));
    }
    // fetch can't report how far an upload is, so this part uses the older way.
    const saved = await new Promise<DriveFile>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open('PUT', session);
        request.setRequestHeader('Content-Type', type);
        request.upload.onprogress = ({ loaded, total }) => onProgress(total ? loaded / total : 0);
        request.onload = () => (request.status < 300 ? resolve(JSON.parse(request.responseText)) : reject(new Error(explain(request.status))));
        request.onerror = () => reject(new Error('The connection was lost during the upload.'));
        request.send(file);
    });
    if (share) {
        const shared = await fetch(`https://www.googleapis.com/drive/v3/files/${saved.id}/permissions`, { method: 'POST', headers: { ...authorization, 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'reader', type: 'anyone' }) });
        if (!shared.ok) throw new Error('The file is in your Drive, but it could not be shared. Your workplace may not allow that.');
    }
    return saved;
}
