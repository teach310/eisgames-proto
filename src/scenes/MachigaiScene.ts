import Phaser from 'phaser';
import { addCardButton, CARD_DEPTH, CARD_EDGE, type CardColors } from '../cardButton';
import { addText, GAME_HEIGHT, GAME_WIDTH, MENU_KEY, prefersReducedMotion } from '../common';
import { drawnTexture } from '../drawnTexture';
import { showMachigaiBackground } from '../machigai/background';
import type { Ctx } from '../machigai/brush';
import { addArt, addGlow, addRing, ART_PREFIX, clearArts, clearIcons, ICON_PREFIX, toStage } from '../machigai/drawings';
import { centerOf } from '../machigai/hitArea';
import { paintDoor, paintFlowerMark, paintLens, paintLensFriend } from '../machigai/icons';
import { layOutPlay, layOutResult, layOutSelect, type Place, type PlayLayout, type Size, stageSize } from '../machigai/layout';
import { changeSceneBehindLens } from '../machigai/lensCurtain';
import { measureLayers } from '../machigai/layering';
import { addLivingPair, canLive } from '../machigai/livingPictures';
import { JOY_TIME, LOOP, type Now } from '../machigai/motion';
import { PICTURES } from '../machigai/pictures';
import { ART_WIDTH, type Picture, type PictureId, type Spot } from '../machigai/pictures/picture';
import { loadFinished, recordFinished } from '../machigai/progress';
import { REST_TIME, Round } from '../machigai/round';
import { dimMusic, playMusic } from '../music/music';
import { pressTime } from '../pressTime';
import { playTone } from '../sound';

const INK = '#3b2a1a';
const RED = 0xf03e3e;
const GOLD = 0xffb300;
/** カードの形のボタンを、縁や厚みごと縮める割合 */
const BUTTON_SCALE = 0.5;
const CARD_SCALE = 0.6;

const COLORS = {
  orange: { edge: 0xff922b, side: 0xc2570a },
  pink: { edge: 0xf06595, side: 0xa61e4d },
  blue: { edge: 0x3b9ee8, side: 0x1b5fa0 },
  green: { edge: 0x51b84a, side: 0x2a7a2c },
  purple: { edge: 0x845ef7, side: 0x5030b0 },
} satisfies Record<string, CardColors>;
const PICTURE_COLORS: Record<PictureId, CardColors> = { umi: COLORS.blue, doubutsuen: COLORS.green, uchuu: COLORS.purple };

// 待ち時間（ミリ秒）
const FADE_TIME = 260;
/** 画面が入れ替わったあと、続けて押した指が次の画面のものを押さないように、受け付けない時間 */
const REST_INPUT_TIME = 400;
/** 最後の 1 つを見つけてから、終わりの画面に変わるまで */
const FINISH_WAIT = 1500;
/** 「やめる」の確認を開いてから、押したことを受け付けるまで。やめるほうは長めにして、連打も止まるまで待つ。 */
const ASK_WAIT = 300;
const ASK_QUIT_WAIT = 800;
const CALM_TIME = 500;

type View = 'select' | 'play' | 'result';

/**
 * まちがいさがし。2 枚の絵を見くらべて、違うところを押す。
 * 絵をできるだけ大きく出すために、このシーンの間だけ、ゲームの画面の形を実際の画面に合わせる。
 * 画面の向きが変わったら、覚えている遊びの状態から、画面を丸ごと並べ直す。
 */
export class MachigaiScene extends Phaser.Scene {
  static readonly KEY = 'machigai';

