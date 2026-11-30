// Chụp màn hình bằng Chrome DevTools Protocol (dùng cho kiểm thử giao diện).
// Cần Chrome headless đang mở cổng 9222:
//   chrome --headless=new --remote-debugging-port=9222 --user-data-dir=.shots/profile
// Dùng: node tools/ui-shot.mjs <url> <file.png> [width] [js]
import { writeFileSync } from 'node:fs';

const [url, out, widthArg, js] = process.argv.slice(2);
const width = Number(widthArg || 390);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const pages = await fetch('http://127.0.0.1:9222/json').then((r) => r.json());
const page = pages.find((p) => p.type === 'page');
if (!page) throw new Error('Không thấy tab Chrome nào trên cổng 9222');

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let seq = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    console.log('PAGE ERROR:', msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    console.log('CONSOLE ERROR:', msg.params.args.map((a) => a.value || a.description).join(' '));
  }
};
const cmd = (method, params = {}) => new Promise((res) => {
  const id = ++seq;
  pending.set(id, res);
  ws.send(JSON.stringify({ id, method, params }));
});

await cmd('Page.enable');
await cmd('Runtime.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: true });
const target = new URL(url);
target.searchParams.set('t', String(Date.now()));
await cmd('Page.navigate', { url: target.toString() });
await sleep(1500);
if (js) {
  const r = await cmd('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) console.log('EVAL ERROR:', r.result.exceptionDetails.exception?.description);
  await sleep(1500);
}
const m = await cmd('Page.getLayoutMetrics');
const size = m.result.cssContentSize;
const shot = await cmd('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: true,
  clip: { x: 0, y: 0, width: size.width, height: size.height, scale: 1 },
});
writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
console.log(`Đã lưu ${out} (${Math.round(size.width)}×${Math.round(size.height)})`);
process.exit(0);