// Reads a curl command and writes the same request as code.

type Pair = [string, string];

export interface CurlRequest {
    method: string;
    url: string;
    headers: Pair[];
    /** Text sent as the body. */
    data?: string;
    /** A file sent as the body: -d @file, --data-binary @file or -T file. */
    file?: string;
    form?: { name: string; value: string; isFile: boolean }[];
    user?: Pair;
    insecure: boolean;
    timeout?: number;
    /** Options that change nothing in the code, or that need attention. */
    notes: string[];
}

/** Splits a command the way a shell does, including $'...' and Windows ^ escapes. */
export function splitCommand(command: string): string[] {
    let text = command.trim().replace(/^\$\s+/, '');
    // "Copy as cURL (cmd)" in Chrome escapes with ^ instead of \.
    if (/\^"|\^\r?\n/.test(text)) text = text.replace(/\^\r?\n/g, ' ').replace(/\^(.)/g, '$1');
    text = text.replace(/\\\r?\n/g, ' ');

    const words: string[] = [];
    let word: string | null = null;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (/\s/.test(char)) {
            if (word !== null) words.push(word);
            word = null;
        } else if (char === "'" || (char === '$' && text[i + 1] === "'")) {
            const ansi = char === '$';
            if (ansi) i++;
            let body = '';
            for (i++; i < text.length && text[i] !== "'"; i++) {
                if (ansi && text[i] === '\\') {
                    const rest = text.slice(i + 1);
                    const code = rest.match(/^(?:u([0-9a-fA-F]{1,4})|x([0-9a-fA-F]{1,2}))/);
                    if (code) { body += String.fromCharCode(parseInt(code[1] ?? code[2], 16)); i += code[0].length; }
                    else { body += ({ n: '\n', t: '\t', r: '\r' } as Record<string, string>)[rest[0]] ?? rest[0]; i++; }
                } else body += text[i];
            }
            if (i >= text.length) throw new Error("A single quote (') is opened but never closed.");
            word = (word ?? '') + body;
        } else if (char === '"') {
            let body = '';
            for (i++; i < text.length && text[i] !== '"'; i++) {
                if (text[i] === '\\' && /["\\$`]/.test(text[i + 1] ?? '')) body += text[++i];
                else body += text[i];
            }
            if (i >= text.length) throw new Error('A double quote (") is opened but never closed.');
            word = (word ?? '') + body;
        } else if (char === '\\') {
            word = (word ?? '') + (text[++i] ?? '');
        } else if (char === '|' || char === ';' || (char === '&' && word === null) || (char === '>' && word === null)) {
            break; // The rest is another command, such as "| jq".
        } else {
            word = (word ?? '') + char;
        }
    }
    if (word !== null) words.push(word);
    return words;
}

/** Encodes the way curl does for --data-urlencode: spaces become +. */
const formEncode = (text: string) => encodeURIComponent(text).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`).replace(/%20/g, '+');

/** Options that take a value. The short form maps to the long one. */
const WITH_VALUE: Record<string, string> = {
    X: 'request', H: 'header', d: 'data', F: 'form', u: 'user', A: 'user-agent', e: 'referer', b: 'cookie', o: 'output', m: 'max-time',
    x: 'proxy', T: 'upload-file', c: 'cookie-jar', w: 'write-out', E: 'cert', r: 'range', K: 'config', D: 'dump-header', U: 'proxy-user',
};
const LONG_WITH_VALUE = new Set([
    ...Object.values(WITH_VALUE), 'data-raw', 'data-ascii', 'data-binary', 'data-urlencode', 'json', 'form-string', 'url', 'connect-timeout',
    'cacert', 'capath', 'key', 'retry', 'retry-delay', 'retry-max-time', 'resolve', 'interface', 'oauth2-bearer', 'max-redirs', 'limit-rate', 'cert-type', 'ciphers', 'tls-max', 'aws-sigv4', 'variable', 'url-query',
]);
const NEEDS_ATTENTION = new Set(['proxy', 'cert', 'key', 'cacert', 'config', 'aws-sigv4', 'proxy-user', 'digest', 'ntlm', 'negotiate', 'resolve', 'interface', 'cookie-jar']);

export function parseCurl(command: string): CurlRequest {
    const words = splitCommand(command);
    if (!/^curl(\.exe)?$/i.test(words[0] ?? '')) throw new Error('This should start with curl.');

    const headers: Pair[] = [];
    const data: string[] = [];
    const form: NonNullable<CurlRequest['form']> = [];
    const notes: string[] = [];
    let method = '', url = '', file: string | undefined, user: Pair | undefined;
    let insecure = false, asQuery = false, isJson = false, head = false, upload = false;
    let timeout: number | undefined;

    const setUrl = (value: string) => {
        if (url) notes.push(`Only the first address was used. ${value} was left out.`);
        else url = value;
    };
    const addHeader = (line: string) => {
        const at = line.indexOf(':');
        if (at < 0) return;
        const value = line.slice(at + 1).trim();
        if (value) headers.push([line.slice(0, at).trim(), value]);
    };

    const apply = (name: string, value: string) => {
        switch (name) {
            case 'request': method = value.toUpperCase(); break;
            case 'header': addHeader(value); break;
            case 'data': case 'data-ascii': case 'data-binary':
                if (value.startsWith('@')) file = value.slice(1); else data.push(value);
                break;
            case 'data-raw': data.push(value); break;
            case 'json': isJson = true; if (value.startsWith('@')) file = value.slice(1); else data.push(value); break;
            case 'data-urlencode': {
                const at = value.indexOf('=');
                data.push(at < 0 ? formEncode(value) : `${value.slice(0, at)}${at ? '=' : ''}${formEncode(value.slice(at + 1))}`);
                break;
            }
            case 'form': case 'form-string': {
                const at = value.indexOf('=');
                const content = value.slice(at + 1);
                const isFile = name === 'form' && /^[@<]/.test(content);
                form.push({ name: value.slice(0, at), value: isFile ? content.slice(1).split(';')[0] : content, isFile });
                break;
            }
            case 'user': { const at = value.indexOf(':'); user = at < 0 ? [value, ''] : [value.slice(0, at), value.slice(at + 1)]; break; }
            case 'oauth2-bearer': headers.push(['Authorization', `Bearer ${value}`]); break;
            case 'user-agent': headers.push(['User-Agent', value]); break;
            case 'referer': headers.push(['Referer', value]); break;
            case 'range': headers.push(['Range', `bytes=${value}`]); break;
            case 'cookie':
                if (value.includes('=')) headers.push(['Cookie', value]);
                else notes.push(`-b ${value} reads cookies from a file. Add them to the Cookie header yourself.`);
                break;
            case 'upload-file': file = value; upload = true; break;
            case 'url': setUrl(value); break;
            case 'max-time': timeout = Number(value); break;
            default: if (NEEDS_ATTENTION.has(name)) notes.push(`--${name} isn't part of the code below. Set it up in your own project.`);
        }
    };

    const flag = (name: string) => {
        if (name === 'G' || name === 'get') asQuery = true;
        else if (name === 'I' || name === 'head') head = true;
        else if (name === 'k' || name === 'insecure') insecure = true;
        else if (NEEDS_ATTENTION.has(name)) notes.push(`--${name} isn't part of the code below. Set it up in your own project.`);
    };

    for (let i = 1; i < words.length; i++) {
        const word = words[i];
        if (word.startsWith('--')) {
            const name = word.slice(2);
            if (LONG_WITH_VALUE.has(name)) apply(name, words[++i] ?? '');
            else flag(name);
        } else if (word.startsWith('-') && word.length > 1) {
            // -sSLX POST and -XPOST are both allowed.
            for (let j = 1; j < word.length; j++) {
                const long = WITH_VALUE[word[j]];
                if (long) { apply(long, word.slice(j + 1) || (words[++i] ?? '')); break; }
                flag(word[j]);
            }
        } else setUrl(word);
    }

    if (!url) throw new Error('There is no web address in this command.');
    if (!/^[a-z][a-z\d+.-]*:\/\//i.test(url)) url = `http://${url}`;

    let body = data.length ? data.join('&') : undefined;
    if (asQuery && body !== undefined) {
        url += (url.includes('?') ? '&' : '?') + body;
        body = undefined;
    }
    const has = (name: string) => headers.some(([key]) => key.toLowerCase() === name);
    if (isJson) {
        if (!has('content-type')) headers.push(['Content-Type', 'application/json']);
        if (!has('accept')) headers.push(['Accept', 'application/json']);
    } else if ((body !== undefined || (file && !upload)) && !asQuery && !has('content-type')) {
        headers.push(['Content-Type', 'application/x-www-form-urlencoded']);
    }
    const sendsBody = body !== undefined || form.length > 0 || (file !== undefined && !asQuery);
    return {
        method: method || (head ? 'HEAD' : upload ? 'PUT' : sendsBody ? 'POST' : 'GET'),
        url, headers, data: body, file, form: form.length ? form : undefined, user, insecure, timeout, notes,
    };
}

