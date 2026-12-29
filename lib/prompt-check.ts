// Checks a prompt for what is missing and builds a fuller version from the reader's answers.
// Nothing here is AI: it is a set of rules, so the same prompt always gives the same result.

export type PromptKind = 'code' | 'writing' | 'explain' | 'data' | 'ideas' | 'other';

export const PROMPT_KINDS: [PromptKind, string][] = [
    ['code', 'Code'],
    ['writing', 'Writing'],
    ['explain', 'Explaining'],
    ['data', 'Data'],
    ['ideas', 'Ideas'],
    ['other', 'Something else'],
];

export interface PromptPart {
    id: string;
    label: string;
    /** The question the AI would have to guess the answer to. */
    question: string;
    /** Matches a prompt that already covers this. */
    covered: RegExp;
    options: string[];
    placeholder: string;
    section: 'details' | 'answer';
    /** Turns the reader's answer into a line of the prompt. */
    line: (answer: string) => string;
}

const LANGUAGES = 'javascript|typescript|python|java|kotlin|swift|c\\+\\+|c#|golang|go|rust|php|ruby|sql|bash|shell|html|css|react|vue|angular|node|excel|vba|powershell|regex|scala|dart|flutter';
const NUMBER = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|fifty|hundred)';

const LENGTH: PromptPart = {
    id: 'length', label: 'Length', question: 'How long should it be?', section: 'answer',
    covered: new RegExp(`\\b${NUMBER}[- ]?(?:\\w+ )?(?:words?|sentences?|paragraphs?|pages?|lines?|characters?|bullet|points?|minutes?)\\b|\\b(?:under|less than|at most|no more than|max(?:imum)?) ${NUMBER}|one[- ]pager?|\\btl;?dr\\b`, 'i'),
    options: ['About 100 words', 'About 300 words', 'One page', 'Five bullet points'], placeholder: 'About 150 words', line: (answer) => `Length: ${answer}`,
};

const FORMAT: PromptPart = {
    id: 'format', label: 'Format', question: 'What should the answer look like?', section: 'answer',
    covered: /\b(?:bullet|table|json|csv|markdown|list of|numbered|step[- ]by[- ]step|headings?|as an? (?:email|list|table|tweet|post|letter|script)|template|outline|yaml|html format|columns?)\b/i,
    options: ['Bullet points', 'A table', 'Numbered steps', 'Plain paragraphs'], placeholder: 'A table with the columns name, price and reason', line: (answer) => `Format: ${answer}`,
};

