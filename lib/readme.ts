// Builds README files from form fields. Empty fields leave no trace.

/** Name, logo in the Simple Icons set that shields.io uses, badge colour. */
export const SKILLS: [string, string, string][] = [
    ['JavaScript', 'javascript', '323330'], ['TypeScript', 'typescript', '3178c6'], ['Python', 'python', '3776ab'], ['Java', 'openjdk', '437291'], ['C#', 'dotnet', '512bd4'], ['C++', 'cplusplus', '00599c'], ['Go', 'go', '007d9c'], ['Rust', 'rust', '000000'], ['PHP', 'php', '777bb4'], ['Ruby', 'ruby', 'cc342d'], ['Kotlin', 'kotlin', '7f52ff'], ['Swift', 'swift', 'f05138'], ['Dart', 'dart', '0175c2'],
    ['React', 'react', '20232a'], ['Next.js', 'nextdotjs', '000000'], ['Vue', 'vuedotjs', '35495e'], ['Nuxt', 'nuxt', '003c3c'], ['Angular', 'angular', 'c3002f'], ['Svelte', 'svelte', 'ff3e00'], ['Astro', 'astro', '17191e'], ['Tailwind CSS', 'tailwindcss', '0f172a'], ['Sass', 'sass', 'cc6699'],
    ['Node.js', 'nodedotjs', '3c873a'], ['Express', 'express', '404d59'], ['NestJS', 'nestjs', 'e0234e'], ['FastAPI', 'fastapi', '009688'], ['Django', 'django', '092e20'], ['Flask', 'flask', '3babc3'], ['Spring', 'spring', '6db33f'], ['Laravel', 'laravel', 'ff2d20'], ['Rails', 'rubyonrails', 'd30001'], ['GraphQL', 'graphql', 'e10098'],
    ['PostgreSQL', 'postgresql', '4169e1'], ['MySQL', 'mysql', '4479a1'], ['SQLite', 'sqlite', '003b57'], ['MongoDB', 'mongodb', '47a248'], ['Redis', 'redis', 'ff4438'], ['Firebase', 'firebase', 'dd2c00'], ['Supabase', 'supabase', '1f1f1f'],
    ['Docker', 'docker', '2496ed'], ['Kubernetes', 'kubernetes', '326ce5'], ['Terraform', 'terraform', '844fba'], ['GitHub Actions', 'githubactions', '2088ff'], ['Linux', 'linux', '333333'], ['Nginx', 'nginx', '009639'], ['AWS', '', '232f3e'], ['Google Cloud', 'googlecloud', '4285f4'], ['Vercel', 'vercel', '000000'], ['Cloudflare', 'cloudflare', 'f38020'],
    ['Git', 'git', 'f05032'], ['Figma', 'figma', 'f24e1e'], ['Flutter', 'flutter', '02569b'], ['Android', 'android', '3ddc84'], ['TensorFlow', 'tensorflow', 'ff6f00'], ['PyTorch', 'pytorch', 'ee4c2c'], ['Unity', 'unity', '000000'], ['Blender', 'blender', 'e87d0d'],
];

/** A dash, underscore or space has a special meaning in a badge address. */
const badgeText = (text: string) => encodeURIComponent(text.replace(/-/g, '--').replace(/_/g, '__').replace(/ /g, '_'));
export const skillBadge = ([name, logo, colour]: [string, string, string]) => `![${name}](https://img.shields.io/badge/${badgeText(name)}-${colour}?style=flat-square${logo ? `&logo=${logo}&logoColor=white` : ''})`;

const list = (text: string) => text.split('\n').map((line) => line.replace(/^\s*[-*]\s*/, '').trim()).filter(Boolean);
const join = (parts: (string | false | undefined)[]) => `${parts.filter(Boolean).join('\n\n')}\n`;
const address = (link: string) => (/^[a-z]+:/i.test(link) ? link : /^[^\s/@]+@[^\s/]+$/.test(link) ? `mailto:${link}` : `https://${link}`);

