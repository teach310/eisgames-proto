import Phaser from 'phaser';
import { addCardButton, CARD_DEPTH, CARD_EDGE, type CardColors } from '../cardButton';
import { GAME_HEIGHT, GAME_WIDTH, MENU_KEY, prefersReducedMotion } from '../common';
import { showGattaiBackground } from '../gattai/background';
import { type Book, loadBook } from '../gattai/book';
import { burst, popOnce, rainPaper } from '../gattai/effects';
import { paintArrow, paintBook, paintHeart, paintMark } from '../gattai/icons';
import { layOutBook, layOutPage, layOutPlay, layOutResult, layOutStart, monsterScale, type PlayLayout } from '../gattai/layout';
import type { Monster } from '../gattai/monster';
import { MONSTERS } from '../gattai/monsterArt';
import { createParts, type MonsterView } from '../gattai/monsterView';
import { PlazaView, type Spots } from '../gattai/plazaView';
import { askQuit } from '../gattai/quitQuestion';
import { BIGGEST, keyOf, type Recipe, RECIPES, recipesFor } from '../gattai/recipes';
import { type Limit, PLAZA_SIZE } from '../gattai/requests';
import { Round, type SeenCounts } from '../gattai/round';
import { playArrive, playMeet } from '../gattai/sounds';
import { changeSceneBehindSquish } from '../gattai/squishCurtain';
import { clearTextures, COLORS, dotColors, INK, type Lock, pairColors, Ui } from '../gattai/ui';
import { type Place, type Size, stageSize } from '../machigai/layout';
import { dimMusic, playMusic } from '../music/music';
import { playTone } from '../sound';

const CARD_SCALE = 0.6;
const FADE_TIME = 240;
/** 画面が入れ替わったあと、続けて押した指が次の画面のものを押さないように、受け付けない時間（ミリ秒） */
const REST_INPUT_TIME = 400;
/** 作り方をこれだけ作るまでは、「5まで」をすすめる。 */
const BEGINNER = 3;

type View = 'start' | 'play' | 'result' | 'book' | 'page';

/**
 * がったいモンスター。モンスターをくっつけると、点の数を足した子に変わる。
 * まちがいさがしと同じで、このシーンの間だけ、ゲームの画面の形を実際の画面に合わせる。
 * 画面の向きが変わったら、覚えている遊びの状態から、画面を丸ごと並べ直す。
 */
export class GattaiScene extends Phaser.Scene {
  static readonly KEY = 'gattai';

  private stage: Size = { width: GAME_WIDTH, height: GAME_HEIGHT };
  private fittedTo = '';
  /** 画面の長さ 1 を何画素で描くか */
  private zoom = 1;
  private ui = new Ui(this, 1);
  private view: View = 'start';
  private round: Round | null = null;
  private readonly seen: SeenCounts = new Map();
  /** 広場の子の場所。並べ直しても、同じところに出す。 */
  private spots: Spots = new Map();
  /** 図鑑を閉じたときに戻る画面 */
  private bookFrom: View = 'start';
  private page = 1;
  private inputTimer = 0;

  // ここから下は、今の画面に並べたもの。並べ直すたびに入れ替わる。
  private plaza: PlazaView | null = null;
  private layout!: PlayLayout;
  private bubble: Phaser.GameObjects.Container | null = null;
  /** 吹き出しの影絵を、会えた子の姿に変える。 */
  private revealGuest = () => {};
  private closeQuestion: (() => void) | null = null;

  constructor() {
    super(GattaiScene.KEY);
  }

