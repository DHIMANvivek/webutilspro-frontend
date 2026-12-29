// Carries what was pasted on one page into the tool on the next. Stays in this browser tab.
const KEY = 'handoff';

export function saveHandoff(toolId: string, text: string) {
    try {
        sessionStorage.setItem(KEY, JSON.stringify({ toolId, text }));
    } catch {
        // Private windows can refuse storage. The tool then simply opens empty.
    }
}

export function takeHandoff(toolId: string): string | null {
    try {
        const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
        if (saved?.toolId !== toolId) return null;
        sessionStorage.removeItem(KEY);
        return saved.text;
    } catch {
        return null;
    }
}
