import type { Config } from "tailwindcss";

// The look is a cutting mat: green mat, yellow folding ruler, white sheets laid on top.
const mat = {
    50: '#eef6f3', 100: '#dcebe6', 200: '#b9d8cf', 300: '#8abfb1', 400: '#52a08e', 500: '#1f7d6b',
    600: '#0f6a5a', 700: '#0f5147', 800: '#0b3f37', 900: '#082f29', 950: '#051f1b',
};

const graphite = {
    50: '#f5f8f6', 100: '#eaefec', 200: '#d0dad5', 300: '#b0bfb8', 400: '#7f928b', 500: '#5f736c',
    600: '#4a5d57', 700: '#374742', 800: '#22302c', 900: '#11201c', 950: '#0a1512',
};

const fontStack = ['"Recursive Extra"', 'var(--font-recursive)', 'system-ui', 'sans-serif'].join(', ');

const config: Config = {
    darkMode: 'class',
    content: [
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
        "./lib/**/*.{ts,tsx}",
        "./content/**/*.{ts,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                canvas: '#eff3f1',
                surface: '#ffffff',
                ink: '#11201c',
                muted: '#4a5d57',
                line: '#d0dad5',
                accent: { DEFAULT: '#0f6a5a', strong: '#0b4f44', soft: '#dcebe6' },
                mat: { ...mat, DEFAULT: '#0f5147', deep: '#0b3f37', text: '#d3e6e0' },
                rule: { DEFAULT: '#ffcc1a', soft: '#fff1b8' },
                // Older tools were written with Tailwind's blues and greys. These ramps bring them onto the mat.
                primary: mat, secondary: mat, blue: mat, indigo: mat, violet: mat, purple: mat, fuchsia: mat, sky: mat, cyan: mat, teal: mat,
                slate: graphite, gray: graphite, zinc: graphite, neutral: graphite, stone: graphite,
            },
            fontFamily: {
                // One variable font does all three jobs: MONO makes it a code face, CASL gives headings their hand-lettered shape.
                sans: [fontStack, { fontVariationSettings: '"MONO" 0, "CASL" 0' }],
                display: [fontStack, { fontVariationSettings: '"MONO" 0, "CASL" 1' }],
                mono: ['"Recursive Extra", var(--font-recursive), ui-monospace, Menlo, monospace', { fontVariationSettings: '"MONO" 1, "CASL" 0' }],
            },
            boxShadow: {
                sheet: '0 1px 0 rgb(17 32 28 / 0.06), 0 18px 36px -22px rgb(8 47 41 / 0.55)',
            },
            animation: {
                'fade-in': 'fadeIn 0.3s ease-out',
                'slide-up': 'slideUp 0.3s ease-out',
                'marquee': 'marquee 25s linear infinite',
            },
            keyframes: {
                fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
                slideUp: { '0%': { transform: 'translateY(8px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
                marquee: { '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'translateX(-100%)' } },
            },
        },
    },
    plugins: [
    ],
};

export default config;