  private stage: Size = { width: GAME_WIDTH, height: GAME_HEIGHT };
  /** 画面の長さ 1 を何画素で描くか */
  private zoom = 1;
  private fittedTo = '';
  private view: View = 'select';
  private round = new Round(PICTURES[0]);
  /** 「やめる」の確認を出しているかどうか */
  private isAsking = false;
  /** 絵ごとの、前に出したまちがい */
  private readonly previous = new Map<PictureId, string[]>();
  private inputTimer = 0;
  private waitedAt = 0;
  /** 絵の動きの時計（ミリ秒）。遊びの途中で並べ直しても、続きから動く。 */
  private motionTime = 0;
  /** まちがいごとの、見つけたときの motionTime */
  private readonly foundTimes = new Map<string, number>();

  // ここから下は、今の画面に並べたもの。並べ直すたびに入れ替わる。
  private layout!: PlayLayout;
  private rings = new Map<Spot, Phaser.GameObjects.Graphics[]>();
  private hintParts: Phaser.GameObjects.GameObject[] = [];
  private marks: Phaser.GameObjects.Image[] = [];
  /** 2 枚の絵を、その時刻の形にする。動く絵が出ていなければ null */
  private poseArts: ((now: Now) => void) | null = null;
  /** 「やめる」の確認で、押した時刻を覚えるもの */
  private notePress: (pointer: Phaser.Input.Pointer) => void = () => {};

  constructor() {
    super(MachigaiScene.KEY);
  }

