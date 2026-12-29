// The one list of tools. The homepage, menus and sitemap all read from here.

export type Tool = {
    id: string;
    name: string;
    description: string;
    href: string;
    category: string;
    keywords: string[];
};

/** True when every word typed appears in the tool's name, description, category or keywords. */
export function matchesTool(tool: Tool, query: string) {
    const text = [tool.name, tool.description, tool.category, ...tool.keywords].join(' ').toLowerCase();
    return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}

export const TOOLS: Tool[] = [
    { id: 'webhook-inspector', name: 'Webhook Inspector', description: 'Capture and debug incoming HTTP requests in real time with zero configuration.', href: '/tools/webhook-inspector', category: 'Developer', keywords: ['webhook', 'http', 'request', 'debug', 'postman', 'capture', 'post', 'get', 'inspect'] },
    { id: 'api-playground', name: 'API Playground', description: 'Professional REST API testing with code generation and request history.', href: '/tools/api-playground', category: 'Developer', keywords: ['api', 'rest', 'postman', 'http', 'test', 'request', 'graphql', 'playground', 'curl'] },
    { id: 'mcp-tester', name: 'MCP Tool Tester', description: 'Test and debug Model Context Protocol servers in a live sandbox.', href: '/tools/mcp-tester', category: 'AI', keywords: ['mcp', 'anthropic', 'model context protocol', 'debug', 'server'] },
    { id: 'otlp-endpoint-inspector', name: 'OTLP Endpoint Inspector', description: 'Capture OpenTelemetry exports and inspect decoded spans, resources, and attributes.', href: '/tools/otlp-endpoint-inspector', category: 'Developer', keywords: ['otlp', 'otel', 'opentelemetry', 'traces', 'spans', 'observability', 'langfuse', 'debug', 'protobuf'] },
    { id: 'database-architect', name: 'Visual DB Architect', description: 'Design database schemas visually with a draggable interactive canvas.', href: '/tools/database-architect', category: 'Database', keywords: ['database', 'architect', 'erd', 'schema', 'sql', 'prisma', 'drizzle', 'modeling', 'canvas'] },
    { id: 'regex-tester', name: 'Regex Tester', description: 'Test and debug regular expressions with real-time matching and highlighting.', href: '/tools/regex-tester', category: 'Text', keywords: ['regex', 'pattern', 'test', 'regular expression', 'match'] },
    { id: 'json-to-csv', name: 'JSON to CSV Converter', description: 'Convert between JSON and CSV formats instantly with validation.', href: '/tools/json-to-csv', category: 'Data', keywords: ['json', 'csv', 'convert', 'data', 'transform'] },
    { id: 'markdown-to-html', name: 'Markdown to HTML', description: 'Convert Markdown to HTML with live preview and syntax highlighting.', href: '/tools/markdown-to-html', category: 'Content', keywords: ['markdown', 'html', 'parse', 'md', 'web'] },
    { id: 'ai-error-explainer', name: 'AI Error Explainer', description: 'Get AI-powered explanations and fixes for programming errors.', href: '/tools/ai-error-explainer', category: 'AI', keywords: ['error', 'debug', 'explain', 'ai', 'fix'] },
    { id: 'prompt-optimizer', name: 'Prompt Optimizer', description: 'Optimize your AI prompts for better results and clarity.', href: '/tools/prompt-optimizer', category: 'AI', keywords: ['prompt', 'llm', 'gpt', 'claude', 'optimize'] },
    { id: 'pdf-extractor', name: 'PDF Text Extractor', description: 'Extract text from complex PDFs containing images with AI.', href: '/tools/pdf-extractor', category: 'AI', keywords: ['pdf', 'extract', 'text', 'ocr', 'document', 'llamaindex', 'ai'] },
    { id: 'transcript-generator', name: 'Transcript Generator', description: 'Convert speech to text instantly in your browser.', href: '/tools/transcript-generator', category: 'Utilities', keywords: ['speech', 'text', 'transcript', 'voice', 'dictation', 'mic', 'record'] },
    { id: 'javascript-compiler', name: 'JavaScript Compiler', description: 'Run, test, and debug JavaScript online with console output and syntax checks.', href: '/tools/javascript-compiler', category: 'Code', keywords: ['javascript', 'js', 'compiler', 'runner', 'debugger', 'console', 'syntax'] },
    { id: 'code-formatter', name: 'Code Formatter', description: 'Beautify JavaScript, HTML, CSS, JSON, and SQL code instantly.', href: '/tools/code-formatter', category: 'Code', keywords: ['format', 'prettier', 'clean', 'indent', 'beautify'] },
    { id: 'base64', name: 'Base64 Encoder/Decoder', description: 'Encode and decode Base64 strings for data transmission.', href: '/tools/base64', category: 'Encoding', keywords: ['base64', 'encode', 'decode', 'binary', 'string'] },
    { id: 'url-encoder', name: 'URL Encoder/Decoder', description: 'Convert URLs to safe encoded format and back.', href: '/tools/url-encoder', category: 'Encoding', keywords: ['url', 'encode', 'decode', 'uri', 'safe'] },
    { id: 'color-picker', name: 'Color Picker', description: 'Pick colors, convert formats, and generate CSS gradients.', href: '/tools/color-picker', category: 'Design', keywords: ['color', 'picker', 'hex', 'rgb', 'design'] },
    { id: 'jwt-decoder', name: 'JWT Decoder', description: 'Decode JWT tokens and generate cryptographic hashes.', href: '/tools/jwt-decoder', category: 'Security', keywords: ['jwt', 'token', 'decode', 'auth', 'inspect'] },
    { id: 'text-tools', name: 'Text Tools', description: 'Count characters and words, convert case, and clean up text.', href: '/tools/text-tools', category: 'Utilities', keywords: ['text', 'count', 'case', 'words', 'clean'] },
    { id: 'qr-code-generator', name: 'QR Code Generator', description: 'Generate custom QR codes for URLs, text, and more.', href: '/tools/qr-code-generator', category: 'Utilities', keywords: ['qr', 'code', 'link', 'generate', 'scan'] },
    { id: 'password-generator', name: 'Password Generator', description: 'Create secure passwords and check password strength.', href: '/tools/password-generator', category: 'Security', keywords: ['password', 'secure', 'random', 'gen', 'security'] },
    { id: 'uuid-generator', name: 'UUID Generator', description: 'Generate unique identifiers instantly.', href: '/tools/uuid-generator', category: 'Utilities', keywords: ['uuid', 'guid', 'id', 'unique', 'generate'] },
    { id: 'lorem-ipsum-generator', name: 'Lorem Ipsum Generator', description: 'Generate placeholder text for designs and mockups.', href: '/tools/lorem-ipsum-generator', category: 'Text', keywords: ['lorem', 'ipsum', 'placeholder', 'text', 'dummy'] },
    { id: 'timestamp-converter', name: 'Timestamp Converter', description: 'Convert Unix timestamps to dates and back.', href: '/tools/timestamp-converter', category: 'Utilities', keywords: ['time', 'unix', 'date', 'convert', 'epoch'] },
    { id: 'diff-checker', name: 'Diff Checker', description: 'Compare text files and highlight differences.', href: '/tools/diff-checker', category: 'Utilities', keywords: ['diff', 'compare', 'change', 'versions', 'text'] },
    { id: 'html-encoder', name: 'HTML Encoder', description: 'Encode and decode HTML entities for security and display.', href: '/tools/html-encoder', category: 'Web', keywords: ['html', 'encode', 'decode', 'entities', 'safe'] },
    { id: 'json-validator', name: 'JSON Validator', description: 'Validate, format, and minify JSON data instantly.', href: '/tools/json-validator', category: 'Data', keywords: ['json', 'validate', 'lint', 'schema', 'check'] },
    { id: 'image-compressor', name: 'Image Compressor', description: 'Compress images to reduce file size and improve performance.', href: '/tools/image-compressor', category: 'Media', keywords: ['image', 'compress', 'size', 'optimize', 'photo'] },
    { id: 'minifier', name: 'Minifier', description: 'Minify JavaScript, CSS, and HTML for production.', href: '/tools/minifier', category: 'Web', keywords: ['minify', 'compress', 'js', 'css', 'html'] },
    { id: 'xml-formatter', name: 'XML Formatter', description: 'Format, validate, and convert XML documents.', href: '/tools/xml-formatter', category: 'Data', keywords: ['xml', 'format', 'validate', 'pretty', 'data'] },
    { id: 'yaml-tools', name: 'YAML Tools', description: 'Convert YAML to JSON and validate YAML files.', href: '/tools/yaml-tools', category: 'Data', keywords: ['yaml', 'json', 'convert', 'config', 'data'] },
    { id: 'sketch-board', name: 'Sketch Board', description: 'Real-time collaborative whiteboard for diagrams and ideas.', href: '/tools/sketch-board', category: 'Design', keywords: ['sketch', 'draw', 'whiteboard', 'collaborate', 'diagram', 'canvas'] },
    { id: 'cron-job-generator', name: 'Cron Job Generator', description: 'Visual schedule builder for cron expressions with natural language.', href: '/tools/cron-job-generator', category: 'Utilities', keywords: ['cron', 'schedule', 'time', 'generator'] },
    { id: 'og-image-generator', name: 'OG Image Generator', description: 'Design and preview Open Graph social sharing cards.', href: '/tools/og-image-generator', category: 'Design', keywords: ['og', 'image', 'social', 'meta', 'maker'] },
    { id: 'http-headers-analyzer', name: 'HTTP Headers Analyzer', description: 'Analyze website security headers and get a security grade.', href: '/tools/http-headers-analyzer', category: 'Security', keywords: ['http', 'headers', 'security', 'scan'] },
    { id: 'push-notifications', name: 'Push Notifications', description: 'Add web push notifications with a management dashboard.', href: '/tools/push-notifications', category: 'Services', keywords: ['push', 'notifications', 'fcm', 'firebase', 'web push', 'alerts', 'engage'] },
    { id: 'woocommerce', name: 'WooCommerce', description: 'Secure store management with AI chat and CRUD workflows.', href: '/tools/woocommerce', category: 'Services', keywords: ['woo', 'ecommerce', 'store', 'manage', 'orders'] },
    { id: 'git-insights', name: 'Git Insights', description: 'Analyze GitHub repos with commit quality scoring and visual analytics.', href: '/tools/git-insights', category: 'Developer', keywords: ['git', 'github', 'commit', 'quality', 'analytics', 'repository', 'pr', 'pull request', 'branch', 'analysis', 'insights', 'code quality'] },
    { id: 'tailwind-animations', name: 'Tailwind Animations', description: 'Design GPU-accelerated Tailwind animations.', href: '/tools/tailwind-animations', category: 'Design', keywords: ['tailwind', 'animation', 'fx', 'design', 'css', 'motion'] },
    { id: 'zod-schema-generator', name: 'Zod Schema Factory', description: 'Transform JSON, TS, and GraphQL into Zod schemas.', href: '/tools/zod-schema-generator', category: 'Data', keywords: ['zod', 'schema', 'generator', 'prisma', 'json', 'typescript', 'graphql', 'factory'] },
    { id: 'tailwind-factory', name: 'Tailwind Design Factory', description: 'Build Tailwind design systems with color, spacing, and radius anchors.', href: '/tools/tailwind-factory', category: 'Design', keywords: ['tailwind', 'colors', 'palette', 'config', 'design system', 'css'] },
    { id: 'sql-performance-architect', name: 'SQL Performance Architect', description: 'Visualize Postgres EXPLAIN plans with an execution tree.', href: '/tools/sql-performance-architect', category: 'Database', keywords: ['sql', 'postgres', 'explain', 'analyze', 'database', 'performance', 'slow query', 'optimize'] },
    { id: 'steam-region-pricing', name: 'Steam Prices by Country', description: 'Compare the price of any Steam game across 41 regional stores.', href: '/tools/steam-region-pricing', category: 'Utilities', keywords: ['steam', 'games', 'price', 'region', 'cheap', 'argentina', 'turkey', 'vpn', 'deals'] },
    { id: 'passport-visa-map', name: 'Passport Visa Map', description: 'Visualize global travel freedom and visa requirements.', href: '/tools/passport-visa-map', category: 'Travel', keywords: ['visa', 'passport', 'travel', 'flight', 'freedom', 'immigration', 'holiday'] },
    { id: 'jwt-security-audit', name: 'JWT Security Auditor', description: 'Simulate breaches and test JWT security with active attacks.', href: '/tools/jwt-security-audit', category: 'Security', keywords: ['jwt', 'security', 'audit', 'hack', 'crack', 'brute force', 'token', 'exploit'] },
    { id: 'drive-converter', name: 'Drive Uploader', description: 'Upload files to Google Drive and generate shareable links.', href: '/tools/drive-converter', category: 'Utilities', keywords: ['drive', 'convert', 'pdf', 'doc', 'sheet', 'slide', 'google'] },
    { id: 'schema-forge', name: 'Schema-Forge Architect', description: 'Turn JSON into a fullstack blueprint in seconds.', href: '/tools/schema-forge', category: 'Developer', keywords: ['schema', 'forge', 'json', 'blueprint', 'generator'] },
    { id: 'readme-architect', name: 'Readme.md Architect', description: 'Create GitHub profile READMEs without writing code.', href: '/tools/readme-architect', category: 'Developer', keywords: ['readme', 'github', 'profile', 'markdown', 'generator', 'architect'] },
    { id: 'algo-rhythm', name: 'AlgoRhythm', description: '3D sorting visualizer with procedural audio.', href: '/tools/algo-rhythm', category: 'Developer', keywords: ['sort', 'algorithm', 'bubble', 'merge', 'quick', '3d', 'audio', 'visualizer', 'cs', 'learn'] },
    { id: 'cyber-trace', name: 'Cyber Trace', description: 'Visualize network paths on an interactive 3D globe.', href: '/tools/cyber-trace', category: 'Utilities', keywords: ['trace', 'map', 'globe', '3d', 'network', 'ip', 'geo', 'cyber', 'hack'] },
];

/** How categories are grouped on the homepage, in display order. */
export const TOOL_GROUPS: { title: string; categories: string[] }[] = [
    { title: 'Data and text', categories: ['Data', 'Text', 'Content', 'Encoding'] },
    { title: 'Code and APIs', categories: ['Code', 'Developer', 'Web'] },
    { title: 'Databases and services', categories: ['Database', 'Services'] },
    { title: 'AI', categories: ['AI'] },
    { title: 'Security', categories: ['Security'] },
    { title: 'Design and media', categories: ['Design', 'Media'] },
    { title: 'Everyday', categories: ['Utilities', 'Travel'] },
];

/** The tools people find most through search, most popular first. */
export const POPULAR_TOOL_IDS = [
    'steam-region-pricing',
    'prompt-optimizer',
    'qr-code-generator',
    'url-encoder',
    'http-headers-analyzer',
    'color-picker',
];

export const getTool = (id: string) => TOOLS.find((tool) => tool.id === id)!;
