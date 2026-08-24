const endpoint = "http://127.0.0.1:9222";
const targetUrl = "https://3000-izbi2ix520gz0bfexgyz9-2a9e6345.us2.manus.computer/";

const target = (await (await fetch(`${endpoint}/json/list`)).json()).find((item) => item.type === "page");
if (!target?.webSocketDebuggerUrl) throw new Error("Nenhuma página disponível para validação móvel.");

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.addEventListener("open", resolve, { once: true }); socket.addEventListener("error", reject, { once: true }); });
let nextId = 0;
const pending = new Map();
socket.addEventListener("message", ({ data }) => { const payload = JSON.parse(data); if (payload.id && pending.has(payload.id)) { pending.get(payload.id)(payload); pending.delete(payload.id); } });
const command = (method, params = {}) => new Promise((resolve, reject) => { const id = ++nextId; pending.set(id, (payload) => payload.error ? reject(new Error(payload.error.message)) : resolve(payload.result)); socket.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => (await command("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

await command("Page.enable");
await command("Runtime.enable");
await command("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });
await command("Page.addScriptToEvaluateOnNewDocument", { source: `Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { cancel(){ window.__speechLog = [...(window.__speechLog || []), 'cancel']; }, speak(){ window.__speechLog = [...(window.__speechLog || []), 'speak']; }, pause(){ window.__speechLog = [...(window.__speechLog || []), 'pause']; }, resume(){ window.__speechLog = [...(window.__speechLog || []), 'resume']; } } });` });
await command("Page.navigate", { url: targetUrl });
await wait(1200);

await evaluate(`document.querySelector('button[aria-label="English"]')?.click()`);
await wait(150);
await evaluate(`([...document.querySelectorAll('button')].find((button) => button.textContent?.includes('Listen to this page')))?.click()`);
await wait(150);
await evaluate(`document.querySelector('button[aria-label="Open menu"]')?.click()`);
await wait(150);
const result = await evaluate(`({ viewport: [window.innerWidth, window.innerHeight], language: document.documentElement.lang, reader: [...document.querySelectorAll('button')].find((button) => button.textContent?.includes('Pause reading'))?.textContent?.trim() || null, menu: document.querySelector('button[aria-label="Close menu"]')?.getAttribute('aria-label') || null, speech: window.__speechLog || [], favicon: document.querySelector('link[rel~="icon"]')?.getAttribute('href') || null })`);

socket.close();
if (result.viewport[0] !== 375 || result.language !== "en" || result.reader !== "Pause reading" || result.menu !== "Close menu" || !result.speech.includes("speak") || !result.favicon?.includes("ceed-Photoroom")) throw new Error(`Validação móvel incompleta: ${JSON.stringify(result)}`);
console.log(JSON.stringify(result));
