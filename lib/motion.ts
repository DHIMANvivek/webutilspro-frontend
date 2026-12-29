// Animations for Tailwind CSS. `{n}` in a keyframe stands for the strength the reader sets.

export interface Effect {
    id: string;
    name: string;
    use: 'Appearing' | 'Getting attention' | 'Always moving';
    frames: Record<string, Record<string, string>>;
    /** Seconds. */
    duration: number;
    easing: string;
    loop: boolean;
    strength?: { label: string; value: number; min: number; max: number; unit: string };
    sample: 'card' | 'button' | 'text' | 'skeleton' | 'bell';
    /** Extra classes that the animation needs on the element. */
    classes?: string;
}

const px = (value: number, max = 120) => ({ label: 'Distance', value, min: 4, max, unit: 'px' });
const deg = (value: number, max: number) => ({ label: 'Angle', value, min: 1, max, unit: '°' });

export const EFFECTS: Effect[] = [
    { id: 'fade-in', name: 'Fade in', use: 'Appearing', duration: 0.5, easing: 'ease-out', loop: false, sample: 'card', frames: { from: { opacity: '0' }, to: { opacity: '1' } } },
    { id: 'fade-up', name: 'Rise and fade in', use: 'Appearing', duration: 0.6, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', loop: false, sample: 'card', strength: px(24), frames: { from: { opacity: '0', transform: 'translateY({n}px)' }, to: { opacity: '1', transform: 'translateY(0)' } } },
    { id: 'slide-in', name: 'Slide in from the left', use: 'Appearing', duration: 0.5, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', loop: false, sample: 'card', strength: px(60, 300), frames: { from: { opacity: '0', transform: 'translateX(-{n}px)' }, to: { opacity: '1', transform: 'translateX(0)' } } },
    { id: 'pop-in', name: 'Pop in', use: 'Appearing', duration: 0.45, easing: 'ease-out', loop: false, sample: 'card', strength: { label: 'Overshoot', value: 6, min: 0, max: 30, unit: '%' }, frames: { '0%': { opacity: '0', transform: 'scale(0.8)' }, '65%': { opacity: '1', transform: 'scale(calc(1 + {n} / 100))' }, '100%': { transform: 'scale(1)' } } },
    { id: 'flip-in', name: 'Flip open', use: 'Appearing', duration: 0.6, easing: 'ease-out', loop: false, sample: 'card', strength: deg(80, 90), frames: { from: { opacity: '0', transform: 'perspective(600px) rotateX(-{n}deg)' }, to: { opacity: '1', transform: 'perspective(600px) rotateX(0)' } } },
    { id: 'blur-in', name: 'Come into focus', use: 'Appearing', duration: 0.7, easing: 'ease-out', loop: false, sample: 'text', strength: { label: 'Blur', value: 12, min: 2, max: 40, unit: 'px' }, frames: { from: { opacity: '0', filter: 'blur({n}px)' }, to: { opacity: '1', filter: 'blur(0)' } } },
    { id: 'reveal', name: 'Wipe in', use: 'Appearing', duration: 0.8, easing: 'ease-in-out', loop: false, sample: 'text', frames: { from: { 'clip-path': 'inset(0 100% 0 0)' }, to: { 'clip-path': 'inset(0 0 0 0)' } } },
    { id: 'shake', name: 'Shake', use: 'Getting attention', duration: 0.5, easing: 'ease-in-out', loop: false, sample: 'button', strength: px(8, 40), frames: { '0%, 100%': { transform: 'translateX(0)' }, '20%, 60%': { transform: 'translateX(-{n}px)' }, '40%, 80%': { transform: 'translateX({n}px)' } } },
    { id: 'wiggle', name: 'Wiggle', use: 'Getting attention', duration: 0.6, easing: 'ease-in-out', loop: true, sample: 'button', strength: deg(4, 30), frames: { '0%, 100%': { transform: 'rotate(-{n}deg)' }, '50%': { transform: 'rotate({n}deg)' } } },
    { id: 'ring', name: 'Ring like a bell', use: 'Getting attention', duration: 1.2, easing: 'ease-in-out', loop: true, sample: 'bell', classes: 'origin-top', strength: deg(18, 45), frames: { '0%, 50%, 100%': { transform: 'rotate(0)' }, '10%, 30%': { transform: 'rotate({n}deg)' }, '20%, 40%': { transform: 'rotate(-{n}deg)' } } },
    { id: 'heartbeat', name: 'Heartbeat', use: 'Getting attention', duration: 1.3, easing: 'ease-in-out', loop: true, sample: 'button', strength: { label: 'Growth', value: 12, min: 2, max: 50, unit: '%' }, frames: { '0%, 28%, 70%, 100%': { transform: 'scale(1)' }, '14%, 42%': { transform: 'scale(calc(1 + {n} / 100))' } } },
    { id: 'halo', name: 'Pulse ring', use: 'Getting attention', duration: 1.6, easing: 'ease-out', loop: true, sample: 'button', strength: { label: 'Size', value: 18, min: 4, max: 60, unit: 'px' }, frames: { '0%': { 'box-shadow': '0 0 0 0 rgb(15 106 90 / 0.6)' }, '80%, 100%': { 'box-shadow': '0 0 0 {n}px rgb(15 106 90 / 0)' } } },
    { id: 'float', name: 'Float', use: 'Always moving', duration: 3, easing: 'ease-in-out', loop: true, sample: 'card', strength: px(12, 60), frames: { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-{n}px)' } } },
    { id: 'shimmer', name: 'Loading shimmer', use: 'Always moving', duration: 1.6, easing: 'linear', loop: true, sample: 'skeleton', classes: 'bg-[linear-gradient(90deg,#e2e8f0_25%,#f8fafc_50%,#e2e8f0_75%)] bg-[length:200%_100%]', frames: { from: { 'background-position': '200% 0' }, to: { 'background-position': '-200% 0' } } },
    { id: 'gradient-text', name: 'Moving colours in text', use: 'Always moving', duration: 5, easing: 'linear', loop: true, sample: 'text', classes: 'bg-[linear-gradient(90deg,#0f6a5a,#f59e0b,#0f6a5a)] bg-[length:200%_100%] bg-clip-text text-transparent', frames: { from: { 'background-position': '0% 0' }, to: { 'background-position': '200% 0' } } },
    { id: 'marquee', name: 'Ticker', use: 'Always moving', duration: 8, easing: 'linear', loop: true, sample: 'text', classes: 'whitespace-nowrap', frames: { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(-100%)' } } },
];

export const EASINGS: [string, string][] = [['linear', 'Even'], ['ease-out', 'Slows down'], ['ease-in', 'Speeds up'], ['ease-in-out', 'Soft at both ends'], ['cubic-bezier(0.16, 1, 0.3, 1)', 'Quick, then very soft'], ['cubic-bezier(0.34, 1.56, 0.64, 1)', 'Springs past the end']];

export interface Settings { duration: number; delay: number; easing: string; loop: boolean; strength: number }

export function framesOf(effect: Effect, strength: number) {
    return Object.entries(effect.frames).map(([at, rules]) => [at, Object.entries(rules).map(([name, value]) => [name, value.replace(/\{n\}/g, String(strength))] as [string, string])] as const);
}

const number = (value: number) => String(Number(value.toFixed(2)));
/** An animation that plays once keeps its first frame while it waits, and its last one after it ends. */
export const shorthand = ({ id }: Effect, { duration, delay, easing, loop }: Settings) => [id, `${number(duration)}s`, easing, delay ? `${number(delay)}s` : '', loop ? 'infinite' : 'both'].filter(Boolean).join(' ');

export const keyframes = (effect: Effect, strength: number, indent = '') => `${indent}@keyframes ${effect.id} {\n${framesOf(effect, strength).map(([at, rules]) => `${indent}  ${at} { ${rules.map(([name, value]) => `${name}: ${value};`).join(' ')} }`).join('\n')}\n${indent}}`;

const camel = (name: string) => name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
const quote = (text: string) => `'${text.replace(/'/g, "\\'")}'`;

export const EXPORTS: [string, string, (effect: Effect, settings: Settings) => string][] = [
    ['v4', 'Tailwind 4', (effect, settings) => `/* In your main CSS file */
@import "tailwindcss";

@theme {
  --animate-${effect.id}: ${shorthand(effect, settings)};

${keyframes(effect, settings.strength, '  ')}
}`],
    ['v3', 'Tailwind 3', (effect, settings) => `// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      keyframes: {
        ${quote(effect.id)}: {
${framesOf(effect, settings.strength).map(([at, rules]) => `          ${quote(at)}: { ${rules.map(([name, value]) => `${camel(name)}: ${quote(value)}`).join(', ')} },`).join('\n')}
        },
      },
      animation: {
        ${quote(effect.id)}: ${quote(shorthand(effect, settings))},
      },
    },
  },
};`],
    ['css', 'Plain CSS', (effect, settings) => `${keyframes(effect, settings.strength)}

.${effect.id} {
  animation: ${shorthand(effect, settings)};
}

/* Some people get dizzy from movement and turn it off in their system. */
@media (prefers-reduced-motion: reduce) {
  .${effect.id} { animation: none; }
}`],
];

/** `motion-safe:` leaves the animation out for people who turned movement off. */
export const classNames = (effect: Effect) => [effect.classes, `motion-safe:animate-${effect.id}`].filter(Boolean).join(' ');
