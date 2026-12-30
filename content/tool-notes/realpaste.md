runs: server
privacy: What you send goes straight from one device to the other. If your network blocks that, it passes through our server, locked with a key that only your two devices have. Nothing is stored.

---

## Copy a thing, not a file

You see something and you want it on your computer: the cup on your desk, a paragraph in a book, a receipt. Normally that means a photo, a message to yourself, a download, and then some cutting.

Here it's one movement. Point, tap, flick.

| You choose | You get |
|---|---|
| *Object* | The thing without its background, as a PNG that you can paste into a slide, a listing or a chat |
| *Text* | The words from a page, a sign or a label, as text that you can edit |
| *Photo* | The picture as it is |
| *Files* | Any file from the phone, unchanged |

It works in the other direction too. Drop a file on the mat, or press `Ctrl`+`V`, and it goes to the phone.

## Two phones, face to face

Open this page on both phones, press *Face to face* on both, and hold the screens towards each other. Each phone shows a code, and each selfie camera reads the code of the other one. You hear two notes, and then you can flick photos and files across. It doesn't matter whether they are iPhones or Android phones.

If they don't find each other:

- Hold them about a hand apart. Closer than that, the camera sees only a part of the code.
- Turn up the brightness, and avoid a lamp that is reflected in the glass.
- Or open *let the other device scan this phone* and use the normal camera.

## Clean cut-outs

The scissors are a small neural network that runs on the receiving device. It looks at the photo twice: once to find the object, and once from close up to follow its edge.

We tried it on 19 ordinary photos of cups, shoes, bags, a car and a tiger. In 18 of them the object could be used right away. One failed: a brown bag in front of a brown wall lost its front. So:

- Put one thing in the middle, and let it fill most of the frame.
- Choose a background in another colour.
- If it still goes wrong, take the photo from another side.

*Whole photo* always brings back the original.

## What it can't do

- **Write into other programs.** A web page isn't allowed to. That's why you press *Copy* here and then paste.
- **Read handwriting well.** The text mode is made for print.
- **Stay connected in your pocket.** When the phone's screen goes dark, the line breaks. It comes back when you wake the phone.
- **Send huge files.** The limit is 300 MB per file. Where a company or hotel network blocks the direct way, it's 25 MB, because the file then has to go through our server.

## Who can see what I send?

Only the two devices. The code on the screen contains a random key. It stands in the part of the address that a browser never sends to a server, and the page removes it from the address bar straight away. Both devices lock their messages with it.

A code works for one device. If somebody takes a photo of your screen after you have connected, the code is worthless.

To find a direct way, your browser asks a server of Cloudflare for its own address on the internet. The scissors and the text recognition load their program files from jsDelivr. Neither of them gets your pictures.
