// Finds secrets and personal details in text and swaps each one for a label.
// The same value always gets the same label, so the text still makes sense.

export type RedactGroup = 'keys' | 'passwords' | 'emails' | 'addresses' | 'cards' | 'phones' | 'names';

export const REDACT_GROUPS: [RedactGroup, string][] = [
    ['keys', 'API keys and tokens'],
    ['passwords', 'Passwords'],
    ['emails', 'Email addresses'],
    ['addresses', 'IP addresses'],
    ['cards', 'Card and bank numbers'],
    ['phones', 'Phone numbers'],
    ['names', 'User names in file paths'],
];

interface Rule {
    group: RedactGroup;
    label: string;
    pattern: RegExp;
    /** Which capture group holds the secret. The whole match when left out. */
    part?: number;
    accept?: (value: string) => boolean;
}

const luhn = (digits: string) => {
    let sum = 0;
    for (let i = 0; i < digits.length; i++) {
        let n = Number(digits[digits.length - 1 - i]);
        if (i % 2) n = n * 2 > 9 ? n * 2 - 9 : n * 2;
        sum += n;
    }
    return sum % 10 === 0;
};

const iban = (value: string) => {
    const text = value.replace(/\s/g, '');
    const digits = (text.slice(4) + text.slice(0, 4)).replace(/[A-Z]/g, (char) => String(char.charCodeAt(0) - 55));
    return text.length >= 15 && text.length <= 34 && Array.from(digits).reduce((rest, digit) => (rest * 10 + Number(digit)) % 97, 0) === 1;
};

