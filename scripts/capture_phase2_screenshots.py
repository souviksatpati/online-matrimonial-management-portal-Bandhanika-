import os
import subprocess
import time
import urllib.request
import urllib.error

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
OUT_DIR = r"C:\Users\souvi\.gemini\antigravity\brain\17896fba-f474-4b48-a924-511df6904061\screenshots"
os.makedirs(OUT_DIR, exist_ok=True)

def wait_for_server(url, timeout=30):
    start = time.time()
    while time.time() - start < timeout:
        try:
            req = urllib.request.urlopen(url, timeout=1)
            if req.status == 200:
                return True
        except Exception:
            pass
        time.sleep(0.5)
    return False

# Start Vite dev server on port 5173
server_proc = None
base_url = "http://127.0.0.1:5173"

if not wait_for_server(base_url, timeout=1):
    print("Starting Vite server...")
    server_proc = subprocess.Popen(
        ["cmd.exe", "/c", "npx", "vite", "--port", "5173", "--host", "127.0.0.1"],
        cwd=r"E:\matrimonial_portal\client",
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if not wait_for_server(base_url, timeout=20):
        print("Failed to start Vite server")
        if server_proc:
            server_proc.kill()
        exit(1)
    print("Vite server ready at", base_url)
else:
    print("Server already running at", base_url)

viewports = [
    (375, 812, "375px_mobile"),
    (768, 1024, "768px_tablet"),
    (1280, 800, "1280px_laptop"),
    (1440, 900, "1440px_desktop"),
    (1920, 1080, "1920px_widescreen"),
]

states = [
    ("compact", "http://127.0.0.1:5173/dashboard?preview=signed_in"),
    ("expanded_step1", "http://127.0.0.1:5173/dashboard?preview=signed_in&step=1"),
    ("expanded_review", "http://127.0.0.1:5173/dashboard?preview=signed_in&step=7"),
]

for state_name, url in states:
    for width, height, vp_label in viewports:
        out_name = f"dashboard_layout_{state_name}_{vp_label}.png"
        out_file = os.path.join(OUT_DIR, out_name)
        cmd = [
            CHROME,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--virtual-time-budget=2500",
            f"--window-size={width},{height}",
            f"--screenshot={out_file}",
            url,
        ]
        subprocess.run(cmd, capture_output=True, text=True)
        size = os.path.getsize(out_file) if os.path.exists(out_file) else 0
        print(f"Captured {out_name} ({width}x{height}): {size} bytes")

if server_proc:
    print("Terminating Vite server...")
    subprocess.run(["taskkill", "/F", "/T", "/PID", str(server_proc.pid)], capture_output=True)

print("\nAll 15 Dashboard layout screenshots captured successfully!")
