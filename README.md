# eisgames-proto

[Phaser](https://phaser.io/) 4 を試すための、ミニゲーム集の試作です。スマホの縦画面とパソコンのブラウザで遊べます。

**遊ぶ: https://teach310.github.io/eisgames-proto/**

main に push すると、テストと build が通れば、このアドレスに自動で公開されます（`.github/workflows/pages.yml`）。

| ゲーム | 遊び方 |
| --- | --- |
| リバーシ | コンピューターと、または 1 台の画面を囲んだ二人で、交代で石を置き、はさんだ石をひっくり返す。最後に多いほうが勝ち。黒が先手。盤は 6x6（ふつう）と 8x8（おおきい）から選べる。コンピューターと遊ぶときは、黒と白のどちらでも選べて、相手はひよこ・いぬ・らいおんの順に強くなり、勝つと王冠がもらえる。「ふたりで」を選ぶと、黒と白を二人で交代に打つ（石の色の選択と王冠は関係しない）。「もどす」は、人が最後に打つ前に戻す。二人のときは 1 手ずつ戻る。対戦中の「やめる」は、人が打ったあとなら、やめるかどうかを先に聞く。小さい子ども向けに、置ける場所が光り、文字はひらがなとカタカナだけ |
| まちがいさがし | 2 枚の絵を見くらべて、違うところを押す。押すのは、どちらの絵でもよい。2 枚の絵は、どちらも同じ動きでずっと動く。絵は「うみ」（まちがい 3 つ）「どうぶつえん」（5 つ）「うちゅう」（7 つ）から選べて、全部見つけると、はなまるがもらえる。まちがいは毎回変わるので、同じ絵で何度でも遊べる。減点や時間制限はなく、違うところを押しても何も起きない。20 秒くらい見つからないと、まちがいの近くが光る。「ひんと」は、1 回目はだいたいの場所、2 回目ははっきりした場所を教える。1 つでも見つけたあとの「やめる」は、やめるかどうかを先に聞く |
| がったいモンスター | 1〜10 のモンスターをくっつけて遊ぶ、足し算のゲーム。1 匹を引っぱってもう 1 匹に重ねるか、2 匹を順に押すと、合体して、点の数を足した子に変わる。そのとき「3 + 4 = ?」と式が出て、点が 1 つずつ数えられ、数え終わると「7」に変わる。合体した子を押すと、元の 2 匹に分かれる。吹き出しの「7に あいたいな」のとおりの子を作ると、仲間になる。5 匹が仲間になったら、1 回のあそびが終わる。違う数の子になっても間違いにはならず、そのまま遊べる。時間制限や減点はない。「5まで」と「10まで」から選べて、その数を超える組は、合体せずにはね返る。15 秒くらい動きがないと、使える子がはねて、手がお手本を見せる。「ずかん」には、会った子と、作ったことのある作り方（全部で 25 個。3 と 4、4 と 3 は同じ）がたまる。一度でも合体したあとの「やめる」は、やめるかどうかを先に聞く |

操作は、指かマウスで押すだけです（がったいモンスターでは、引っぱることもできます）。ページを開くとタイトルが出て、「はじめる」を押すと、曲が鳴ってメニューに変わります（ブラウザは、画面に触れるまで音を出せないため）。どの相手に勝ったか、どの絵のまちがいを全部見つけたか、モンスターの図鑑の記録と、選んだ石の色と盤の大きさは、遊んでいる端末の中（ブラウザの localStorage）だけに残ります。

## ホーム画面に置く

ホーム画面のアイコンから、ブラウザの枠なしで開けます。

- **iPhone / iPad**: Safari で上のアドレスを開き、共有ボタン（四角から上向きの矢印）→「ホーム画面に追加」→「追加」
- **Android**: Chrome で上のアドレスを開き、右上の「⋮」→「ホーム画面に追加」→「インストール」

iPhone と iPad では、Safari とホーム画面のアイコンで、保存する場所が別になります。記録は引き継がれません。

**電波がなくても遊べます。** 置いたあと、電波のあるところで 1 回アイコンから開いて、少し待ってください。ゲームのファイルが全部端末に保存され、次からは電波なしで、曲も含めて動きます。

**更新は自動です。** 新しい版が公開されると、次に開いたときに裏で保存し、その次に開いたときに新しい版になります。遊んでいる途中で切り替わることはありません。スマホで後ろに残っていたゲームに戻ったときも「開いた」と数え、題名かゲームを選ぶ画面にいれば、そこで新しい版に開き直します。更新しても、記録と設定は残ります。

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
| `npm test` | リバーシのルール、コンピューターの強さ、相手のおすすめ、勝った記録、石の色と盤の大きさの記録、二人で遊ぶときの番と勝ち負け、「もどす」、「やめる」で聞くかどうか、まちがいの選び方、押す範囲と画面の並べ方、見つけた数、ヒント、絵の動き、モンスターのおねがいを必ず作れること、合体と分かれる、合体の式、図鑑の記録、メニューの並べ方、がったいモンスターのはじまりの画面のカードの中身が収まること、ボタンを 1 回押すと 1 回だけ始まること、押した時刻、BGM の楽譜の自動テスト |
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
src/sizes.ts                    画面やボタンの大きさの決まり
src/common.ts                   文字、ボタンなど、どのゲームからも使うもの
src/cardButton.ts               縁と厚みのある、カードの形のボタン
src/canvasTexture.ts            コードで描いた、正方形の絵を取っておいて使い回す
src/drawnTexture.ts             同じことを、長方形の絵で、画面の細かさに合わせてする
src/sceneChange.ts              メニューとゲームの間の、全画面の切り替えの進め方（ふすま、虫めがね、モンスターで共通）
src/sound.ts                    短い効果音を作って鳴らす
src/music/songs.ts              BGM の楽譜（メニューと、それぞれのゲームの曲）
src/music/renderSong.ts         楽譜から、1 周ぶんの音のデータを作る
src/music/music.ts              BGM を鳴らし、画面に合わせて切り替える
src/scenes/MenuScene.ts         タイトル画面と、ゲームを選ぶ画面
src/menuLayout.ts               ゲームを選ぶ画面の、ボタンの並べ方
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
src/scenes/MachigaiScene.ts     まちがいさがしの画面（絵を選ぶ、遊ぶ、終わり）と、画面の形に合わせる処理
src/machigai/pictures/          3 枚の絵と、まちがいの候補。picture.ts に決まりがある
src/machigai/brush.ts           絵を描く道具（形、影、顔など）
src/machigai/motion.ts          絵の動き（ゆれる、曲げる、まばたき、喜ぶなど）。時刻から、点をどこへずらすかを決める
src/machigai/layering.ts        絵を、一緒に動くものごとの部品に分ける
src/machigai/livingPictures.ts  部品を 1 枚の画像にまとめ、網の目に貼って、2 枚の絵を動かす
src/machigai/chooseSpots.ts     候補から、今回のまちがいを選ぶ
src/machigai/hitArea.ts         まちがいの、押したことを受け付ける範囲
src/machigai/round.ts           1 回の遊び。見つけた数、連打、ヒント、光らせる時期
src/machigai/layout.ts          画面の大きさに合わせた、絵とボタンの並べ方
src/machigai/drawings.ts        止まった絵、見つけた印の丸、ヒントの光を、Phaser の部品にする
src/machigai/icons.ts           虫めがねや、はなまるなどの小さな絵と、メニューのボタンの絵
src/machigai/menuPicture.ts     選ぶ画面のボタンに出す絵
src/machigai/progress.ts        全部見つけた絵の記録
src/machigai/lensCurtain.ts     メニューとまちがいさがしの間で、虫めがねが縮んで広がる切り替え
src/machigai/background.ts      まちがいさがしの画面の、水玉の背景
src/scenes/GattaiScene.ts       がったいモンスターの画面（はじまり、遊ぶ、終わり、図鑑）と、画面の形に合わせる処理
src/gattai/round.ts             1 回の遊び。広場にいる子、合体、分かれる、おねがい、仲間、ヒント
src/gattai/requests.ts          おねがいの数と、広場に出てくる子の選び方
src/gattai/monster.ts           モンスター 1 匹のデータ。合体した子は、元の 2 匹を覚えている
src/gattai/recipes.ts           作り方（足し算の組み合わせ）の一覧
src/gattai/book.ts              図鑑の記録
src/gattai/timing.ts            合体の演出の長さ。同じ組み合わせに慣れたら短くする
src/gattai/formula.ts          合体の式の文字。数え終わるまで、答えは「?」にする
src/gattai/dots.ts              体の点の並べ方。5 つで 1 段にする
src/gattai/layout.ts            画面の並べ方と、広場で重なった子を離す計算
src/gattai/choiceLayout.ts      はじまりの画面の「5まで」「10まで」のカードの中身の大きさ
src/gattai/plazaView.ts         広場。引っぱる、押す、合体と分かれるの演出
src/gattai/monsterArt.ts        10 匹の絵。体と、腕や耳を別々に描く
src/gattai/monsterFaces.ts      10 匹の顔。目の形は 1 匹ずつ違い、表情もその子の目で作る
src/gattai/monsterView.ts       広場で動くモンスター。別々の画像を重ねて、毎コマ動かす
src/gattai/effects.ts           式、星、お手本の手などの演出
src/gattai/icons.ts             数字、本、星などの小さな絵と、合体の途中の姿、メニューのボタンの絵
src/gattai/menuPicture.ts       選ぶ画面のボタンに出す絵
src/gattai/ui.ts                文字、ボタン、点、止まったモンスターなどの部品
src/gattai/quitQuestion.ts      途中の「やめる」の確認
src/gattai/sounds.ts            効果音。曲と同じ音階で作る
src/gattai/squishCurtain.ts     メニューとの間で、2 匹が左右からくっつく切り替え
src/gattai/background.ts        空と丘の背景
src/**/*.test.ts                自動テスト
```

## まちがいの足し方

まちがいの候補は、`src/machigai/pictures/` の絵ごとのファイルにあります。

1. `spots` に、名前、種類、2 枚で見た目が変わる範囲（x、y、幅、高さ）を 1 行足す。絵の大きさは 800 x 600。
2. `paint` の中で、`isChanged('名前')` が true のときだけ、違う姿で描く。それ以外の場所は変えない。

小さい子が見て分かるように、範囲は 40 x 40 より大きくし、色を変えるときは明るさもはっきり変えます。どの候補を選ぶかは自動で決まり、押す範囲が重なるものは同時に出ません。

## まちがいさがしの絵の動き

`paint` の中で `moving(動き, () => { 描く })` と書くと、その中で描いたものが動きます。`moving` の中に `moving` を書くと、外の動きと一緒に動きながら、自分の動きもします。動きの種類は `src/machigai/motion.ts` にあります。

- 絵は、始めに 1 回だけ、部品ごとに 1 枚の画像へ描いておく。毎コマは、画像を貼った網の目の点を動かすだけで、描き直さない。
- 2 枚の絵は、同じ時計で動く。動きの大きさや時期を、`isChanged` で変えない。形が違うまちがい（ひとでと貝など）は、どちらにも同じ動きを付ける。
- `joy('候補の名前', x, y)` を付けたものは、そのまちがいを見つけたときに、2 枚の両方ではねる。
- どの動きも 12 秒で 1 周する。動いても、まちがいが押す範囲（まわりに 10 以上の余裕がある）からはみ出さない大きさにする。
- 形は、SVG の文字か、`oval`・`box`・`star`・`trace` で作って、`draw` と `line` で描く。部品が同じかどうかを、描き方で見分けているため。
- 動きを減らす設定のときと、WebGL が使えない端末では、止まった絵になる。絵を選ぶ画面のボタンの絵も、止まっている。

## モンスターの決まり

- 遊びの中身（`src/gattai/round.ts`）を先に変えて、演出はあとから追いかける。画面の向きが変わったときは、中身から並べ直す。
- おねがいの数は、広場の子を元の姿に分ければ、必ず 2 匹で作れる。おねがいの数の子は、初めから広場に出さない。どちらも `requests.ts` で決め、`round.test.ts` で、たくさんの乱数を使って確認している。
- まちがった式を、一瞬でも見せない。数える間の数は点の上に出し、式の答えは、数え終わってから出す。前の式が残っていたら、次を出す前に片付ける。
- 点の色と数字の色は、モンスターごとに決まっている（`monsterArt.ts` の `ink`）。合体した子の点は、元の 2 匹の色のままにする。
- 目は、1 匹ずつ違う形にする（`monsterFaces.ts`）。まぶたの線と面、白目、黒目、眉という単純な形だけで描き分ける。ひとみの中の絵、色の変化、2 つ以上の光は使わない。光は、ない子のほうを多くする。体を消して目だけを並べても、見分けられるようにする。
- 喜んだときや、まばたき、合体の途中の顔も、まぶたと黒目と眉と口だけで、その子らしく変える。全員が同じ「^ ^」にならないようにする。
- 顔は、体の形からはみ出さないように描く。はみ出すと、おねがいの影絵の形が変わってしまう。
- 動く部品は `limbs` に足す。付け根の場所、ゆれる角度と速さ、喜んだときに上がる角度を書く。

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

選ぶ画面のボタンと Phaser への登録は、この一覧から作られます。リバーシの行にある `enter`（切り替えの動き）と `prepare`（先に用意するもの）は、なくてもかまいません。ボタンの大きさと並べ方は、本数と画面の形に合わせて自動で決まります（`src/menuLayout.ts`）。横長の画面では、横に並びます。名前が長いときは、文字が小さくなります。

## 使っている Phaser の仕組み

- **Game**（`src/main.ts`）: Phaser の本体。画面の大きさと、使うシーンを決める。ゲームの中の座標は 720 x 1280 で、`Scale.FIT` が実際の画面に合わせて拡大縮小する。まちがいさがしとがったいモンスターは、絵を大きく出すために、`scale.setGameSize` で画面の形に合わせ、抜けるときに戻す。ゲームを選ぶ画面は、横長のときに幅だけを広げる。
- **Scene**（`src/scenes/`）: 画面 1 つ分のまとまり。`this.scene.start(キー)` で別のシーンに切り替え、`this.scene.restart()` で最初からやり直す。
- **init / preload / create / update**: シーンが始まると、`init`（値を最初に戻す）、`preload`（素材を用意する）、`create`（画面に並べる）の順に 1 回ずつ呼ばれ、そのあと `update` が毎フレーム呼ばれる。シーンは使い回されるので、点数などは `init` で戻す。
- **Mesh2D**（`src/machigai/livingPictures.ts`）: 画像を三角形の網の目に貼って出す。点を動かすと、絵が曲がる。まちがいさがしの絵は、2 枚で 2 つの Mesh2D だけでできている。
- **Tween と Time**: `this.tweens.add` は、位置や大きさなどの値を、決めた時間をかけて変える。石がひっくり返る動きに使っている。`this.time.delayedCall` は、決めた時間のあとに関数を呼ぶ。どちらの時計も、動作が重いと実際の時間より遅れる。ボタンを押してから始めるまでの時間は、遅れないように、コマの始めごとに実際の時刻を見て決めている（`src/cardButton.ts`）。

Phaser 3 向けの記事やサンプルは、Phaser 4 ではそのまま動かないことがあります。`node_modules/phaser/skills/` に、入っているバージョンに合った説明があります。
