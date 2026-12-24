"""Fetch VELORA's public v4 assets and reject unexpected content."""
from pathlib import Path, PurePosixPath
import urllib.request
import json, hashlib

ORIGIN = "https://velora-fashion-studio.amit-9369.chatgpt.site/"
entries = json.loads(Path("assets-manifest.json").read_text())
for name, expected in entries.items():
    path = PurePosixPath(name)
    assert path.parts[0] == "assets" and not path.is_absolute() and ".." not in path.parts
    dest = Path(name)
    if dest.exists() and hashlib.sha256(dest.read_bytes()).hexdigest() == expected:
        continue
    with urllib.request.urlopen(urllib.request.Request(ORIGIN + name, headers={"User-Agent": "VELORA-portfolio-asset-fetch/1.0"}), timeout=45) as response:
        if response.url != ORIGIN + name:
            raise RuntimeError("Unexpected asset redirect: " + name)
        data = response.read(25 * 1024 * 1024 + 1)
    if len(data) > 25 * 1024 * 1024 or hashlib.sha256(data).hexdigest() != expected:
        raise RuntimeError("Asset integrity check failed: " + name)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)
print(f"Prepared {len(entries)} verified public demo assets.")
