"""Fetch the pinned MPL-2.0 model weights and verify before publishing."""
import hashlib, json, pathlib, urllib.request, concurrent.futures, sys
manifest = pathlib.Path(__file__).resolve().parents[1] / "js/engine/bergamot/manifest.js"
data = json.loads(manifest.read_text().split("const RUWO_ASSETS = ",1)[1].strip().removesuffix(";"))
assets = [data["wasm"], *[a for pair in data["pairs"].values() for a in pair]]
dest = pathlib.Path(sys.argv[1]); dest.mkdir(parents=True, exist_ok=True)
def download(a):
    url="https://firefox-settings-attachments.cdn.mozilla.net/"+a["location"]
    path=dest/a["filename"]
    with urllib.request.urlopen(url, timeout=120) as response:
        payload=response.read()
    if len(payload)!=a["size"] or hashlib.sha256(payload).hexdigest()!=a["hash"]:
        raise RuntimeError("Integrity mismatch: "+a["filename"])
    path.write_bytes(payload)
    print(a["filename"],len(payload),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    list(pool.map(download,assets))
