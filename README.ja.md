# From Tokyo, back to Tokyo

[English](README.md) | **日本語**

Web・システムエンジニア Shinpei Ohtani の経歴を、3Dのロードトリップとして見せるポートフォリオサイトです。スクロールすると、古い青いバンが砂漠を走り、東京からバンコク、沖縄、大阪を経て東京へ戻ります。仕事をひとつ通過するたびに、屋根の荷物がひとつ増えます。

**公開サイト: https://react-typescript-threejs-portfolio.vercel.app**

![夕焼けの砂漠を走り出す青いバン](docs/hero.jpg)

## スクリーンショット

| 月夜の大阪 | 夜明けの終着点 |
| --- | --- |
| ![夜、巨大なOSAKAの文字と城の前を走るバン](docs/osaka.jpg) | ![荷物を満載して夜明けを迎えたバン](docs/next.jpg) |

| ローディング画面 | スマートフォン |
| --- | --- |
| <img src="docs/loading.jpg" alt="暗い道で街の名前を照らしていくバン" width="560"> | <img src="docs/mobile.jpg" alt="スマートフォンで見た最初の場面" width="220"> |

## 特徴

- **スクロールで運転**: 縦スクロールでも、トラックパッドの横スワイプでも進みます。街の名前のボタンを押すと、その街まで移動します。
- **夕暮れから夜明けまで**: 旅の進み具合に合わせて、空と月と光が変わります。
- **コードで描く砂漠**: 砂丘、風紋、星、月はGLSLシェーダーで描き、街並みもコードで組み立てています。3Dモデルのファイルを使っているのはバンだけです。
- **ローディング画面**: 読み込みが進むと、バンのヘッドライトが街の名前を順に照らします。
- **動きを減らす設定に対応**: OSで「視差効果を減らす」などを有効にしている場合は、アニメーションを控えめにします。

## 使用技術

| | |
| --- | --- |
| UI | React 19、TypeScript 7 |
| 3D | three.js 0.188、GLSL |
| アニメーション | GSAP 3(ScrollTrigger) |
| ビルド・公開 | Vite 8、Vercel |

## 動かし方

Node.js 22.12以降が必要です。環境変数の設定は要りません。

```bash
git clone https://github.com/shim369/React-TypeScript-Threejs-Portfolio.git
cd React-TypeScript-Threejs-Portfolio
npm install
npm run dev
```

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバーを起動 |
| `npm run build` | 型チェックをして`dist`にビルド |
| `npm run preview` | ビルド結果をローカルで確認 |

`main`にpushすると、Vercelに自動で公開されます。

## ファイル構成

```
src/
├── journey.ts      街と仕事のデータ。経歴の編集はここ
├── App.tsx         ページ全体、スクロール、オープニングの動き
├── Departure.tsx   ローディング画面
└── scene/
    ├── world.ts      カメラ、照明、描画
    ├── van.ts        バン、ヘッドライト、荷物
    ├── ground.ts     空と砂のシェーダー
    ├── terrain.ts    砂丘の形(GLSLとTypeScriptで共用)
    ├── landmarks.ts  街並みと巨大な街名の文字
    └── daylight.ts   夕暮れから夜明けまでの色
```

## クレジット

バンの3Dモデルは、[Karol Miklas](https://sketchfab.com/karolmiklas)さんの[「(FREE) Żuk 3D model」](https://sketchfab.com/3d-models/free-zuk-3d-model-bb4OJb5V4L0hgYjM3vtGvPB7ZMt)([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))をもとにしています。
