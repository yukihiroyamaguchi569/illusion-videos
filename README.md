# illusion-videos
錯視の短い動画のシリーズ（1 つの動画に 1 つの錯視）

## 準備

Node.js 26 と、Homebrew の ffmpeg（`/opt/homebrew/bin/ffmpeg`）を使います。

```bash
npm ci
npm run setup:browser   # 書き出し用の Chromium を node_modules の中に入れる
```

## 動画の書き出し

```bash
npm run render -- <名前>            # 横長 1280x720 → public/videos/<名前>.mp4
npm run render -- <名前> vertical   # 縦長 1080x1920 → public/videos/<名前>-vertical.mp4
```

`src/<名前>/scene.ts` が export する `film` を、1 コマずつ画像にして MP4 にします。秒はコマ番号から決めるので、何度書き出しても同じ動きになります。

## 検証

```bash
npm run verify
```
