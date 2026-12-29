runs: device
privacy: Recordings are turned into text on your own device and never uploaded. Only the live mode is different: there, your browser sends the sound to its maker, for example Google or Apple.

---

## How good is the result?

We played it 20 short recordings from [LibriSpeech](https://www.openslr.org/12), read by 20 different people, and counted the wrong words. Then we did it again with a worse sound and with other people talking in the background:

| The recording | Standard | Higher |
|---|---:|---:|
| A quiet room | 4 of 100 words wrong | 2 |
| The same as a voice message | 4 | 3 |
| Over an old telephone line | 4 | 2 |
| Quiet voices far behind | 5 | 3 |
| Voices you can clearly hear | 11 | 6 |
| A full café | 33 | 14 |
| Others as loud as the speaker | 76 | 56 |

The microphone hardly matters. **The background decides.** In a noisy place, choose *Higher* or move closer to the person. And be careful with the last two lines: the model doesn't leave a gap when it understands nothing. It writes something that sounds plausible, and you won't notice unless you listen.

Names are its weak spot at any volume. Our test had a man called *Uncas*, and he became *Uncus* and *Lucas*.

## Three steps

1. **Choose the language that is spoken.** 35 are on offer.
2. **Drop in the file,** audio or video. Or press *My voice* and record.
3. **Correct the text** right in the box, then copy it or save it, with or without times.

The first time, your browser downloads the speech model, 80 MB for *Standard* and 250 MB for *Higher*. After that, it's kept. Our two and a half minutes of speech took 37 seconds with the first and 96 with the second, on an ordinary laptop. Keep the tab in front, because browsers slow down hidden ones.

## Subtitles for a video

Choose *Subtitles (SRT)*. The text is cut into pieces of at most two lines, at a comma or a pause where possible.

- **YouTube:** in YouTube Studio, open the video, then *Subtitles*, *Add*, *Upload file*.
- **On your computer:** give both files the same name, such as `talk.mp4` and `talk.srt`. VLC then shows the subtitles by itself.
- **On your website:** use the VTT file with `<track src="talk.vtt" kind="subtitles">`.

## Can it do a YouTube link?

No. It works with files. But most videos on YouTube already have a transcript: open the description below the video and press *Show transcript*.

## What it doesn't do

- **It doesn't know who is speaking.** In an interview, you have to add the names yourself.
- **It leaves out "um" and half sentences,** more often than not. For a court or a study that needs every sound, that's not enough.
- **It doesn't translate.** The text is in the language of the recording.

Ask people before you record them. In many countries that's the law, not just good manners.
