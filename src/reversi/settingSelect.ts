import Phaser from 'phaser';
import { addText } from '../common';
import { playTone } from '../sound';
import { INK, platePoints } from './japaneseStyle';
import type { Stone } from './rules';
import { boardSize, playerStone, type Setting } from './settings';
import { addStone } from './stone';

const OPTION_WIDTH = 158;
const OPTION_HEIGHT = 146;
/** 小さな盤の絵の、1 マスの大きさ。どちらの盤も同じにして、広さの違いを見せる。 */
const CELL = 11;

type Picture = Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;

/** 石の色と、盤の大きさの選択を、左右に並べる。どちらも 1 つが必ず選ばれている。y は真ん中。 */
export function addSettingSelects(scene: Phaser.Scene, y: number) {
  const stoneLabels: Record<Stone, string> = { black: 'くろ', white: 'しろ' };
  addSettingSelect(scene, 192, y, playerStone, (stone, x) => [stoneLabels[stone], addStone(scene, x, y - 24, stone, 82)]);
  addSettingSelect(scene, 528, y, boardSize, (size, x) => [
    { 6: 'ふつう', 8: 'おおきい' }[size],
    drawBoard(scene.add.graphics({ x, y: y - 24 }), size),
  ]);
}

function addSettingSelect<T>(scene: Phaser.Scene, centerX: number, y: number, setting: Setting<T>, describe: (value: T, x: number) => [string, Picture]) {
  // 2 つで 1 組だと分かるように、同じ台にのせる。
  const tray = scene.add.graphics({ x: centerX, y });
  tray.fillStyle(0xc99a5b, 0.38).fillPoints(platePoints(OPTION_WIDTH * 2 + 14, OPTION_HEIGHT + 12, 18), true);

  const options = setting.values.map((value, index) => {
    const x = centerX + (index - 0.5) * OPTION_WIDTH;
    const panel = scene.add.graphics({ x, y });
    const [text, picture] = describe(value, x);
    const label = addText(scene, x, y + 47, text, 32, { fontStyle: 'bold', color: INK }).setOrigin(0.5);
    scene.add
      .zone(x, y, OPTION_WIDTH, OPTION_HEIGHT)
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        setting.save(value);
        playTone(scene, 587, 0.12);
        show();
      });
    return { value, panel, contents: [picture, label] };
  });

  const show = () => {
    const selected = setting.load();
    for (const { value, panel, contents } of options) {
      const isSelected = value === selected;
      contents.forEach((content) => content.setAlpha(isSelected ? 1 : 0.6));
      drawPanel(panel, isSelected);
    }
  };
  show();
}

/** 選んでいるほうだけ、和紙の札と藍の縁と、チェックの印を付ける。 */
function drawPanel(g: Phaser.GameObjects.Graphics, isSelected: boolean) {
  g.clear();
  if (!isSelected) return;
  const points = platePoints(OPTION_WIDTH - 8, OPTION_HEIGHT - 4, 14);
  g.fillStyle(0xfffdf6).fillPoints(points, true);
  g.lineStyle(6, 0x2f659c).strokePoints(points, true, true);
  const x = OPTION_WIDTH / 2 - 16;
  const y = -OPTION_HEIGHT / 2 + 14;
  g.fillStyle(0x2f659c).fillCircle(x, y, 20);
  g.lineStyle(6, 0xffffff).beginPath().moveTo(x - 9, y).lineTo(x - 3, y + 7).lineTo(x + 9, y - 7).strokePath();
}

/** 真ん中に 4 つ石を置いた、小さな盤の絵 */
function drawBoard(g: Phaser.GameObjects.Graphics, size: number) {
  const half = (size * CELL) / 2;
  g.fillStyle(0x1f8a4c).fillRect(-half, -half, half * 2, half * 2);
  g.lineStyle(1.5, 0x0b1a10, 0.8);
  for (let i = 1; i < size; i++) {
    const line = i * CELL - half;
    g.lineBetween(line, -half, line, half).lineBetween(-half, line, half, line);
  }
  g.lineStyle(4, 0x8a5a2b).strokeRect(-half - 1, -half - 1, half * 2 + 2, half * 2 + 2);
  for (const [column, row] of [[-1, -1], [0, 0], [0, -1], [-1, 0]]) {
    g.fillStyle(column === row ? 0xffffff : 0x141414).fillCircle((column + 0.5) * CELL, (row + 0.5) * CELL, 4.2);
  }
  return g;
}
