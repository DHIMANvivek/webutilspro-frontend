import { OCR_LANGUAGES } from '@/lib/pdf-text';

/** Names of languages differ between browsers ("de") and the text recognition ("deu"). */
const CODES: Record<string, string> = {
    en: 'eng', ar: 'ara', bn: 'ben', bg: 'bul', cs: 'ces', da: 'dan', nl: 'nld', fi: 'fin', fr: 'fra', de: 'deu', el: 'ell', gu: 'guj', he: 'heb', hi: 'hin', hu: 'hun', id: 'ind',
    it: 'ita', ja: 'jpn', ko: 'kor', mr: 'mar', nb: 'nor', no: 'nor', fa: 'fas', pl: 'pol', pt: 'por', ro: 'ron', ru: 'rus', es: 'spa', sv: 'swe', ta: 'tam', te: 'tel', th: 'tha',
    tr: 'tur', uk: 'ukr', ur: 'urd', vi: 'vie',
};

export function languageOfBrowser() {
    const language = navigator.language.toLowerCase();
    if (language.startsWith('zh')) return /tw|hk|hant/.test(language) ? 'chi_tra' : 'chi_sim';
    const code = CODES[language.split('-')[0]];
    return OCR_LANGUAGES.some(([id]) => id === code) ? code : 'eng';
}

let last: { language: string; worker: Promise<import('tesseract.js').Worker> } | undefined;
let report: (progress: number) => void = () => undefined;

export async function readWords(blob: Blob, language: string, onProgress: (progress: number) => void) {
    if (last?.language !== language) {
        last?.worker.then((worker) => worker.terminate()).catch(() => undefined);
        const { createWorker } = await import('tesseract.js');
        last = { language, worker: createWorker(language, 1, { logger: ({ status, progress }) => { if (status === 'recognizing text') report(progress); } }) };
    }
    const { worker } = last;
    try {
        report = onProgress;
        const { data } = await (await worker).recognize(blob, { rotateAuto: true });
        return data.text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    } catch (error) {
        last = undefined;
        throw error;
    }
}