/** Placeholders and code, such as ${API_KEY}, <your-key> or process.env.KEY, aren't secrets. */
const isReal = (value: string) => value.length >= 4 && !/^(?:\$\{?|<|\{\{|%|\*+$|x+$|\.+$|process\.env|os\.environ|env\(|null$|none$|undefined$|true$|false$|required$|string$|your|example$|changeme$|\[[A-Z])/i.test(value);

const publicAddress = (value: string) => !/^(?:0\.0\.0\.0|127\.|255\.255\.)/.test(value) && value.split('.').every((part) => Number(part) <= 255);

const RULES: Rule[] = [
    { group: 'keys', label: 'PRIVATE_KEY', pattern: /-----BEGIN [A-Z ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY(?: BLOCK)?-----/g },
    { group: 'keys', label: 'TOKEN', pattern: /\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]*/g },
    { group: 'keys', label: 'AWS_KEY', pattern: /\b(?:AKIA|ASIA|AROA|AIDA)[A-Z0-9]{16}\b/g },
    { group: 'keys', label: 'API_KEY', pattern: /\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{8,}|\bwhsec_[A-Za-z0-9+/=]{16,}/g },
    { group: 'keys', label: 'API_KEY', pattern: /\bsk-(?:ant-|proj-|svcacct-|or-v1-)?[A-Za-z0-9_-]{16,}/g },
    { group: 'keys', label: 'API_KEY', pattern: /\bAIza[\w-]{35}|\bya29\.[\w-]{20,}|\bGOCSPX-[\w-]{20,}/g },
    { group: 'keys', label: 'TOKEN', pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|glpat-[\w-]{20,}|npm_[A-Za-z0-9]{30,}|hf_[A-Za-z0-9]{30,}|dop_v1_[a-f0-9]{64}|shp(?:at|ss|ca)_[a-fA-F0-9]{32})/g },
    { group: 'keys', label: 'TOKEN', pattern: /\bxox[abeoprs]-[\w-]{10,}|\bxapp-[\w-]{10,}/g },
    { group: 'keys', label: 'WEBHOOK_URL', pattern: /https:\/\/(?:hooks\.slack\.com\/services|discord(?:app)?\.com\/api\/webhooks)\/[\w/-]+/g },
    { group: 'keys', label: 'API_KEY', pattern: /\bSG\.[\w-]{16,}\.[\w-]{16,}|\bkey-[a-f0-9]{32}\b|\b(?:AC|SK)[a-f0-9]{32}\b/g },
    { group: 'keys', label: 'TOKEN', pattern: /\b(?:Bearer|Token)\s+([A-Za-z0-9._~+/=-]{12,})/gi, part: 1, accept: isReal },
    { group: 'passwords', label: 'PASSWORD', pattern: /\bBasic\s+([A-Za-z0-9+/]{8,}={0,2})/g, part: 1 },
    { group: 'passwords', label: 'PASSWORD', pattern: /\b[a-z][a-z0-9+.-]{0,30}:\/\/[^\s:/@]+:([^\s@/]+)@/gi, part: 1, accept: isReal },
    { group: 'passwords', label: 'PASSWORD', pattern: /["']?\b[\w.-]{0,40}(?:password|passwd|passphrase|pwd)["']?\s*(?:=>|[:=])\s*(?:"([^"\n]+)"|'([^'\n]+)'|([^\s"',;&]+))/gi, accept: isReal },
    { group: 'keys', label: 'SECRET', pattern: /["']?\b[\w.-]{0,40}(?:secret(?!ar)|token|api[_-]?key|access[_-]?key|private[_-]?key|client[_-]?key|auth[_-]?key|encryption[_-]?key|signature|credential)[\w-]{0,40}["']?\s*(?:=>|[:=])\s*(?:"([^"\n]{8,})"|'([^'\n]{8,})'|([^\s"',;&]{8,}))/gi, accept: isReal },
    { group: 'keys', label: 'SESSION', pattern: /\b(?:session(?:id)?|sid|phpsessid|jsessionid|connect\.sid)=([^\s;"']{8,})/gi, part: 1, accept: isReal },
    { group: 'emails', label: 'EMAIL', pattern: /(?<![\w.%+-])[\w.%+-]{1,64}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g },
    { group: 'cards', label: 'IBAN', pattern: /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/g, accept: iban },
    { group: 'cards', label: 'CARD', pattern: /\b(?:\d[ -]?){12,18}\d\b/g, accept: (value) => { const digits = value.replace(/\D/g, ''); return /^(?:4|5[1-5]|2[2-7]|3[47]|6(?:011|5)|35|3[068])/.test(digits) && !/^(\d)\1+$/.test(digits) && luhn(digits); } },
    { group: 'addresses', label: 'IP', pattern: /(?<![\w.])(?:\d{1,3}\.){3}\d{1,3}(?!\w|\.\d)/g, accept: publicAddress },
    { group: 'addresses', label: 'IP', pattern: /(?<![\w:])(?:(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|(?:[0-9a-f]{1,4}:){1,6}(?::[0-9a-f]{1,4}){1,6}|(?:[0-9a-f]{1,4}:){2,7}:)(?![\w:])/gi, accept: (value) => /\d/.test(value) && /[0-9a-f]{3}/i.test(value) },
    { group: 'addresses', label: 'MAC', pattern: /\b(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}\b/gi },
    { group: 'phones', label: 'PHONE', pattern: /(?<![\w.+-])(?:\+\d{1,3}[ .-]?)?(?:\(\d{2,4}\)[ .-]?)?\d{2,5}(?:[ .-]\d{2,5}){1,3}(?!\w|[.-]\d)/g, accept: (value) => { const digits = value.replace(/\D/g, ''); return digits.length >= 9 && digits.length <= 15 && (/^\+|\(/.test(value) || /^\d{3}[ .-]\d{3}[ .-]\d{4}$/.test(value)); } },
    { group: 'phones', label: 'PHONE', pattern: /(?<![\w+])\+[1-9]\d{0,2}(?:[ .\/()-]{0,2}\d){6,13}(?![\w])/g, accept: (value) => { const digits = value.replace(/\D/g, '').length; return digits >= 9 && digits <= 15; } },
    { group: 'phones', label: 'PHONE', pattern: /(?<![\w.+-])\(0\d{1,4}\) ?\d{3,9}(?:[ -]\d{1,5})?(?!\w)/g, accept: (value) => value.replace(/\D/g, '').length >= 8 },
    { group: 'names', label: 'USER', pattern: /(?:\/home\/|\/Users\/|\b[A-Z]:\\{1,2}Users\\{1,2})([^\s/\\"':;,)]+)/g, part: 1, accept: (value) => !/^(?:runner|ubuntu|root|node|app|user|vscode|circleci|ec2-user|Public|Shared|Default)$/.test(value) && !value.startsWith('[') },
];

export interface Found {
    group: RedactGroup;
    label: string;
    value: string;
    count: number;
}

export interface Redaction {
    text: string;
    found: Found[];
}

/** `skip` holds values the reader chose to keep. */
export function redact(input: string, groups: Set<RedactGroup>, skip: Set<string> = new Set()): Redaction {
    // Collect every hit first. Earlier rules win where two overlap.
    const taken: { from: number; to: number; rule: Rule; value: string }[] = [];
    for (const rule of RULES) {
        if (!groups.has(rule.group)) continue;
        for (const match of Array.from(input.matchAll(rule.pattern))) {
            const value = rule.part !== undefined ? match[rule.part] : match.slice(1).find((part) => part !== undefined) ?? match[0];
            if (!value || skip.has(value) || (rule.accept && !rule.accept(value))) continue;
            const from = match.index! + match[0].lastIndexOf(value);
            const to = from + value.length;
            if (!taken.some((hit) => from < hit.to && to > hit.from)) taken.push({ from, to, rule, value });
        }
    }
    taken.sort((a, b) => a.from - b.from);

    const found = new Map<string, Found>();
    const counts: Record<string, number> = {};
    let text = '';
    let at = 0;
    for (const { from, to, rule, value } of taken) {
        const key = value.toLowerCase();
        let item = found.get(key);
        if (!item) {
            counts[rule.label] = (counts[rule.label] ?? 0) + 1;
            item = { group: rule.group, label: `[${rule.label}_${counts[rule.label]}]`, value, count: 0 };
            found.set(key, item);
        }
        item.count++;
        text += input.slice(at, from) + item.label;
        at = to;
    }
    return { text: text + input.slice(at), found: Array.from(found.values()) };
}

/** Puts the real values back, for example into an answer you got from a chatbot. */
export function restore(text: string, found: Found[]) {
    return found.reduce((result, { label, value }) => result.split(label).join(value), text);
}
