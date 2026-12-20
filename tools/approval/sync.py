"""Apply approval statuses to the publishing schedule.
Usage: python3 sync.py <schedule.json> <approvals.jsonl>
approvals.jsonl: one JSON object per line, {"id": <post id>, "data": {"status": ..., "note": ...}} (as db_list prints).
Sets "hold": true on every entry whose approval status is "changes", removes it otherwise.
Prints a JSON summary: changed (bool), held ids, needs_revision [{id, date, slot, note}].
"""
import json, sys
sched_path, appr_path = sys.argv[1], sys.argv[2]
d = json.load(open(sched_path))
appr = {}
for line in open(appr_path):
    line = line.strip()
    if not line.startswith("{"):
        continue
    o = json.loads(line)
    if "id" in o and isinstance(o.get("data"), dict):
        appr[o["id"]] = o["data"]
changed, held, todo = False, [], []
for p in d["posts"]:
    st = appr.get(p["id"], {}).get("status", "pending")
    want = st == "changes"
    if want != bool(p.get("hold")):
        changed = True
        if want: p["hold"] = True
        else: p.pop("hold", None)
    if want:
        held.append(p["id"])
        todo.append({"id": p["id"], "date": p["date"], "slot": p["slot"], "note": appr[p["id"]].get("note", "")})
if changed:
    json.dump(d, open(sched_path, "w"), indent=2, ensure_ascii=False)
    open(sched_path, "a").write("\n")
print(json.dumps({"changed": changed, "held": held, "needs_revision": todo}, indent=1))
