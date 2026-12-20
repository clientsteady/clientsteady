"""Build the ClientSteady content approval page from social/schedule.json.
Usage: python3 build_page.py <path to social folder> <out dir> "<client name>" "<approve-by YYYY-MM-DD>" [first date YYYY-MM-DD]
"""
import json, os, re, shutil, sys
from pathlib import Path
src, out = Path(sys.argv[1]), Path(sys.argv[2])
client = sys.argv[3] if len(sys.argv) > 3 else "ClientSteady"
due = sys.argv[4] if len(sys.argv) > 4 else ""
first = sys.argv[5] if len(sys.argv) > 5 else ""
(out / "media").mkdir(parents=True, exist_ok=True)
d = json.load(open(src / "schedule.json"))
files = sorted(os.listdir(src))
posts = []
for p in d["posts"]:
    if first and p["date"] < first:
        continue
    media = []
    for url in p["media"]:
        name = url.rsplit("/", 1)[-1]
        if name.endswith(".pdf"):  # LinkedIn document: show its slides
            stem = name.replace("_linkedin.pdf", "_")
            media += [f for f in files if f.startswith(stem) and f.endswith(".jpg")]
        else:
            media.append(name)
    for m in media:
        shutil.copy2(src / m, out / "media" / m)
    li = "linkedin" in p["platforms"] and not ({"instagram", "facebook"} & set(p["platforms"]))
    posts.append({
        "id": p["id"], "date": p["date"], "slot": p["slot"], "format": p["format"],
        "channel": "linkedin" if li else "igfb", "platforms": p["platforms"],
        "media": ["media/" + m for m in media],
        "ig": p.get("instagram_caption", ""), "fc": p.get("instagram_first_comment", ""),
        "fb": p.get("facebook_message", ""), "li": p.get("linkedin_text", ""),
        "title": p.get("document_title", ""), "hold": bool(p.get("hold")),
    })
data = json.dumps({"client": client, "due": due, "posts": posts}, ensure_ascii=False).replace("<", "\\u003c")
tpl = (Path(__file__).parent / "template.html").read_text()
(out / "index.html").write_text(tpl.replace("__DATA__", data).replace("__CLIENT__", client))
print(len(posts), "posts,", len(os.listdir(out / "media")), "media files")
