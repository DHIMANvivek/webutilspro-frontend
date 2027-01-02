/** The film on the Aviator page. The files are public/videos/aviator.mp4, aviator.webp and aviator.vtt. */
export const AVIATOR_FILM = {
    title: 'Stop clicking. Just ask.',
    seconds: 88,
    date: '2027-01-02',
    description: 'How to use Aviator: type a flight search, say a reminder, ask where a button is, pause a video by voice, and then install it on a Mac with its three permissions.',
    /** Where each part begins, in seconds. */
    chapters: [
        { at: 8, name: 'Type a request', text: 'It finds the cheapest flight, but books nothing' },
        { at: 20, name: 'Or say it', text: 'A reminder for Thursday at eight' },
        { at: 30, name: 'Ask where to click', text: 'A label points to the button' },
        { at: 38.7, name: 'Call it by name', text: '“Aviator, pause the video”' },
        { at: 45.2, name: 'Install it on a Mac', text: 'Download, drag, Open Anyway' },
        { at: 65.3, name: 'Three permissions', text: 'To click, to see and to listen' },
        { at: 74.3, name: 'Choose your AI', text: 'ChatGPT, Gemini, Ollama and more' },
        { at: 78.4, name: 'Stop it', text: 'The Esc key' },
    ],
    transcript: [
        'Stop clicking. Just tell your computer what to do. This is Aviator. It’s free, and it works with the AI you already use.',
        'Click the glasses, type what you want, and press Enter. Aviator opens the page, fills in the form, and sorts by price. There’s your answer. And it stops there, because buying is up to you.',
        'Or don’t type at all. Turn on the microphone, and talk. “Remind me to check in on Thursday at 8 in the evening.” Done. It’s on your list.',
        'Lost in an app? Ask it where to click. “Where can I export this as a PDF?” It puts a label right on the button you need.',
        'Watching something? Say its name first. “Aviator, pause the video.” Easy.',
        'Here’s how to get it on a Mac. Go to webutilspro.com/aviator, and press Download. Open the file, and drag Aviator into Applications. The first time, your Mac stops it, because the app isn’t signed by Apple yet. Open System Settings, then Privacy & Security, and choose Open Anyway.',
        'Now give it three permissions. Accessibility, so it can click and type. Screen Recording, so it can see. And the microphone, so you can talk. Quit Aviator, open it again, and choose your AI. That’s it.',
        'And if you ever want it to stop, press Escape. Aviator. Free and open source, on WebUtilsPro.',
    ],
};
