import { base64ToBytes, bytesToBase64, bytesToText, toUrlSafe } from './base64';

export interface Jwt {
    header: Record<string, unknown>;
    payload: Record<string, unknown>;
    /** The first two parts, which is what gets signed. */
    signed: string;
    signature: string;
}

function readPart(part: string, name: string): Record<string, unknown> {
    let text: string | null;
    try {
        text = bytesToText(base64ToBytes(part));
    } catch (error) {
        throw new Error(`The ${name} isn't valid Base64. ${(error as Error).message}`);
    }
    try {
        const value = JSON.parse(text ?? '');
        if (typeof value === 'object' && value !== null) return value;
    } catch {
        // Falls through to the message below.
    }
    throw new Error(`The ${name} doesn't contain JSON. Check that the whole token was copied.`);
}

export function decodeJwt(input: string): Jwt {
    const token = input.trim().replace(/^(?:Authorization:\s*)?Bearer\s+/i, '').replace(/^["']|["']$/g, '').replace(/\s+/g, '');
    const parts = token.split('.');
    if (parts.length === 5) throw new Error('This token has five parts, so it is encrypted (a JWE). Its contents can only be read with the key.');
    if (parts.length !== 3) throw new Error(`A JWT has three parts with dots between them. This one has ${parts.length}.`);
    return { header: readPart(parts[0], 'header'), payload: readPart(parts[1], 'payload'), signed: `${parts[0]}.${parts[1]}`, signature: parts[2] };
}

export const CLAIMS: Record<string, string> = {
    iss: 'Who issued it', sub: 'Who it is about', aud: 'Who it is meant for', exp: 'Expires', nbf: 'Not valid before', iat: 'Issued', jti: 'Token ID',
    azp: 'App it was issued to', scope: 'What it allows', scp: 'What it allows', auth_time: 'When they signed in', nonce: 'One-time value', sid: 'Session',
};

const hashOf = (alg: string) => `SHA-${alg.slice(2)}`;

export async function signHmac(alg: string, secret: string | Uint8Array<ArrayBuffer>, data: string) {
    const encoder = new TextEncoder();
    const given = typeof secret === 'string' ? encoder.encode(secret) : secret;
    // WebCrypto refuses an empty key. HMAC pads keys with zeros, so one zero byte gives the same result.
    const bytes = given.length ? given : new Uint8Array(1);
    const key = await crypto.subtle.importKey('raw', bytes, { name: 'HMAC', hash: hashOf(alg) }, false, ['sign']);
    return toUrlSafe(bytesToBase64(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(data)))));
}

/** Checks the signature with a shared secret (HS) or a public key in PEM or JWK form (RS, PS, ES). */
export async function verifyJwt(jwt: Jwt, key: string): Promise<boolean> {
    const alg = String(jwt.header.alg);
    if (/^HS(256|384|512)$/.test(alg)) return (await signHmac(alg, key, jwt.signed)) === jwt.signature;
    const kind = alg.slice(0, 2);
    if (!/^(RS|PS|ES)(256|384|512)$/.test(alg)) throw new Error(`This page can't check ${alg} signatures.`);

    const curve = { ES256: 'P-256', ES384: 'P-384', ES512: 'P-521' }[alg];
    const algorithm = kind === 'ES' ? { name: 'ECDSA', namedCurve: curve! } : { name: kind === 'RS' ? 'RSASSA-PKCS1-v1_5' : 'RSA-PSS', hash: hashOf(alg) };
    let publicKey: CryptoKey;
    try {
        if (key.trim().startsWith('{')) publicKey = await crypto.subtle.importKey('jwk', { ...JSON.parse(key), key_ops: ['verify'], use: undefined }, algorithm, false, ['verify']);
        else publicKey = await crypto.subtle.importKey('spki', base64ToBytes(key.replace(/-----[^-]+-----/g, '')), algorithm, false, ['verify']);
    } catch {
        throw new Error(`That isn't a public key for ${alg}. Paste the block that starts with -----BEGIN PUBLIC KEY----- or a JWK.`);
    }
    const how = kind === 'ES' ? { name: 'ECDSA', hash: hashOf(alg) } : kind === 'PS' ? { name: 'RSA-PSS', saltLength: Number(alg.slice(2)) / 8 } : algorithm;
    return crypto.subtle.verify(how, publicKey, base64ToBytes(jwt.signature), new TextEncoder().encode(jwt.signed));
}

export interface Finding {
    level: 'bad' | 'warn' | 'good';
    title: string;
    text: string;
}

