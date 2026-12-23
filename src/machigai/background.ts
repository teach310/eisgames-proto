// まちがいさがしの画面の背景。メニューの明るさにつながる、水玉の黄色い紙。
// 色と模様は index.html の CSS にある。

/** 背景を出す。返ってきた関数を呼ぶと片付ける。 */
export function showMachigaiBackground(): () => void {
  document.documentElement.classList.add('in-machigai');
  return () => document.documentElement.classList.remove('in-machigai');
}
