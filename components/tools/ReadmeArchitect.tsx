'use client';

import { useMemo, useState } from 'react';
import { Profile, profileReadme, Project, projectReadme, SKILLS } from '@/lib/readme';
import { Choice, SelectField, TextField, Tick } from '@/components/bench/controls';
import MarkdownPage from '@/components/bench/MarkdownPage';
import { ResultPane } from '@/components/bench/panes';

const NO_PROFILE: Profile = { user: '', name: '', intro: '', work: '', learning: '', ask: '', links: '', skills: [], streak: false, card: false };
const PROFILE: Profile = { user: 'octocat', name: 'Mona', intro: 'I build web apps, mostly with TypeScript, and look after a few small open-source tools.', work: 'a map of every public drinking fountain in my city', learning: 'Rust', ask: 'accessible forms, maps in the browser', links: 'mona.example\nlinkedin.com/in/mona-example', skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker'], streak: true, card: false };
const NO_PROJECT: Project = { title: '', about: '', repo: '', pkg: '', picture: '', features: '', install: '', usage: '', language: 'js', contribute: true, licence: 'MIT' };
const PROJECT: Project = { ...NO_PROJECT, title: 'nanoid', about: 'A tiny, secure, URL-friendly unique string ID generator for JavaScript.', repo: 'ai/nanoid', pkg: 'nanoid', features: 'Small, with no dependencies\nUses the hardware random generator\nShorter IDs than UUID', usage: "import { nanoid } from 'nanoid'\n\nconst id = nanoid()" };

export default function ReadmeArchitect() {
    const [kind, setKind] = useState<'profile' | 'project'>('profile');
    const [view, setView] = useState<'preview' | 'code'>('preview');
    const [profile, setProfile] = useState(NO_PROFILE);
    const [project, setProject] = useState(NO_PROJECT);
    const blank = kind === 'profile' ? profile === NO_PROFILE : project === NO_PROJECT;
    const markdown = useMemo(() => (blank ? '' : kind === 'profile' ? profileReadme(profile) : projectReadme(project)), [blank, kind, profile, project]);

    const me = (key: keyof Profile) => ({ onSheet: true, value: profile[key] as string, onChange: (value: string) => setProfile((all) => ({ ...all, [key]: value })) });
    const it = (key: keyof Project) => ({ onSheet: true, value: project[key] as string, onChange: (value: string) => setProject((all) => ({ ...all, [key]: value })) });
    const pick = (skill: string) => setProfile((all) => ({ ...all, skills: all.skills.includes(skill) ? all.skills.filter((name) => name !== skill) : [...all.skills, skill] }));

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
                <Choice label="README for" options={[['profile', 'My profile'], ['project', 'A project']]} value={kind} onChange={setKind} />
                <Choice label="What to show" options={[['preview', 'Preview'], ['code', 'Markdown']]} value={view} onChange={setView} />
            </div>
            <div className="wup-bench">
                <div className="wup-pane">
                    <div className="wup-pane-head">
                        <h2 className="py-2.5 font-display text-[1.0625rem] font-bold">{kind === 'profile' ? 'About you' : 'About the project'}</h2>
                        <div className="flex">
                            <button type="button" onClick={() => (kind === 'profile' ? setProfile(PROFILE) : setProject(PROJECT))} className="btn-small">Example</button>
                            <button type="button" disabled={blank} onClick={() => (kind === 'profile' ? setProfile(NO_PROFILE) : setProject(NO_PROJECT))} className="btn-small">Clear</button>
                        </div>
                    </div>
                    {kind === 'profile' ? (
                        <div className="grid gap-4 px-5 pb-6 pt-1 sm:grid-cols-2">
                            <TextField label="Name" {...me('name')} />
                            <TextField label="GitHub user name" mono {...me('user')} />
                            <Area className="sm:col-span-2" label="One or two sentences about you" rows={2} {...me('intro')} />
                            <TextField label="Working on" {...me('work')} />
                            <TextField label="Learning" {...me('learning')} />
                            <TextField className="sm:col-span-2" label="Ask me about" {...me('ask')} />
                            <Area className="sm:col-span-2" label="Links, one per line" rows={2} mono placeholder={'example.com\nlinkedin.com/in/you'} {...me('links')} />
                            <fieldset className="sm:col-span-2">
                                <legend className="field-label">Tools you use</legend>
                                <div className="flex max-h-60 flex-wrap gap-1.5 overflow-y-auto">
                                    {SKILLS.map(([name]) => (
                                        <label key={name} className="cursor-pointer">
                                            <input type="checkbox" checked={profile.skills.includes(name)} onChange={() => pick(name)} className="peer sr-only" />
                                            <span className="flex min-h-9 items-center rounded border border-[#a9bab3] px-2.5 text-sm font-medium peer-checked:border-mat peer-checked:bg-mat peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-rule">{name}</span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                            <div className="sm:col-span-2">
                                <Tick onSheet checked={profile.streak} onChange={(streak) => setProfile((all) => ({ ...all, streak }))}>Card with your contribution streak</Tick>
                                <Tick onSheet checked={profile.card} onChange={(card) => setProfile((all) => ({ ...all, card }))}>Card with a year of activity</Tick>
                                {(profile.streak || profile.card) && !profile.user.trim() && <p className="text-sm text-muted">The cards need your GitHub user name.</p>}
                            </div>
                        </div>
                    ) : (
                        <div className="grid gap-4 px-5 pb-6 pt-1 sm:grid-cols-2">
                            <TextField label="Project name" {...it('title')} />
                            <TextField label="GitHub repository" mono placeholder="owner/name" {...it('repo')} />
                            <Area className="sm:col-span-2" label="What it does, in a sentence or two" rows={2} {...it('about')} />
                            <Area className="sm:col-span-2" label="Features, one per line" rows={3} {...it('features')} />
                            <TextField label="npm package, if it has one" mono {...it('pkg')} />
                            <TextField label="Address of a screenshot" mono {...it('picture')} />
                            <Area className="sm:col-span-2" label="How to install it" rows={2} mono placeholder="Left empty, this is worked out from the package or repository" {...it('install')} />
                            <Area className="sm:col-span-2" label="A short example of using it" rows={4} mono {...it('usage')} />
                            <SelectField label="Example is written in" {...it('language')} options={[['js', 'JavaScript'], ['ts', 'TypeScript'], ['bash', 'Shell'], ['python', 'Python'], ['go', 'Go'], ['rust', 'Rust'], ['php', 'PHP'], ['java', 'Java'], ['csharp', 'C#'], ['', 'Something else']]} />
                            <SelectField label="License" {...it('licence')} options={[['MIT', 'MIT'], ['Apache 2.0', 'Apache 2.0'], ['GPL 3.0', 'GPL 3.0'], ['BSD 3-Clause', 'BSD 3-Clause'], ['', 'Leave out']]} />
                            <div className="sm:col-span-2"><Tick onSheet checked={project.contribute} onChange={(contribute) => setProject((all) => ({ ...all, contribute }))}>Say how to contribute</Tick></div>
                        </div>
                    )}
                </div>
                <ResultPane label="README.md" text={markdown} fileName="README.md" empty="The README appears here while you fill in the form.">
                    {markdown && view === 'preview' && <MarkdownPage markdown={markdown} title="README preview" className="min-h-[30rem] flex-1" />}
                </ResultPane>
            </div>
        </div>
    );
}

function Area({ label, value, onChange, rows, mono = false, placeholder, className = '' }: { label: string; value: string; onChange: (value: string) => void; onSheet?: boolean; rows: number; mono?: boolean; placeholder?: string; className?: string }) {
    return (
        <label className={`block min-w-0 ${className}`}>
            <span className="field-label">{label}</span>
            <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={rows} placeholder={placeholder} spellCheck={!mono} className={`input-field resize-y ${mono ? 'font-mono text-sm leading-6' : ''}`} />
        </label>
    );
}