/* ---------- writing code ---------- */

const js = (text: string) => `'${JSON.stringify(text).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")}'`;
const py = js;
const go = (text: string) => (text.includes('"') && !/[`\r]/.test(text) ? `\`${text}\`` : JSON.stringify(text));
const php = (text: string) => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const indent = (text: string, spaces: number) => text.replace(/\n/g, `\n${' '.repeat(spaces)}`);

const isJson = (request: CurlRequest) => request.headers.some(([name, value]) => name.toLowerCase() === 'content-type' && /json/i.test(value));

function parses(text: string) {
    try {
        JSON.parse(text);
        return true;
    } catch {
        return false;
    }
}

function json(request: CurlRequest): unknown {
    if (!request.data || !isJson(request) || !parses(request.data)) return undefined;
    // Written as an object, 1.10 would become 1.1 and a very long ID would lose digits. Keep those as text.
    if (/\d{16,}|\d\.\d*0\b/.test(request.data)) return undefined;
    const value = JSON.parse(request.data);
    return typeof value === 'object' && value !== null ? value : undefined;
}

/** Form fields, when the body is a plain a=1&b=2 that survives being taken apart and rebuilt. */
function fields(request: CurlRequest): Pair[] | undefined {
    const type = request.headers.find(([name]) => name.toLowerCase() === 'content-type')?.[1] ?? '';
    if (!request.data || !/x-www-form-urlencoded/i.test(type) || !request.data.includes('=')) return undefined;
    const pairs = Array.from(new URLSearchParams(request.data)) as Pair[];
    const same = (text: string) => decodeURIComponent(text.replace(/\+/g, ' '));
    try {
        return same(new URLSearchParams(pairs).toString()) === same(request.data) ? pairs : undefined;
    } catch {
        return undefined;
    }
}

const without = (headers: Pair[], ...names: string[]) => headers.filter(([name]) => !names.includes(name.toLowerCase()));
const unique = (pairs: Pair[]) => new Set(pairs.map(([name]) => name)).size === pairs.length;

function jsValue(value: unknown, level = 0): string {
    const pad = '    '.repeat(level + 1);
    const end = '    '.repeat(level);
    if (typeof value === 'string') return js(value);
    if (Array.isArray(value)) return value.length ? `[${value.some((item) => typeof item === 'object' && item) ? `\n${value.map((item) => pad + jsValue(item, level + 1)).join(',\n')},\n${end}` : value.map((item) => jsValue(item, level)).join(', ')}]` : '[]';
    if (value && typeof value === 'object') {
        const entries = Object.entries(value);
        const key = (name: string) => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : js(name));
        return entries.length ? `{\n${entries.map(([name, item]) => `${pad}${key(name)}: ${jsValue(item, level + 1)},`).join('\n')}\n${end}}` : '{}';
    }
    return String(value);
}

