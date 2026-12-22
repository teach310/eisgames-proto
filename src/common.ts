import Phaser from 'phaser';

// どのゲームからも使うもの。

export const GAME_WIDTH = 720;
export const GAME_HEIGHT = 1280;

/** 選ぶ画面のシーンのキー */
export const MENU_KEY = 'menu';

/** 選ぶ画面のボタンに出す絵の大きさ */
export const PICTURE_WIDTH = 500;
export const PICTURE_HEIGHT = 400;

/** OS の「視差効果を減らす」が有効かどうか。有効なら、揺れや飛び散りを控える。 */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

type TextStyle = Phaser.Types.GameObjects.Text.TextStyle;

/** 文字を置く。日本語の上端が欠けないように、少し余白を付ける。 */
export function addText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  fontSize: number,
  style: TextStyle = {},
): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, {
    fontFamily: '"Hiragino Sans", "Noto Sans JP", "Yu Gothic", Meiryo, sans-serif',
    fontSize,
    color: '#ffffff',
    padding: { y: 6 },
    ...style,
  });
}

/** 角の丸いボタンを置く。x と y はボタンの中心。色は、ふだんの色と、押している間の色。 */
export function addButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  onClick: () => void,
  normalColor = 0x3558c8,
  pressedColor = 0x27408f,
): Phaser.GameObjects.Rectangle {
  const button = scene.add
    .rectangle(x, y, width, height, normalColor)
    .setRounded(24)
    .setInteractive({ useHandCursor: true });

  // ボタンの上で押して、ボタンの上で離したときだけ反応する。
  // （ドラッグ中の指の下にボタンが出てきても、離しただけでは押したことにならない）
  let pressed = false;
  const release = () => {
    pressed = false;
    button.setFillStyle(normalColor);
  };
  button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
    pressed = true;
    button.setFillStyle(pressedColor);
  });
  button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, release);
  button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
    if (!pressed) return;
    release();
    onClick();
  });
  return button;
}
