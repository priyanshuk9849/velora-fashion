"""Verify every expected asset and mandatory web application source file."""
import hashlib, json
from pathlib import Path
entries = json.loads(Path("assets-manifest.json").read_text())
assert len(entries) == 22, len(entries)
for name, expected in entries.items():
    assert Path(name).is_file(), name
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest() == expected, name
for f in ["index.html", "style.css", "app.js", "catalog.js", "pose.js", "studio.js", "real-tryon.js"]:
    assert Path(f).is_file() and Path(f).stat().st_size > 0, f
print(f"Verified {len(entries)} visual, runtime and model assets and all seven source files.")