function pyValue(value: unknown, level = 0): string {
    const pad = '    '.repeat(level + 1);
    const end = '    '.repeat(level);
    if (typeof value === 'string') return py(value);
    if (value === true || value === false) return value ? 'True' : 'False';
    if (value === null) return 'None';
    if (Array.isArray(value)) return value.length ? `[${value.some((item) => typeof item === 'object' && item) ? `\n${value.map((item) => pad + pyValue(item, level + 1)).join(',\n')},\n${end}` : value.map((item) => pyValue(item, level)).join(', ')}]` : '[]';
    if (typeof value === 'object') {
        const entries = Object.entries(value as object);
        return entries.length ? `{\n${entries.map(([name, item]) => `${pad}${py(name)}: ${pyValue(item, level + 1)},`).join('\n')}\n${end}}` : '{}';
    }
    return String(value);
}

const record = (pairs: Pair[]) => Object.fromEntries(pairs);
const fileName = (path: string) => path.split(/[\\/]/).pop()!;

/** The setup lines and the body expression shared by fetch and Axios. */
function jsBody(request: CurlRequest) {
    const setup: string[] = [];
    let body: string | undefined;
    let headers = request.headers;
    const parsed = json(request);
    const pairs = fields(request);
    if (request.form) {
        setup.push('const form = new FormData();');
        for (const { name, value, isFile } of request.form) {
            setup.push(isFile ? `form.append(${js(name)}, fileInput.files[0]); // ${fileName(value)}, from an <input type="file">` : `form.append(${js(name)}, ${js(value)});`);
        }
        body = 'form';
        headers = without(headers, 'content-type');
    } else if (request.file) {
        body = 'fileInput.files[0]';
        setup.push(`// ${fileName(request.file)}, from an <input type="file">`);
    } else if (pairs) {
        body = unique(pairs) ? `new URLSearchParams(${jsValue(record(pairs))})` : `new URLSearchParams(${JSON.stringify(pairs)})`;
        headers = headers.filter(([name, value]) => name.toLowerCase() !== 'content-type' || !/^application\/x-www-form-urlencoded$/i.test(value));
    } else if (parsed === undefined && request.data !== undefined) {
        body = js(request.data);
    }
    return { setup, body, parsed, headers };
}