  create() {
    // 手のひらが画面に触れていても、別の指で押せるようにする（マウス 1 つと、指 3 本）。
    this.input.addPointer(Math.max(0, 4 - this.input.manager.pointersTotal));
    const hideBackground = showMachigaiBackground();
    this.fittedTo = '';
    this.fitStage();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
      window.clearTimeout(this.inputTimer);
      dimMusic(false);
      hideBackground();
      this.clearView();
      clearIcons(this);
      this.scale.setGameSize(GAME_WIDTH, GAME_HEIGHT);
    });
    this.show('select');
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
    this.clearView();
    clearIcons(this);
    this.drawView();
  }

  /** 絵を動かす。見つからないまま時間がたったら、まちがいの近くを光らせる。 */
  update() {
    const now = performance.now();
    // 画面から離れていた間は、数えない。
    const elapsed = Math.min(now - this.waitedAt, 1000);
    this.waitedAt = now;
    if (this.poseArts && !this.isAsking && !document.hidden) {
      // コマが抜けても、動きが大きく飛ばないようにする。
      this.motionTime += Math.min(elapsed, 100);
      this.poseArts(this.motionNow());
    }
    if (this.view !== 'play' || this.isAsking || this.round.isDone) return;
    const place = this.round.wait(elapsed);
    if (place && !this.round.hint) this.glow(place);
  }

  private motionNow(): Now {
    return {
      turn: (this.motionTime % LOOP) / LOOP,
      joy: (id) => {
        const foundAt = this.foundTimes.get(id);
        const progress = foundAt === undefined ? 1 : (this.motionTime - foundAt) / JOY_TIME;
        return progress < 1 ? progress : null;
      },
    };
  }

  // ---- 画面の入れ替え ----

  private show(view: View) {
    this.view = view;
    this.isAsking = false;
    this.drawView();
    playMusic(this, 'search', view === 'result');
    this.input.enabled = false;
    window.clearTimeout(this.inputTimer);
    this.inputTimer = window.setTimeout(() => (this.input.enabled = true), REST_INPUT_TIME);
    const { main } = this.cameras;
    this.tweens.add({ targets: main.setAlpha(0), alpha: 1, duration: FADE_TIME });
  }

  private clearView() {
    this.tweens.killAll();
    this.time.removeAllEvents();
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.notePress);
    // 表示の一覧の removeAll は、一覧から外すだけで片付けない。残ったボタンが指を受け止めてしまうので、1 つずつ片付ける。
    for (const child of [...this.children.list]) child.destroy();
    clearArts(this);
  }

  /** 今の画面を、覚えている状態のとおりに並べ直す。 */
  private drawView() {
    this.clearView();
    this.cameras.main.setAlpha(1);
    this.rings.clear();
    this.hintParts = [];
    this.poseArts = null;
    if (this.view === 'select') this.drawSelect();
    else if (this.view === 'play') this.drawPlay();
    else this.drawResult();
  }

  private returnToMenu() {
    void changeSceneBehindLens(this, MENU_KEY, 'leave');
  }

  private startRound(picture: Picture) {
    this.round = new Round(picture, this.previous.get(picture.id));
    this.previous.set(picture.id, this.round.spots.map(({ id }) => id));
    this.waitedAt = performance.now();
    this.motionTime = 0;
    this.foundTimes.clear();
    this.show('play');
  }

  // ---- 絵を選ぶ画面 ----

  private drawSelect() {
    const { title, quit, cards } = layOutSelect(this.stage, PICTURES.length);
    const lock = { isPressed: false };
    this.addTitle(title.x, title.y, 'どの えに する？', 60);
    this.addButton(quit, { text: 'やめる', colors: COLORS.orange, lock }, () => this.returnToMenu());
    const finished = loadFinished();
    PICTURES.forEach((picture, i) => {
      const card = this.addPictureCard(cards[i], picture, finished.has(picture.id), lock);
      if (prefersReducedMotion()) return;
      const scale = card.scale;
      this.tweens.add({ targets: card.setScale(scale * 0.8), scale, duration: 340, delay: i * 90, ease: 'Back.Out' });
      // 選んでから待たせないように、出てくる動きが終わったら、部品の範囲を 1 枚ずつ先に調べておく。
      if (canLive(this)) this.time.delayedCall(700 + i * 200, () => measureLayers(picture, () => false));
    });
  }

  /** 絵そのものを大きく見せたボタン。まちがいの数だけ、虫めがねを並べる。 */
  private addPictureCard(place: Place, picture: Picture, isFinished: boolean, lock: { isPressed: boolean }) {
    const width = place.width / CARD_SCALE;
    const height = place.height / CARD_SCALE - CARD_DEPTH;
    const inner = { width: width - CARD_EDGE * 2, height: height - CARD_EDGE * 2 };
    const left = -inner.width / 2;
    const top = -inner.height / 2;
    // 平たいカードは、絵の右に名前を置く。そうでなければ下に置き、狭ければ名前と虫めがねを 2 段にする。
    const isFlat = width > height * 2.1;
    const isNarrow = !isFlat && inner.width < 900;
    const labelWidth = isFlat ? 430 : inner.width;
    const labelHeight = isFlat ? inner.height : isNarrow ? 210 : 132;
    const art: Place = isFlat
      ? { x: left + (inner.width - labelWidth) / 2, y: 0, width: inner.width - labelWidth, height: inner.height }
      : { x: 0, y: top + (inner.height - labelHeight) / 2, width: inner.width, height: inner.height - labelHeight };

    const nameSize = isFlat ? 66 : isNarrow ? 76 : 82;
    const lensSize = Math.min(isNarrow || isFlat ? 74 : 78, ((isNarrow || isFlat ? labelWidth : inner.width / 2) - 24) / picture.count);
    const labelX = isFlat ? inner.width / 2 - labelWidth / 2 : 0;
    const labelY = isFlat ? 0 : inner.height / 2 - labelHeight / 2;
    const isStacked = isFlat || isNarrow;
    const name = this.addWords(isStacked ? labelX : left + 32, labelY - (isStacked ? 46 : 0), picture.name, nameSize, CARD_SCALE).setOrigin(isStacked ? 0.5 : 0, 0.5);
    const firstLens = isStacked ? labelX - ((picture.count - 1) / 2) * lensSize : inner.width / 2 - 20 - lensSize * (picture.count - 0.5);
    const lenses = Array.from({ length: picture.count }, (_, i) =>
      this.addIcon('lens-on', paintLens, firstLens + i * lensSize, labelY + (isStacked ? 50 : 0), lensSize * 0.94, CARD_SCALE),
    );
    const content: Phaser.GameObjects.GameObject[] = [
      addArt(this, art, { picture, name: 'card', resolution: CARD_SCALE * this.zoom, radius: 30 }),
      name,
      ...lenses,
    ];
    if (isFinished) {
      const flower = this.addIcon('flower', paintFlowerMark, art.x + art.width / 2 - 92, art.y - art.height / 2 + 92, 190, CARD_SCALE);
      content.push(flower.setAngle(10));
    }
    return addCardButton(this, { width, height, colors: PICTURE_COLORS[picture.id], content, lock, onPress: () => this.startRound(picture) })
      .setPosition(place.x, place.y - (CARD_DEPTH / 2) * CARD_SCALE)
      .setScale(CARD_SCALE);
  }

  // ---- 遊ぶ画面 ----

  private drawPlay() {
    const { round } = this;
    this.layout = layOutPlay(this.stage);
    const { pictures, quit, hint, marks } = this.layout;
    const lock = { isPressed: false };
    this.addButton(quit, { text: 'やめる', colors: COLORS.orange, lock }, () => {
      // 「つづける」で戻ったあとも、また押せるようにする。
      lock.isPressed = false;
      this.quitRound();
    });
    const hintLock = { isPressed: false };
    this.addButton(hint, { text: 'ひんと', colors: COLORS.pink, lock: hintLock, icon: ['lens-friend', paintLensFriend] }, () => {
      hintLock.isPressed = false;
      this.askHint();
    });
    this.drawMarks(marks);
    this.addPair(pictures);
    pictures.forEach(({ x, y, width, height }, side) => {
      const zone = this.add.zone(x, y, width, height).setInteractive({ useHandCursor: true });
      zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, (pointer: Phaser.Input.Pointer) => this.pressPicture(side, pointer));
    });
    this.showHint();
    if (round.isDone) this.finishLater();
    if (this.isAsking) this.drawQuestion();
  }

  /** 白い縁の付いた 2 枚の絵と、見つけた印の丸を並べる。 */
  private addPair(places: readonly Place[]) {
    const { round } = this;
    const { picture } = round;
    for (const { x, y, width, height } of places) {
      const frame = this.add.graphics();
      const [left, top] = [x - width / 2, y - height / 2];
      frame.fillStyle(0x7a4a00, 0.25).fillRoundedRect(left - 7, top - 1, width + 14, height + 14, 24);
      frame.fillStyle(0xffffff).fillRoundedRect(left - 7, top - 7, width + 14, height + 14, 24);
    }
    if (canLive(this) && !prefersReducedMotion()) {
      this.poseArts = addLivingPair(this, places, {
        picture,
        key: `${ART_PREFIX}${picture.id}-living`,
        resolution: this.zoom,
        isChanged: (id, side) => round.isChanged(id, side),
      });
      this.poseArts(this.motionNow());
      // 動く絵は四角いままなので、縁を上から重ねて、角を丸く見せる。
      const edge = this.add.graphics().lineStyle(7, 0xffffff);
      for (const { x, y, width, height } of places) edge.strokeRoundedRect(x - width / 2 - 3.5, y - height / 2 - 3.5, width + 7, height + 7, 20.5);
    } else {
      places.forEach((place, side) =>
        addArt(this, place, { picture, name: String(side), resolution: this.zoom, radius: 17, isChanged: (id) => round.isChanged(id, side) }),
      );
    }
    for (const spot of round.found) this.rings.set(spot, places.map((place) => addRing(this, place, spot, RED).g));
  }

  /** まちがいの数だけ、虫めがねの印を並べる。見つけた数だけ、色が付いている。 */
  private drawMarks({ x, y, width, height }: Place) {
    const { length } = this.round.spots;
    const step = Math.min(width / (length + 0.3), height * 0.96);
    const panel = this.add.graphics();
    panel.fillStyle(0xffffff, 0.72).fillRoundedRect(x - (step * (length + 0.3)) / 2, y - step * 0.58, step * (length + 0.3), step * 1.16, step * 0.4);
    this.marks = this.round.spots.map((_, i) => this.addMark(x + (i - (length - 1) / 2) * step, y, step * 0.88, i < this.round.found.length));
  }

  private addMark(x: number, y: number, size: number, isOn: boolean) {
    return isOn ? this.addIcon('lens-on', paintLens, x, y, size) : this.addIcon('lens-off', (ctx) => paintLens(ctx, false), x, y, size);
  }

  private pressPicture(side: number, pointer: Phaser.Input.Pointer) {
    const { round } = this;
    if (round.isDone || this.isAsking) return;
    const place = this.layout.pictures[side];
    const scale = place.width / ART_WIDTH;
    const { worldX, worldY } = pointer;
    const result = round.press((worldX - place.x + place.width / 2) / scale, (worldY - place.y + place.height / 2) / scale, performance.now());
    if (result.type === 'found') this.celebrate(result.spot, side);
    else if (result.type === 'again') this.rings.get(result.spot)?.forEach((ring) => this.pop(ring));
    else this.ripple(worldX, worldY);
    if (result.type === 'rest') this.showRest();
  }

  /** 見つけたとき。両方の絵に丸を描いて、星をはじけさせ、印を 1 つうめる。 */
  private celebrate(spot: Spot, side: number) {
    const { round, layout } = this;
    const isReduced = prefersReducedMotion();
    [784, 988, 1319].forEach((frequency, i) => playTone(this, frequency, 0.2, i * 0.08));
    this.foundTimes.set(spot.id, this.motionTime);
    this.showHint();
    const rings = layout.pictures.map((place) => addRing(this, place, spot, RED));
    this.rings.set(spot, rings.map(({ g }) => g));
    const center = centerOf(spot);
    const places = layout.pictures.map((place) => toStage(place, center.x, center.y));

    const index = round.found.length - 1;
    const fillMark = () => {
      const { x, y, displayWidth } = this.marks[index];
      this.marks[index].destroy();
      this.marks[index] = this.addMark(x, y, displayWidth, true);
      this.pop(this.marks[index]);
    };
    if (isReduced) fillMark();
    else {
      for (const { g, drawTo } of rings) {
        drawTo(0);
        this.tweens.addCounter({ from: 0, to: 1, duration: 380, ease: 'Sine.InOut', onUpdate: (tween) => g.active && drawTo(tween.getValue() ?? 1), onComplete: () => g.active && drawTo(1) });
      }
      places.forEach(({ x, y }) => this.burst(x, y));
      const mark = this.marks[index];
      const star = this.addIcon('lens-on', paintLens, places[side].x, places[side].y, mark.displayWidth);
      const { scale } = star;
      this.tweens.add({ targets: star.setScale(scale * 1.6), scale, x: mark.x, y: mark.y, delay: 200, duration: 480, ease: 'Cubic.InOut', onComplete: () => (star.destroy(), fillMark()) });
    }
    if (!round.isDone) return;
    recordFinished(round.picture.id);
    this.finishLater();
  }

  private finishLater() {
    this.time.delayedCall(FINISH_WAIT, () => {
      if (this.view !== 'play') return;
      this.show('result');
      this.cheer();
    });
  }

  /** 星が、まわりにはじける。 */
  private burst(x: number, y: number) {
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      const star = this.add.star(x, y, 5, 8, 17, [0xffd43b, 0xff8fb0, 0xffffff][i % 3]).setStrokeStyle(2.5, 0xc27400);
      this.tweens.add({
        targets: star,
        x: x + Math.cos(angle) * 100,
        y: y + Math.sin(angle) * 100,
        angle: 180,
        scale: { from: 1.2, to: 0 },
        duration: 620,
        ease: 'Cubic.Out',
        onComplete: () => star.destroy(),
      });
    }
  }

  /** 違う場所を押したとき。押した所に、小さな「ぽわん」を出すだけにする。 */
  private ripple(x: number, y: number) {
    playTone(this, 392, 0.1);
    const circle = this.add.circle(x, y, 26, 0xffffff, 0.45).setStrokeStyle(5, 0xffffff);
    const scale = prefersReducedMotion() ? 1 : { from: 0.4, to: 1.5 };
    this.tweens.add({ targets: circle, scale, alpha: { from: 1, to: 0 }, duration: 380, ease: 'Sine.Out', onComplete: () => circle.destroy() });
  }

  /** 連打が続いたとき。少しの間、ゆっくり見るように声をかける。 */
  private showRest() {
    const { width, height } = this.stage;
    const panel = this.add.graphics();
    panel.fillStyle(0x7a4a00, 0.25).fillRoundedRect(-310, -62, 620, 140, 50);
    panel.fillStyle(0xfffaf0).fillRoundedRect(-310, -70, 620, 140, 50);
    panel.lineStyle(9, COLORS.orange.edge).strokeRoundedRect(-310, -70, 620, 140, 50);
    const words = this.addWords(56, 0, 'ゆっくり さがしてね', 46).setOrigin(0.5);
    const parts = this.add.container(width / 2, height / 2, [panel, this.addIcon('lens-friend', paintLensFriend, -238, 0, 104), words]);
    this.pop(parts);
    this.time.delayedCall(REST_TIME, () => parts.destroy());
  }

  /** 絵の上の場所を、両方の絵で 3 回、やさしく光らせる。 */
  private glow(near: { x: number; y: number }) {
    for (const place of this.layout.pictures) {
      const light = addGlow(this, place, near, false).setAlpha(0);
      this.tweens.add({ targets: light, alpha: 1, duration: 900, ease: 'Sine.InOut', yoyo: true, repeat: prefersReducedMotion() ? 0 : 2, hold: 300, onComplete: () => light.destroy() });
    }
  }

  private askHint() {
    if (this.round.isDone || this.isAsking || !this.round.askHint()) return;
    playTone(this, 880, 0.16);
    playTone(this, 1175, 0.2, 0.1);
    this.showHint();
  }

  /** 今出しているヒントのとおりに、光と丸を描き直す。 */
  private showHint() {
    this.hintParts.forEach((part) => part.destroy());
    this.hintParts = [];
    const { hint } = this.round;
    if (!hint) return;
    const isReduced = prefersReducedMotion();
    this.hintParts = this.layout.pictures.map((place) => {
      if (hint.level === 1) {
        const light = addGlow(this, place, hint.near, true);
        if (!isReduced) this.tweens.add({ targets: light, alpha: { from: 1, to: 0.55 }, duration: 800, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
        return light;
      }
      const { g } = addRing(this, place, hint.spot, GOLD);
      if (!isReduced) this.tweens.add({ targets: g, scale: { from: 1, to: 1.12 }, duration: 480, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
      return g;
    });
  }

  // ---- 「やめる」 ----

  /** 1 つでも見つけていたら、先に確かめる。 */
  private quitRound() {
    if (this.round.isDone || this.isAsking) return;
    if (this.round.found.length === 0) {
      this.show('select');
      return;
    }
    this.isAsking = true;
    this.drawQuestion();
    playTone(this, 587, 0.12);
  }

  private drawQuestion() {
    dimMusic(true);
    const { width, height } = this.stage;
    const [x, y] = [width / 2, height / 2];
    const openedAt = performance.now();
    let pressedAt = -Infinity;
    let canAnswer = false;
    let isCalm = false;
    const lock = { isPressed: false };
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.notePress);
    this.notePress = (pointer) => {
      // 重いと遅れて届くので、届いた時刻ではなく、実際に押した時刻で決める。開く前の連打を、答えとして受け取らない。
      const now = pressTime(pointer.downTime);
      canAnswer = now - openedAt >= ASK_WAIT;
      isCalm = now - openedAt >= ASK_QUIT_WAIT && now - pressedAt >= CALM_TIME;
      pressedAt = now;
    };
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.notePress);

    const parts = this.add.container();
    const close = () => {
      this.isAsking = false;
      this.input.off(Phaser.Input.Events.POINTER_DOWN, this.notePress);
      parts.destroy();
      dimMusic(false);
    };
    const resume = () => {
      lock.isPressed = false;
      if (!canAnswer) return;
      close();
    };
    const quit = () => {
      lock.isPressed = false;
      if (!isCalm) return;
      close();
      this.show('select');
    };

    // 暗いところは「つづける」と同じ。
    const shade = this.add.rectangle(x, y, width, height, 0x2a1a08, 0.55).setInteractive();
    let isDownOnShade = false;
    shade.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => (isDownOnShade = true));
    shade.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => isDownOnShade && resume());
    const panel = this.add.graphics();
    panel.fillStyle(0xfffaf0).fillRoundedRect(x - 300, y - 320, 600, 640, 48);
    panel.lineStyle(12, COLORS.orange.edge).strokeRoundedRect(x - 300, y - 320, 600, 640, 48);
    // 札の上を押しても、閉じないようにする。
    const blocker = this.add.zone(x, y, 600, 640).setInteractive();
    const title = this.addTitle(x, y - 246, 'やめる？', 64);
    const more = this.addButton(
      { x, y: y - 48, width: 500, height: 280 },
      { text: 'つづける', fontSize: 72, colors: COLORS.pink, lock, icon: ['lens-friend', paintLensFriend], iconSize: 128, isStacked: true },
      resume,
    );
    const leave = this.addButton({ x, y: y + 208, width: 320, height: 132 }, { text: 'やめる', fontSize: 42, colors: COLORS.blue, lock, icon: ['door', paintDoor] }, quit);
    // あとから出る星や光より、手前に置く。
    parts.add([shade, panel, blocker, title, more, leave]).setDepth(1);
  }

  // ---- 終わりの画面 ----

  private drawResult() {
    const { title, pictures, again, others, games } = layOutResult(this.stage);
    const { picture } = this.round;
    const lock = { isPressed: false };
    const fontSize = Math.min(title.fontSize, (this.stage.width - 230) / 8.6);
    const words = this.addTitle(title.x, title.y, 'ぜんぶ みつけた！', fontSize);
    for (const side of [-1, 1]) {
      const flower = this.addIcon('flower', paintFlowerMark, title.x + side * (words.width / 2 + 40), title.y, 92);
      if (!prefersReducedMotion()) this.tweens.add({ targets: flower, angle: { from: -12, to: 12 }, duration: 700, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
    }
    this.addPair(pictures);
    this.addButton(again, { text: 'もういっかい', fontSize: 56, colors: COLORS.pink, lock }, () => this.startRound(picture));
    this.addButton(others, { text: 'ほかの え', fontSize: 40, colors: COLORS.blue, lock }, () => this.show('select'));
    this.addButton(games, { text: 'ほかの ゲーム', fontSize: 40, colors: COLORS.green, lock }, () => this.returnToMenu());
  }

  /** 終わりの画面が出たときのお祝い */
  private cheer() {
    [523, 659, 784, 1047, 1319].forEach((frequency, i) => playTone(this, frequency, 0.3, i * 0.13));
    if (prefersReducedMotion()) return;
    const { width, height } = this.stage;
    for (let i = 0; i < 44; i++) {
      const color = Phaser.Utils.Array.GetRandom([0xff5470, 0x3b9ee8, 0xffffff, 0x51b84a, 0xff922b, 0xb87aee]);
      const x = Phaser.Math.Between(20, width - 20);
      const paper = i % 2 === 0 ? this.add.rectangle(x, -30, 16, 24, color) : this.add.circle(x, -30, 10, color);
      this.tweens.add({
        targets: paper,
        y: height + 30,
        angle: Phaser.Math.Between(180, 720),
        delay: Phaser.Math.Between(0, 1200),
        duration: Phaser.Math.Between(1800, 3200),
        onComplete: () => paper.destroy(),
      });
    }
  }

  // ---- 部品 ----

  /** 白く縁取った、大きな文字 */
  private addTitle(x: number, y: number, text: string, fontSize: number) {
    return addText(this, x, y, text, fontSize, {
      fontStyle: 'bold',
      color: '#d6336c',
      stroke: '#ffffff',
      strokeThickness: Math.round(fontSize * 0.24),
      padding: { x: 8, y: 12 },
      resolution: this.zoom,
    }).setOrigin(0.5);
  }

  /** scale は、置いたあとに掛かる倍率。ぼやけないように、実際の大きさに合わせて描く。 */
  private addWords(x: number, y: number, text: string, fontSize: number, scale = 1) {
    return addText(this, x, y, text, fontSize, { fontStyle: 'bold', color: INK, resolution: this.zoom * scale });
  }

  private addIcon(name: string, paint: (ctx: Ctx) => void, x: number, y: number, size: number, scale = 1) {
    const key = drawnTexture(this, `${ICON_PREFIX}${name}`, 100, 100, (size * scale * this.zoom) / 100, (ctx) => {
      ctx.translate(50, 50);
      paint(ctx);
    });
    return this.add.image(x, y, key).setDisplaySize(size, size);
  }

  /** 縁と厚みのあるボタン。厚みまで入れて、place に収まる。 */
  private addButton(
    place: Place,
    { text, fontSize = 40, colors, lock, icon, iconSize = place.height * 0.62, isStacked = false }: {
      text: string;
      fontSize?: number;
      colors: CardColors;
      lock: { isPressed: boolean };
      icon?: [name: string, paint: (ctx: Ctx) => void];
      iconSize?: number;
      /** 絵を文字の上に置く。付けなければ、左に置く。 */
      isStacked?: boolean;
    },
    onPress: () => void,
  ) {
    const width = place.width / BUTTON_SCALE;
    const height = place.height / BUTTON_SCALE - CARD_DEPTH;
    const words = this.addWords(0, 0, text, fontSize / BUTTON_SCALE, BUTTON_SCALE).setOrigin(0.5);
    const content: Phaser.GameObjects.GameObject[] = [words];
    if (icon) {
      const size = iconSize / BUTTON_SCALE;
      const room = width - CARD_EDGE * 2 - 24;
      if (isStacked) {
        content.push(this.addIcon(icon[0], icon[1], 0, -height / 2 + CARD_EDGE + size / 2 + 12, size, BUTTON_SCALE));
        words.setY(height / 2 - CARD_EDGE - words.height / 2 - 4);
      } else {
        words.setScale(Math.min(1, (room - size) / words.width));
        const total = size + words.displayWidth;
        content.push(this.addIcon(icon[0], icon[1], -total / 2 + size / 2, 0, size, BUTTON_SCALE));
        words.setX(total / 2 - words.displayWidth / 2);
      }
    } else words.setScale(Math.min(1, (width - CARD_EDGE * 2 - 24) / words.width));
    return addCardButton(this, { width, height, colors, content, lock, onPress })
      .setPosition(place.x, place.y - (CARD_DEPTH / 2) * BUTTON_SCALE)
      .setScale(BUTTON_SCALE);
  }

  /** 一度だけ、ぽんとふくらませる。 */
  private pop(target: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics | Phaser.GameObjects.Container) {
    if (prefersReducedMotion() || this.tweens.isTweening(target)) return;
    const { scale } = target;
    this.tweens.add({ targets: target, scale: { from: scale * 1.35, to: scale }, duration: 320, ease: 'Back.Out' });
  }
}
