export interface ToolVideo {
    /** The question on the first picture. */
    title: string;
    seconds: number;
    /** What happens in the film, for everyone who can't or doesn't want to watch it. */
    story: string;
    /** Day it was recorded. */
    date: string;
}

/** Short films of the tools in use, recorded on the site itself. The files are public/videos/<id>.mp4 and <id>.jpg. */
export const TOOL_VIDEOS: Record<string, ToolVideo> = {
    'steam-region-pricing': {
        title: 'One game. 41 prices.',
        seconds: 20,
        story: 'We search for Factorio and see the cheapest store, Ukraine at $6.67, and the dearest, Switzerland at $46.25. Two clicks on the map show India and Brazil. Then we compare with the United Kingdom instead of the United States and read the list of all stores. The prices are from 30 December 2026.',
        date: '2026-12-30',
    },
    'prompt-optimizer': {
        title: 'What is the AI guessing?',
        seconds: 23,
        story: 'We type "write a good email to my customers about the new opening hours". Only one of seven points is clear. We add the facts, the tone and the length, and the clearer prompt is put together on the way. At the end we copy it.',
        date: '2026-12-30',
    },
    'qr-code-generator': {
        title: 'Stop spelling out the Wi-Fi password',
        seconds: 21,
        story: 'We type the name and the password of a guest Wi-Fi, and the code appears. The page reads it back three times, once with a stain on it. For a code that hangs outside we choose a higher repair level, and then we save it as SVG.',
        date: '2026-12-30',
    },
    'url-encoder': {
        title: 'What is hiding in this link?',
        seconds: 20,
        story: 'We paste a link full of codes and read it as plain text. Below, every part of it gets its own line, such as the search words and where the visitor came from. Then the other way round: "fish & chips" becomes fish%20%26%20chips, ready to go into a link.',
        date: '2026-12-30',
    },
    'http-headers-analyzer': {
        title: 'How well protected is your website?',
        seconds: 19,
        story: 'We check example.com, and it gets an F with 22 of 100 points. The list explains what each missing header would prevent. We choose Apache as the server and copy the lines to add.',
        date: '2026-12-30',
    },
    'color-picker': {
        title: 'One colour. Every format.',
        seconds: 21,
        story: 'We type "teal" and get the colour as HEX, RGB, HSL and OKLCH, with lighter and darker shades. Next to orange it makes a gradient that turns grey in the middle, until we tick "Keep the middle bright". Then we copy the CSS.',
        date: '2026-12-30',
    },
};
