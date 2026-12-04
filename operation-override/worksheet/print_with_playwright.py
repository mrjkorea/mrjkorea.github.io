import sys, time
from playwright.sync_api import sync_playwright
src, dest = sys.argv[1], sys.argv[2]
t=time.time()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/opt/google/chrome/chrome", headless=True, args=["--no-sandbox","--disable-dev-shm-usage"])
    pg = b.new_page()
    pg.goto("file://"+src, wait_until="load", timeout=300000)
    pg.evaluate("document.fonts.ready")
    pg.pdf(path=dest, prefer_css_page_size=True, print_background=True)
    b.close()
print("ok", time.time()-t)