function toFetch(request: CurlRequest) {
    const { setup, body, parsed, headers } = jsBody(request);
    const options: string[] = [];
    if (request.method !== 'GET') options.push(`method: ${js(request.method)},`);
    const lines = headers.map(([name, value]) => `${/^[A-Za-z]\w*$/.test(name) ? name : js(name)}: ${js(value)},`);
    if (request.user) lines.push(`Authorization: 'Basic ' + btoa(${js(request.user.join(':'))}),`);
    if (lines.length) options.push(`headers: {\n    ${lines.join('\n    ')}\n},`);
    if (parsed !== undefined) options.push(`body: JSON.stringify(${jsValue(parsed)}),`);
    else if (body) options.push(`body: ${body},`);
    if (request.timeout) options.push(`signal: AbortSignal.timeout(${request.timeout * 1000}),`);
    const call = options.length ? `fetch(${js(request.url)}, {\n    ${options.map((option) => indent(option, 4)).join('\n    ')}\n})` : `fetch(${js(request.url)})`;
    return [...setup, ...(setup.length ? [''] : []), `const response = await ${call};`, '', "if (!response.ok) throw new Error(`Request failed: ${response.status}`);", request.method === 'HEAD' ? 'console.log([...response.headers]);' : 'console.log(await response.text());'].join('\n');
}

function toAxios(request: CurlRequest) {
    const { setup, body, parsed, headers } = jsBody(request);
    const options = [`method: ${js(request.method.toLowerCase())},`, `url: ${js(request.url)},`];
    if (headers.length) options.push(`headers: ${indent(jsValue(record(headers)), 0)},`);
    if (request.user) options.push(`auth: {\n    username: ${js(request.user[0])},\n    password: ${js(request.user[1])},\n},`);
    if (parsed !== undefined) options.push(`data: ${jsValue(parsed)},`);
    else if (body) options.push(`data: ${body},`);
    if (request.data && isJson(request) && !parses(request.data)) options.push('transformRequest: (data) => data, // sends the body exactly as written');
    if (request.timeout) options.push(`timeout: ${request.timeout * 1000},`);
    return ["import axios from 'axios';", '', ...setup, ...(setup.length ? [''] : []), `const response = await axios({\n    ${options.map((option) => indent(option, 4)).join('\n    ')}\n});`, '', 'console.log(response.data);'].join('\n');
}

