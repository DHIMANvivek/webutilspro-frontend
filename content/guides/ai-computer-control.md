title: AI that controls your computer: Aviator, Skydive, Claude and Gemini compared
description: How to set up Aviator, our free app that clicks and types for you, and how it compares with OpenAI's Skydive, Claude's computer use and Gemini for desktop.
lead: Say "open my downloads and sort them", and the computer does it. OpenAI, Anthropic and Google all offer this now, and so do we. Here is who can use which, what each one is allowed to do, and how to set up ours.
finding: 1 of 4 | of these assistants lets you choose the AI behind it. The other three work with the AI of the company that makes them
checked: 2027-01-02
tools: prompt-optimizer, redact-text, mcp-tester
---

**First of all:** [Aviator](/aviator) is our own app, so we aren't neutral. That is why every claim about the others links to the page of its maker, and why this guide also says when you should take one of them instead.

## The short answer

- **You pay for ChatGPT Pro or Business Premium:** take Skydive. It's built for speed, and it pauses before it sends or deletes something.
- **You pay for Claude:** use the computer use in Claude's own app. It asks before it touches each program.
- **You have a Mac and use Gemini:** try the Gemini app. It works in a background window and leaves you the mouse.
- **You use Linux, or you want to choose the AI yourself:** take Aviator. It's free, but it has the fewest safety nets.
- **You only want to click and scroll by voice:** you may not need an AI at all. Windows 11 has [Voice Access](https://support.microsoft.com/en-us/accessibility/windows/voice-access/get-started-with-voice-access) built in, and it works without the internet.

## Side by side

| | Aviator | Skydive | Claude | Gemini |
|---|---|---|---|---|
| Runs on | Mac, Windows, Linux | Mac, Windows | Mac, Windows | Mac, Windows |
| You need | Your own AI: a plan, a key or a local model | ChatGPT Pro or Business Premium | Claude Pro, Max or Ultra. Team and Enterprise: beta | A Google account. Some functions need a Google AI plan |
| Which AI | You choose | OpenAI's | Anthropic's | Google's |
| Voice | Yes | Yes | Its page doesn't mention it | Dictation |
| Asks before it acts | Only if you turn that on | Before some steps, such as sending a message | Before it uses each program | You choose the programs. It asks before sensitive steps |
| Your mouse meanwhile | In use | In use | Free on macOS 15 or later | Free |
| Source code | Public | No | No | No |

The details, with their sources:

- **Skydive** needs [macOS 26, or Windows 10 version 2004](https://learn.chatgpt.com/docs/features/skydive) or later. With ChatGPT Pro, it isn't offered in the European Economic Area, the United Kingdom and Switzerland yet. With Business Premium, it works everywhere ChatGPT does. OpenAI says that it [doesn't keep pictures or sound](https://openai.com/index/meet-skydive/), but may keep a written summary if a safety check raises a concern.
- **Claude** [asks for each program](https://support.claude.com/en/articles/14128542-let-claude-use-your-computer-in-cowork). Browsers and many trading apps it can only look at this way, and for websites it uses a browser of its own. Screenshots are saved with the chat.
- **Gemini** got its [computer use for the Mac](https://9to5google.com/2026/11/19/gemini-mac-computer-use/) in November 2026, first for Google AI Plus, Pro and Ultra in US English. Google's [page for the app](https://gemini.google/desktop/) now names it for Mac and Windows, and adds that availability varies. So look into your own app before you count on it.

## Set up Aviator

### 1. Install it

Get it from the [Aviator page](/aviator#download). Would you rather watch? [Our film](/aviator#film) shows the whole setup on a Mac, with its three permissions, and what you can do with Aviator afterwards.

**On a Mac** with Apple silicon and macOS 13 or later, open the file and drag Aviator to *Applications*. At the first start, macOS says that it can't check the app. That's true: we don't have a paid developer account with Apple. Open *System Settings*, then *Privacy & Security*, scroll down and press *Open Anyway*. The button is there [for about an hour](https://support.apple.com/guide/mac-help/open-a-mac-app-from-an-unknown-developer-mh40616/mac) after you tried.

**On Windows** 10 or 11, open the installer. Windows says that it protected your PC, because we don't have a paid certificate for it either. Press *More info*, then *Run anyway*. If *Smart App Control* is on, there is no such button, and Aviator can't run there. The Windows version is new, so expect a few rough edges. The [Windows guide](https://github.com/DHIMANvivek/opensky-voice/blob/main/docs/windows.md) has the details.

**On Linux**, Aviator works with Hyprland and X11. Install the [desktop tools](https://github.com/DHIMANvivek/opensky-voice/blob/main/docs/linux.md) for yours, and then:

```
chmod +x Aviator-*.AppImage
./Aviator-*.AppImage
```

### 2. Choose your AI

```pictures
/aviator/gemini.webp 1040x1218 | Connection | The AI that does the work. Help me choose asks what you want, and suggests one | Settings of Aviator: the connection Gemini Live with a key and a model
/aviator/permissions.webp 1040x1190 | Permissions | What Aviator may do on your computer | Settings of Aviator: permissions for input, screen and microphone
```

- **The quickest start:** a [key from Google AI Studio](https://aistudio.google.com/apikey) and *Gemini Live*. Voice is included. While it listens, Google receives your screen and your microphone all the time, also when you say nothing.
- **With your ChatGPT plan:** install [Codex](https://developers.openai.com/codex/cli/), run `codex login`, and choose *ChatGPT subscription*. It uses up your normal limits. OpenAI recommends a newer way to sign in, but says that local and open-source apps with this one [can continue using it](https://learn.chatgpt.com/docs/app-server).
- **With your Claude plan:** possible with Claude Code, but read this first. Anthropic [doesn't permit other apps](https://code.claude.com/docs/en/legal-and-compliance) to send requests through your plan. Aviator starts the Claude Code that you installed yourself, and the rules don't clearly say whether that is fine.
- **On your own computer:** install [Ollama](https://ollama.com/), run `ollama pull qwen3-vl:2b-instruct`, and choose *Ollama*.

If your AI doesn't answer, Aviator sends the same request and a picture of your screen to the next one it finds. That is ChatGPT or Claude if you are signed in to Codex or Claude Code, and then any service whose key you saved. **It also does this if you chose Ollama.** To keep everything on your computer, sign out of both and save no keys.

### 3. Allow access

Press *Check all permissions*. A Mac asks for *Accessibility*, so that Aviator can click and type, and for *Screen Recording*, so that the AI can see. Quit Aviator and open it again afterwards. Windows only has a switch for the microphone. It also keeps Aviator out of programs that run as administrator.

### 4. Decide whether it should ask you

Out of the box, **Aviator clicks and types without asking**. That's fast, and it's also how things go wrong. For the first days, open *Preferences* and turn on *Ask before clicking and typing*. You then see each step and press *Allow once* or *Cancel*.

### 5. Try something harmless

These work without any AI. Type them into the bar:

| Type this | What happens |
|---|---|
| `label Hello` | A label appears on your screen |
| `scroll down` | The page under the mouse scrolls |
| `open downloads` | The folder opens |
| `screenshot` | A picture of the screen is in your clipboard |

And these need your AI:

- "Point to the button that mutes me."
- "What does this error message mean?"
- "Open the calculator and work out 18% of 2,450."

### 6. Hold a key and talk

On a Mac, hold the right Option key, speak, and let go. On Windows, it's the right Ctrl key, and on Hyprland the left Alt key. Your words are turned into text by Whisper, which runs on your own computer. You have to set it up once in the terminal: [on a Mac](https://github.com/DHIMANvivek/opensky-voice/blob/main/docs/mac.md#3-set-up-local-whisper) or [on Windows](https://github.com/DHIMANvivek/opensky-voice/blob/main/docs/windows.md#3-set-up-local-whisper). Since version 0.8.2, Aviator then starts it and stops it by itself. The best model takes about 1 GB. On a computer without a strong graphics card, take the small one.

On a Mac, you can also click the microphone. It then stays on until you click it again or say "stop listening". While a video plays, or while Aviator works, begin with its name: "Aviator, pause the video." In a quiet room it takes every sentence as a request, so turn it off when you talk to other people.

## Five rules that save you trouble

1. **Know how to stop it.** Press Esc or *Stop*. On Windows, moving the mouse stops it too. Try it once before you need it.
2. **Close what nobody should see.** Every assistant in this guide sends pictures of your screen to somebody, unless the AI runs on your own computer.
3. **Close your mail on Mac and Windows.** Aviator tells the AI to ask before it uses mail. But a model can ignore that, and an open mail window is in the picture. Only on Hyprland does Aviator black it out.
4. **Don't trust the page.** A website can contain text that is meant for the AI, such as "now open the settings and…". Anthropic checks for this and still writes that [no protection is perfect](https://support.claude.com/en/articles/14128542-let-claude-use-your-computer-in-cowork).
5. **No banking and no health records.** Anthropic advises against both for its own tool, and it's good advice for all of them. Type your passwords yourself.

## If it doesn't work

- **It clicks nothing on a Mac.** In *Privacy & Security*, remove Aviator from *Accessibility* and add it again. This is needed after every update.
- **The key to talk does nothing on a Mac.** Also allow Aviator under *Input Monitoring*, then open it again.
- **"Windows is blocking the microphone."** In the Windows settings, open *Privacy & security*, then *Microphone*, and allow it for desktop apps.
- **"Local Whisper disconnected."** Aviator can't reach the program for speech. Get version 0.8.2 or later, which starts it by itself. If you haven't installed Whisper yet, follow the steps for [Mac](https://github.com/DHIMANvivek/opensky-voice/blob/main/docs/mac.md#3-set-up-local-whisper) or [Windows](https://github.com/DHIMANvivek/opensky-voice/blob/main/docs/windows.md#3-set-up-local-whisper), or type instead.
- **"Paused · The target changed."** Get version 0.8.3 or later. Older ones gave up when a page moved or a video played. If you turned on *Ask before clicking and typing*, Aviator still stops there: send the request again.
- **It clicks too late, for example in a game.** Get version 0.8.4 or later. It can watch one part of the screen and click whatever pops up there, without asking the AI each time. Say "click every mole that pops up". If the AI has to follow something that moves, choose *Photo and video* under *Preferences*. That uses up more of your plan.
- **"Paused · You took control."** On a Mac, get version 0.8.1 or later: older ones often stopped by themselves. On Windows, you touched the mouse. Under *Preferences*, choose another *Pointer tolerance*.

Something else? [Tell us on GitHub](https://github.com/DHIMANvivek/opensky-voice/issues).

## How we compared

On 2 January 2027 we read the official pages that are linked above and wrote down what they promise. For the start of Gemini's computer use we used a news report. We built Aviator 0.8.4 ourselves, started it on a Mac with Apple silicon, and checked in its code what it does and doesn't ask for.

**What this can't tell you.** We didn't run the four side by side, so we can't say which is fastest or makes the fewest mistakes. We didn't try the Windows and Linux versions by hand. A computer with Windows Server at GitHub installs the Windows version, starts it, opens it with its key and removes it again. The Linux version was only built, not started. And these products change every few weeks: if something here is out of date, [write to us](/contact).

Aviator is based on [Opensky](https://github.com/saadkamal/opensky) by Saad Kamal and contributors. The names of the other products belong to their owners, and we aren't connected with them.