const AVOID: PromptPart = {
    id: 'avoid', label: 'What to leave out', question: 'What have you seen in answers before that you don\'t want?', section: 'details',
    covered: /\b(?:don'?t|do not|avoid|without|no need|leave out|skip|never|except|exclude|not include)\b/i,
    options: ['Buzzwords and exclamation marks', 'A long introduction', 'Anything you are not sure about'], placeholder: 'No jargon, no emojis', line: (answer) => `Leave out: ${answer}`,
};

const EXAMPLE: PromptPart = {
    id: 'example', label: 'An example', question: 'Can you show one you like?', section: 'details',
    covered: /\b(?:for example|e\.g\.|such as|like this|example:|here(?:'s| is) (?:an example|one)|similar to|in the style of)\b/i,
    options: [], placeholder: 'Paste one short example of a good result', line: (answer) => `Here is an example of what I like:\n"""\n${answer}\n"""`,
};

const PARTS: Record<PromptKind, PromptPart[]> = {
    code: [
        { id: 'language', label: 'Language', question: 'Which language and version?', section: 'details', covered: new RegExp(`(?:^|[^\\w])(?:${LANGUAGES})(?![\\w])`, 'i'), options: ['JavaScript', 'TypeScript', 'Python', 'Java', 'SQL', 'Go'], placeholder: 'Python 3.12', line: (answer) => `Language: ${answer}` },
        { id: 'io', label: 'Input and output', question: 'What goes in, and what should come out?', section: 'details', covered: /\b(?:returns?|takes?|input|output|given|accepts?|parameters?|arguments?|as (?:an )?arguments?)\b|=>|->/i, options: [], placeholder: 'In: a list of prices. Out: the average, rounded to 2 decimals', line: (answer) => `Input and output: ${answer}` },
        { id: 'cases', label: 'Special cases', question: 'What should happen with empty, wrong or very large input?', section: 'details', covered: /\b(?:empty|null|undefined|invalid|edge cases?|errors?|exceptions?|negative|missing|fails?|zero|large)\b/i, options: ['Empty input', 'Invalid values', 'Duplicates', 'Very large input'], placeholder: 'Empty list returns 0, text throws an error', line: (answer) => `Handle these cases: ${answer}` },
        { id: 'limits', label: 'Limits', question: 'Which libraries or versions may it use?', section: 'details', covered: /\b(?:librar(?:y|ies)|without|only use|using|framework|version|compatible|must (?:not|run|work)|no dependencies|vanilla|built[- ]in)\b/i, options: ['No extra libraries', 'Must match the code below', 'Has to run in the browser'], placeholder: 'Only the standard library', line: (answer) => `Limits: ${answer}` },
        { id: 'answer', label: 'Answer', question: 'Only code, or an explanation too?', section: 'answer', covered: /\b(?:only (?:the )?code|explain|explanation|comments?|commented|docstring|just the code|walk me through)\b/i, options: ['Only the code', 'The code first, then a short explanation', 'Explain each step first'], placeholder: 'The code, then two sentences on how it works', line: (answer) => answer },
        { id: 'tests', label: 'Tests', question: 'How will you know that it works?', section: 'answer', covered: /\b(?:tests?|unit tests?|assert|verify|example usage|sample (?:input|output)|expected (?:output|result))\b/i, options: ['Three test cases, one of them an edge case', 'One example of how to call it'], placeholder: 'Three test cases with the expected result', line: (answer) => `Include: ${answer}` },
    ],
    writing: [
        { id: 'reader', label: 'Reader', question: 'Who will read it?', section: 'details', covered: /\b(?:for (?:my|our|a|an|the|new|small|busy|young|old|non-?\w*) ?\w+|audience|readers?|customers?|clients?|my (?:boss|manager|team|landlord|teacher|colleague)|beginners?|to (?:my|our|the) \w+)\b/i, options: ['Customers', 'My manager', 'People who are new to the subject', 'Experts'], placeholder: 'Shop owners who have never run an ad', line: (answer) => `Reader: ${answer}` },
        { id: 'goal', label: 'Goal', question: 'What should the reader do or think afterwards?', section: 'details', covered: /\b(?:so that|in order to|goal|purpose|convince|persuade|ask(?:ing)? (?:them|him|her|for)|to (?:get|make|invite|remind|apologi[sz]e|announce|thank|request))\b/i, options: ['Reply to me', 'Sign up', 'Understand a decision'], placeholder: 'Book a call this week', line: (answer) => `Goal: after reading, they should ${answer.charAt(0).toLowerCase()}${answer.slice(1)}` },
        { id: 'facts', label: 'Facts', question: 'Which facts must be in it?', section: 'details', covered: /\d|\b(?:include|mention|based on|using these|the following|facts?|details?:)\b/i, options: [], placeholder: 'Launch on 3 March, 20% off in the first week', line: (answer) => `These facts must be in it, and nothing that isn't here: ${answer}` },
        { id: 'tone', label: 'Tone', question: 'How should it sound?', section: 'answer', covered: /\b(?:tone|formal|informal|casual|friendly|professional|funny|serious|polite|warm|simple language|plain|persuasive|confident|playful|neutral)\b/i, options: ['Friendly and plain', 'Formal', 'Short and direct', 'Warm but professional'], placeholder: 'Friendly, like talking to a neighbour', line: (answer) => `Tone: ${answer}` },
        LENGTH, AVOID, EXAMPLE,
    ],
    explain: [
        { id: 'level', label: 'Your level', question: 'What do you know already?', section: 'details', covered: /\b(?:beginner|expert|i(?:'m| am) (?:a|an|new)|like i'?m|\d+[- ]year[- ]old|advanced|basics?|i (?:already )?(?:know|understand)|student|non-?technical)\b/i, options: ['I am new to this', 'I know the basics', 'I work with this every day'], placeholder: 'I can write JavaScript, but I have never used a database', line: (answer) => `About me: ${answer}` },
        { id: 'reason', label: 'Reason', question: 'Why do you want to know?', section: 'details', covered: /\b(?:because|so (?:that )?i can|for (?:my|an?) (?:exam|job|interview|project|presentation|class)|i(?:'m| am) (?:trying|working|building|preparing)|i need to|decide)\b/i, options: ['I have to decide something', 'For an exam', 'To explain it to someone else'], placeholder: 'I have to choose between two options by Friday', line: (answer) => `Why I ask: ${answer}` },
        { id: 'focus', label: 'Focus', question: 'Which part matters most?', section: 'details', covered: /\b(?:focus|especially|mainly|in particular|specifically|difference between|compare|versus|vs\.?|only)\b/i, options: ['How it works', 'When to use it', 'Pros and cons', 'Common mistakes'], placeholder: 'What it costs and what can go wrong', line: (answer) => `Focus on: ${answer}` },
        { id: 'means', label: 'Examples', question: 'What helps you understand?', section: 'answer', covered: /\b(?:examples?|analog(?:y|ies)|diagram|step[- ]by[- ]step|compare it|picture|real[- ](?:life|world))\b/i, options: ['One example from daily life', 'A worked example with numbers', 'A comparison with something I know'], placeholder: 'An example with real numbers', line: (answer) => `Use: ${answer}` },
        LENGTH, FORMAT,
    ],
    data: [
        { id: 'source', label: 'The data', question: 'What is in it? Paste it, or describe the columns.', section: 'details', covered: /\b(?:columns?|rows?|fields?|table|csv|spreadsheet|sheet|here is|below|attached|dataset)\b|\n.*[,;\t|].*\n/i, options: [], placeholder: 'Columns: date, city, sales. About 500 rows', line: (answer) => `The data: ${answer}` },
        { id: 'question', label: 'Question', question: 'What do you want to find out?', section: 'details', covered: /\?|\b(?:which|how many|how much|average|total|trend|compare|group(?:ed)? by|top \d+|find|highest|lowest|most|least)\b/i, options: ['Which are the highest and lowest', 'What changed over time', 'What looks wrong'], placeholder: 'Which city grew most since January', line: (answer) => `I want to know: ${answer}` },
        { id: 'gaps', label: 'Gaps', question: 'What about empty or strange values?', section: 'details', covered: /\b(?:missing|empty|blank|null|duplicates?|outliers?|ignore|skip|invalid|clean)\b/i, options: ['Leave them out and tell me how many', 'Count empty as zero', 'Point them out to me'], placeholder: 'Skip rows without a date', line: (answer) => `Empty or strange values: ${answer}` },
        FORMAT,
        { id: 'proof', label: 'Checking', question: 'How can you check the result?', section: 'answer', covered: /\b(?:show (?:your|the) (?:work|steps|calculation|formula)|explain how|formula|verify|double[- ]check|calculation)\b/i, options: ['Show the formula you used', 'Show the calculation for one row'], placeholder: 'Show the formula, so I can check it', line: (answer) => answer },
    ],
    ideas: [
        { id: 'count', label: 'How many', question: 'How many ideas do you want?', section: 'answer', covered: new RegExp(`\\b${NUMBER}\\b`, 'i'), options: ['5', '10', '20'], placeholder: '10', line: (answer) => `Give me ${answer} ideas` },
        { id: 'situation', label: 'Situation', question: 'What is it for, and for whom?', section: 'details', covered: /\b(?:for (?:my|our|a|an|the)|i (?:have|run|am|work|own|want)|we (?:are|have|run)|my \w+)\b/i, options: [], placeholder: 'A small bakery in Jaipur, mostly young customers', line: (answer) => `Situation: ${answer}` },
        { id: 'limits', label: 'Limits', question: 'What budget, time or rules do you have?', section: 'details', covered: /\b(?:budget|cheap|free|under|within|deadline|less than|no more than|time|only|must)\b|[$€£₹]/i, options: ['Almost no budget', 'It has to be ready this week', 'I do it alone'], placeholder: 'Under ₹5,000 and done in a weekend', line: (answer) => `Limits: ${answer}` },
        { id: 'tried', label: 'Already tried', question: 'What do you have or know already?', section: 'details', covered: /\b(?:already|tried|so far|we (?:have|had)|existing|other than|besides|not? the usual|instead of)\b/i, options: [], placeholder: 'We tried flyers and Instagram posts', line: (answer) => `Already tried, so don't suggest it again: ${answer}` },
        { id: 'pick', label: 'Choosing', question: 'How should the best ones be picked?', section: 'answer', covered: /\b(?:rank|best|score|sort|pros and cons|criteria|recommend|top)\b/i, options: ['Mark your top three and say why', 'Sort them by effort', 'One line of pros and cons each'], placeholder: 'Sort from easiest to hardest', line: (answer) => answer },
    ],
    other: [
        { id: 'context', label: 'Background', question: 'What does it need to know about you or the situation?', section: 'details', covered: /\b(?:because|i(?:'m| am)|we(?:'re| are)|my|our|background|context|situation|currently)\b/i, options: [], placeholder: 'I run a small online shop and work alone', line: (answer) => `Background: ${answer}` },
        { id: 'goal', label: 'Goal', question: 'What will you use the answer for?', section: 'details', covered: /\b(?:so that|in order to|goal|purpose|because|need (?:it|this) (?:for|to)|i want to)\b/i, options: [], placeholder: 'To decide which one to buy', line: (answer) => `I will use it: ${answer.charAt(0).toLowerCase()}${answer.slice(1)}` },
        FORMAT, LENGTH, AVOID, EXAMPLE,
    ],
};

/** Words that sound clear but leave the AI guessing. */
const VAGUE: [RegExp, string][] = [
    [/\b(good|nice|great|best|better|perfect|amazing|awesome|cool)\b/i, 'Say what makes it good: faster, shorter, cheaper, easier to read?'],
    [/\b(some|a few|several|many|a lot of|lots of)\b/i, 'Give a number.'],
    [/\b(short|brief|long|quick|detailed|in[- ]depth)\b/i, 'Short for whom? Give a number of words or lines.'],
    [/\b(things?|stuff|something|etc\.?|and so on|anything)\b/i, 'Name what you mean.'],
    [/\b(improve|optimi[sz]e|fix|enhance|clean up|polish)\b/i, 'Say what is wrong with it now, and how you will know that it got better.'],
    [/\b(professional|modern|creative|engaging|catchy|interesting|simple|user[- ]friendly)\b/i, 'People mean different things by this. Add an example you like.'],
    [/\b(soon|recent(?:ly)?|latest|new|old|modern times|nowadays)\b/i, 'Give a date or a year.'],
    [/\b(maybe|perhaps|kind of|sort of|probably|if possible)\b/i, 'Decide, or say that it may choose.'],
];

export function guessKind(text: string): PromptKind {
    const score = (pattern: RegExp) => (text.match(new RegExp(pattern.source, 'gi')) ?? []).length;
    const scores: [PromptKind, number][] = [
        ['code', score(new RegExp(`\\b(?:functions?|code|script|program|class|api|bug|debug|regex|algorithm|components?|query|endpoint|refactor|unit tests?|app|website|array|loop|${LANGUAGES.replace('|go|', '|')})(?!\\w)`)) * 1.2],
        ['writing', score(/\b(?:write|email|e-mail|letter|blog|article|essay|post|caption|story|poem|speech|cover letter|resume|cv|headline|slogan|description|review|message|rewrite|proofread|translate|newsletter|bio)\b/)],
        ['explain', score(/\b(?:explain|what (?:is|are|does)|how (?:does|do|to|can)|why|teach|difference|understand|learn|meaning|summari[sz]e|compare)\b/) * 1.1],
        ['data', score(/\b(?:data|csv|spreadsheet|excel|table|columns?|rows?|analy[sz]e|analysis|chart|graph|statistics|dataset|average|sales)\b/)],
        ['ideas', score(/\b(?:ideas?|brainstorm|suggest(?:ions?)?|names? for|recommend|options|inspiration|come up with|plan)\b/) * 1.2],
    ];
    const [kind, best] = scores.sort((a, b) => b[1] - a[1])[0];
    return best > 0 ? kind : 'other';
}

export interface PromptReport {
    parts: (PromptPart & { found: boolean })[];
    vague: { word: string; hint: string }[];
    notes: string[];
}

export function checkPrompt(text: string, kind: PromptKind): PromptReport {
    const vague = VAGUE.flatMap(([pattern, hint]) => {
        const word = text.match(pattern)?.[0];
        return word ? [{ word, hint }] : [];
    });
    const notes: string[] = [];
    const words = text.trim().split(/\s+/).length;
    const tasks = text.match(/(?:^|[.!?\n]\s*|\b(?:and|then|also)\s+)(?:write|make|create|explain|list|give|add|build|find|fix|translate|summari[sz]e|compare|design|generate|check|suggest)\b/gi) ?? [];
    if (tasks.length > 2) notes.push(`This asks for about ${tasks.length} things at once. Number them, or send them one after another, so none gets skipped.`);
    const negatives = text.match(/\b(?:don'?t|do not|never|no)\b/gi) ?? [];
    if (negatives.length > 2 && negatives.length > words / 25) notes.push('It mostly says what not to do. Say what you want instead: "write in full paragraphs" works better than "no bullet points".');
    if (words > 150 && !/"""|```|<\w+>|---|#{1,3} /.test(text)) notes.push('It is long and has no dividers. Put quoted text between """ marks, so the instructions and the material can\'t get mixed up.');
    if (/\b(?:URGENT|IMPORTANT|MUST|NEVER|ALWAYS)\b.*\b(?:URGENT|IMPORTANT|MUST|NEVER|ALWAYS)\b/s.test(text)) notes.push('Capitals don\'t make current models listen better, and too many of them make every rule look equal. One sentence with the reason works better.');
    return { parts: PARTS[kind].map((part) => ({ ...part, found: part.covered.test(text) })), vague, notes };
}

/** Puts the original prompt and the answers together. Unanswered questions are left out, never made up. */
export function buildPrompt(text: string, kind: PromptKind, answers: Record<string, string>, askFirst: boolean): string {
    const task = text.trim().replace(/[ \t]+/g, ' ');
    if (!task) return '';
    const sentence = task.charAt(0).toUpperCase() + task.slice(1);
    const lines = (section: PromptPart['section']) => PARTS[kind]
        .filter((part) => part.section === section && answers[part.id]?.trim())
        .map((part) => `- ${part.line(answers[part.id].trim())}`);
    const details = lines('details');
    const answer = lines('answer');
    return [
        /[.!?:"`)]$/.test(sentence) ? sentence : `${sentence}.`,
        details.length ? `What you need to know:\n${details.join('\n')}` : '',
        answer.length ? `Your answer:\n${answer.join('\n')}` : '',
        askFirst ? 'If anything important is missing or unclear, ask me before you start. Don\'t guess.' : '',
    ].filter(Boolean).join('\n\n');
}

/** Asks an AI to do the rewriting, for readers who want that. */
export const askAiToImprove = (prompt: string) => `Improve the prompt between the marks. Don't carry it out.

Keep my intent and every fact in it. Make it specific, say what a good answer looks like, and leave out filler. Where something is missing that only I can know, put a question in [square brackets] instead of inventing an answer. Then list what you changed in up to four short points.

"""
${prompt.trim().slice(0, 6000)}
"""`;
