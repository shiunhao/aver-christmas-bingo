# -*- coding: utf-8 -*-
"""
多核心平行啟動 Chrome 原生瀏覽器渲染引擎 (5 Workers Parallel CDP)
直接將 http://localhost:5173/opening.html?render=1 之原生 SVG 與思源黑體畫面逐格擷取，
並以 FFmpeg CRF 11 視覺無損級高碼率合成 1920x1080 30fps 46.00秒（含開頭「聖誕活動即將開始」Opening 畫面）正式 MP4 影片檔！
"""

import os
import json
import base64
import shutil
import asyncio
import urllib.request
import subprocess
import websockets

WORKSPACE_DIR = r"c:\Users\v002651\Desktop\福委\聖誕活動\賓果遊戲"
ASSET_DIR = os.path.join(WORKSPACE_DIR, "public", "assets", "opening")
EXPORT_DIR = os.path.join(WORKSPACE_DIR, "exports")
os.makedirs(EXPORT_DIR, exist_ok=True)

SCRATCH_DIR = r"C:\Users\v002651\.gemini\antigravity\brain\12cd52cf-4c88-4384-800c-8b24f64a5083\scratch"
FRAMES_DIR = os.path.join(SCRATCH_DIR, "chrome_native_frames")
CHROME_EXE = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

FPS = 30
DURATION = 46.0
TOTAL_FRAMES = int(FPS * DURATION)  # 1380 格
NUM_WORKERS = 5

class CDPClient:
    def __init__(self, ws):
        self.ws = ws
        self.msg_id = 0

    async def send(self, method, params=None):
        self.msg_id += 1
        cid = self.msg_id
        await self.ws.send(json.dumps({"id": cid, "method": method, "params": params or {}}))
        while True:
            raw = await self.ws.recv()
            data = json.loads(raw)
            if data.get("id") == cid:
                if "error" in data:
                    raise RuntimeError(f"CDP Error: {data['error']}")
                return data.get("result", {})

async def worker_task(worker_id, start_f, end_f):
    port = 9250 + worker_id
    profile_dir = os.path.join(SCRATCH_DIR, f"cdp_worker_{worker_id}")
    os.makedirs(profile_dir, exist_ok=True)

    proc = subprocess.Popen([
        CHROME_EXE,
        "--headless=new",
        f"--remote-debugging-port={port}",
        f"--user-data-dir={profile_dir}",
        "--no-first-run",
        "--no-default-browser-check",
        "--hide-scrollbars",
        "--window-size=1920,1080",
        "http://localhost:5173/opening.html?render=1"
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    try:
        ws_url = None
        for _ in range(50):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{port}/json") as resp:
                    tabs = json.loads(resp.read().decode("utf-8"))
                    for tb in tabs:
                        if tb.get("type") == "page" and "opening.html" in tb.get("url", ""):
                            ws_url = tb["webSocketDebuggerUrl"]
                            break
                if ws_url:
                    break
            except Exception:
                pass
            await asyncio.sleep(0.25)

        if not ws_url:
            raise RuntimeError(f"Worker {worker_id} 無法連線至瀏覽器")

        async with websockets.connect(ws_url, max_size=50 * 1024 * 1024) as ws:
            cdp = CDPClient(ws)
            await cdp.send("Page.enable")
            await cdp.send("Runtime.enable")
            await cdp.send("Emulation.setDeviceMetricsOverride", {
                "width": 1920,
                "height": 1080,
                "deviceScaleFactor": 1.5,
                "mobile": False
            })
            await asyncio.sleep(1.0)
            await cdp.send("Runtime.evaluate", {
                "expression": """new Promise(async (resolve) => {
                    await document.fonts.ready;
                    const imgs = ['/assets/opening/exec_01.jpg?v=7','/assets/opening/exec_02.jpg?v=7','/assets/opening/exec_03.jpg?v=7','/assets/opening/exec_03_popout.png?v=7','/assets/opening/exec_04.jpg?v=7','/assets/opening/exec_05.jpg?v=7','/assets/opening/exec_05_popout.png?v=7','/assets/opening/exec_06.jpg?v=7'];
                    await Promise.all(imgs.map(u => new Promise(r => { const im = new Image(); im.onload = r; im.onerror = r; im.src = u; })));
                    resolve(true);
                })""",
                "awaitPromise": True
            })

            for f_idx in range(start_f, end_f):
                sec = f_idx / float(FPS)
                await cdp.send("Runtime.evaluate", {
                    "expression": f"new Promise(r => {{ window.__setVideoTime({sec:.5f}); requestAnimationFrame(() => r(true)); }})",
                    "awaitPromise": True
                })
                shot = await cdp.send("Page.captureScreenshot", {
                    "format": "jpeg",
                    "quality": 98,
                    "optimizeForSpeed": True,
                    "clip": {"x": 0, "y": 0, "width": 1920, "height": 1080, "scale": 1}
                })
                out_f = os.path.join(FRAMES_DIR, f"frame_{f_idx:04d}.jpg")
                with open(out_f, "wb") as fp:
                    fp.write(base64.b64decode(shot["data"]))
                if worker_id == 0 and (f_idx - start_f + 1) % 60 == 0:
                    done_pct = int((f_idx - start_f + 1) / max(1, end_f - start_f) * 100)
                    print(f"平行瀏覽器原生擷取進度: 約 {done_pct}%", flush=True)
    finally:
        proc.kill()

async def main():
    if os.path.exists(FRAMES_DIR):
        shutil.rmtree(FRAMES_DIR)
    os.makedirs(FRAMES_DIR, exist_ok=True)

    chunk = (TOTAL_FRAMES + NUM_WORKERS - 1) // NUM_WORKERS
    tasks = []
    for w in range(NUM_WORKERS):
        s = w * chunk
        e = min(TOTAL_FRAMES, (w + 1) * chunk)
        if s < e:
            tasks.append(worker_task(w, s, e))

    await asyncio.gather(*tasks)
    print(f"{TOTAL_FRAMES} 格瀏覽器原生超清影格全部擷取完成！開始執行無損級 H.264 封裝...", flush=True)

    wav_path = os.path.join(ASSET_DIR, "christmas_runway_bgm.wav")
    out_mp4_public = os.path.join(ASSET_DIR, "2026_AVer_耶誕活動_主管祝福開場影片.mp4")
    out_mp4_export = os.path.join(EXPORT_DIR, "2026_AVer_耶誕活動_主管祝福開場影片.mp4")

    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-framerate", str(FPS),
        "-i", os.path.join(FRAMES_DIR, "frame_%04d.jpg"),
        "-i", wav_path,
        "-vf", "scale=1920:1080:flags=lanczos",
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "11",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        "-shortest",
        out_mp4_public
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    shutil.copy2(out_mp4_public, out_mp4_export)
    shutil.rmtree(FRAMES_DIR, ignore_errors=True)
    sz = os.path.getsize(out_mp4_public) / (1024 * 1024)
    print(f"成功輸出瀏覽器原生無損級 1080p MP4！檔案大小: {sz:.2f} MB", flush=True)

if __name__ == "__main__":
    asyncio.run(main())
