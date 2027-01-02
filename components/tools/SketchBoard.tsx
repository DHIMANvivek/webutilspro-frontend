'use client';

import '@excalidraw/excalidraw/index.css';
import { useEffect, useState } from 'react';
import { Excalidraw, MainMenu, useHandleLibrary, WelcomeScreen } from '@excalidraw/excalidraw';
import type { ExcalidrawImperativeAPI, ExcalidrawInitialDataState } from '@excalidraw/excalidraw/types';
import { Maximize2, Minimize2 } from 'lucide-react';
import { CopyButton } from '@/components/bench/controls';
import { useBoard } from '@/hooks/useBoard';
import { library, loadBoard } from '@/lib/board-store';
import { randomBelow, uuidV4 } from '@/lib/random';

// The fonts come from our own site. scripts/excalidraw-fonts.mjs puts them there.
(window as { EXCALIDRAW_ASSET_PATH?: string }).EXCALIDRAW_ASSET_PATH = '/excalidraw/';

const recall = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const remember = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* Private windows can refuse storage. */ } };

async function openBoard(room: string): Promise<ExcalidrawInitialDataState> {
    const saved = await loadBoard(room);
    const theme = recall('sketch-theme') === 'dark' ? 'dark' : 'light';
    if (!saved) return { appState: { theme } };
    const { scrollX, scrollY, zoom, ...view } = saved.view;
    const placed = Number.isFinite(scrollX) && Number.isFinite(scrollY);
    return { elements: saved.elements, files: Object.fromEntries(saved.files.map((file) => [file.id, file])), appState: { ...view, ...(placed && { scrollX, scrollY, zoom }), theme }, scrollToContent: !placed };
}

export default function SketchBoard() {
    const [room, setRoom] = useState('');
    const [link, setLink] = useState('');
    const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
    const [name, setName] = useState('');
    const [dark, setDark] = useState(false);
    const [full, setFull] = useState(false);
    const { people, online, onChange, onPointerUpdate } = useBoard(room, api, name.trim() || 'Guest');
    useHandleLibrary({ excalidrawAPI: api, adapter: library });

    useEffect(() => {
        const address = new URL(window.location.href);
        // Excalidraw's collection of shapes opens this page again with the chosen shapes. They belong on the board that was open.
        const back = address.hash.startsWith('#addLibrary') ? recall('sketch-room') : null;
        const id = address.searchParams.get('room')?.slice(0, 60) || back || uuidV4();
        address.searchParams.set('room', id);
        window.history.replaceState(window.history.state, '', address);
        address.hash = '';
        remember('sketch-room', id);
        setLink(address.href);
        setName(recall('sketch-name') || `Guest ${10 + randomBelow(90)}`);
        setRoom(id);
    }, []);

    useEffect(() => {
        document.documentElement.classList.toggle('wup-board-open', full);
        api?.refresh();
        return () => document.documentElement.classList.remove('wup-board-open');
    }, [full, api]);

    return (
        <div className={`flex flex-col ${dark ? 'bg-[#121212] text-white' : 'bg-surface text-ink'} ${full ? 'fixed inset-0' : 'h-[calc(100dvh-17rem)] min-h-[34rem] overflow-hidden rounded-lg shadow-sheet'}`}>
            <div className="wup-board min-h-0 flex-1">
                {room && (
                    <Excalidraw
                        key={room}
                        excalidrawAPI={setApi}
                        initialData={() => openBoard(room)}
                        onChange={(elements, state, files) => {
                            if ((state.theme === 'dark') !== dark) { setDark(!dark); remember('sketch-theme', state.theme); }
                            onChange(elements, state, files);
                        }}
                        onPointerUpdate={onPointerUpdate}
                        isCollaborating={people > 1}
                        name="sketch"
                        aiEnabled={false}
                        renderTopRightUI={(small) => (small ? null : <CopyButton text={link} label="Copy link" className="wup-board-share" />)}
                    >
                        <MainMenu>
                            <MainMenu.DefaultItems.LoadScene />
                            <MainMenu.DefaultItems.Export />
                            <MainMenu.DefaultItems.SaveAsImage />
                            <MainMenu.DefaultItems.SearchMenu />
                            <MainMenu.DefaultItems.Help />
                            <MainMenu.DefaultItems.ClearCanvas />
                            <MainMenu.Separator />
                            <MainMenu.DefaultItems.ToggleTheme />
                            <MainMenu.DefaultItems.ChangeCanvasBackground />
                        </MainMenu>
                        <WelcomeScreen>
                            <WelcomeScreen.Hints.MenuHint />
                            <WelcomeScreen.Hints.ToolbarHint />
                            <WelcomeScreen.Hints.HelpHint />
                            <WelcomeScreen.Center>
                                <WelcomeScreen.Center.Heading>Draw something, then copy the link.<br />Whoever opens it draws on this same board.</WelcomeScreen.Center.Heading>
                                <WelcomeScreen.Center.Menu>
                                    <WelcomeScreen.Center.MenuItemLoadScene />
                                    <WelcomeScreen.Center.MenuItemHelp />
                                </WelcomeScreen.Center.Menu>
                            </WelcomeScreen.Center>
                        </WelcomeScreen>
                    </Excalidraw>
                )}
            </div>
            <div className={`flex flex-wrap items-center gap-x-5 border-t px-4 text-sm ${dark ? 'border-[#2e2e2e] text-[#ced4da]' : 'border-line text-muted'}`}>
                <p className="flex min-h-11 items-center gap-2" aria-live="polite">
                    <span className={`h-2.5 w-2.5 rounded-full ${online ? 'bg-[#2f9e5b]' : 'bg-rule'}`} aria-hidden="true" />
                    {!online ? 'Connecting. You can draw already.' : people === 1 ? 'Only you are here.' : `${people} people are here.`}
                </p>
                <label className="flex min-h-11 items-center gap-2">
                    Your name
                    <input
                        type="text" value={name} maxLength={40} autoComplete="off" spellCheck={false}
                        onChange={(event) => { setName(event.target.value); remember('sketch-name', event.target.value); }}
                        className={`w-32 rounded border bg-transparent px-2 py-1 font-bold ${dark ? 'border-[#4a4a4a] text-white' : 'border-line text-ink'}`}
                    />
                </label>
                {/* On a phone, the tools need the whole width above. */}
                <CopyButton text={link} label="Copy link" className="btn-primary my-2 !min-h-10 !px-4 !py-1.5 min-[800px]:hidden" />
                <button type="button" onClick={() => setFull(!full)} className={`btn-small ml-auto ${dark ? '!text-white hover:!bg-white/10' : ''}`}>
                    {full ? <Minimize2 className="h-4 w-4" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}
                    {full ? 'Back to the page' : 'Full screen'}
                </button>
            </div>
        </div>
    );
}
