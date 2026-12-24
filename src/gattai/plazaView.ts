import Phaser from 'phaser';
import { prefersReducedMotion } from '../common';
import type { Place } from '../machigai/layout';
import { duckMusic } from '../music/music';
import { dotPlaces } from './dots';
import { recordMet, recordRecipe } from './book';
import { addBlend, addCount, addHand, addSplitWords, blendDots, burst, DEPTH, flashDot, Formula, popOnce } from './effects';
import { BLEND_HEIGHT, BLEND_WIDTH, paintRing } from './icons';
import { type Body, findSpace, keepInside, monsterScale, spread } from './layout';
import type { Monster } from './monster';
import { MONSTERS } from './monsterArt';
import { MonsterView } from './monsterView';
import { PLAZA_SIZE } from './requests';
import type { CombineResult, Hint, Round } from './round';
import { playBounce, playCount, playDrop, playNew, playNotice, playPick, playPop, playSplit, playSqueeze } from './sounds';
import { combineTimes } from './timing';
import { dotColors, type Ui } from './ui';

// 広場。モンスターを動かし、引っぱる・押す・合体・分かれるを受け持つ。
// 遊びの中身（Round）は先に変えて、演出はあとから追いかける。途中で画面を並べ直しても、中身から正しく並ぶ。

/** これより動いたら、押したのではなく引っぱったとみなす。 */
const DRAG_DISTANCE = 16;
/** 引っぱって重ねたまま、これだけ止まっていたら、離さなくても合体する（秒） */
const DWELL = 0.22;
/** 分かれたあと、続けて押したものを受け付けない時間（秒） */
const SPLIT_REST = 0.35;

/** 広場での場所。広場の大きさを 1 とした割合なので、画面の形が変わっても使える。 */
export type Spots = Map<number, { u: number; v: number }>;

/** 広場にいる 1 匹。x と y は、体の真ん中。 */
interface Actor extends Body {
  monster: Monster;
  view: MonsterView;
  /** はじかれて、すべっている速さ */
  vx: number;
  vy: number;
  isFixed: boolean;
}

/** 指 1 本ぶんの、触っている子 */
interface Hold {
  actor: Actor;
  pointer: Phaser.Input.Pointer;
  offsetX: number;
  offsetY: number;
  startX: number;
  startY: number;
  isDragging: boolean;
  dwell: number;
  near: Actor | null;
}

type Made = Extract<CombineResult, { type: 'made' }>;

interface Options {
  ui: Ui;
  round: Round;
  field: Place;
  spots: Spots;
  /** おねがいの子ができて、変身し終わった。view は仲間の列へ動かして、着いたら sendOff で片付ける。 */
  onMeet: (monster: Monster, view: MonsterView) => void;
}

export class PlazaView {
  /** 「やめる」の確認が出ている間は true にする。確認が画面に出る直前に押した指で、下の子が動かないようにする。 */
  isStopped = false;
  private readonly actors = new Map<number, Actor>();
  private readonly holds: Hold[] = [];
  private selected: Actor | null = null;
  private readonly ring: Phaser.GameObjects.Image;
  /** 合体の演出の途中。押しても何も起きない */
  private isBusy = false;
  private restTime = 0;
  private hintParts: Phaser.GameObjects.GameObject[] = [];
  /** 出ている式か、「7は 3と 4」。重なって読み違えないように、1 つだけにする。 */
  private caption: Phaser.GameObjects.Container | null = null;
  /** 広場を出ていく途中の子。押せないが、動きは続ける。 */
  private readonly leaving = new Set<MonsterView>();
  private idleTime = 2;
  private readonly scale: number;
  private readonly scene: Phaser.Scene;
  private readonly isReduced = prefersReducedMotion();

