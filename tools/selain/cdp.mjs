// Headless-Chromen ohjaus DevTools-protokollalla selainpelitestaukseen (agentit/pelitestaus.md).
// Ei paketteja: Noden oma WebSocket (Node 22+). Ei kuulu peliin eikä pelaajien selain lataa tätä.
//
// Käyttö skriptissä (Chrome käynnissä --remote-debugging-port=9333, ks. pelitestaus.md):
//   import { connect, until } from './tools/selain/cdp.mjs';
//   const b = await connect();
//   const t = await b.newTab('http://127.0.0.1:8000/?testi=1&botit=2');
//   await until(() => t.eval(`typeof __testi === 'function' && __testi().phase === 'playing'`));

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Toistaa kunnes fn palauttaa totuusarvoisen arvon, ja palauttaa sen.
export async function until(fn, ms = 15000, step = 200) {
  const t0 = Date.now();
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() - t0 > ms) throw new Error(`until: aikaraja ${ms} ms`);
    await wait(step);
  }
}

export async function connect(port = 9333) {
  const info = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const { r, j } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? j(new Error(JSON.stringify(msg.error))) : r(msg.result);
    } else for (const l of listeners) l(msg);
  };
  const send = (method, params = {}, sessionId) => new Promise((r, j) => {
    const i = ++id;
    pending.set(i, { r, j });
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
  });

  // Jokainen välilehti omaan ikkunaansa: taustavälilehti ei saa ruudunpäivityksiä,
  // jolloin sen HUD ei piirry ja peli etenee hitaasti.
  async function newTab(url, { width = 1000, height = 700 } = {}) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId);
    // Kaatumiset ja konsolin virheet/varoitukset talteen jo ensimmäisestä latauksesta.
    const errors = [];
    listeners.push((msg) => {
      if (msg.sessionId !== sessionId) return;
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        errors.push(d.exception?.description || d.text);
      }
      if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
        errors.push(`${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description).join(' ')}`);
      }
    });
    await s('Runtime.enable');
    await s('Page.enable');
    await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await s('Page.navigate', { url });

    return {
      errors,
      send: s,
      // Ajaa lausekkeen sivulla (lupaukset odotetaan) ja palauttaa arvon JSONina.
      async eval(expr) {
        const r = await s('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
        return r.result.value;
      },
      // Sivun moduulit latautuvat vasta DOMin jälkeen: nappeihin tarttuu vasta kun main.js on ajettu.
      async ready() {
        await until(() => this.eval(`document.readyState === 'complete' && !!document.getElementById('host')`));
        await wait(1500);
      },
      // type: mouseMoved | mousePressed | mouseReleased; button: none | left | right
      mouse(type, x, y, button = 'none') {
        const buttons = { none: 0, left: 1, right: 2 }[button];
        return s('Input.dispatchMouseEvent', { type, x, y, button, buttons, clickCount: type === 'mouseMoved' ? 0 : 1 });
      },
      // key = KeyboardEvent.key ja code, esim. ('w', 'KeyW'). Pidä pohjassa: keyDown, odota, keyUp.
      key(type, key, code) {
        return s('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0 });
      },
      // Kuvakaappaus rajattuna (CSS-pikseleinä). Pidä rajaus pienenä: kuva jää agentin kontekstiin.
      async shot(path, clip) {
        const r = await s('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: 1 } });
        (await import('node:fs')).writeFileSync(path, Buffer.from(r.data, 'base64'));
      },
      // Pelkkä HUD-kerros tummaa taustaa vasten, kaapattuna sivulla seuraavassa ruudussa. Lyhyet
      // HUD-efektit (osumamerkki 0,11 s) ehtivät häipyä ennen kuin shot() on valmis.
      async hudShot(path, clip) {
        const url = await this.eval(`new Promise(r => requestAnimationFrame(() => {
          const c = document.createElement('canvas'); c.width = ${clip.width}; c.height = ${clip.height};
          const g = c.getContext('2d'); g.fillStyle = '#20242c'; g.fillRect(0, 0, c.width, c.height);
          g.drawImage(document.getElementById('hud'), ${clip.x}, ${clip.y}, c.width, c.height, 0, 0, c.width, c.height);
          r(c.toDataURL());
        }))`);
        (await import('node:fs')).writeFileSync(path, Buffer.from(url.split(',')[1], 'base64'));
      },
      close: () => send('Target.closeTarget', { targetId }),
    };
  }

  return { send, newTab, close: () => ws.close() };
}
