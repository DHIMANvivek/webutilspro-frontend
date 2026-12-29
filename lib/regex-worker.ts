export interface RegexMatch {
    at: number;
    text: string;
    /** Numbered groups first, then named ones. Undefined when a group took no part. */
    groups: [name: string, value: string | undefined][];
}

export interface RegexRun {
    matches: RegexMatch[];
    /** More matches exist than are listed. */
    more: boolean;
    replaced: string | null;
}

/** Runs inside a worker, so a pattern that never finishes can't freeze the page. Must not use anything from outside. */
function work(scope: { onmessage: unknown; postMessage: (message: unknown) => void }) {
    scope.onmessage = (event: MessageEvent<{ pattern: string; flags: string; text: string; replacement: string | null }>) => {
        const { pattern, flags, text, replacement } = event.data;
        const limit = 2000;
        const matches: RegexMatch[] = [];
        const regex = new RegExp(pattern, flags);
        const isGlobal = /[gy]/.test(flags);
        let match: RegExpExecArray | null;
        while (matches.length <= limit && (match = regex.exec(text))) {
            const names = Object.entries(match.groups ?? {});
            const numbered = match.slice(1).map((value, i): [string, string | undefined] => [String(i + 1), value]);
            matches.push({ at: match.index, text: match[0], groups: names.length === numbered.length ? names : [...numbered, ...names] });
            if (!isGlobal) break;
            if (match[0] === '') regex.lastIndex += /[uv]/.test(flags) && (text.codePointAt(regex.lastIndex) ?? 0) > 0xffff ? 2 : 1;
        }
        regex.lastIndex = 0;
        scope.postMessage({ matches: matches.slice(0, limit), more: matches.length > limit, replaced: replacement === null ? null : text.replace(regex, replacement) });
    };
}

let worker: Worker | null = null;
let cancel: (() => void) | null = null;

const start = () => new Worker(URL.createObjectURL(new Blob([`(${work.toString()})(self)`], { type: 'text/javascript' })));

/** Runs one pattern and gives up after a second. A newer run cancels the one before it. */
export function runRegex(job: { pattern: string; flags: string; text: string; replacement: string | null }, limit = 1000): Promise<RegexRun | 'slow' | 'cancelled'> {
    cancel?.();
    worker ??= start();
    const current = worker;
    return new Promise((resolve, reject) => {
        const finish = (kill: boolean) => {
            clearTimeout(timer);
            cancel = null;
            current.onmessage = current.onerror = null;
            if (kill) { current.terminate(); if (worker === current) worker = null; }
        };
        const timer = setTimeout(() => { finish(true); resolve('slow'); }, limit);
        cancel = () => { finish(true); resolve('cancelled'); };
        current.onmessage = (event) => { finish(false); resolve(event.data); };
        current.onerror = (event) => { event.preventDefault(); finish(true); reject(new Error(event.message.replace(/^Uncaught (?:SyntaxError: )?/, ''))); };
        current.postMessage(job);
    });
}
