'use client';

import { useState } from 'react';
import { SelectField, TextField } from '@/components/bench/controls';
import { Problem } from '@/components/bench/panes';

const SUBJECTS = ['A tool doesn\'t work', 'An idea for a tool', 'A mistake in a text', 'Something else'].map((text) => [text, text] as const);
const EMAIL = 'googlydhiman.4236@gmail.com';

export default function ContactForm() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [subject, setSubject] = useState<string>(SUBJECTS[0][0]);
    const [message, setMessage] = useState('');
    const [state, setState] = useState<'open' | 'sending' | 'sent' | 'failed'>('open');

    const send = async () => {
        setState('sending');
        try {
            const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), email: email.trim(), subject, message: message.trim() }) });
            if (!response.ok) throw new Error();
            setState('sent');
            setMessage('');
        } catch {
            setState('failed');
        }
    };

    if (state === 'sent') return (
        <div className="bg-rule-soft p-5 md:p-7" role="status">
            <h2 className="font-display text-2xl font-extrabold">Thank you, it has arrived</h2>
            <p className="mt-2 leading-7">We read every message. If you asked something, the answer goes to <strong className="break-words">{email.trim()}</strong>.</p>
            <button type="button" onClick={() => setState('open')} className="btn-secondary mt-5">Write another one</button>
        </div>
    );

    return (
        <form onSubmit={(event) => { event.preventDefault(); send(); }} className="space-y-4 p-5 md:p-7">
            <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Your name" onSheet required autoComplete="name" autoCapitalize="words" maxLength={100} value={name} onChange={setName} />
                <TextField label="Your email address" onSheet required type="email" autoComplete="email" maxLength={200} value={email} onChange={setEmail} />
            </div>
            <SelectField label="What is it about?" onSheet value={subject} onChange={setSubject} options={SUBJECTS} />
            <label className="block">
                <span className="field-label">Your message</span>
                <textarea required rows={7} maxLength={10_000} value={message} onChange={(event) => setMessage(event.target.value)} className="textarea-field" />
            </label>
            <button type="submit" disabled={state === 'sending'} className="btn-primary !px-7 !py-3 !text-lg">{state === 'sending' ? 'Sending…' : 'Send'}</button>
            {state === 'failed' && <div className="-mx-5"><Problem>Your message could not be sent. Try again in a moment, or <a href={`mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`} className="font-bold underline underline-offset-4">send it by email</a>. The text is still here.</Problem></div>}
            <p className="text-sm leading-6 text-muted">Your message is stored so that we can answer it. More in the <a href="/privacy" className="underline underline-offset-4">privacy policy</a>.</p>
        </form>
    );
}
