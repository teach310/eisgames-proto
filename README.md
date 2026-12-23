# eisgames-proto

[Phaser](https://phaser.io/) 4 を試すための、ミニゲーム集の試作です。スマホの縦画面とパソコンのブラウザで遊べます。

**遊ぶ: https://teach310.github.io/eisgames-proto/**

main に push すると、テストと build が通れば、このアドレスに自動で公開されます（`.github/workflows/pages.yml`）。

| ゲーム | 遊び方 |
| --- | --- |
| リバーシ | コンピューターと、または 1 台の画面を囲んだ二人で、交代で石を置き、はさんだ石をひっくり返す。最後に多いほうが勝ち。黒が先手。盤は 6x6（ふつう）と 8x8（おおきい）から選べる。コンピューターと遊ぶときは、黒と白のどちらでも選べて、相手はひよこ・いぬ・らいおんの順に強くなり、勝つと王冠がもらえる。「ふたりで」を選ぶと、黒と白を二人で交代に打つ（石の色の選択と王冠は関係しない）。「もどす」は、人が最後に打つ前に戻す。二人のときは 1 手ずつ戻る。対戦中の「やめる」は、人が打ったあとなら、やめるかどうかを先に聞く。小さい子ども向けに、置ける場所が光り、文字はひらがなとカタカナだけ |

操作は、指かマウスで押すだけです。ページを開くとタイトルが出て、「はじめる」を押すと、曲が鳴ってメニューに変わります（ブラウザは、画面に触れるまで音を出せないため）。どの相手に勝ったかの記録と、選んだ石の色と盤の大きさは、遊んでいる端末の中（ブラウザの localStorage）だけに残ります。

## ホーム画面に置く

ホーム画面のアイコンから、ブラウザの枠なしで開けます。

- **iPhone / iPad**: Safari で上のアドレスを開き、共有ボタン（四角から上向きの矢印）→「ホーム画面に追加」→「追加」
- **Android**: Chrome で上のアドレスを開き、右上の「⋮」→「ホーム画面に追加」→「インストール」

iPhone と iPad では、Safari とホーム画面のアイコンで、保存する場所が別になります。勝った記録は引き継がれません。

**電波がなくても遊べます。** 置いたあと、電波のあるところで 1 回アイコンから開いて、少し待ってください。ゲームのファイルが全部端末に保存され、次からは電波なしで、曲も含めて動きます。

**更新は自動です。** 新しい版が公開されると、次に開いたときに裏で保存し、その次に開いたときに新しい版になります。遊んでいる途中で切り替わることはありません。スマホで後ろに残っていたゲームに戻ったときも「開いた」と数え、題名かゲームを選ぶ画面にいれば、そこで新しい版に開き直します。更新しても、勝った記録と設定は残ります。

## 起動方法

[Node.js](https://nodejs.org/) 22.12 以上が必要です。

```sh
git clone https://github.com/teach310/eisgames-proto.git
cd eisgames-proto
npm ci
npm run dev
```

表示された URL（ふつうは http://localhost:5173/ ）をブラウザで開きます。ファイルを保存すると、画面に自動で反映されます。

同じ Wi-Fi のスマホで遊ぶときは `npm run dev -- --host` で起動し、`Network:` に出た URL をスマホで開きます。

| コマンド | すること |
| --- | --- |
| `npm run typecheck` | 型チェック |
| `npm test` | リバーシのルール、コンピューターの強さ、相手のおすすめ、勝った記録、石の色と盤の大きさの記録、二人で遊ぶときの番と勝ち負け、「もどす」、「やめる」で聞くかどうか、BGM の楽譜の自動テスト |
| `npm run build` | 型チェックをして、配布用のファイルを `dist/` に作る |
| `npm run preview` | `dist/` の中身をブラウザで確認する |

`npm run dev` では、端末への保存（オフラインで遊ぶ仕組み）は動きません。確認するときは `npm run build` のあとに `npm run preview` を使います。

`npm run build` では「500 kB を超えるファイルがある」という警告が出ます。Phaser 本体が大きいためで、問題ありません。

## ファイル構成

```
vite.config.ts                  ビルドの設定（下の階層でも動くようにする。保存するファイルの一覧を作る）
index.html                      ページ。ゲームを表示する場所と、背景や、画面の切り替えの動きの CSS がある
public/manifest.webmanifest     ホーム画面に置いたときの名前、アイコン、色
public/*.png                    アイコン。icons/make.sh が書き出す
icons/icon.svg                  アイコンの元の絵
icons/make.sh                   元の絵から、大きさごとのアイコンを書き出す（rsvg-convert が必要）
pwa/sw.js                       ゲームのファイルを端末に保存して、電波なしで出す（Service Worker）
src/pwa.ts                      保存を始める。新しい版を調べて、切り替える時期を決める
src/main.ts                     Phaser の起動と設定
src/games.ts                    ゲームの一覧（名前、ボタンの絵、シーン）
src/common.ts                   画面の大きさ、文字、ボタンなど、どのゲームからも使うもの
src/cardButton.ts               縁と厚みのある、カードの形のボタン
src/canvasTexture.ts            コードで描いた絵を取っておいて使い回す
src/sound.ts                    短い効果音を作って鳴らす
src/music/songs.ts              BGM の楽譜（メニューの曲と、リバーシの曲）
src/music/renderSong.ts         楽譜から、1 周ぶんの音のデータを作る
src/music/music.ts              BGM を鳴らし、画面に合わせて切り替える
src/scenes/MenuScene.ts         タイトル画面と、ゲームを選ぶ画面
src/titleShapes.ts              タイトル画面の図形と、飛び散る動き
src/menuBackground.ts           ゲームを選ぶ画面の後ろを流れる図形
src/scenes/ReversiScene.ts      リバーシの画面と、番の進み方
src/reversi/rules.ts            リバーシのルール
src/reversi/match.ts            1 回の対戦の、今の盤と番と「もどす」と勝ち負け。コンピューターと遊ぶか二人で遊ぶかの違いも、ここで決める
src/reversi/settings.ts         石の色と盤の大きさの、選べる値と記録
src/reversi/settingSelect.ts    相手を選ぶ画面の、石の色と盤の大きさのボタン
src/reversi/cpu.ts              コンピューターの手の選び方
src/reversi/opponents.ts        コンピューターの対戦相手の一覧と、おすすめの決め方
src/reversi/opponentSelect.ts   相手を選ぶ画面
src/reversi/animals.ts          どうぶつの顔、二人で遊ぶときの子ども、王冠、指さしの手の絵
src/reversi/progress.ts         勝った相手の記録
src/reversi/cornerEffect.ts     角を取ったときの演出と印
src/reversi/quitDialog.ts       対戦中の「やめる」の確認
src/reversi/fusuma.ts           メニューとリバーシの間で、ふすまが閉まって開く切り替え
src/reversi/prepare.ts          大きな絵を、メニューの間に少しずつ描いておく
src/reversi/roomBackground.ts   リバーシの画面の和紙の背景
src/reversi/washiArt.ts         背景とふすまで使う和の絵
src/reversi/boardFrame.ts       盤の大きさと、まわりの木の枠
src/reversi/japaneseStyle.ts    リバーシの画面の和の色と、木札の形のボタン
src/reversi/stone.ts            石の絵と、ひっくり返る動き
src/reversi/picture.ts          選ぶ画面のボタンに出す絵
src/**/*.test.ts                自動テスト
```

## ゲームの足し方

1. `src/scenes/` にシーンのファイルを作る。

   ```ts
   import Phaser from 'phaser';
   import { addButton, addText, MENU_KEY } from '../common';

   export class MyScene extends Phaser.Scene {
     static readonly KEY = 'my-game'; // ほかのゲームと重ならない名前

     constructor() {
       super(MyScene.KEY);
     }

     create() {
       addText(this, 360, 400, 'ここにゲームを作る', 40).setOrigin(0.5);
       addButton(this, 360, 700, 480, 110, () => this.scene.start(MENU_KEY));
       addText(this, 360, 700, '戻る', 40).setOrigin(0.5);
     }
   }
   ```

2. 選ぶ画面のボタンに出す絵を作る関数を用意する。左上が (0, 0) で、大きさは 500 x 400（`src/common.ts` の `PICTURE_WIDTH` と `PICTURE_HEIGHT`）。縁と名前は自動で付く。

   ```ts
   import type Phaser from 'phaser';
   import { PICTURE_HEIGHT, PICTURE_WIDTH } from '../common';

   export function createMyPicture(scene: Phaser.Scene) {
     const g = scene.add.graphics();
     g.fillStyle(0x4dabf7).fillRect(0, 0, PICTURE_WIDTH, PICTURE_HEIGHT);
     g.fillStyle(0xffe066).fillCircle(250, 200, 120);
     return [g]; // 画像や文字を足すときは、ここに並べる
   }
   ```

3. `src/games.ts` でシーンと絵の関数を import し、一覧に 1 行足す。

   ```ts
   { key: MyScene.KEY, title: 'あたらしい', createPicture: createMyPicture, scene: MyScene },
   ```

選ぶ画面のボタンと Phaser への登録は、この一覧から作られます。リバーシの行にある `enter`（切り替えの動き）と `prepare`（先に用意するもの）は、なくてもかまいません。ボタンの大きさと並べ方は、本数に合わせて自動で決まります。名前は 5 文字くらいまでがきれいに収まります。

## 使っている Phaser の仕組み

- **Game**（`src/main.ts`）: Phaser の本体。画面の大きさと、使うシーンを決める。ゲームの中の座標は常に 720 x 1280 で、`Scale.FIT` が実際の画面に合わせて拡大縮小する。
- **Scene**（`src/scenes/`）: 画面 1 つ分のまとまり。`this.scene.start(キー)` で別のシーンに切り替え、`this.scene.restart()` で最初からやり直す。
- **init / preload / create / update**: シーンが始まると、`init`（値を最初に戻す）、`preload`（素材を用意する）、`create`（画面に並べる）の順に 1 回ずつ呼ばれ、そのあと `update` が毎フレーム呼ばれる。シーンは使い回されるので、点数などは `init` で戻す。
- **Tween と Time**: `this.tweens.add` は、位置や大きさなどの値を、決めた時間をかけて変える。石がひっくり返る動きに使っている。`this.time.delayedCall` は、決めた時間のあとに関数を呼ぶ。

Phaser 3 向けの記事やサンプルは、Phaser 4 ではそのまま動かないことがあります。`node_modules/phaser/skills/` に、入っているバージョンに合った説明があります。