export interface Profile { user: string; name: string; intro: string; work: string; learning: string; ask: string; links: string; skills: string[]; streak: boolean; card: boolean; }

const KNOWN: [RegExp, string][] = [[/linkedin\.com/, 'LinkedIn'], [/(^|\/|\.)(x|twitter)\.com/, 'X'], [/bsky\.app/, 'Bluesky'], [/mastodon|fosstodon/, 'Mastodon'], [/youtube\.com/, 'YouTube'], [/instagram\.com/, 'Instagram'], [/dev\.to/, 'DEV'], [/medium\.com/, 'Medium'], [/stackoverflow\.com/, 'Stack Overflow'], [/^mailto:/, 'Email']];
const linkName = (url: string) => KNOWN.find(([pattern]) => pattern.test(url))?.[1] ?? url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

export function profileReadme({ user, name, intro, work, learning, ask, links, skills, streak, card }: Profile) {
    const id = encodeURIComponent(user.trim().replace(/^@/, ''));
    const about = [work && `- Working on ${work}`, learning && `- Learning ${learning}`, ask && `- Ask me about ${ask}`].filter(Boolean).join('\n');
    const picked = SKILLS.filter(([skill]) => skills.includes(skill));
    return join([
        `# Hi, I'm ${name.trim() || 'Your Name'}`,
        intro.trim(),
        about,
        list(links).length > 0 && list(links).map(address).map((url) => `[${linkName(url)}](${url})`).join(' · '),
        picked.length > 0 && `## Tools I use\n\n${picked.map(skillBadge).join('\n')}`,
        id && (streak || card) && `## On GitHub`,
        id && card && `![Profile summary of ${id}](https://github-profile-summary-cards.vercel.app/api/cards/profile-details?username=${id}&theme=github)`,
        id && streak && `![Contribution streak of ${id}](https://streak-stats.demolab.com/?user=${id}&theme=default&hide_border=true)`,
    ]);
}

export interface Project { title: string; about: string; repo: string; pkg: string; picture: string; features: string; install: string; usage: string; language: string; contribute: boolean; licence: string; }

export function projectReadme({ title, about, repo, pkg, picture, features, install, usage, language, contribute, licence }: Project) {
    const path = repo.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//, '').replace(/(\.git)?\/?$/, '');
    const known = /^[\w.-]+\/[\w.-]+$/.test(path);
    const heading = title.trim() || 'Project name';
    const badges = [
        pkg.trim() && `[![npm version](https://img.shields.io/npm/v/${pkg.trim()})](https://www.npmjs.com/package/${pkg.trim()})`,
        known && licence && `[![License](https://img.shields.io/github/license/${path})](LICENSE)`,
        known && `[![Open issues](https://img.shields.io/github/issues/${path})](https://github.com/${path}/issues)`,
    ].filter(Boolean).join('\n');
    const clone = known ? `git clone https://github.com/${path}.git\ncd ${path.split('/')[1]}` : '';
    const setup = install.trim() || (pkg.trim() ? `npm install ${pkg.trim()}` : clone);
    return join([
        `# ${heading}`,
        badges,
        about.trim(),
        picture.trim() && `![Screenshot of ${heading}](${picture.trim()})`,
        list(features).length > 0 && `## Features\n\n${list(features).map((line) => `- ${line}`).join('\n')}`,
        setup && `## Installation\n\n\`\`\`bash\n${setup}\n\`\`\``,
        usage.trim() && `## Usage\n\n\`\`\`${language}\n${usage.trim()}\n\`\`\``,
        contribute && `## Contributing\n\nFound a bug or have an idea? ${known ? `[Open an issue](https://github.com/${path}/issues)` : 'Open an issue'} first, so that we can talk it over before you write code. Pull requests are welcome.`,
        licence && `## License\n\n${licence}. See [LICENSE](LICENSE) for the full text.`,
    ]);
}
