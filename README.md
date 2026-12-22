# eisgames-proto

[Phaser](https://phaser.io/) 4 を試すための、一人用ミニゲーム集の試作です。スマホの縦画面とパソコンのブラウザで遊べます。

| ゲーム | 遊び方 |
| --- | --- |
| 落ちものキャッチ | 受け皿を左右に動かして星を取る。爆弾に当たるか、星を 3 回落とすと終わり。だんだん速くなる |
| リバーシ | コンピューターと交代で石を置き、はさんだ石をひっくり返す。最後に多いほうが勝ち。盤は 6x6 で、強さは 3 段階。小さい子ども向けに、置ける場所が光り、文字はひらがなとカタカナだけ |

落ちものキャッチは、指かマウスで左右にドラッグするか、キーボードの ← → キーで動かします。リバーシは、光っているマスを押します。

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
| `npm test` | リバーシのルールと、コンピューターの強さの自動テスト |
| `npm run build` | 型チェックをして、配布用のファイルを `dist/` に作る |
| `npm run preview` | `dist/` の中身をブラウザで確認する |

`npm run build` では「500 kB を超えるファイルがある」という警告が出ます。Phaser 本体が大きいためで、問題ありません。

## ファイル構成

```
index.html                  ページ。ゲームを表示する場所だけがある
src/main.ts                 Phaser の起動と設定
src/games.ts                ゲームの一覧
src/common.ts               画面の大きさ、文字、ボタンなど、どのゲームからも使うもの
src/sound.ts                短い効果音を作って鳴らす。音を消す設定も持つ
src/scenes/MenuScene.ts     ゲームを選ぶ画面
src/scenes/CatchScene.ts    落ちものキャッチ
src/scenes/ReversiScene.ts  リバーシの画面と、番の進み方
src/reversi/rules.ts        リバーシのルール（盤の大きさもここ）
src/reversi/cpu.ts          コンピューターの手の選び方
src/reversi/characters.ts   石のキャラクターの絵
src/reversi/*.test.ts       自動テスト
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

2. `src/games.ts` でそのシーンを import し、一覧に 1 行足す。

   ```ts
   { key: MyScene.KEY, title: '新しいゲーム', description: 'ひとことの説明', scene: MyScene },
   ```

選ぶ画面のボタンと Phaser への登録は、この一覧から作られます。選ぶ画面に一度に並ぶのは 5 本までです。

## 使っている Phaser の仕組み

- **Game**（`src/main.ts`）: Phaser の本体。画面の大きさ、物理、使うシーンを決める。ゲームの中の座標は常に 720 x 1280 で、`Scale.FIT` が実際の画面に合わせて拡大縮小する。
- **Scene**（`src/scenes/`）: 画面 1 つ分のまとまり。`this.scene.start(キー)` で別のシーンに切り替え、`this.scene.restart()` で最初からやり直す。
- **init / preload / create / update**: シーンが始まると、`init`（値を最初に戻す）、`preload`（素材を用意する）、`create`（画面に並べる）の順に 1 回ずつ呼ばれ、そのあと `update` が毎フレーム呼ばれる。シーンは使い回されるので、点数などは `init` で戻す。
- **物理（Arcade Physics）**: 速さを設定すると、あとは Phaser が動かす。`physics.add.overlap` に 2 つのものと関数を渡すと、重なったときに関数が呼ばれる。`src/main.ts` の `debug` を `true` にすると、当たり判定の範囲が見える。

Phaser 3 向けの記事やサンプルは、Phaser 4 ではそのまま動かないことがあります。`node_modules/phaser/skills/` に、入っているバージョンに合った説明があります。
