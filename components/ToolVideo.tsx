import { TOOL_VIDEOS } from '@/content/tool-videos';
import { SITE_URL } from '@/lib/seo';
import { getTool } from '@/lib/tools';
import FilmPlayer from './FilmPlayer';

/** The film of a tool, for use inside a .wup-article. It has no sound, and only its first picture is loaded before someone presses play. */
export default function ToolVideo({ id, heading = true }: { id: string; heading?: boolean }) {
    const film = TOOL_VIDEOS[id];
    const data = {
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: `${getTool(id).name}: ${film.title}`,
        description: film.story,
        thumbnailUrl: `${SITE_URL}/videos/${id}.webp`,
        contentUrl: `${SITE_URL}/videos/${id}.mp4`,
        uploadDate: `${film.date}T12:00:00+00:00`,
        duration: `PT${film.seconds}S`,
    };

    return (
        <>
            {heading && <h2>How it works, in {film.seconds} seconds</h2>}
            <figure>
                <FilmPlayer id={id} title={film.title} />
                <figcaption className="mt-3 text-[0.9375rem] leading-6 text-muted">{film.story} The film has no sound.</figcaption>
            </figure>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
        </>
    );
}
