// Reads the recent history of a project and says how clear its commit messages are.

export interface Commit { id: string; author: string; date: string; message: string; link?: string; merge: boolean }
export interface PullRequest { number: number; title: string; link: string; opened: string; merged: string | null; closed: string | null }
export interface History { name: string; link?: string; about?: string; commits: Commit[]; pulls?: { closed: PullRequest[]; open: PullRequest[]; word: string } }

export class GitError extends Error {}

/* ---------- where the history comes from ---------- */

export function readAddress(text: string): { host: 'github' | 'gitlab'; path: string } {
    const clean = text.trim().replace(/^git@([^:]+):/, 'https://$1/').replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/[?#].*$/, '').replace(/\.git$/, '').replace(/\/+$/, '');
    const parts = clean.split('/').filter(Boolean);
    if (/^gitlab\.com$/i.test(parts[0])) {
        const end = parts.indexOf('-');
        const path = parts.slice(1, end < 0 ? undefined : end);
        if (path.length >= 2) return { host: 'gitlab', path: path.join('/') };
    } else if (/^github\.com$/i.test(parts[0])) {
        if (parts.length >= 3) return { host: 'github', path: parts.slice(1, 3).join('/') };
    } else if (parts.length === 2 && !parts[0].includes('.')) return { host: 'github', path: parts.join('/') };
    throw new GitError('Write a project as owner/name, such as facebook/react, or paste its GitHub or GitLab address.');
}

async function get<T>(url: string, host: string): Promise<T> {
    let response: Response;
    const ask = () => fetch(url, { headers: { Accept: 'application/json' } });
    // A second try saves the whole report when one of its five requests gets lost.
    try { response = await ask().catch(() => new Promise((next) => setTimeout(next, 700)).then(ask)); } catch { throw new GitError(`${host} could not be reached. Check your connection, or switch off a blocker for this page.`); }
    if (response.ok) return response.json();
    if ((response.status === 403 || response.status === 429) && (response.headers.get('x-ratelimit-remaining') === '0' || response.status === 429)) {
        const reset = Number(response.headers.get('x-ratelimit-reset') ?? response.headers.get('ratelimit-reset'));
        throw new GitError(`${host} allows only a small number of requests per hour without an account, and yours are used up.${reset ? ` It works again at ${new Date(reset * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.` : ''} Until then you can paste the output of git log.`);
    }
    if (response.status === 404) throw new GitError('There is no public project with this name. For a private one, paste the output of git log.');
    if (response.status === 409) throw new GitError('This project has no commits yet.');
    throw new GitError(`${host} answered with an error (${response.status}). Try again in a moment.`);
}

type Github = { commits: { sha: string; html_url: string; commit: { message: string; author: { name: string; date: string } | null }; parents: unknown[]; author: { login: string } | null }[]; pull: { number: number; title: string; html_url: string; created_at: string; merged_at: string | null; closed_at: string | null; draft?: boolean } };
type Gitlab = { commits: { short_id: string; web_url: string; message: string; author_name: string; authored_date: string; parent_ids: string[] }[]; merge: { iid: number; title: string; web_url: string; created_at: string; merged_at: string | null; closed_at: string | null; state: string } };

export async function loadHistory(text: string): Promise<History> {
    const { host, path } = readAddress(text);
    if (host === 'github') {
        const base = `https://api.github.com/repos/${path}`;
        const about = await get<{ full_name: string; html_url: string; description: string | null }>(base, 'GitHub');
        const [first, second, closed, open] = await Promise.all([
            get<Github['commits']>(`${base}/commits?per_page=100`, 'GitHub'), get<Github['commits']>(`${base}/commits?per_page=100&page=2`, 'GitHub'),
            get<Github['pull'][]>(`${base}/pulls?state=closed&sort=updated&direction=desc&per_page=100`, 'GitHub'), get<Github['pull'][]>(`${base}/pulls?state=open&sort=created&direction=asc&per_page=100`, 'GitHub'),
        ]);
        const pull = (item: Github['pull']): PullRequest => ({ number: item.number, title: item.title, link: item.html_url, opened: item.created_at, merged: item.merged_at, closed: item.closed_at });
        return {
            name: about.full_name, link: about.html_url, about: about.description ?? undefined,
            commits: [...first, ...second].map(({ sha, html_url, commit, parents, author }) => ({ id: sha.slice(0, 7), link: html_url, message: commit.message, author: commit.author?.name || author?.login || 'Unknown', date: commit.author?.date ?? '', merge: parents.length > 1 })),
            pulls: { closed: closed.map(pull), open: open.map(pull), word: 'pull requests' },
        };
    }
    const base = `https://gitlab.com/api/v4/projects/${encodeURIComponent(path)}`;
    const about = await get<{ path_with_namespace: string; web_url: string; description: string | null }>(base, 'GitLab');
    const quiet = async (url: string) => { try { return await get<Gitlab['merge'][]>(url, 'GitLab'); } catch { return []; } }; // Some projects hide them.
    const [first, second, merged, closed, open] = await Promise.all([
        get<Gitlab['commits']>(`${base}/repository/commits?per_page=100`, 'GitLab'), get<Gitlab['commits']>(`${base}/repository/commits?per_page=100&page=2`, 'GitLab'),
        quiet(`${base}/merge_requests?state=merged&order_by=updated_at&per_page=100`), quiet(`${base}/merge_requests?state=closed&order_by=updated_at&per_page=50`), quiet(`${base}/merge_requests?state=opened&order_by=created_at&sort=asc&per_page=100`),
    ]);
    const merge = (item: Gitlab['merge']): PullRequest => ({ number: item.iid, title: item.title, link: item.web_url, opened: item.created_at, merged: item.merged_at, closed: item.merged_at ?? item.closed_at });
    return {
        name: about.path_with_namespace, link: about.web_url, about: about.description ?? undefined,
        commits: [...first, ...second].map((item) => ({ id: item.short_id, link: item.web_url, message: item.message, author: item.author_name, date: item.authored_date, merge: item.parent_ids.length > 1 })),
        pulls: merged.length + closed.length + open.length ? { closed: [...merged, ...closed].map(merge), open: open.map(merge), word: 'merge requests' } : undefined,
    };
}

/** Reads what `git log` or `git log --oneline` prints. */
export function readLog(text: string): History {
    const commits: Commit[] = [];
    if (/^commit [0-9a-f]{7,40}/m.test(text)) {
        for (const block of text.split(/^(?=commit [0-9a-f]{7,40})/m)) {
            const id = block.match(/^commit ([0-9a-f]{7,40})/)?.[1];
            if (!id) continue;
            const [head, ...rest] = block.split(/\r?\n\r?\n/);
            const message = rest.join('\n\n').split(/\r?\n/).filter((line) => /^ {4}|^$/.test(line)).map((line) => line.slice(4)).join('\n').trim();
            const date = new Date(head.match(/^(?:Author)?Date:\s+(.+)$/m)?.[1] ?? '');
            commits.push({ id: id.slice(0, 7), author: head.match(/^Author:\s+(.*?)\s*(?:<.*)?$/m)?.[1] ?? 'Unknown', date: Number.isNaN(date.getTime()) ? '' : date.toISOString(), message, merge: /^Merge: /m.test(head) });
        }
    } else {
        for (const line of text.split(/\r?\n/)) {
            const match = line.match(/^[*|\\/ ]*([0-9a-f]{7,40}) (?:\([^)]*\) )?(.+)$/);
            if (match) commits.push({ id: match[1].slice(0, 7), author: '', date: '', message: match[2], merge: /^Merge (?:branch|pull request|remote-tracking|tag|commit)/.test(match[2]) });
        }
    }
    if (!commits.length) throw new GitError('There are no commits in this text. Run git log -200 in your project and paste everything it prints.');
    return { name: 'Your project', commits };
}

/* ---------- what it says ---------- */

const VAGUE = /^(?:wip|temp|tmp|test(?:ing|s)?|asdf\w*|fix(?:e[sd]|ing)?|bug ?fix(?:es)?|fix(?:e[sd])? (?:bugs?|it|stuff|things|typos?|tests?|build|lint(?:ing)?|errors?|issues?)|updat(?:e[sd]?|ing)|updated? (?:files?|code|stuff|things)|changes?|change|stuff|things|misc|various|minor|minor (?:changes?|fix(?:es)?|updates?)|cleanup|clean up|refactor(?:ing)?|more|again|oops|done|commit|save|\.+|-+|[\w./-]+\.\w{1,5}|(?:update|create|add|delete) [\w./-]+\.\w{1,5})[.!]*$/i;
const PREFIX = /^(?:(?:feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert|wip)(?:\([^)]*\))?!?: ?|\[[^\]]+\]:? ?|[A-Z][A-Z\d]+-\d+:? ?|[\w./*-]{1,30}(?:, [\w./*-]{1,30})*: )+/;
const NOT_IMPERATIVE = /^(?:added|adds|adding|fixed|fixes|fixing|updated|updates|updating|removed|removes|removing|changed|changes|changing|created|creates|creating|improved|improves|improving|implemented|implements|implementing|renamed|renames|renaming|moved|moves|moving|refactored|refactors|refactoring|deleted|deletes|deleting|made|makes|making|used|uses|using|allowed|allows|allowing|replaced|replaces|replacing|bumped|bumps|bumping|cleaned|corrected|corrects|enabled|enables|enabling|disabled|disables|disabling|handled|handles|handling|introduced|introduces|introducing|merged|modified|modifies|moved|prevented|prevents|reverted|reverts|supported|supports|supporting|switched|switches|switching|tested|updated|upgraded|upgrades|upgrading)\b/i;
export const CONVENTIONAL = /^(?:feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(?:\([^)]*\))?!?: /;

export const RULES = {
    vague: { cost: 45, good: 'say what changed', bad: 'Says too little', help: '“fix” or “update” tells nobody what happened. Name the thing that changed.' },
    long: { cost: 20, good: 'fit in one line', bad: 'Subject longer than 72 characters', help: 'git log, GitHub and mail cut off the first line after about 72 characters. The rest belongs below an empty line.' },
    form: { cost: 15, good: 'start with a command', bad: 'Not written as a command', help: 'Git writes “Merge” and “Revert” itself, so “Add search” fits better than “Added search” or “Adding search”.' },
    gap: { cost: 15, good: 'keep the first line apart', bad: 'No empty line after the subject', help: 'Without it, Git takes the whole text for the subject.' },
    dot: { cost: 5, good: 'have no full stop', bad: 'Ends with a full stop', help: 'The first line is a title, and titles have none.' },
} as const;
export type Rule = keyof typeof RULES;

export interface Scored extends Commit { subject: string; body: string; score: number; broken: Rule[] }

export function scoreCommit(commit: Commit): Scored {
    const lines = commit.message.trim().split(/\r?\n/);
    const subject = lines[0].trim();
    // GitHub adds " (#123)" when it squashes a pull request. The author didn't write that.
    const own = subject.replace(/ \((?:#|!)\d+\)$/, '').replace(/ \(cherry picked from .*\)$/, '');
    const plain = own.replace(PREFIX, '') || own;
    const broken: Rule[] = [];
    if (VAGUE.test(plain) || plain.split(/\s+/).length < 2) broken.push('vague');
    if (own.length > 72) broken.push('long');
    if (NOT_IMPERATIVE.test(plain) && !broken.includes('vague')) broken.push('form');
    if (lines.length > 1 && lines[1].trim()) broken.push('gap');
    if (/[^.]\.$/.test(own)) broken.push('dot');
    return { ...commit, subject, body: lines.slice(1).join('\n').trim(), broken, score: Math.max(0, 100 - broken.reduce((sum, rule) => sum + RULES[rule].cost, 0)) };
}

const isBot = ({ author, message }: Commit) => /\[bot\]|^(?:dependabot|renovate|github-actions|semantic-release|greenkeeper)|-bot$|^bot\b/i.test(author) || /^(?:chore\(deps\)|chore\(release\)|Bump \S+ from \S+ to)/.test(message);
const HOUR = 3_600_000;
export const median = (values: number[]) => { const sorted = [...values].sort((a, b) => a - b); const middle = Math.floor(sorted.length / 2); return sorted.length ? (sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2) : 0; };

export function report(history: History) {
    const written = history.commits.filter((commit) => !commit.merge && !isBot(commit)).map(scoreCommit);
    const total = written.length;
    const people = new Map<string, number>();
    history.commits.filter((commit) => commit.author && !isBot(commit)).forEach(({ author }) => people.set(author, (people.get(author) ?? 0) + 1));
    const authors = Array.from(people).sort((a, b) => b[1] - a[1]);
    const all = authors.reduce((sum, [, number]) => sum + number, 0);
    let half = 0;
    for (let sum = 0; half < authors.length && sum < all / 2; half++) sum += authors[half][1];

    const dates = history.commits.map(({ date }) => Date.parse(date)).filter((time) => !Number.isNaN(time)).sort((a, b) => a - b);
    const days = [0, 0, 0, 0, 0, 0, 0];
    dates.forEach((time) => { days[(new Date(time).getUTCDay() + 6) % 7] += 1; });

    const merged = history.pulls?.closed.filter((pull) => pull.merged) ?? [];
    const waits = merged.map((pull) => (Date.parse(pull.merged!) - Date.parse(pull.opened)) / HOUR);
    const steps: [string, number][] = [['an hour', 1], ['a day', 24], ['a week', 168], ['a month', 730], ['', Infinity]];

    return {
        commits: written, total, merges: history.commits.filter(({ merge }) => merge).length, bots: history.commits.filter((commit) => !commit.merge && isBot(commit)).length,
        score: total ? Math.round(written.reduce((sum, { score }) => sum + score, 0) / total) : 0,
        rules: (Object.keys(RULES) as Rule[]).map((rule) => ({ rule, share: total ? 1 - written.filter(({ broken }) => broken.includes(rule)).length / total : 1 })),
        body: total ? written.filter(({ body }) => body.replace(/^(?:co-authored-by|signed-off-by|reviewed-by|change-id|pr-url|refs?|fixes|closes):?.*$/gim, '').trim().length > 20).length / total : 0,
        conventional: total ? written.filter(({ subject }) => CONVENTIONAL.test(subject)).length / total : 0,
        authors, half, days, from: dates[0], to: dates.at(-1),
        pulls: history.pulls && {
            word: history.pulls.word, open: history.pulls.open, openMore: history.pulls.open.length >= 100, merged: merged.length, dropped: history.pulls.closed.length - merged.length, wait: median(waits),
            steps: steps.map(([label, limit], index) => ({ label: label ? `within ${label}` : 'later', count: waits.filter((hours) => hours <= limit && hours > (steps[index - 1]?.[1] ?? -1)).length })),
        },
    };
}
export type Report = ReturnType<typeof report>;

export function duration(hours: number) {
    if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
    if (hours < 1.05) return '1 hour';
    if (hours < 48) return `${+hours.toFixed(hours < 10 ? 1 : 0)} hours`;
    if (hours < 24 * 60) return `${Math.round(hours / 24)} days`;
    return hours < 24 * 730 ? `${Math.round(hours / 730)} months` : `${+(hours / 8766).toFixed(1)} years`;
}
