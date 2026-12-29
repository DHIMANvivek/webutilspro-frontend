import yaml from 'js-yaml';

/** Reads YAML and turns its error into "Line 4: ...". Several documents become a list. */
export function readYaml(text: string): unknown {
    try {
        const documents = yaml.loadAll(text);
        return documents.length === 1 ? documents[0] : documents;
    } catch (error) {
        if (!(error instanceof yaml.YAMLException) || !error.mark) throw error;
        const { line, column } = error.mark;
        throw new Error(`Line ${line + 1}, column ${column + 1}: ${error.reason}.${hint(text.split('\n'), line, error.reason)}`);
    }
}

/** The usual cause behind the parser's message. */
function hint(lines: string[], at: number, reason: string) {
    const source = lines[at] ?? '';
    if (/^ *\t/.test(source)) return ' Use spaces instead of tabs at the start of a line.';
    if (!/bad indentation/.test(reason)) return '';
    const value = source.match(/^\s*(?:- +)*[^\s#'"][^:]*: +([^'"\s].*)$/)?.[1];
    if (value && /^[@%`]/.test(value)) return ` A value can't start with ${value[0]}, so put it in quotes.`;
    if (value && /:(?: |$)/.test(value)) return ' A value that contains a colon followed by a space has to be in quotes.';
    const depth = (line: string) => line.search(/\S/);
    const isEntry = /^\s*-\s/.test(source);
    for (let i = at - 1; i >= 0; i--) {
        if (!lines[i].trim() || /^\s*-\s/.test(lines[i]) !== isEntry) continue;
        const [here, there] = [depth(source), depth(lines[i])];
        if (here !== there && Math.abs(here - there) < 4) return ` This line starts after ${here} ${here === 1 ? 'space' : 'spaces'}, line ${i + 1} after ${there}.`;
        break;
    }
    return '';
}

const RULES: [RegExp, (value: string) => string][] = [
    [/^(?:yes|no|on|off)$/i, (value) => `Older parsers (PyYAML, Ruby, Ansible) read ${value} as ${/^(?:yes|on)$/i.test(value) ? 'true' : 'false'}. Put it in quotes if you mean the word.`],
    [/^0\d+$/, (value) => (/[89]/.test(value) ? `The leading zero can be dropped, leaving ${Number(value)}. Quote it if it is an ID or a code.` : `Older parsers read ${value} as an octal number, ${parseInt(value, 8)}. Quote it if it is an ID or a code.`)],
    [/^\d+\.\d*0$/, (value) => `This is a number, so it becomes ${Number(value)}. Quote version numbers.`],
    [/^\d{1,3}(?::[0-5]?\d)+$/, (value) => `Older parsers read ${value} in base 60, as ${value.split(':').reduce((sum, part) => sum * 60 + Number(part), 0)}. Quote times and port pairs.`],
    [/^\d{4}-\d{2}-\d{2}$/, () => 'This is read as a date, not text. In JSON it gains a time and a time zone. Quote it to keep it as it is.'],
    [/^\d{17,}$/, (value) => `This number is too long to be exact and becomes ${Number(value)}. Quote long IDs.`],
];

/** Finds unquoted values that YAML quietly changes. */
export function yamlSurprises(text: string): { line: number; value: string; message: string }[] {
    return text.split('\n').flatMap((source, index) => {
        const value = source.match(/^\s*(?:- )*(?:[^\s#'"][^:#]*:\s+|-\s+)?([^\s#'"|>&*{[][^#]*?)\s*(?:#.*)?$/)?.[1];
        const rule = value && !value.endsWith(':') && RULES.find(([pattern]) => pattern.test(value));
        return rule ? [{ line: index + 1, value: value!, message: rule[1](value!) }] : [];
    });
}
