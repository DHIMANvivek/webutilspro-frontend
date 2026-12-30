# Files for RealPaste

- `cut.js` cuts an object out of a photo. It runs in a Web Worker, so the page stays smooth.
- `u2netp-half.onnx` is the small model of [U²-Net](https://github.com/xuebinqin/U-2-Net) by Xuebin Qin and others
  (Apache License 2.0). Changed here: its numbers are stored with 16 bits instead of 32, and only the final mask is given out.

ONNX Runtime Web (MIT License, Microsoft) is loaded from jsDelivr when it is needed.
