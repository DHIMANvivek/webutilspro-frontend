/** The mark is a folding ruler bent into a W, lying on a cutting mat. */
export default function Logo({ className = 'h-9 w-9' }: { className?: string }) {
    return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            <rect width="64" height="64" rx="13" fill="#0b3f37" />
            <path d="M11 17 22.5 47 32 25 41.5 47 53 17" fill="none" stroke="#ffcc1a" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" />
            <g fill="#0b3f37">
                <circle cx="22.5" cy="46" r="2.1" />
                <circle cx="32" cy="26.6" r="2.1" />
                <circle cx="41.5" cy="46" r="2.1" />
            </g>
        </svg>
    );
}
