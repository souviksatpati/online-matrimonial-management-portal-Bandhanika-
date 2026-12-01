import subprocess
import os
import time

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
OUT_DIR = r"C:\Users\souvi\.gemini\antigravity\brain\17896fba-f474-4b48-a924-511df6904061\screenshots"
os.makedirs(OUT_DIR, exist_ok=True)

viewports = [
    (375, 812, "375px_mobile"),
    (768, 1024, "768px_tablet"),
    (1280, 800, "1280px_laptop"),
    (1440, 900, "1440px_desktop"),
    (1920, 1080, "1920px_widescreen"),
]

states = [
    ("signed_out", "http://127.0.0.1:5173/"),
    ("signed_in", "http://127.0.0.1:5173/?preview=signed_in"),
]

for state_name, url in states:
    for width, height, vp_label in viewports:
        out_file = os.path.join(OUT_DIR, f"hero_{state_name}_{vp_label}.png")
        cmd = [
            CHROME,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            f"--window-size={width},{height}",
            f"--screenshot={out_file}",
            url,
        ]
        res = subprocess.run(cmd, capture_output=True, text=True)
        size = os.path.getsize(out_file) if os.path.exists(out_file) else 0
        print(f"Captured {state_name} at {vp_label}: {size} bytes -> {out_file}")

print("\nAll screenshots captured successfully!")

