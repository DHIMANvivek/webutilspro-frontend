// The one list of tools. The homepage, menus, tool pages and sitemap all read from here.

export type ToolGroup = 'Data and text' | 'Code and APIs' | 'Websites and servers' | 'Security and privacy' | 'AI' | 'Images and design' | 'Everyday';

export type Tool = {
    id: string;
    name: string;
    description: string;
    href: string;
    category: ToolGroup;
    keywords: string;
    /** One real example: what you put in, and what comes out. */
    sample: { in: string; out: string };
};

/** True when every word typed appears in the tool's name, description, group or keywords. */
export function matchesTool(tool: Tool, query: string) {
    const text = [tool.name, tool.description, tool.category, tool.keywords].join(' ').toLowerCase();
    return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}

const tool = (category: ToolGroup, id: string, name: string, description: string, input: string, output: string, keywords: string): Tool =>
    ({ id, name, description, category, keywords, href: `/tools/${id}`, sample: { in: input, out: output } });

export const TOOLS: Tool[] = [
    tool('Data and text', 'json-validator', 'JSON Validator', 'Find the exact line that breaks your JSON, then format or shrink it.', '{"id": 7 "ok": true}', 'Line 1: comma missing after 7', 'json validate lint check format pretty minify parse error'),
    tool('Data and text', 'json-repair', 'JSON Repair', 'Turn almost-JSON into valid JSON: quotes, commas, comments, cut-off ends.', "{name: 'Ana', tags: [1, 2,],}", '{"name":"Ana","tags":[1,2]}', 'json repair fix broken invalid trailing comma single quotes python dict llm output'),
    tool('Data and text', 'json-to-csv', 'JSON to CSV Converter', 'Move data between JSON and spreadsheets, in both directions.', '[{"id":1,"name":"Ana"}]', 'id,name ⏎ 1,Ana', 'json csv convert data transform excel spreadsheet table'),
    tool('Data and text', 'yaml-tools', 'YAML Tools', 'Convert YAML to JSON and back, and find indentation mistakes.', 'port: 8080', '{ "port": 8080 }', 'yaml json convert config data yml docker kubernetes'),
    tool('Data and text', 'xml-formatter', 'XML Formatter', 'Indent, check and convert XML documents.', '<a><b>1</b></a>', 'indented XML, or JSON', 'xml format validate pretty data soap rss'),
    tool('Data and text', 'zod-schema-generator', 'Zod Schema Generator', 'Turn JSON, TypeScript or GraphQL into Zod schemas.', '{"age": 31}', 'z.object({ age: z.int() })', 'zod schema generator prisma json typescript graphql factory validation'),
    tool('Data and text', 'regex-tester', 'Regex Tester', 'Try a pattern on your own text and see every match and group.', '/\\d{4}/  on  "Since 2019"', '1 match: 2019', 'regex pattern test regular expression match regexp'),
    tool('Data and text', 'diff-checker', 'Diff Checker', 'Put two versions side by side and see what changed.', 'port: 80   |   port: 8080', '− port: 80   + port: 8080', 'diff compare change versions text difference'),
    tool('Data and text', 'text-tools', 'Text Tools', 'Count words and characters, change case, tidy up spacing.', 'hello big world', '3 words, 15 characters', 'text count case words clean character counter uppercase lowercase'),
    tool('Data and text', 'markdown-to-html', 'Markdown to HTML', 'Write Markdown and get clean HTML with a live preview.', '**bold** text', '<strong>bold</strong> text', 'markdown html parse md web preview'),
    tool('Data and text', 'base64', 'Base64 Encoder/Decoder', 'Turn text into Base64 and back, including accents and emoji.', 'hello', 'aGVsbG8=', 'base64 encode decode binary string'),
    tool('Data and text', 'url-encoder', 'URL Encoder/Decoder', 'Make text safe to put in a link, or read an encoded one.', 'café & bar', 'caf%C3%A9%20%26%20bar', 'url encode decode uri safe percent encoding urlencode'),
    tool('Data and text', 'html-encoder', 'HTML Encoder', 'Show code on a page by escaping its special characters.', '<b>5 > 3</b>', '&lt;b&gt;5 &gt; 3&lt;/b&gt;', 'html encode decode entities safe escape'),
    tool('Data and text', 'lorem-ipsum-generator', 'Lorem Ipsum Generator', 'Get filler text by the paragraph, sentence or word.', '5 words', 'Lorem ipsum dolor sit amet', 'lorem ipsum placeholder text dummy filler'),

    tool('Code and APIs', 'api-playground', 'API Playground', 'Send a request, read the answer, and see why a browser refuses one.', 'GET https://api.site.com/users/1', '200 OK, headers and body', 'api rest postman http test request playground curl cors'),
    tool('Code and APIs', 'curl-converter', 'cURL Converter', 'Turn a curl command into fetch, Axios, Python, PHP or Go.', 'curl -X DELETE https://api.site.com/7', "fetch('https://api.site.com/7', …)", 'curl convert fetch axios python requests php go http code'),
    tool('Code and APIs', 'webhook-inspector', 'Webhook Inspector', 'Get a private address and watch the requests that arrive.', 'A POST from Stripe or GitHub', 'its headers and body, live', 'webhook inspect debug http request bin capture test'),
    tool('Code and APIs', 'code-formatter', 'Code Formatter', 'Tidy JavaScript, HTML, CSS, JSON and SQL.', 'const a={b:1}', 'const a = { b: 1 };', 'format prettier clean indent beautify sql css html'),
    tool('Code and APIs', 'minifier', 'Minifier', 'Shrink JavaScript, CSS and HTML without breaking them.', 'function add(first, second) { … }', 'function add(n,d){return n+d}', 'minify compress js css html terser uglify'),
    tool('Code and APIs', 'javascript-compiler', 'JavaScript Compiler', 'Run JavaScript, then replay it line by line.', '[3, 1, 2].sort()', '[1, 2, 3]', 'javascript js compiler runner debugger console syntax run online step'),
    tool('Code and APIs', 'git-undo', 'Git Undo Helper', 'Say what went wrong in Git and get the commands to fix it.', 'I committed to the wrong branch', 'git branch my-work, then …', 'git undo revert reset commit branch recover lost fix mistake'),
    tool('Code and APIs', 'git-insights', 'Git Insights', 'See how clear the commit messages of a project are.', 'facebook/react', 'a score, and which messages to improve', 'git github gitlab commit message quality analytics repository pull request log insights'),
    tool('Code and APIs', 'database-architect', 'SQL to ER Diagram', 'Paste CREATE TABLE statements and see them as a diagram.', 'CREATE TABLE orders ( …', 'a diagram, and what to fix', 'database architect erd er diagram schema sql prisma drizzle mysql postgres sqlite modeling'),
    tool('Code and APIs', 'sql-performance-architect', 'SQL Query Plan Analyzer', 'See why a Postgres or MySQL query is slow, and how to fix it.', 'Seq Scan on orders (rows=400000)', 'CREATE INDEX ON orders (status);', 'sql postgres mysql explain analyze database performance slow query optimize architect plan index'),
    tool('Code and APIs', 'schema-forge', 'JSON to TypeScript', 'Turn one JSON example into types, a model and API code.', '{"name": "Ana"}', 'interface User { name: string }', 'schema forge json blueprint generator typescript mongoose zod react'),
    tool('Code and APIs', 'otlp-endpoint-inspector', 'OTLP Endpoint Inspector', 'Point your OpenTelemetry exporter here and read the spans.', 'POST /v1/traces', 'spans on a timeline', 'otlp otel opentelemetry traces spans observability debug'),
    tool('Code and APIs', 'readme-architect', 'README Generator', 'Fill in a form and copy a README for your profile or project.', 'Your name, skills and links', 'a finished README.md', 'readme github profile project markdown generator architect'),
    tool('Code and APIs', 'algo-rhythm', 'AlgoRhythm', 'Watch and hear sorting algorithms, or let them race.', 'Bubble sort, 40 bars', 'every swap, drawn and played', 'sort algorithm bubble merge quick heap shell audio visualizer learn race'),

    tool('Websites and servers', 'http-headers-analyzer', 'HTTP Headers Analyzer', 'Check which security headers a website sends, and how to add the rest.', 'example.com', 'a grade, and what to fix first', 'http headers security scan checker csp hsts grade'),
    tool('Websites and servers', 'robots-txt-tester', 'robots.txt Tester', 'See whether a crawler may visit a page, and which rule decides.', 'Disallow: /admin  +  /admin/login', 'Blocked by line 2', 'robots txt tester googlebot crawler seo disallow allow sitemap'),
    tool('Websites and servers', 'cron-job-generator', 'Cron Job Generator', 'Build a cron schedule and check when it will run.', '0 9 * * 1-5', 'At 09:00, Monday to Friday', 'cron schedule time generator crontab expression'),
    tool('Websites and servers', 'subnet-calculator', 'Subnet Calculator', 'Get the address range, mask and host count of a network.', '10.0.0.0/22', '10.0.0.1 to 10.0.3.254, 1,022 hosts', 'subnet cidr ip calculator netmask network range ipv4'),
    tool('Websites and servers', 'chmod-calculator', 'Chmod Calculator', 'Turn file permissions into numbers, letters and a command.', '755', 'rwxr-xr-x', 'chmod permissions linux unix octal file mode calculator'),
    tool('Websites and servers', 'og-image-generator', 'OG Image Generator', 'Make the picture people see when your link is shared.', 'A title and a colour', 'a 1200 × 630 PNG', 'og image social meta maker open graph twitter card'),
    tool('Websites and servers', 'cyber-trace', 'Cyber Trace', "Find where a website's server is and how fast it answers you.", 'github.com', 'its address, city and network', 'server location ip map geo hosting dns where is website hosted latency'),

    tool('Security and privacy', 'redact-text', 'Redact Secrets', 'Hide keys, emails and IPs before you paste a log anywhere.', 'key=sk_live_51H… ana@site.com', 'key=[API_KEY_1] [EMAIL_1]', 'redact secrets mask hide api key email password log chatgpt privacy anonymize'),
    tool('Security and privacy', 'jwt-decoder', 'JWT Decoder', 'Read what is inside a token and when it expires.', 'eyJhbGciOiJIUzI1NiJ9…', '{ "sub": "42", "exp": … }', 'jwt token decode auth inspect claims'),
    tool('Security and privacy', 'jwt-security-audit', 'JWT Security Auditor', 'Check your own token for weak secrets and missing claims.', 'a token signed with "secret"', 'secret found, change it', 'jwt security audit crack brute force token weak secret'),
    tool('Security and privacy', 'password-generator', 'Password Generator', 'Make strong passwords on your own device.', '16 characters, with symbols', 'a new random password', 'password secure random generator strength'),
    tool('Security and privacy', 'hash-generator', 'Hash Generator', 'Get the SHA-256, SHA-1 or MD5 of text or a file, and compare it.', 'hello', '2cf24dba5fb0a30e26e83b2ac5b9…', 'hash sha256 md5 sha1 sha512 checksum file verify'),
    tool('Security and privacy', 'uuid-generator', 'UUID Generator', 'Create one unique ID, or hundreds.', '5 IDs, version 4', 'f47ac10b-58cc-4372-a567-…', 'uuid guid id unique generate v4'),

    tool('AI', 'prompt-optimizer', 'Prompt Optimizer', 'Find what your prompt leaves out, and get a fuller version.', 'write a function to sort an array', 'a prompt with rules, format and checks', 'prompt llm gpt claude optimize chatgpt gemini improve'),
    tool('AI', 'ai-error-explainer', 'AI Error Explainer', 'Paste an error to see what it means and how to fix it.', 'TypeError: x.map is not a function', 'cause, fix and example', 'error debug explain ai fix exception stack trace'),
    tool('AI', 'mcp-tester', 'MCP Tool Tester', 'Connect to a Model Context Protocol server and try its tools.', 'https://server.com/mcp', 'its tools, with forms to run them', 'mcp anthropic model context protocol debug server'),
    tool('AI', 'pdf-extractor', 'PDF Text Extractor', 'Get the text out of a PDF, even a scanned one.', 'invoice.pdf', 'plain text to copy', 'pdf extract text ocr document scan'),
    tool('AI', 'transcript-generator', 'Transcript Generator', 'Turn a recording or your voice into text or subtitles.', 'interview.mp3', 'text, or an SRT file', 'speech text transcript voice dictation mic record audio subtitles srt whisper'),

    tool('Images and design', 'image-converter', 'Image Converter', 'Change a picture to JPG, PNG or WebP, and resize it.', 'photo.webp', 'photo.jpg, 1200 px wide', 'image convert webp png jpg jpeg resize avif format'),
    tool('Images and design', 'image-compressor', 'Image Compressor', 'Make photos smaller without a visible difference.', 'photo.jpg, 2.4 MB', 'photo.jpg, 0.7 MB', 'image compress size optimize photo reduce'),
    tool('Images and design', 'color-picker', 'Color Picker', 'Pick a colour, convert it, and build CSS gradients.', '#0F5147', 'rgb(15, 81, 71)', 'color colour picker hex rgb hsl design gradient'),
    tool('Images and design', 'contrast-checker', 'Contrast Checker', 'Check that text is readable on its background.', '#777777 on #FFFFFF', '4.48:1, just fails AA', 'contrast checker wcag accessibility color ratio aa aaa'),
    tool('Images and design', 'tailwind-animations', 'Tailwind Animations', 'Tune an animation while it plays and copy the code.', 'fade in, 300 ms', 'animate-fade-in', 'tailwind animation design css motion keyframes'),
    tool('Images and design', 'tailwind-factory', 'Tailwind Theme Generator', 'Turn one brand colour into a full Tailwind theme.', 'one colour', '11 shades, 50 to 950', 'tailwind colors palette config design system css shades factory'),
    tool('Images and design', 'sketch-board', 'Sketch Board', 'Draw together on a shared whiteboard.', 'a link you send to a friend', 'one board, live for both', 'sketch draw whiteboard collaborate diagram flowchart canvas excalidraw'),

    tool('Everyday', 'realpaste', 'RealPaste', 'Copy a real thing with your phone and paste it on your computer.', 'a coffee cup on your desk', 'the cup without its background, ready to paste', 'realpaste copy paste phone computer camera scan object cut out remove background text ocr send share files transfer photo iphone android windows mac face to face'),
    tool('Everyday', 'steam-region-pricing', 'Steam Prices by Country', 'Compare the price of any Steam game in 41 regional stores.', 'ELDEN RING', 'the cheapest country, and the dearest', 'steam games price region country cheap argentina turkey compare'),
    tool('Everyday', 'timestamp-converter', 'Timestamp Converter', 'Turn Unix time into a date, and a date into Unix time.', '1798761600', '1 Jan 2027, 00:00 UTC', 'time unix date convert epoch timestamp'),
    tool('Everyday', 'qr-code-generator', 'QR Code Generator', 'Make a QR code for a link, text or Wi-Fi.', 'https://your-site.com', 'a code to print or download', 'qr code link generate scan wifi builder'),
    tool('Everyday', 'passport-visa-map', 'Passport Visa Map', 'See where one passport, or two together, get you in without a visa.', 'Passport: India', 'a coloured world map', 'visa passport travel flight freedom immigration holiday dual'),
    tool('Everyday', 'drive-converter', 'Google Drive Uploader', 'Send files to your Google Drive, and turn Office files into Docs.', 'report.docx', 'a Google Docs link', 'drive upload pdf doc docx google share link convert sheets slides'),
    tool('Everyday', 'woocommerce', 'WooCommerce', "Look up and edit your store's products and orders.", "your store's API keys", 'products and orders in one place', 'woo ecommerce store manage orders products'),
];

/** Groups in the order the homepage shows them. */
export const TOOL_GROUPS: ToolGroup[] = ['Data and text', 'Code and APIs', 'Websites and servers', 'Security and privacy', 'AI', 'Images and design', 'Everyday'];

/** The tools people find most through search, most popular first. */
export const POPULAR_TOOL_IDS = [
    'steam-region-pricing',
    'prompt-optimizer',
    'qr-code-generator',
    'url-encoder',
    'http-headers-analyzer',
    'color-picker',
];

export const getTool = (id: string) => TOOLS.find((item) => item.id === id)!;
