import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "assets", "video");
const outFile = path.join(outDir, "proofpilot-walkthrough.webm");

await mkdir(outDir, { recursive: true });

const slides = [
  {
    title: "ProofPilot",
    kicker: "Casper Agentic Buildathon 2026",
    body: "A freemium RWA underwriting agent: free screen first, premium dossier paid and anchored with a Casper receipt.",
    accent: "Free screen. Paid dossier."
  },
  {
    title: "Free Screening",
    kicker: "No payment required",
    body: "The agent immediately scores an invoice finance candidate and exposes the top decision signals: document coverage, counterparty quality, payment behavior, and dispute scan.",
    accent: "63 / 100, medium risk"
  },
  {
    title: "Premium Dossier",
    kicker: "x402-style unlock",
    body: "When the user wants audit depth, ProofPilot creates a payment quote and unlocks stress cases, policy rationale, expected loss, and an exportable decision artifact.",
    accent: "2.5 CSPR premium quote"
  },
  {
    title: "Casper Receipt",
    kicker: "Auditability",
    body: "The premium decision becomes a deterministic receipt hash and transfer ID. With a funded testnet key, the generated casper-client command anchors the dossier on Casper.",
    accent: "Receipt ready for testnet"
  }
];

const page = `<!doctype html>
<html>
  <body>
    <canvas id="c" width="1280" height="720"></canvas>
    <script>
      const slides = ${JSON.stringify(slides)};
      const canvas = document.getElementById("c");
      const ctx = canvas.getContext("2d");
      const chunks = [];
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp9" });
      recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        const reader = new FileReader();
        reader.onload = () => {
          document.body.dataset.video = reader.result.split(",")[1];
        };
        reader.readAsDataURL(blob);
      };

      function draw(slide, frame, total) {
        const progress = frame / total;
        ctx.fillStyle = "#edf2f5";
        ctx.fillRect(0, 0, 1280, 720);
        ctx.fillStyle = "#141d25";
        ctx.fillRect(0, 0, 280, 720);
        ctx.fillStyle = "#f8faf8";
        roundRect(30, 34, 190, 58, 8);
        ctx.fill();
        ctx.fillStyle = "#00866f";
        shield(62, 63, 25);
        ctx.fillStyle = "#0f1720";
        ctx.font = "800 25px Arial";
        ctx.fillText("ProofPilot", 86, 71);

        ctx.fillStyle = "#006f5f";
        ctx.font = "800 15px Arial";
        ctx.fillText(slide.kicker.toUpperCase(), 340, 92);
        ctx.fillStyle = "#071018";
        ctx.font = "800 56px Arial";
        wrapText(slide.title, 340, 166, 800, 62);
        ctx.fillStyle = "#344554";
        ctx.font = "400 28px Arial";
        wrapText(slide.body, 340, 260, 760, 42);

        ctx.fillStyle = "#ffffff";
        roundRect(340, 480, 790, 116, 12);
        ctx.fill();
        ctx.strokeStyle = "#b8c7d0";
        ctx.stroke();
        ctx.fillStyle = "#00866f";
        ctx.font = "800 30px Arial";
        ctx.fillText(slide.accent, 378, 550);

        ctx.fillStyle = "#00866f";
        ctx.fillRect(340, 640, 790 * progress, 8);
      }

      function wrapText(text, x, y, maxWidth, lineHeight) {
        const words = text.split(" ");
        let line = "";
        for (const word of words) {
          const test = line ? line + " " + word : word;
          if (ctx.measureText(test).width > maxWidth && line) {
            ctx.fillText(line, x, y);
            line = word;
            y += lineHeight;
          } else {
            line = test;
          }
        }
        ctx.fillText(line, x, y);
      }

      function roundRect(x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      }

      function shield(x, y, size) {
        ctx.beginPath();
        ctx.moveTo(x, y - size);
        ctx.lineTo(x + size, y - size * 0.45);
        ctx.lineTo(x + size * 0.82, y + size * 0.9);
        ctx.lineTo(x, y + size * 1.35);
        ctx.lineTo(x - size * 0.82, y + size * 0.9);
        ctx.lineTo(x - size, y - size * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#f0c75a";
        ctx.beginPath();
        ctx.arc(x, y + 2, size * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }

      async function run() {
        recorder.start();
        const framesPerSlide = 120;
        for (const slide of slides) {
          for (let f = 0; f < framesPerSlide; f++) {
            draw(slide, f, framesPerSlide - 1);
            await new Promise(r => setTimeout(r, 1000 / 30));
          }
        }
        recorder.stop();
      }
      run();
    </script>
  </body>
</html>`;

const htmlPath = path.join(outDir, "video-renderer.html");
await writeFile(htmlPath, page);

const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const userDataDir = path.join(root, ".chrome-video");
const port = 9231;
const child = spawn(chrome, [
  "--headless=new",
  "--disable-gpu",
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userDataDir}`,
  `file:///${htmlPath.replaceAll("\\", "/")}`
], { stdio: "ignore", windowsHide: true });

try {
  await sleep(1500);
  const tab = await waitForTab(port);
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  const rpc = createRpc(ws);
  await new Promise((resolve) => (ws.onopen = resolve));
  await rpc.send("Runtime.enable");
  let base64 = "";
  for (let i = 0; i < 80; i++) {
    await sleep(500);
    const result = await rpc.send("Runtime.evaluate", {
      expression: "document.body.dataset.video || ''",
      returnByValue: true
    });
    base64 = result.result.result.value || "";
    if (base64) break;
  }
  ws.close();
  if (!base64) {
    throw new Error("Timed out waiting for browser video render.");
  }
  await writeFile(outFile, Buffer.from(base64, "base64"));
  console.log(outFile);
} finally {
  child.kill();
}

async function waitForTab(port) {
  for (let i = 0; i < 30; i++) {
    try {
      const tabs = await fetch(`http://localhost:${port}/json`).then((r) => r.json());
      const page = tabs.find((tab) => tab.type === "page");
      if (page) return page;
    } catch {}
    await sleep(300);
  }
  throw new Error("Chrome debugging tab did not appear.");
}

function createRpc(ws) {
  let id = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
  };
  return {
    send(method, params = {}) {
      const callId = ++id;
      ws.send(JSON.stringify({ id: callId, method, params }));
      return new Promise((resolve) => pending.set(callId, resolve));
    }
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
