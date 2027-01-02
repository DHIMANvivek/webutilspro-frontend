import { Download as DownloadIcon, Github } from 'lucide-react';
import AviatorActions, { type SystemDownload } from '@/components/AviatorActions';
import FilmPlayer from '@/components/FilmPlayer';
import PageHero from '@/components/PageHero';
import { AVIATOR_FILM } from '@/content/aviator-film';
import { AVIATOR_REPO, getRelease, type Download } from '@/lib/aviator';
import { generateBreadcrumb, generateMetadata as seo, SITE_URL } from '@/lib/seo';

// Look for a new release every five minutes.
export const revalidate = 300;

const GUIDE = '/guides/ai-computer-control';
const DESCRIPTION = 'Aviator is a free, open-source app for Mac, Windows and Linux. Say or type what you want, and it clicks and types for you, with the AI subscription, API key or local model you choose.';

export const metadata = seo({ title: 'Aviator: control your computer by voice, with your own AI', description: DESCRIPTION, canonical: '/aviator' });

const link = 'font-bold text-accent-strong underline decoration-accent/40 underline-offset-4 hover:decoration-accent-strong';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const CONNECTIONS = [
    ['Gemini Live', 'A key from Google AI Studio', 'Included'],
    ['ChatGPT plan', 'The Codex app for the terminal, signed in with ChatGPT', 'With models marked Voice'],
    ['Claude plan', 'Claude Code, signed in. Read the note below first', 'Included, it runs on your computer'],
    ['OpenAI API', 'An API key. It is billed separately from ChatGPT', 'Included'],
    ['OpenRouter', 'An API key', 'With models marked Voice'],
    ['Ollama', 'Ollama with a model that can see pictures. It runs on your computer', 'Included, it runs on your computer'],
];

const STEPS = [
    ['Install it', 'On a Mac, drag Aviator into Applications. Your system stops the first start, because Aviator has no paid certificate. The download boxes above say what to press.'],
    ['Choose your AI', 'Open Settings, then Connection, and pick one from the list below. You can change it at any time.'],
    ['Allow access', 'On a Mac, Aviator needs Accessibility to click and type, Screen Recording to see, and the microphone if you want to speak. Windows only has a switch for the microphone.'],
    ['Try something harmless', 'Type “label Hello”. A label appears on your screen, without any AI. Then open an empty document and try “type Hello”.'],
];

/** What you can say when something on the screen moves, and what Aviator does then. */
const MOVING = [
    ['“Click every mole that pops up.”', 'The AI says where to look, and Aviator clicks whatever appears there, in about a tenth of a second. It stops after 20 seconds at most.'],
    ['“Press Skip when it appears.”', 'Aviator watches the screen on your computer, and the AI looks again as soon as something changes.'],
];