const DAY = 86400;
const PRIVATE_NAMES = /pass(?:word|wd)|secret|ssn|social.?security|credit|card|cvv|iban|account.?number|birth|dob|phone|address|salary|medical|passport|aadhaar|pan.?number/i;

export const describeSeconds = (seconds: number) => {
    const units: [number, string][] = [[365 * DAY, 'year'], [30 * DAY, 'month'], [DAY, 'day'], [3600, 'hour'], [60, 'minute'], [1, 'second']];
    const [size, name] = units.find(([length]) => Math.abs(seconds) >= length) ?? units[5];
    const count = Math.round(Math.abs(seconds) / size);
    return `${count} ${name}${count === 1 ? '' : 's'}`;
};

/** Everything that can be judged from the token alone. The secret itself is tested separately. */
export function auditClaims({ header, payload, signature }: Jwt, now = Date.now() / 1000): Finding[] {
    const findings: Finding[] = [];
    const alg = String(header.alg ?? '');
    if (/^none$/i.test(alg) || !signature) {
        findings.push({ level: 'bad', title: 'It isn\'t signed', text: 'Anyone can change this token and nobody can tell. Your server must refuse tokens with alg "none" or without a signature.' });
    } else if (/^HS/.test(alg)) {
        findings.push({ level: 'good', title: `Signed with ${alg}`, text: 'One shared secret both signs and checks. That is fine inside one app, as long as the secret is long and random.' });
    } else if (/^(RS|PS|ES|Ed)/.test(alg)) {
        findings.push({ level: 'good', title: `Signed with ${alg}`, text: 'A private key signs and a public key checks, so services that only check tokens can\'t make them.' });
    } else {
        findings.push({ level: 'warn', title: `Unusual algorithm: ${alg || 'missing'}`, text: 'Check that your library really supports it, and that your server only accepts the algorithm you chose.' });
    }

    const exp = Number(payload.exp), iat = Number(payload.iat);
    if (payload.exp === undefined) {
        findings.push({ level: 'bad', title: 'It never expires', text: 'There is no exp claim. If this token leaks, it works until you change the secret.' });
    } else if (exp > 1e11) {
        findings.push({ level: 'bad', title: 'The expiry is in milliseconds', text: `exp must be in seconds. Read as seconds, this token expires in the year ${Math.round(1970 + exp / 31556952).toLocaleString('en')}.` });
    } else {
        const lifetime = exp - (payload.iat === undefined ? now : iat);
        if (exp < now) findings.push({ level: 'good', title: 'It has expired', text: `It stopped working ${describeSeconds(now - exp)} ago.` });
        findings.push(lifetime > 30 * DAY
            ? { level: 'warn', title: `It is valid for ${describeSeconds(lifetime)}`, text: 'That is a long time for a stolen token to keep working. Access tokens usually last 5 to 60 minutes, with a refresh token to get a new one.' }
            : { level: 'good', title: `It is valid for ${describeSeconds(lifetime)}`, text: 'It has an end date, so a leaked token stops working by itself.' });
    }

    const names = Object.keys(payload).filter((name) => PRIVATE_NAMES.test(name));
    if (names.length) findings.push({ level: 'bad', title: `Private data inside: ${names.join(', ')}`, text: 'A JWT is signed, not hidden. Anyone who holds the token can read these values, as you can here.' });
    else if (Object.values(payload).some((value) => typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(value))) findings.push({ level: 'warn', title: 'It contains an email address', text: 'Everyone who can see the token can read it. An ID in sub is usually enough.' });

    if (header.jku || header.x5u || header.jwk) findings.push({ level: 'warn', title: 'The header says where to find the key', text: 'Your server must not trust jku, x5u or jwk from the token itself. An attacker can point them at their own key.' });
    if (payload.aud === undefined && payload.iss === undefined) findings.push({ level: 'warn', title: 'No issuer or audience', text: 'With iss and aud you can refuse tokens that were made for another app or for your test server.' });
    return findings;
}

/** A fresh token for the Example buttons, so that its dates make sense. */
export async function exampleJwt(payload: Record<string, unknown>, secret: string) {
    const part = (value: unknown) => toUrlSafe(bytesToBase64(new TextEncoder().encode(JSON.stringify(value))));
    const now = Math.floor(Date.now() / 1000);
    const signed = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ ...payload, iat: now })}`;
    return `${signed}.${await signHmac('HS256', secret, signed)}`;
}
