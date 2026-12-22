# illusion-videos
錯視の短い動画のシリーズ（1 つの動画に 1 つの錯視）

## 作品

| 番号 | 題 | 再生ページ |
|---|---|---|
| No.02 | 歩く四角 | `walking-squares/` |
| No.03 | まっすぐな球 | `straight-balls/` |
| No.04 | 消える点 | `vanishing-dots/` |
| No.05 | 止まる色 | `frozen-colors/` |
| No.06 | ななめに落ちる玉 | `slanting-ball/` |
| No.07 | ふくらむ丸 | `swelling-circle/` |
| No.08 | 入れかわる線 | `stretching-line/` |
| No.09 | のぼる床屋の柱 | `climbing-stripes/` |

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

## BGM

曲は `src/bgm/` にある楽譜から、プログラムで音を計算して作ります（録音や既存の曲は使っていません）。

```bash
npm run bgm -- <名前>            # public/videos/<名前>.mp4 に曲を付ける
npm run bgm -- <名前> vertical   # public/videos/<名前>-vertical.mp4 に曲を付ける
```

- `npm run render` は、いつでも音なしの動画を作り直します。`public/videos/` の動画は音なしに戻るので、書き出しのあとに必ず `npm run bgm` を実行します。
- 映像はそのままコピーします。曲がすでに付いていれば、新しい曲に置き換わります。

## 検証

```bash
npm run verify
```