  constructor(private readonly options: Options) {
    const { ui, round, field } = options;
    this.scene = ui.scene;
    this.scale = monsterScale(field, PLAZA_SIZE[round.limit]);
    this.ring = ui.icon(['ring', paintRing], 0, 0, 100).setVisible(false);
    for (const monster of round.monsters) this.place(monster);
    recordMet(round.monsters.map(({ number }) => number));
    this.scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.press, this);
    this.scene.input.on(Phaser.Input.Events.POINTER_UP, this.release, this);
    this.scene.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.release, this);
  }

  /** 画面を並べ直す前に呼ぶ。 */
  close() {
    this.scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.press, this);
    this.scene.input.off(Phaser.Input.Events.POINTER_UP, this.release, this);
    this.scene.input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.release, this);
    this.rememberSpots();
  }

  // ---- 出てくる、帰る ----

  /** 1 匹を広場に置く。前にいた場所を覚えていれば、そこに置く。 */
  private place(monster: Monster): Actor {
    const { ui, field, spots } = this.options;
    const [first, second] = monster.parts ?? [];
    const colors = first && second ? dotColors(first.number, second.number) : null;
    const view = new MonsterView(ui, monster.number, this.scale, colors, this.isReduced);
    // 腕や耳、数字の分だけ、体より広く場所を取る。
    const width = view.width + 56 * this.scale;
    const height = view.height + 30 * this.scale;
    const spot = spots.get(monster.id);
    const at = spot ? { x: field.x + (spot.u - 0.5) * field.width, y: field.y + (spot.v - 0.5) * field.height } : findSpace(field, [...this.actors.values()], { width, height }, Math.random);
    const actor: Actor = { monster, view, width, height, x: at.x, y: at.y, vx: 0, vy: 0, isFixed: false };
    Object.assign(actor, keepInside(actor, field));
    this.actors.set(monster.id, actor);
    this.draw(actor);
    return actor;
  }

  /** 新しいおねがいに合わせて、入れ替える。 */
  change({ left, arrived }: { left: Monster[]; arrived: Monster[] }) {
    const { field } = this.options;
    for (const { id } of left) {
      const actor = this.actors.get(id);
      if (!actor) continue;
      this.remove(actor);
      // 手をふって、近いほうの外へ帰っていく。
      actor.view.feel('joy', 3);
      this.leaving.add(actor.view);
      this.scene.tweens.add({
        targets: actor.view.root,
        x: field.x + (actor.x < field.x ? -1 : 1) * (field.width / 2 + 200),
        alpha: 0,
        duration: this.isReduced ? 200 : 620,
        ease: 'Sine.In',
        onUpdate: () => this.isReduced || actor.view.hop(300),
        onComplete: () => this.sendOff(actor.view),
      });
    }
    arrived.forEach((monster, i) => {
      const { view } = this.place(monster);
      this.appear(view, i * 90);
    });
    recordMet(arrived.map(({ number }) => number));
  }

  /** 出ていった子を片付ける。 */
  sendOff(view: MonsterView) {
    this.leaving.delete(view);
    view.root.destroy();
  }

  /** 最初の 1 回だけ、全員をぽんぽんと順に出す。 */
  enter() {
    [...this.actors.values()].forEach(({ view }, i) => this.appear(view, 150 + i * 100));
  }

  private appear(view: MonsterView, delay: number) {
    if (this.isReduced) return;
    view.root.setScale(0);
    this.scene.tweens.add({ targets: view.root, scale: this.scale, delay, duration: 340, ease: 'Back.Out', onStart: () => view.hop(460) });
  }

  private remove(actor: Actor) {
    this.actors.delete(actor.monster.id);
    this.options.spots.delete(actor.monster.id);
    if (this.selected === actor) this.select(null);
    this.holds.splice(0, this.holds.length, ...this.holds.filter((hold) => hold.actor !== actor));
  }

  // ---- 指 ----

  /**
   * 指の、広場での場所。
   * pointer.worldX は、押した直後に Phaser の裏のシーンが、画面の倍率を掛けていない値に書き換えるので、毎コマは使えない。
   */
  private placeOf({ x, y }: Phaser.Input.Pointer) {
    return this.scene.cameras.main.getWorldPoint(x, y);
  }

  private press(pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) {
    if (this.isStopped || this.isBusy || this.restTime > 0 || over.length > 0 || this.options.round.isResting) return;
    const { x, y } = this.placeOf(pointer);
    this.options.round.noteAction();
    this.clearHint();
    if (this.holds.some((hold) => hold.pointer === pointer)) return;
    // 小さい子も押しやすいように、体より少し広く受け付けて、一番近い子にする。
    const actor = [...this.actors.values()]
      .filter((other) => Math.abs(other.x - x) < Math.max(other.width / 2, 80) + 8 && Math.abs(other.y - y) < Math.max(other.height / 2, 80) + 12)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (!actor) {
      this.select(null);
      return;
    }
    if (this.holds.some((hold) => hold.actor === actor)) return;
    actor.view.jiggle(-3);
    this.holds.push({ actor, pointer, offsetX: actor.x - x, offsetY: actor.y - y, startX: x, startY: y, isDragging: false, dwell: 0, near: null });
  }

  private release(pointer: Phaser.Input.Pointer) {
    const index = this.holds.findIndex((hold) => hold.pointer === pointer);
    if (index < 0) return;
    const [hold] = this.holds.splice(index, 1);
    hold.actor.view.lean = 0;
    if (!hold.isDragging) {
      this.tap(hold.actor);
      return;
    }
    const partner = this.partnerOf(hold.actor, 0.86);
    if (partner) this.combine(partner, hold.actor);
    else {
      playDrop(this.scene);
      hold.actor.view.jiggle(-3.4);
    }
  }

  private tap(actor: Actor) {
    const { selected } = this;
    if (selected && selected !== actor) {
      this.select(null);
      this.combine(actor, selected);
    } else if (selected) this.select(null);
    else if (actor.monster.parts) this.split(actor);
    else {
      this.select(actor);
      playPick(this.scene);
      actor.view.hop(360);
      actor.view.feel('joy', 0.7);
    }
  }

  private select(actor: Actor | null) {
    this.selected = actor;
    this.ring.setVisible(actor !== null);
  }

  /** 重なっている子のうち、一番近い子。reach は、体の大きさの何倍まで近づいたら重なったとみなすか。 */
  private partnerOf(actor: Actor, reach: number) {
    let best: Actor | null = null;
    let bestDistance = reach;
    for (const other of this.actors.values()) {
      if (other === actor) continue;
      const distance = Math.max(Math.abs(other.x - actor.x) / ((other.width + actor.width) / 2), Math.abs(other.y - actor.y) / ((other.height + actor.height) / 2));
      if (distance < bestDistance) [best, bestDistance] = [other, distance];
    }
    return best;
  }

  // ---- 毎コマ ----

  update(seconds: number) {
    this.restTime = Math.max(0, this.restTime - seconds);
    this.updateHolds(seconds);
    const { field, round } = this.options;
    const actors = [...this.actors.values()];
    for (const actor of actors) {
      actor.x += actor.vx * seconds;
      actor.y += actor.vy * seconds;
      const slow = Math.exp(-6 * seconds);
      actor.vx *= slow;
      actor.vy *= slow;
      actor.isFixed = this.holds.some((hold) => hold.isDragging && hold.actor === actor);
    }
    const free = actors.filter(({ isFixed }) => !isFixed);
    spread(free, field, Math.min(1, seconds * 7));
    this.lookAround(actors, seconds);
    for (const actor of actors) {
      actor.view.update(seconds);
      this.draw(actor);
    }
    for (const view of this.leaving) view.update(seconds);
    if (this.selected) {
      const { x, y, view } = this.selected;
      this.ring.setPosition(x, y + view.height / 2 - 4).setDisplaySize(view.width * 1.35, view.width * 0.48).setDepth(1);
    }
    const isTouching = this.holds.length > 0 || this.isBusy;
    if (isTouching) round.noteAction();
    else {
      const hint = round.wait(seconds * 1000);
      if (hint) this.showHint(hint);
    }
  }

  private updateHolds(seconds: number) {
    for (const hold of [...this.holds]) {
      const { actor, pointer } = hold;
      // 指が画面の外で離れて、離したことが届かなかったときのため。
      if (!pointer.isDown) {
        this.release(pointer);
        continue;
      }
      const { x, y } = this.placeOf(pointer);
      if (!hold.isDragging) {
        if (Math.hypot(x - hold.startX, y - hold.startY) < DRAG_DISTANCE) continue;
        hold.isDragging = true;
        this.select(null);
        playPick(this.scene);
        actor.view.jiggle(4);
      }
      const goal = keepInside({ ...actor, x: x + hold.offsetX, y: y + hold.offsetY }, this.options.field);
      const follow = 1 - Math.exp(-28 * seconds);
      const dx = (goal.x - actor.x) * follow;
      const dy = (goal.y - actor.y) * follow;
      actor.x += dx;
      actor.y += dy;
      actor.vx = 0;
      actor.vy = 0;
      actor.view.lean = Phaser.Math.Linear(actor.view.lean, Phaser.Math.Clamp(dx * 0.9, -16, 16), Math.min(1, seconds * 14));
      actor.view.jiggle(Phaser.Math.Clamp(Math.abs(dy) - Math.abs(dx), -14, 14) * 0.012);

      const near = this.partnerOf(actor, 1.32);
      if (near !== hold.near) {
        hold.near = near;
        if (near && near.monster.number + actor.monster.number <= this.options.round.limit) playNotice(this.scene);
        near?.view.hop(330);
      }
      if (near) {
        // 上限を超える組でも、いやがらずに、目を丸くするだけにする。
        const mood = near.monster.number + actor.monster.number <= this.options.round.limit ? 'joy' : 'oh';
        near.view.feel(mood, 0.25);
        actor.view.feel(mood, 0.25);
      } else actor.view.feel('oh', 0.1);
      const partner = this.partnerOf(actor, 0.42);
      hold.dwell = partner ? hold.dwell + seconds : 0;
      if (partner && hold.dwell > DWELL) {
        this.holds.splice(this.holds.indexOf(hold), 1);
        actor.view.lean = 0;
        this.combine(partner, actor);
      }
    }
  }

  /** 引っぱられている子のほうを見る。だれも触っていなければ、ときどき誰かがはねる。 */
  private lookAround(actors: Actor[], seconds: number) {
    const target = this.holds.find(({ isDragging }) => isDragging)?.actor ?? this.selected;
    for (const actor of actors) {
      const other = actor === target ? this.partnerOf(actor, 1.32) : target;
      const angle = other ? Math.atan2(other.y - actor.y, other.x - actor.x) : 0;
      const ease = Math.min(1, seconds * 9);
      actor.view.look.x += ((other ? Math.cos(angle) : 0) - actor.view.look.x) * ease;
      actor.view.look.y += ((other ? Math.sin(angle) : 0) - actor.view.look.y) * ease;
    }
    this.idleTime -= seconds;
    if (this.idleTime > 0 || actors.length === 0) return;
    this.idleTime = 0.9 + Math.random() * 1.6;
    const actor = Phaser.Utils.Array.GetRandom(actors);
    if (this.holds.some((hold) => hold.actor === actor)) return;
    if (Math.random() < 0.6) actor.view.hop(240 + Math.random() * 140);
    else actor.view.jiggle(3.5);
  }

  private draw({ x, y, view, isFixed }: Actor) {
    view.root.setPosition(x, y + view.height / 2).setDepth(isFixed ? DEPTH.held : 10 + y);
  }

  private rememberSpots() {
    const { field, spots } = this.options;
    for (const { monster, x, y } of this.actors.values()) spots.set(monster.id, { u: (x - field.x) / field.width + 0.5, v: (y - field.y) / field.height + 0.5 });
  }

  // ---- 合体 ----

  /** still に moving を重ねて、合体させる。式と点は、読む順と見た目がそろうように、左にいる子から並べる。 */
  private combine(still: Actor, moving: Actor) {
    // 2 本の指で、同じコマに 2 組が重なることがある。
    if (this.isBusy) return;
    const [left, right] = still.x <= moving.x ? [still, moving] : [moving, still];
    const result = this.options.round.combine(left.monster.id, right.monster.id);
    if (result?.type === 'made') this.playCombine(left, right, still, result);
    else if (result?.type === 'over') this.bounce(still, moving);
  }

  /** 上限を超える組。ぼよんとはね返って、2 匹ともおもしろがる。 */
  private bounce(a: Actor, b: Actor) {
    playBounce(this.scene);
    const angle = Math.atan2(b.y - a.y, b.x - a.x || 1);
    for (const [actor, direction] of [[a, -1], [b, 1]] as const) {
      actor.vx = Math.cos(angle) * direction * (this.isReduced ? 500 : 1150);
      actor.vy = Math.sin(angle) * direction * (this.isReduced ? 500 : 1150);
      actor.view.jiggle(-9);
      actor.view.feel('oh', 0.45);
      this.options.ui.later(450, () => actor.view.feel('joy', 0.8));
    }
    this.restTime = 0.25;
  }

  /** 前の式を片付けて、新しいものだけにする。 */
  private setCaption(caption: Phaser.GameObjects.Container | null) {
    if (this.caption) {
      this.scene.tweens.killTweensOf(this.caption);
      this.caption.destroy();
    }
    this.caption = caption;
  }

  /** stay ミリ秒だけ見せてから、消す。 */
  private fadeCaption(caption: Phaser.GameObjects.Container, stay: number) {
    this.scene.tweens.add({ targets: caption, alpha: 0, delay: stay, duration: 260, onComplete: () => this.caption === caption && this.setCaption(null) });
  }

  private playCombine(left: Actor, right: Actor, still: Actor, result: Made) {
    const { scene, scale, isReduced } = this;
    const { ui, field, spots } = this.options;
    const { monster } = result;
    this.isBusy = true;
    this.clearHint();
    this.select(null);
    this.remove(left);
    this.remove(right);
    for (const hold of this.holds.splice(0)) hold.actor.view.lean = 0;
    recordRecipe(result.recipe);

    const [first, second] = [left.monster.number, right.monster.number];
    const sum = monster.number;
    const times = combineTimes(sum, result.seen);
    const size = Math.min(1.1, scale);
    const blendHeight = BLEND_HEIGHT * size;
    const formulaSize = Math.min(118, field.width / 5.6);
    const formulaRoom = formulaSize * 1.34 + 26;
    // 真ん中の子の場所で合体する。式と合わせて、広場に収まるところまでずらす。
    const center = keepInside({ x: still.x, y: still.y + still.view.height / 2 - (blendHeight + formulaRoom) / 2, width: BLEND_WIDTH * 1.08 * size, height: blendHeight + formulaRoom }, field);
    const ground = center.y + (blendHeight + formulaRoom) / 2;
    spots.set(monster.id, { u: (center.x - field.x) / field.width + 0.5, v: (ground - 110 * scale - field.y) / field.height + 0.5 });
    duckMusic((times.squeeze + times.step * sum + times.hold + times.reveal) / 1000);

    // 1. おたがいに寄って、むにゅっとくっつく。
    playSqueeze(scene);
    for (const [actor, side] of [[left, -1], [right, 1]] as const) {
      const { root } = actor.view;
      root.setDepth(DEPTH.blend - 1);
      actor.view.feel('joy', 9);
      scene.tweens.add({ targets: root, x: center.x + side * actor.view.width * 0.3, y: ground, duration: times.squeeze * 0.55, ease: 'Quad.In' });
      scene.tweens.add({ targets: root, scaleX: scale * 0.72, scaleY: scale * 1.14, delay: times.squeeze * 0.35, duration: times.squeeze * 0.2, ease: 'Sine.In' });
    }
    const dots = [left, right].flatMap(({ view }, i) => {
      // 2 匹目の点は、見分けられる色で並べる。
      const colors = dotColors(first, second).slice(i === 0 ? 0 : first, i === 0 ? first : sum);
      return view.dots.map((dot, j) => ({ dot, color: colors[j] }));
    });
    const formula = new Formula(ui, center.x, ground - blendHeight - formulaRoom / 2, first, second, MONSTERS[sum].ink, formulaSize);
    this.setCaption(formula.root);
    formula.root.setX(keepInside({ x: center.x, y: 0, width: formula.width, height: 0 }, field).x);
    if (!isReduced) {
      formula.root.setScale(0);
      scene.tweens.add({ targets: formula.root, scale: 1, delay: times.squeeze * 0.3, duration: 260, ease: 'Back.Out' });
    }

    // 2. ひとつの体になって、2 匹の点が、元の色のまま並ぶ。
    this.options.ui.later(times.squeeze * 0.55, () => {
      const starts = dots.map(({ dot }) => {
        const matrix = dot.getWorldTransformMatrix();
        return { x: matrix.tx, y: matrix.ty };
      });
      left.view.root.destroy();
      right.view.root.destroy();
      const blend = addBlend(ui, center.x, ground, first, second, size);
      const full = blend.scale;
      if (!isReduced) {
        blend.setScale(full * 0.8, full * 0.9);
        scene.tweens.add({ targets: blend, scaleX: { from: full * 0.72, to: full }, scaleY: { from: full * 1.16, to: full }, duration: Math.max(260, times.squeeze * 0.6), ease: 'Back.Out' });
      }
      const slots = blendDots(ground, size);
      const images = dotPlaces(sum).map((place, i) => {
        const dot = ui.dot(dots[i].color, 30 * slots.scale).setDepth(DEPTH.blend + 3);
        const goal = { x: center.x + place.x * slots.scale, y: slots.y + place.y * slots.scale };
        if (isReduced) return dot.setPosition(goal.x, goal.y);
        dot.setPosition(starts[i].x, starts[i].y);
        scene.tweens.add({ targets: dot, ...goal, duration: times.squeeze * 0.45, ease: 'Cubic.Out' });
        return dot;
      });
      this.options.ui.later(times.squeeze * 0.45, () => this.countDots(images, blend, times.step, (counts) => {
        formula.showAnswer();
        this.options.ui.later(times.hold, () => this.reveal(result, [blend, ...images, ...counts], formula, center.x, ground));
      }));
    });
  }

  /** 3. 点を 1 つずつ数える。数は、式ではなく、点の上に出す。 */
  private countDots(dots: Phaser.GameObjects.Image[], blend: Phaser.GameObjects.Image, step: number, onDone: (counts: Phaser.GameObjects.Image[]) => void) {
    const { scene, isReduced } = this;
    const { ui } = this.options;
    const counts: Phaser.GameObjects.Image[] = [];
    const full = { x: blend.scaleX, y: blend.scaleY };
    dots.forEach((dot, i) => {
      ui.later(step * i, () => {
        playCount(scene, i);
        flashDot(ui, dot.x, dot.y, dot.displayWidth * 2.3);
        const count = addCount(ui, dot.x, dot.y, i + 1, dot.displayWidth);
        counts.push(count);
        if (isReduced) return;
        for (const target of [dot, count]) popOnce(target, 1.5, 240);
      });
    });
    // 数えるにつれて、体がだんだんふくらむ。
    if (!isReduced) scene.tweens.add({ targets: blend, scaleX: full.x * 1.07, scaleY: full.y * 1.07, duration: step * dots.length, ease: 'Sine.In' });
    ui.later(step * dots.length, () => onDone(counts));
  }

  /** 4. ぽんっと、新しい子に変身する。 */
  private reveal({ monster, isNew, isRequest }: Made, old: Phaser.GameObjects.Image[], formula: Formula, x: number, ground: number) {
    const { scene, scale, isReduced } = this;
    const { ui } = this.options;
    old.forEach((image) => image.destroy());
    playPop(scene);
    const actor = this.place(monster);
    const { view } = actor;
    Object.assign(actor, keepInside({ ...actor, x, y: ground - view.height / 2 }, this.options.field));
    this.draw(actor);
    view.feel('joy', isRequest ? 9 : 1.6);
    if (isReduced) scene.tweens.add({ targets: view.root, alpha: { from: 0, to: 1 }, duration: 200 });
    else {
      const flash = ui.icon(['glow', (ctx) => (ctx.fillStyle = '#ffffff', ctx.beginPath(), ctx.arc(0, 0, 48, 0, 7), ctx.fill())], x, actor.y, 300 * scale).setDepth(DEPTH.blend);
      scene.tweens.add({ targets: flash, scale: flash.scale * 1.5, alpha: 0, duration: 260, ease: 'Quad.Out', onComplete: () => flash.destroy() });
      scene.tweens.add({ targets: view.root, scale: { from: scale * 0.45, to: scale }, duration: 300, ease: 'Back.Out' });
      view.jiggle(8);
      view.hop(560);
      burst(ui, x, actor.y, 230 * scale, isRequest ? 14 : 9);
    }
    if (isNew) {
      formula.addNewMark();
      playNew(scene, isRequest ? 1.25 : 0.35);
      burst(ui, formula.root.x, formula.root.y, 280, 12);
    }
    // まわりの子も、いっしょに喜ぶ。
    for (const other of this.actors.values()) {
      if (other === actor) continue;
      other.view.feel('joy', 0.9);
      this.options.ui.later(80 + Math.random() * 160, () => other.view.hop(330));
    }
    this.isBusy = false;
    this.fadeCaption(formula.root, isNew ? 1500 : 1000);
    if (!isRequest) return;
    this.remove(actor);
    view.root.setDepth(DEPTH.held);
    this.leaving.add(view);
    this.options.onMeet(monster, view);
  }

  // ---- 分かれる ----

  /** 合体した子が、ぽんっと元の 2 匹に分かれる。 */
  private split(actor: Actor) {
    const { ui, round, field } = this.options;
    const parts = round.split(actor.monster.id);
    if (!parts) return;
    const { x, y } = actor;
    this.remove(actor);
    actor.view.root.destroy();
    playSplit(this.scene);
    burst(ui, x, y, 190 * this.scale, 8);
    // 分かれた子は、点の並びと同じ左右の順に出す。
    parts.forEach((monster, i) => {
      const side = i === 0 ? -1 : 1;
      const child = this.place(monster);
      Object.assign(child, keepInside({ ...child, x: x + side * child.width * 0.3, y }, field));
      child.vx = side * (this.isReduced ? 420 : 900);
      child.view.feel('joy', 0.9);
      child.view.jiggle(7);
      child.view.hop(620);
      this.draw(child);
    });
    this.restTime = SPLIT_REST;
    const words = addSplitWords(ui, 0, 0, actor.monster.number, parts[0].number, parts[1].number, MONSTERS[actor.monster.number].ink);
    this.setCaption(words.root);
    const place = keepInside({ x, y: y - actor.view.height / 2 - 90, width: words.width, height: 120 }, field);
    words.root.setPosition(place.x, place.y);
    if (!this.isReduced) this.scene.tweens.add({ targets: words.root, scale: { from: 0.3, to: 1 }, duration: 260, ease: 'Back.Out' });
    this.fadeCaption(words.root, 1300);
  }

  // ---- ヒント ----

  private clearHint() {
    this.scene.tweens.killTweensOf(this.hintParts);
    this.hintParts.forEach((part) => part.destroy());
    this.hintParts = [];
  }

  /** 使える 2 匹が顔を見合わせてはね、手がお手本を見せる。 */
  private showHint(hint: Hint) {
    this.clearHint();
    const { ui } = this.options;
    const { scene } = this;
    const [from, to] = (hint.type === 'combine' ? hint.pair : [hint.monster, hint.monster]).map(({ id }) => this.actors.get(id));
    if (!from || !to) return;
    playNotice(scene);
    const hand = addHand(ui, from.x, from.y).setAlpha(0);
    this.hintParts = [hand];
    const full = hand.scale;
    if (hint.type === 'combine') {
      for (const [actor, other] of [[from, to], [to, from]]) {
        const angle = Math.atan2(other.y - actor.y, other.x - actor.x);
        actor.view.look.x = Math.cos(angle) * 1.6;
        actor.view.look.y = Math.sin(angle) * 1.6;
        actor.view.feel('joy', 2.6);
        [0, 420, 840, 1500].forEach((delay, i) => this.options.ui.later(delay + (actor === to ? 190 : 0), () => i < 3 && actor.view.hop(330)));
      }
      burst(ui, from.x, from.y - from.height * 0.4, 110, 5, 'heart');
      burst(ui, to.x, to.y - to.height * 0.4, 110, 5, 'heart');
      scene.tweens.chain({
        targets: hand,
        tweens: [
          { alpha: 1, duration: 200 },
          { scale: full * 0.86, duration: 180 },
          { x: to.x, y: to.y, duration: this.isReduced ? 1 : 950, ease: 'Sine.InOut', hold: 250 },
          { alpha: 0, scale: full, duration: 250 },
        ],
      });
    } else {
      from.view.feel('oh', 2);
      [0, 380, 760].forEach((delay) => this.options.ui.later(delay, () => from.view.jiggle(7)));
      scene.tweens.chain({
        targets: hand,
        tweens: [{ alpha: 1, duration: 200 }, { scale: full * 0.82, duration: 180, yoyo: true, repeat: 2 }, { alpha: 0, duration: 250 }],
      });
    }
  }
}
