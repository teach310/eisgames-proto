/// <reference types="vite/client" />

// ホーム画面のアイコンから開けて、電波がなくても遊べるようにする（PWA）。
// 保存のしかたは pwa/sw.js、アイコンや名前は public/manifest.webmanifest にある。

/** isIdle は、開き直しても遊びのじゃまにならないとき（ゲームを選ぶ画面など）に true を返す。 */
export function startPwa(isIdle: () => boolean) {
  followBarColor();
  // npm run dev では保存しない。直したものが出なくなるため。
  if (import.meta.env.PROD && 'serviceWorker' in navigator) keepSaved(navigator.serviceWorker, isIdle);
}

function keepSaved(serviceWorker: ServiceWorkerContainer, isIdle: () => boolean) {
  // ここまで動いていれば、この版のファイルは全部読み終わっている。前の版の保存分は、もう消してよい。
  const reportLoaded = () => serviceWorker.controller?.postMessage('loaded');
  reportLoaded();

  // 新しい版の用意ができても、開いているページはそのままにする。次に開いたときに、新しい版になる。
  let isSaved = serviceWorker.controller !== null;
  let isOutdated = false;
  serviceWorker.addEventListener('controllerchange', () => {
    // 初めての保存が終わったときにも呼ばれる。それは新しい版ではない。
    isOutdated = isSaved;
    isSaved = true;
    reportLoaded();
  });

  // スマホでは、閉じたつもりでも後ろで残っていて、続きから出ることが多い。戻ってきたことも「開いた」とみなし、
  // 新しい版の用意ができていれば開き直す。遊んでいる途中なら、開き直さない。
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (isOutdated && isIdle()) {
      window.location.reload();
      return;
    }
    checkUpdate();
  });

  // register は、保存してあれば何もしない。そのあと、新しい版がないかを毎回調べる。
  // 電波がなくて調べられなくても、保存した版で遊べる。
  const checkUpdate = () => {
    serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((registration) => registration.update())
      .catch(() => {});
  };

  // 最初の読み込みとゲームの始まりを遅らせないように、読み込みが終わってから保存する。
  if (document.readyState === 'complete') checkUpdate();
  else window.addEventListener('load', checkUpdate, { once: true });
}

/** ホーム画面から開いたときだけ、画面の上のバーの色を、今の画面の背景に合わせる。 */
function followBarColor() {
  if (!window.matchMedia('(display-mode: standalone)').matches) return;
  const root = document.documentElement;
  const meta = document.createElement('meta');
  meta.name = 'theme-color';
  const update = () => (meta.content = getComputedStyle(root).backgroundColor);
  update();
  document.head.append(meta);
  new MutationObserver(update).observe(root, { attributeFilter: ['class'] });
}
