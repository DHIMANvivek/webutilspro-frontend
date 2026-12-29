'use client';

import { Component, type ReactNode } from 'react';
import Link from 'next/link';
import { getIssueUrl } from './ReportIssueLink';

const RELOADED = 'wup-reloaded';

/** Catches a crash on a page. After a new release, old tabs ask for files that are gone: those reload once by themselves. */
export default class SmartErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
    state: { error: Error | null } = { error: null };

    static getDerivedStateFromError(error: Error) {
        return { error };
    }

    componentDidCatch(error: Error) {
        console.error(error);
        if (error.name !== 'ChunkLoadError' && !/loading (?:css )?chunk|dynamically imported module/i.test(error.message)) return;
        try {
            if (Date.now() - Number(sessionStorage.getItem(RELOADED) ?? 0) < 60_000) return;
            sessionStorage.setItem(RELOADED, String(Date.now()));
            window.location.reload();
        } catch { /* Without storage, a reload could repeat for ever. */ }
    }

    render() {
        const { error } = this.state;
        if (!error) return this.props.children;
        return (
            <div className="wup-mat px-5 py-16 md:py-24">
                <div className="wup-sheet mx-auto max-w-2xl p-7 md:p-10">
                    <h1 className="font-display text-3xl font-extrabold leading-tight">This page stopped working</h1>
                    <p className="mt-3 text-lg leading-8">Reloading usually helps. If it happens again, tell us what you did, and it gets fixed.</p>
                    <pre className="mt-5 overflow-x-auto rounded-md bg-canvas p-4 font-mono text-sm leading-6">{error.message || 'Unknown error'}</pre>
                    <div className="mt-6 flex flex-wrap gap-3">
                        <button type="button" onClick={() => window.location.reload()} className="btn-primary">Reload</button>
                        <a href={getIssueUrl(`Stack trace: ${error.stack ?? error.message}`)} target="_blank" rel="noopener noreferrer" className="btn-secondary">Report it on GitHub</a>
                        <Link href="/" onClick={() => this.setState({ error: null })} className="btn-secondary">All tools</Link>
                    </div>
                </div>
            </div>
        );
    }
}