function toPython(request: CurlRequest) {
    const parsed = json(request);
    const pairs = fields(request);
    let headers = request.headers;
    const args: string[] = [js(request.url)];
    const body: string[] = [];
    if (request.form) {
        headers = without(headers, 'content-type');
        const files = request.form.filter((item) => item.isFile);
        const texts = request.form.filter((item) => !item.isFile);
        // requests only sends multipart when "files" is there, so plain fields go in as (None, value).
        const parts = files.length ? files.map(({ name, value }) => `(${py(name)}, open(${py(value)}, 'rb')),`) : [];
        const plain = texts.map(({ name, value }) => `(${py(name)}, (None, ${py(value)})),`);
        body.push(`files=[\n    ${[...plain, ...parts].join('\n    ')}\n],`);
    } else if (request.file) body.push(`data=open(${py(request.file)}, 'rb'),`);
    else if (parsed !== undefined) {
        body.push(`json=${pyValue(parsed)},`);
        headers = headers.filter(([name, value]) => name.toLowerCase() !== 'content-type' || !/^application\/json$/i.test(value));
    } else if (pairs) {
        body.push(`data=${unique(pairs) ? pyValue(record(pairs)) : `[\n    ${pairs.map(([name, value]) => `(${py(name)}, ${py(value)}),`).join('\n    ')}\n]`},`);
        headers = headers.filter(([name, value]) => name.toLowerCase() !== 'content-type' || !/^application\/x-www-form-urlencoded$/i.test(value));
    } else if (request.data !== undefined) body.push(`data=${py(request.data)}${/[^\x00-\x7f]/.test(request.data) ? ".encode('utf-8')" : ''},`);
    if (headers.length) args.push(`headers=${pyValue(record(headers))},`);
    if (request.user) args.push(`auth=(${request.user.map(py).join(', ')}),`);
    args.push(...body);
    if (request.timeout) args.push(`timeout=${request.timeout},`);
    if (request.insecure) args.push('verify=False,  # -k: does not check the certificate');
    const known = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'].includes(request.method.toLowerCase());
    const name = known ? request.method.toLowerCase() : 'request';
    const first = known ? args[0] : `${py(request.method)}, ${args[0]}`;
    const call = args.length === 1 ? `requests.${name}(${first})` : `requests.${name}(\n    ${[`${first},`, ...args.slice(1)].map((arg) => indent(arg, 4)).join('\n    ')}\n)`;
    return ['import requests', '', `response = ${call}`, '', 'response.raise_for_status()', request.method === 'HEAD' ? 'print(response.headers)' : 'print(response.text)'].join('\n');
}

function toPhp(request: CurlRequest) {
    const options: string[] = ['CURLOPT_RETURNTRANSFER => true,'];
    if (request.method === 'HEAD') options.push('CURLOPT_NOBODY => true,', 'CURLOPT_HEADER => true,');
    else if (request.method !== 'GET') options.push(`CURLOPT_CUSTOMREQUEST => ${php(request.method)},`);
    const lines = (request.form ? without(request.headers, 'content-type') : request.headers).map(([name, value]) => `${name}: ${value}`);
    // PHP labels every body as a form unless told otherwise. An empty header stops that.
    if (request.file && !request.headers.some(([name]) => name.toLowerCase() === 'content-type')) lines.push('Content-Type:');
    if (lines.length) options.push(`CURLOPT_HTTPHEADER => [\n    ${lines.map((line) => `${php(line)},`).join('\n    ')}\n],`);
    if (request.user) options.push(`CURLOPT_USERPWD => ${php(request.user.join(':'))},`);
    if (request.form) options.push(`CURLOPT_POSTFIELDS => [\n    ${request.form.map(({ name, value, isFile }) => `${php(name)} => ${isFile ? `new CURLFile(${php(value)})` : php(value)},`).join('\n    ')}\n],`);
    else if (request.file) options.push(`CURLOPT_POSTFIELDS => file_get_contents(${php(request.file)}),`);
    else if (request.data !== undefined) options.push(`CURLOPT_POSTFIELDS => ${php(request.data)},`);
    if (request.timeout) options.push(`CURLOPT_TIMEOUT => ${request.timeout},`);
    if (request.insecure) options.push('CURLOPT_SSL_VERIFYPEER => false, // -k: does not check the certificate', 'CURLOPT_SSL_VERIFYHOST => 0,');
    return ['<?php', '', `$curl = curl_init(${php(request.url)});`, '', `curl_setopt_array($curl, [\n    ${options.map((option) => (option.startsWith('CURLOPT_POSTFIELDS => \'') ? option : indent(option, 4))).join('\n    ')}\n]);`, '', '$body = curl_exec($curl);', '', 'if ($body === false) {', '    throw new RuntimeException(curl_error($curl));', '}', '', 'echo $body;'].join('\n');
}