export default async function AviatorPage() {
    const release = await getRelease();
    const breadcrumb = generateBreadcrumb([{ name: 'Home', url: SITE_URL }, { name: 'Aviator', url: `${SITE_URL}/aviator` }]);
    const app = {
        '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Aviator', description: DESCRIPTION, url: `${SITE_URL}/aviator`,
        applicationCategory: 'UtilitiesApplication', operatingSystem: 'macOS 13 or later, Windows 10 or later, Linux', license: `${AVIATOR_REPO}/blob/main/LICENSE`,
        ...(release && { softwareVersion: release.version, downloadUrl: release.page }),
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    };

    const systems = {
        mac: { name: 'Mac', needs: 'macOS 13 or later and Apple silicon', file: release?.mac },
        windows: { name: 'Windows', needs: 'Windows 10 or 11, 64-bit', file: release?.windows },
        linux: { name: 'Linux', needs: 'Hyprland or X11, on 64-bit Intel or AMD', file: release?.appImage },
    };

    const film = {
        '@context': 'https://schema.org', '@type': 'VideoObject', name: `Aviator: ${AVIATOR_FILM.title}`, description: AVIATOR_FILM.description, url: `${SITE_URL}/aviator#film`,
        thumbnailUrl: `${SITE_URL}/videos/aviator.webp`, contentUrl: `${SITE_URL}/videos/aviator.mp4`, uploadDate: `${AVIATOR_FILM.date}T12:00:00+00:00`, duration: `PT${AVIATOR_FILM.seconds}S`,
        transcript: AVIATOR_FILM.transcript.join(' '),
    };

    return (
        <div className="wup-page-shell">
            <PageHero
                title="Aviator: control your computer by voice, with your own AI"
                lead="Say or type what you want, and Aviator clicks, types and scrolls for you. It’s free and open source, and you decide which AI does the work."
                crumbs={[{ name: 'Aviator', href: '/aviator' }]}
                aside={
                    <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-1">
                        <Bar label="Type it" src="/aviator/command.webp" height={160} alt="The Aviator bar with the typed question: When’s my design review?" />
                        <Bar label="Or say it" src="/aviator/listening.webp" height={256} alt="The same bar while it listens, with the answer: Thursday at 2 pm." />
                    </div>
                }
            >
                <AviatorActions version={release?.version} systems={systems} guide={GUIDE} length={clock(AVIATOR_FILM.seconds)} />
            </PageHero>

            <section id="film" className="container-custom scroll-mt-20 pt-10 md:pt-12">
                <h2 className="wup-heading">See it work, then set it up</h2>
                <div className="mt-6"><FilmPlayer id="aviator" title={AVIATOR_FILM.title} chapters={AVIATOR_FILM.chapters} sound /></div>
                <p className="mt-4 max-w-4xl text-[0.9375rem] leading-6 text-muted">
                    We re-created the screens for this film, with an invented flight site and shorter waiting times. In real use, each step takes your AI a few seconds. The voices are computer-generated.
                </p>
                <details className="mt-3 max-w-4xl">
                    <summary className="cursor-pointer font-bold text-accent-strong">Read what is said</summary>
                    <div className="mt-3 space-y-3 leading-7">{AVIATOR_FILM.transcript.map((text) => <p key={text}>{text}</p>)}</div>
                </details>
            </section>

            <section id="video" className="container-custom scroll-mt-20 pt-12 md:pt-16">
                <h2 className="wup-heading">New: it keeps up with things that move</h2>
                <p className="mt-3 max-w-3xl text-lg leading-8 text-muted">An AI needs a few seconds for each look at your screen. Since version 0.8.4, Aviator can react by itself in between.</p>
                <dl className="wup-panel mt-6 divide-y divide-line overflow-hidden">
                    {MOVING.map(([say, result]) => (
                        <div key={say} className="grid md:grid-cols-2">
                            <dt className="px-5 pb-3 pt-5 font-display text-xl font-bold leading-snug md:p-6">{say}</dt>
                            <dd className="bg-rule-soft px-5 py-4 leading-7 md:p-6">{result}</dd>
                        </div>
                    ))}
                </dl>
                <p className="mt-5 max-w-4xl leading-7">
                    <strong>Photo or video?</strong> Aviator normally shows your AI single pictures. To let ChatGPT, Claude or OpenRouter see movement too, open Settings, then Preferences, and set <em>What the AI sees</em> to
                    {' '}<em>Photo and video</em>. The AI then also gets small pictures of the last few seconds, which uses up more of your plan. Gemini Live always gets about one picture a second. Quick reactions and <em>Photo and video</em> don’t work on Hyprland yet.
                </p>
            </section>

            <section id="download" className="container-custom scroll-mt-20 py-12 md:py-16">
                <h2 className="wup-heading">Download Aviator{release && ` ${release.version}`}</h2>
                {!release && (
                    <p className="mt-4 max-w-3xl text-lg leading-8 text-muted">
                        GitHub, where the files are, isn’t answering us right now. You find them all on the <a href={`${AVIATOR_REPO}/releases/latest`} className={link}>release page</a>.
                    </p>
                )}
                <ul className="mt-6 grid gap-5 md:grid-cols-3">
                    <System {...systems.mac} label="Download for Mac" start={<>Your Mac stops it. Open <em>System Settings</em>, then <em>Privacy &amp; Security</em>, scroll down, and press <em>Open Anyway</em>.</>}>
                        On an Intel Mac, <a href={`${AVIATOR_REPO}/blob/main/docs/mac.md`} className={link}>run it from source</a>.
                    </System>
                    <System {...systems.windows} label="Download for Windows" start={<>Windows stops it. Press <em>More info</em>, then <em>Run anyway</em>.</>}>
                        New, and so far checked by automatic tests only. Read the <a href={`${AVIATOR_REPO}/blob/main/docs/windows.md`} className={link}>Windows guide</a> first. Aviator can’t start where Smart App Control is on.
                    </System>
                    <System {...systems.linux} label="Download the AppImage" start={<>Make the file executable in its properties, or with <code>chmod +x</code>.</>}>
                        {release?.archive && <><a href={release.archive.url} className={link}>Or take the archive (.tar.gz)</a>. </>}
                        Install the <a href={`${AVIATOR_REPO}/blob/main/docs/linux.md`} className={link}>desktop tools</a> first. Other Wayland desktops don’t work yet.
                    </System>
                </ul>
                <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem]">
                    <a href={AVIATOR_REPO} className={`${link} inline-flex items-center gap-1.5`}><Github className="h-4 w-4" aria-hidden="true" /> Source code</a>
                    {release && <a href={release.page} className={link}>What’s new</a>}
                    {release?.sums && <a href={release.sums} className={link}>Checksums (SHA-256)</a>}
                </p>
            </section>

            <section className="border-y border-line bg-rule-soft">
                <div className="container-custom grid gap-x-16 gap-y-6 py-12 md:grid-cols-2 md:py-14">
                    <div>
                        <h2 className="wup-heading">Read this before you start</h2>
                        <p className="mt-4 text-lg leading-8">
                            <strong>Aviator clicks and types without asking you first.</strong> An AI can misread a request or press the wrong button. To approve each step yourself, open Settings, then
                            Preferences, and turn on <em>Ask before clicking and typing</em>.
                        </p>
                    </div>
                    <ul className="list-disc space-y-3 pl-6 text-[1.0625rem] leading-7 marker:text-accent md:pt-2">
                        <li><strong>Stop it</strong> with Esc or the Stop button. On Windows, moving the mouse stops it too.</li>
                        <li><strong>Close what is private.</strong> The AI you choose receives pictures of your screen.</li>
                        <li><strong>On Mac and Windows, close your mail too.</strong> The AI is told to ask before it uses mail, but an open mail window is in the picture. Only on Hyprland does Aviator black it out.</li>
                        <li><strong>Commands that can’t be undone,</strong> such as <code>rm -rf</code>, need your yes. That list is short, so don’t rely on it.</li>
                    </ul>
                </div>
            </section>

            <section className="container-custom py-12 md:py-16">
                <h2 className="wup-heading">Ready in four steps</h2>
                <ol className="mt-6 grid gap-x-8 gap-y-8 md:grid-cols-2 lg:grid-cols-4">
                    {STEPS.map(([title, text], index) => (
                        <li key={title} className="border-t-4 border-rule pt-4">
                            <h3 className="font-display text-xl font-bold leading-snug">{index + 1}. {title}</h3>
                            <p className="mt-2 leading-7 text-muted">{text}</p>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="container-custom pb-12 md:pb-16">
                <h2 className="wup-heading">Bring your own AI</h2>
                <div className="wup-article mt-5 !max-w-4xl">
                    <div className="wup-scroll" tabIndex={0}>
                        <table className="wup-table">
                            <thead><tr><th scope="col">Connection</th><th scope="col">What you need</th><th scope="col">Voice</th></tr></thead>
                            <tbody>{CONNECTIONS.map(([name, needs, voice]) => <tr key={name}><td><strong>{name}</strong></td><td>{needs}</td><td>{voice}</td></tr>)}</tbody>
                        </table>
                    </div>
                    <p>
                        <strong>About the Claude plan.</strong> Anthropic <a href="https://code.claude.com/docs/en/legal-and-compliance">doesn’t allow other apps</a> to send requests through your Claude plan. Aviator
                        starts the Claude Code that you installed and signed in to yourself, and the rules don’t clearly say whether that is fine. To be on the safe side, choose another connection.
                    </p>
                    <p>
                        <strong>Backups.</strong> If your AI doesn’t answer, Aviator sends the same request to the next one it finds: ChatGPT or Claude, if you are signed in to Codex or Claude Code on this computer, and
                        then services whose key you have saved. It does that even if you chose Ollama. If nothing may leave your computer, sign out of both and don’t save any keys.
                    </p>
                    <p>
                        <strong>Speaking works right away.</strong> Since version 0.8.5, Aviator brings Whisper along, a free program that turns speech into text on your own computer. On a MacBook Air with M4, a clear request in English goes to your AI about 0.6 seconds after your last word. For Hindi and other languages, add a better speech model: <a href={`${AVIATOR_REPO}/blob/main/docs/mac.md#3-speak`}>on a Mac</a> or <a href={`${AVIATOR_REPO}/blob/main/docs/windows.md#3-speak`}>on Windows</a>.
                    </p>
                </div>
            </section>

            <section className="border-t border-line bg-surface">
                <div className="container-custom grid gap-x-16 gap-y-8 py-12 md:grid-cols-2 md:py-16">
                    <div>
                        <h2 className="wup-heading">Where your data goes</h2>
                        <p className="mt-4 text-lg leading-8 text-muted">
                            Not to WebUtilsPro. Aviator talks to the AI that you choose, and that company receives your requests and pictures of your screen. If it doesn’t answer, a backup receives them instead.
                            Keys stay on your computer, encrypted. <a href={`${AVIATOR_REPO}/blob/main/SECURITY.md`} className={link}>All the details</a>
                        </p>
                    </div>
                    <div>
                        <h2 className="wup-heading">Who made it</h2>
                        <p className="mt-4 text-lg leading-8 text-muted">
                            Aviator is our edition of <a href="https://github.com/saadkamal/opensky" className={link}>Opensky</a> by Saad Kamal and contributors, who did most of the work. We added holding a key to talk, the
                            small bar, and switching between AIs. Both are free under the MIT license. Neither belongs to OpenAI, Anthropic or Google.
                        </p>
                    </div>
                </div>
            </section>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([breadcrumb, app, film]) }} />
        </div>
    );
}

/** One way to ask, with a picture of the bar. */
function Bar({ label, src, height, alt }: { label: string; src: string; height: number; alt: string }) {
    return (
        <figure>
            <figcaption className="pl-2 font-display text-lg font-bold leading-tight">{label}</figcaption>
            <img src={src} width={800} height={height} alt={alt} className="mt-1 h-auto w-full max-w-[26rem]" />
        </figure>
    );
}

function System({ name, needs, file, label, start, children }: SystemDownload & { label: string; start: React.ReactNode; children: React.ReactNode }) {
    return (
        <li className="wup-panel flex flex-col p-5 md:p-6">
            <h3 className="font-display text-2xl font-extrabold">{name}</h3>
            <p className="mt-1 text-muted">{needs}</p>
            {file && <a href={file.url} className="btn-primary mt-5"><DownloadIcon className="h-4 w-4" aria-hidden="true" /> {label}{file.megabytes && ` (${file.megabytes} MB)`}</a>}
            <p className="mt-4 rounded-md bg-rule-soft px-3.5 py-3 text-[0.9375rem] leading-6"><strong>The first start:</strong> {start}</p>
            <p className="mt-4 text-[0.9375rem] leading-6">{children}</p>
        </li>
    );
}