  create() {
    // 手のひらが画面に触れていても、別の指で押せるようにする（マウス 1 つと、指 3 本）。
    this.input.addPointer(Math.max(0, 4 - this.input.manager.pointersTotal));
    const hideBackground = showGattaiBackground();
    this.fittedTo = '';
    this.round = null;
    this.fitStage();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
      window.clearTimeout(this.inputTimer);
      dimMusic(false);
      hideBackground();
      this.clearView();
      clearTextures(this);
      this.scale.setGameSize(GAME_WIDTH, GAME_HEIGHT);
    });
    this.show('start');
  }

  /** ゲームの画面の形を、実際の画面に合わせる。形が変わったら true を返す。 */
  private fitStage() {
    const { width, height } = this.scale.parentSize;
    const size = `${width}x${height}`;
    if (size === this.fittedTo || width <= 0 || height <= 0) return false;
    this.fittedTo = size;
    this.stage = stageSize({ width, height });
    const shown = Math.min(width / this.stage.width, height / this.stage.height);
    this.zoom = Phaser.Math.Clamp(shown * window.devicePixelRatio, 1, 2);
    this.scale.setGameSize(Math.round(this.stage.width * this.zoom), Math.round(this.stage.height * this.zoom));
    this.cameras.main.setSize(this.scale.width, this.scale.height).setOrigin(0).setZoom(this.zoom);
    return true;
  }

  private onResize() {
    if (!this.fitStage()) return;
    const isAsking = this.closeQuestion !== null;
    this.clearView();
    clearTextures(this);
    this.drawView();
    if (isAsking && this.view === 'play') this.ask();
  }

  update(_time: number, delta: number) {
    if (this.closeQuestion) return;
    this.plaza?.update(Math.min(delta, 100) / 1000);
  }

  // ---- 画面の入れ替え ----

  private show(view: View) {
    this.clearView();
    this.view = view;
    this.drawView();
    playMusic(this, 'plaza', view === 'result' || view === 'book' || view === 'page');
    this.input.enabled = false;
    window.clearTimeout(this.inputTimer);
    this.inputTimer = window.setTimeout(() => (this.input.enabled = true), REST_INPUT_TIME);
    this.tweens.add({ targets: this.cameras.main.setAlpha(0), alpha: 1, duration: FADE_TIME });
  }

  private clearView() {
    this.ui.isClosed = true;
    this.closeQuestion?.();
    this.closeQuestion = null;
    this.plaza?.close();
    this.plaza = null;
    this.bubble = null;
    this.tweens.killAll();
    this.time.removeAllEvents();
    // 表示の一覧の removeAll は、一覧から外すだけで片付けない。残ったボタンが指を受け止めてしまうので、1 つずつ片付ける。
    for (const child of [...this.children.list]) child.destroy();
  }

  /** 今の画面を、覚えている状態のとおりに並べる。 */
  private drawView() {
    this.ui = new Ui(this, this.zoom);
    this.cameras.main.setAlpha(1);
    if (this.view === 'play' && this.round) this.drawPlay(this.round);
    else if (this.view === 'result' && this.round) this.drawResult(this.round);
    else if (this.view === 'book') this.drawBook();
    else if (this.view === 'page') this.drawPage();
    else this.drawStart();
  }

  private returnToMenu() {
    void changeSceneBehindSquish(this, MENU_KEY, 'leave');
  }

  private startRound(limit: Limit) {
    this.round = new Round(limit, loadBook().recipes, this.seen);
    this.spots = new Map();
    this.show('play');
    this.plaza?.enter();
    if (this.bubble && !prefersReducedMotion()) popOnce(this.bubble, 0.3, 420);
  }

  private openBook(from: View) {
    this.bookFrom = from;
    this.show('book');
  }

  // ---- はじまりの画面 ----

  private drawStart() {
    const { ui } = this;
    const { quit, book, title, choices } = layOutStart(this.stage);
    const lock = { isPressed: false };
    const name = ui.title(title.x, title.y, 'がったいモンスター', title.fontSize);
    ui.button(quit, { text: 'やめる', colors: COLORS.orange, lock }, () => this.returnToMenu());
    ui.button(book, { text: 'ずかん', colors: COLORS.purple, lock, icon: ['book', paintBook] }, () => this.openBook('start'));
    const isBeginner = loadBook().recipes.size < BEGINNER;
    const cards = ([5, 10] as const).map((limit, i) => this.addChoice(choices[i], limit, isBeginner && limit === 5, lock));
    this.prepareParts();
    if (prefersReducedMotion()) return;
    this.tweens.add({ targets: name, scale: { from: 0.7, to: 1 }, duration: 420, ease: 'Back.Out' });
    cards.forEach((card, i) => {
      const { scale } = card;
      this.tweens.add({ targets: card.setScale(scale * 0.8), scale, duration: 340, delay: 80 + i * 100, ease: 'Back.Out' });
    });
    // はじめての子には、「5まで」だけを、ときどきゆらして目立たせる。
    if (isBeginner) this.tweens.add({ targets: cards[0], scale: cards[0].scale / 0.8 * 1.025, duration: 420, delay: 1500, yoyo: true, repeat: -1, repeatDelay: 1100, ease: 'Sine.InOut' });
  }

  /** 「5まで」「10まで」の大きなボタン。その数の子と、点の数で、どちらがどちらか分かるようにする。 */
  private addChoice(place: Place, limit: Limit, isRecommended: boolean, lock: Lock) {
    const { ui } = this;
    const width = place.width / CARD_SCALE;
    const height = place.height / CARD_SCALE - CARD_DEPTH;
    const inner = { width: width - CARD_EDGE * 2, height: height - CARD_EDGE * 2 };
    const [left, top] = [-inner.width / 2, -inner.height / 2];
    const labelHeight = Math.min(230, inner.height * 0.34);
    const artHeight = inner.height - labelHeight;
    const art = this.add.graphics();
    art.fillStyle(limit === 5 ? 0xe2f7c8 : 0xdbeeff).fillRoundedRect(left, top, inner.width, artHeight, { tl: 32, tr: 32, bl: 0, br: 0 });
    art.fillStyle(limit === 5 ? 0xb8e88a : 0xa9d8f7).fillRect(left, top + artHeight * 0.72, inner.width, artHeight * 0.28 + 1);
    art.fillEllipse(0, top + artHeight * 0.72, inner.width, artHeight * 0.16);
    art.fillStyle(0xfffaf0).fillRoundedRect(left, top + artHeight, inner.width, labelHeight, { tl: 0, tr: 0, bl: 32, br: 32 });

    const friends = limit === 5 ? [1, 5, 3] : [6, 10, 7];
    const total = friends.reduce((sum, number) => sum + MONSTERS[number].width + 34, 0);
    const scale = Math.min((inner.width - 110) / total, (artHeight - 34) / (limit === 5 ? 262 : 322));
    let x = (-total * scale) / 2;
    const portraits = friends.map((number, i) => {
      const step = (MONSTERS[number].width + 34) * scale;
      x += step;
      return ui.portrait(number, x - step / 2, top + artHeight - Math.max(22, (artHeight - 330 * scale) * 0.3) - (i === 1 ? 14 : 0), scale, { mood: i === 1 ? 'joy' : 'calm', drawScale: CARD_SCALE });
    });
    const labelY = top + artHeight + labelHeight / 2;
    const size = Math.min(180, labelHeight * 0.86);
    const dotScale = Math.min(1.7, labelHeight / 96, inner.width / 480);
    const halfDots = 2.5 * 35 * dotScale;
    const wordsWidth = size * (limit === 10 ? 1.25 : 0.72) + size * 1.35;
    const start = -(wordsWidth + 36 + halfDots * 2) / 2;
    const numeral = ui.numeral(limit, MONSTERS[limit].ink, size, CARD_SCALE).setPosition(start + size * (limit === 10 ? 0.62 : 0.36), labelY);
    const words = ui.words(start + wordsWidth - size * 0.66, labelY + size * 0.06, 'まで', size * 0.58, CARD_SCALE);
    const dots = ui.dots(Array<string>(limit).fill(MONSTERS[limit].ink), start + wordsWidth + 36 + halfDots, labelY, dotScale, CARD_SCALE);
    const content: Phaser.GameObjects.GameObject[] = [art, ...portraits, numeral, words, ...dots];
    if (isRecommended) {
      const ribbon = this.add.graphics();
      ribbon.fillStyle(COLORS.pink.edge).fillRoundedRect(left + 18, top + 18, 250, 70, 35);
      content.push(ribbon, ui.words(left + 143, top + 53, 'おすすめ', 42, CARD_SCALE).setColor('#ffffff'));
    }
    return addCardButton(this, { width, height, colors: limit === 5 ? COLORS.green : COLORS.blue, content, lock, onPress: () => this.startRound(limit) })
      .setPosition(place.x, place.y - (CARD_DEPTH / 2) * CARD_SCALE)
      .setScale(CARD_SCALE);
  }

  /** 遊び始めてから引っかからないように、モンスターの絵を 1 匹ずつ先に描いておく。 */
  private prepareParts() {
    for (let number = 1; number <= BIGGEST; number++) {
      this.ui.later(700 + number * 110, () => {
        const scale = monsterScale(layOutPlay(this.stage).field, PLAZA_SIZE[10]);
        const { back, front, body } = createParts(this.ui, number, scale);
        [body, ...[...back, ...front].map(({ image }) => image)].forEach((image) => image.destroy());
      });
    }
  }

  // ---- 遊ぶ画面 ----

  private drawPlay(round: Round) {
    // おねがいの子のお祝いの途中で並べ直したときは、お祝いのあとから始める。
    if (round.isDone) {
      this.view = 'result';
      this.drawResult(round);
      return;
    }
    if (round.isResting) round.next();
    this.layout = layOutPlay(this.stage);
    const { quit, field, shelf } = this.layout;
    const lock = { isPressed: false };
    this.ui.button(quit, { text: 'やめる', colors: COLORS.orange, lock }, () => {
      lock.isPressed = false;
      this.quitRound(round);
    });
    this.drawShelf(shelf, round);
    this.drawBubble(round.request);
    this.plaza = new PlazaView({ ui: this.ui, round, field, spots: this.spots, onMeet: (monster, view) => this.welcome(round, monster, view) });
  }

  /** 仲間が並ぶ場所。まだのところは、白い丸だけを出す。 */
  private drawShelf(shelf: Place[], round: Round) {
    const g = this.add.graphics();
    const [first, last] = [shelf[0], shelf[shelf.length - 1]];
    const size = first.width;
    g.fillStyle(0xffffff, 0.5).fillRoundedRect(first.x - size / 2 + 2, first.y - size / 2 + 2, last.x - first.x + size - 4, last.y - first.y + size - 4, size * 0.42);
    shelf.forEach(({ x, y, width }, i) => {
      g.fillStyle(0xffffff, 0.75).fillCircle(x, y, width * 0.4);
      g.lineStyle(4, 0xb99ae0, 0.7).strokeCircle(x, y, width * 0.4);
      const friend = round.friends[i];
      if (friend) this.addFriend(friend.number, shelf[i]);
      else this.ui.icon(['heart', paintHeart], x, y, width * 0.36).setAlpha(0.28);
    });
  }

  private addFriend(number: number, { x, y, width }: Place) {
    const { height } = MONSTERS[number];
    const scale = (width * 0.74) / Math.max(200, height + 40);
    const portrait = this.ui.portrait(number, x, y + width * 0.36, scale, { mood: 'joy' });
    const numeral = this.ui.numeral(number, MONSTERS[number].ink, width * 0.4).setPosition(x - width * 0.3, y - width * 0.24);
    return { portrait, numeral };
  }

  /** おねがいの吹き出し。会いたい子の影絵、数字、点の並びで、字が読めなくても分かるようにする。 */
  private drawBubble(request: number) {
    const { ui } = this;
    const { bubble: place } = this.layout;
    const isWide = place.width > place.height;
    const design = isWide ? { width: 600, height: 216 } : { width: 300, height: 430 };
    const scale = Math.min(place.width / design.width, place.height / design.height, 1.15);
    const [width, height] = [place.width / scale, place.height / scale];
    const g = this.add.graphics();
    const shape = (dx: number, dy: number) => {
      g.fillRoundedRect(-width / 2 + dx, -height / 2 + dy, width, height, 52);
      // 広場のみんなが言っているように、しっぽを広場に向ける。
      if (isWide) g.fillTriangle(40 + dx, height / 2 - 8 + dy, 104 + dx, height / 2 - 8 + dy, 60 + dx, height / 2 + 32 + dy);
      else g.fillTriangle(width / 2 - 8 + dx, 10 + dy, width / 2 - 8 + dx, 74 + dy, width / 2 + 30 + dx, 54 + dy);
    };
    g.fillStyle(0x5a3a6e, 0.2);
    shape(0, 9);
    g.fillStyle(0xffffff);
    shape(0, 0);
    const { ink, width: bodyWidth, height: bodyHeight } = MONSTERS[request];
    const color = Array<string>(request).fill(ink);
    const shadowScale = Math.min(isWide ? 0.72 : 0.7, (isWide ? 176 : 164) / (bodyHeight + 50), 190 / (bodyWidth + 40));
    const spots = isWide
      ? { shadow: [-188, 88], numeral: [-52, -34], words: [122, -26], dots: [92, 58] }
      : { shadow: [0, -34], numeral: [-46, 26], words: [30, 38], dots: [0, 166] };
    const parts: Phaser.GameObjects.GameObject[] = [
      g,
      ui.shadow(request, spots.shadow[0], spots.shadow[1], shadowScale),
      ui.numeral('?', '#ffffff', 92).setPosition(spots.shadow[0], spots.shadow[1] - bodyHeight * shadowScale * 0.5).setAlpha(0.9),
      ui.numeral(request, ink, 128).setPosition(spots.numeral[0], spots.numeral[1]),
      ...ui.dots(color, spots.dots[0], spots.dots[1], 1),
    ];
    if (isWide) parts.push(ui.words(spots.words[0] + (request === 10 ? 26 : 0), spots.words[1], 'に あいたいな', 40));
    else parts.push(ui.words(spots.words[0] + (request === 10 ? 26 : 8), spots.words[1], 'に', 52), ui.words(0, 102, 'あいたいな', 42));
    this.bubble = this.add.container(place.x, place.y, parts).setScale(scale).setDepth(2);
    this.revealGuest = () => {
      const [shadow, mark] = [parts[1], parts[2]] as Phaser.GameObjects.Image[];
      this.tweens.killTweensOf(shadow);
      const guest = ui.portrait(request, shadow.x, shadow.y, shadowScale, { mood: 'joy' });
      this.bubble?.add(guest);
      shadow.destroy();
      mark.destroy();
      if (!prefersReducedMotion()) popOnce(guest, 1.35, 380);
    };
    if (!prefersReducedMotion()) this.tweens.add({ targets: parts[1], scaleY: (parts[1] as Phaser.GameObjects.Image).scaleY * 1.05, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  /** おねがいの子に会えた。みんなで喜んで、仲間の列に加わる。 */
  private welcome(round: Round, monster: Monster, view: MonsterView) {
    const { ui, plaza } = this;
    const isReduced = prefersReducedMotion();
    const index = round.friends.length - 1;
    const slot = this.layout.shelf[index];
    playMeet(this, 0.3);
    rainPaper(ui, this.stage.width, this.stage.height, 26);
    if (!isReduced) for (const delay of [420, 760, 1100]) this.ui.later(delay, () => view.hop(520));
    this.ui.later(350, () => this.revealGuest());
    this.ui.later(350, () => burst(ui, view.root.x, view.root.y - view.height / 2, 230, 8, 'heart'));
    if (this.bubble) {
      this.tweens.add({ targets: this.bubble, alpha: 0, scale: this.bubble.scale * 0.8, delay: 1500, duration: 240 });
    }
    this.ui.later(1450, () => {
      const scale = (slot.width * 0.74) / Math.max(200, MONSTERS[monster.number].height + 40);
      this.tweens.add({
        targets: view.root,
        x: slot.x,
        y: slot.y + slot.width * 0.36,
        scale,
        duration: isReduced ? 200 : 520,
        ease: 'Cubic.InOut',
        onComplete: () => {
          plaza?.sendOff(view);
          const { portrait, numeral } = this.addFriend(monster.number, slot);
          playTone(this, 880, 0.16);
          if (!isReduced) [portrait, numeral].forEach((image) => popOnce(image, 1.4, 300));
        },
      });
    });
    this.ui.later(2150, () => {
      if (round.isDone) {
        this.show('result');
        this.cheer();
        return;
      }
      const change = round.next();
      this.plaza?.change(change);
      this.bubble?.destroy();
      this.drawBubble(round.request);
      if (this.bubble && !isReduced) popOnce(this.bubble, 0.3, 420);
      playArrive(this);
    });
  }

  /** 1 回でも合体していたら、先に聞く。 */
  private quitRound(round: Round) {
    if (round.isDone || this.closeQuestion) return;
    if (!round.isUnderway) {
      this.show('start');
      return;
    }
    playTone(this, 587, 0.12);
    this.ask();
  }

  private ask() {
    // 確認の間は、合体などの途中の動きも止めておく。
    const stopped = this.tweens.getTweens().filter((tween) => !tween.isPaused());
    stopped.forEach((tween) => tween.pause());
    this.time.paused = true;
    const { plaza } = this;
    if (plaza) plaza.isStopped = true;
    const resume = () => {
      this.closeQuestion = null;
      if (plaza) plaza.isStopped = false;
      stopped.forEach((tween) => tween.isPaused() && tween.resume());
      this.time.paused = false;
    };
    const close = askQuit(this.ui, this.stage, { onContinue: resume, onQuit: () => (resume(), this.show('start')) });
    this.closeQuestion = () => {
      close();
      resume();
    };
  }

  // ---- 終わりの画面 ----

  private drawResult(round: Round) {
    const { ui } = this;
    const recipes = round.newRecipes.slice(0, 6);
    const { title, dancers, recipes: places, recipesTitle, again, book, games } = layOutResult(this.stage, recipes.length);
    const lock = { isPressed: false };
    ui.title(title.x, title.y, 'みんな なかま！', title.fontSize);
    round.friends.forEach(({ number }, i) => this.addDancer(number, dancers[i], i));
    if (recipes.length > 0) {
      ui.words(recipesTitle.x, recipesTitle.y, 'あたらしい つくりかた', 34);
      recipes.forEach((recipe, i) => this.addRecipeRow(recipe, places[i], true));
    }
    ui.button(again, { text: 'もういっかい', fontSize: 54, colors: COLORS.pink, lock }, () => this.startRound(round.limit));
    ui.button(book, { text: 'ずかん', colors: COLORS.purple, lock, icon: ['book', paintBook] }, () => this.openBook('result'));
    ui.button(games, { text: 'ほかの ゲーム', colors: COLORS.green, lock }, () => this.returnToMenu());
  }

  /** 終わりの画面で、交互にはねて踊る子 */
  private addDancer(number: number, { x, y, width, height }: Place, index: number) {
    const { ui } = this;
    const style = MONSTERS[number];
    const scale = Math.min(1.1, (width - 6) / (style.width + 90), (height * 0.84) / (style.height + 90));
    const portrait = ui.portrait(number, 0, 0, scale, { mood: 'joy' });
    const numeral = ui.numeral(number, style.ink, 74 * scale).setPosition(style.tag.x * scale, style.tag.y * scale);
    const shadow = this.add.ellipse(x, y, style.width * scale * 1.05, 26 * scale, 0x324028, 0.22);
    const dancer = this.add.container(x, y, [portrait, numeral]);
    this.children.moveBelow(shadow, dancer);
    if (prefersReducedMotion()) return;
    const beat = 517; // 曲の 4 分音符 1 つ（1 分に 116）
    const side = index % 2 === 0 ? 1 : -1;
    this.tweens.add({ targets: dancer, y: y - 26, duration: beat / 2, ease: 'Quad.Out', yoyo: true, repeat: -1 });
    this.tweens.add({ targets: dancer, angle: { from: -8 * side, to: 8 * side }, duration: beat, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
    this.tweens.add({ targets: dancer, scaleY: { from: 0.93, to: 1.05 }, scaleX: { from: 1.06, to: 0.97 }, duration: beat / 2, ease: 'Quad.Out', yoyo: true, repeat: -1 });
  }

  private cheer() {
    [392, 494, 587, 784, 988, 1175].forEach((frequency, i) => playTone(this, frequency, 0.3, i * 0.12));
    rainPaper(this.ui, this.stage.width, this.stage.height, 44);
  }

  // ---- 図鑑 ----

  private drawBook() {
    const { ui } = this;
    const { back, title, count, cells } = layOutBook(this.stage, BIGGEST);
    const book = loadBook();
    const lock = { isPressed: false };
    ui.button(back, { text: 'もどる', colors: COLORS.orange, lock }, () => this.show(this.bookFrom));
    ui.title(title.x, title.y, 'ずかん', 62);
    const panel = this.add.graphics();
    panel.fillStyle(0xffffff, 0.88).fillRoundedRect(count.x - count.width / 2, count.y - count.height / 2, count.width, count.height, 38);
    ui.icon(['mark-on', (ctx) => paintMark(ctx, true)], count.x - 68, count.y, 58);
    ui.words(count.x + 30, count.y, `${book.recipes.size} / ${RECIPES.length}`, 36);
    cells.forEach((cell, i) => this.addBookCell(i + 1, cell, book, lock));
  }

  /** 図鑑の 1 マス。会った子の姿か影と、作り方の数だけの星。 */
  private addBookCell(number: number, place: Place, { met, recipes }: Book, lock: Lock) {
    const { ui } = this;
    const width = place.width / CARD_SCALE;
    const height = place.height / CARD_SCALE - CARD_DEPTH;
    const inner = { width: width - CARD_EDGE * 2, height: height - CARD_EDGE * 2 };
    const style = MONSTERS[number];
    const isMet = met.has(number);
    const ways = recipesFor(number);
    const markSize = Math.min(54, (inner.width - 20) / 5);
    const bottom = inner.height / 2;
    // 小さい子も見えるように、大きさの違いを少しやわらげる。
    const scale = Math.min((inner.width - 20) / (style.width * 0.6 + 200), (inner.height - markSize - 26) / (style.height * 0.6 + 165));
    const ground = bottom - markSize - 20;
    const content: Phaser.GameObjects.GameObject[] = [
      isMet ? ui.portrait(number, 0, ground, scale, { drawScale: CARD_SCALE }) : ui.shadow(number, 0, ground, scale, '#cfc3de', CARD_SCALE),
      ui.numeral(number, isMet ? style.ink : '#b3a4c8', 92, CARD_SCALE).setPosition(-inner.width / 2 + (number === 10 ? 66 : 48), -inner.height / 2 + 54),
      ...ways.map((way, i) => {
        const isOn = recipes.has(keyOf(way));
        return ui.icon([isOn ? 'mark-on' : 'mark-off', (ctx) => paintMark(ctx, isOn)], (i - (ways.length - 1) / 2) * markSize, bottom - markSize / 2 - 6, markSize * 0.94, CARD_SCALE);
      }),
    ];
    const colors: CardColors = isMet ? { edge: Phaser.Display.Color.HexStringToColor(style.color).color, side: Phaser.Display.Color.HexStringToColor(style.edge).color } : { edge: 0xd9cde8, side: 0xa898bd };
    addCardButton(this, { width, height, colors, content, lock, onPress: () => this.openPage(number) })
      .setPosition(place.x, place.y - (CARD_DEPTH / 2) * CARD_SCALE)
      .setScale(CARD_SCALE);
  }

  private openPage(number: number) {
    this.page = number;
    this.show('page');
  }

  /** 1 匹のページ。その数の作り方が並ぶ。まだ作っていないものは、うすく見せる。 */
  private drawPage() {
    const { ui, page } = this;
    const ways = recipesFor(page);
    const { back, previous, next, monster, rows } = layOutPage(this.stage, ways.length);
    const { met, recipes } = loadBook();
    const lock = { isPressed: false };
    ui.button(back, { text: 'もどる', colors: COLORS.orange, lock }, () => this.show('book'));
    const turn = (step: number) => this.openPage(((page - 1 + step + BIGGEST) % BIGGEST) + 1);
    ui.button(previous, { text: '', colors: COLORS.purple, lock, icon: ['arrow-left', (ctx) => (ctx.scale(-1, 1), paintArrow(ctx))], iconSize: 48 }, () => turn(-1));
    ui.button(next, { text: '', colors: COLORS.purple, lock, icon: ['arrow-right', paintArrow], iconSize: 48 }, () => turn(1));

    const style = MONSTERS[page];
    const isMet = met.has(page);
    const scale = Math.min(1.5, (monster.width - 120) / 400, (monster.height - 50) / 330);
    const ground = monster.y + Math.min(monster.height / 2 - 30, (style.height + 80) * scale * 0.5);
    this.add.ellipse(monster.x, ground, style.width * scale * 1.1, 34 * scale, 0x324028, 0.2);
    const picture = isMet ? ui.portrait(page, monster.x, ground, scale, { mood: 'joy' }) : ui.shadow(page, monster.x, ground, scale, '#a897c4');
    ui.numeral(page, isMet ? style.ink : '#a897c4', 120 * scale).setPosition(monster.x - (style.width / 2 + (page === 10 ? 60 : 44)) * scale, ground - style.height * scale * 0.92);
    if (!prefersReducedMotion()) this.tweens.add({ targets: picture, scaleY: { from: picture.scaleY * 0.97, to: picture.scaleY * 1.03 }, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    ways.forEach((way, i) => this.addRecipeRow(way, rows[i], recipes.has(keyOf(way))));
  }

  /** 作り方 1 つ。点の並びと式。isMade でなければ、うすい形だけにする。 */
  private addRecipeRow({ small, big }: Recipe, { x, y, width, height }: Place, isMade: boolean) {
    const { ui } = this;
    const g = this.add.graphics();
    g.fillStyle(0x5a3a6e, isMade ? 0.18 : 0.08).fillRoundedRect(x - width / 2, y - height / 2 + 6, width, height - 6, Math.min(40, height / 2));
    g.fillStyle(0xffffff, isMade ? 0.96 : 0.5).fillRoundedRect(x - width / 2, y - height / 2, width, height - 6, Math.min(40, height / 2));
    const middle = y - 3;
    const scale = Math.min((width * 0.42) / 185, (height - 24) / 74);
    const faint = '#cdbfe0';
    const colors = isMade ? dotColors(small, big) : [...Array<string>(small).fill(faint), ...Array<string>(big).fill('#e2d9ee')];
    const [a, b] = isMade ? pairColors(small, big) : [faint, faint];
    ui.dots(colors, x - width * 0.25, middle, scale);
    const size = Math.min(height * 0.74, width * 0.17);
    const center = x + width * 0.25;
    ui.numeral(small, a, size).setPosition(center - size * 0.92, middle);
    ui.numeral('+', isMade ? INK : faint, size * 0.76).setPosition(center, middle);
    ui.numeral(big, b, size).setPosition(center + size * 0.92, middle);
  }
}