function toGo(request: CurlRequest) {
    const imports = new Set(['fmt', 'io', 'log', 'net/http']);
    const setup: string[] = [];
    let body = 'nil';
    let extra: string[] = [];
    let headers = request.headers;
    if (request.form) {
        ['bytes', 'mime/multipart'].forEach((name) => imports.add(name));
        headers = without(headers, 'content-type');
        setup.push('var form bytes.Buffer', 'writer := multipart.NewWriter(&form)');
        request.form.forEach(({ name, value, isFile }, index) => {
            if (!isFile) return setup.push(`writer.WriteField(${go(name)}, ${go(value)})`);
            imports.add('os');
            setup.push('', `file${index}, err := os.Open(${go(value)})`, 'if err != nil {', '\tlog.Fatal(err)', '}', `defer file${index}.Close()`, `part${index}, _ := writer.CreateFormFile(${go(name)}, ${go(fileName(value))})`, `io.Copy(part${index}, file${index})`);
        });
        setup.push('writer.Close()', '');
        body = '&form';
        extra = ['req.Header.Set("Content-Type", writer.FormDataContentType())'];
    } else if (request.file) {
        imports.add('os');
        setup.push(`file, err := os.Open(${go(request.file)})`, 'if err != nil {', '\tlog.Fatal(err)', '}', 'defer file.Close()', '');
        body = 'file';
    } else if (request.data !== undefined) {
        imports.add('strings');
        body = `strings.NewReader(${go(request.data)})`;
    }
    const client: string[] = [];
    if (request.timeout) { imports.add('time'); client.push(`Timeout: ${request.timeout} * time.Second,`); }
    if (request.insecure) {
        imports.add('crypto/tls');
        client.push('Transport: &http.Transport{', '\t// -k: does not check the certificate', '\tTLSClientConfig: &tls.Config{InsecureSkipVerify: true},', '},');
    }
    // A second := in the same block needs at least one new name on the left, which req and res are.
    const lines = [
        ...setup,
        `req, err := http.NewRequest(${JSON.stringify(request.method)}, ${JSON.stringify(request.url)}, ${body})`,
        'if err != nil {', '\tlog.Fatal(err)', '}',
        ...headers.map(([name, value]) => (name.toLowerCase() === 'host' ? `req.Host = ${JSON.stringify(value)}` : `req.Header.Add(${JSON.stringify(name)}, ${go(value)})`)),
        ...extra,
        ...(request.user ? [`req.SetBasicAuth(${request.user.map((item) => JSON.stringify(item)).join(', ')})`] : []),
        '',
        ...(client.length ? ['client := &http.Client{', ...client.map((line) => `\t${line}`), '}', 'res, err := client.Do(req)'] : ['res, err := http.DefaultClient.Do(req)']),
        'if err != nil {', '\tlog.Fatal(err)', '}', 'defer res.Body.Close()', '',
        'body, _ := io.ReadAll(res.Body)', 'fmt.Println(string(body))',
    ];
    const text = lines.map((line) => (line ? `\t${line}` : '')).join('\n');
    return `package main\n\nimport (\n${Array.from(imports).sort().map((name) => `\t"${name}"`).join('\n')}\n)\n\nfunc main() {\n${text}\n}\n`;
}

export const CURL_TARGETS = [
    { id: 'fetch', label: 'JavaScript', fileName: 'request.js', write: toFetch },
    { id: 'axios', label: 'Axios', fileName: 'request.mjs', write: toAxios },
    { id: 'python', label: 'Python', fileName: 'request.py', write: toPython },
    { id: 'php', label: 'PHP', fileName: 'request.php', write: toPhp },
    { id: 'go', label: 'Go', fileName: 'main.go', write: toGo },
];
