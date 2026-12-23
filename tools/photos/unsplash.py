"""Search and download Unsplash photos (official API; key is injected by the network proxy).
Usage: python3 unsplash.py OUTDIR "query one" "query two" ...   -> saves best portrait photo per query
Writes OUTDIR/credits.json. Skips photo ids listed in social/photos_used.json (no reuse within 3 weeks)."""
import sys, json, os, urllib.request, urllib.parse, datetime
H={"Authorization":"Client-ID proxy","Accept-Version":"v1"}
def get(url):
    return json.load(urllib.request.urlopen(urllib.request.Request(url,headers=H),timeout=30))
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
used_path=os.path.join(os.path.dirname(__file__),"../../social/photos_used.json")
used=json.load(open(used_path)) if os.path.exists(used_path) else {}
cut=(datetime.date.today()-datetime.timedelta(days=21)).isoformat()
recent={k for k,v in used.items() if v>=cut}
credits=[]
for i,q in enumerate(sys.argv[2:]):
    r=get("https://api.unsplash.com/search/photos?"+urllib.parse.urlencode({"query":q,"per_page":15,"orientation":"portrait","content_filter":"high"}))
    pick=next((p for p in r["results"] if p["id"] not in recent and not p.get("premium")),None)
    if not pick: print("none for",q); continue
    get(pick["links"]["download_location"])  # required by Unsplash guidelines
    fn=os.path.join(out,f"{i:02d}_{pick['id']}.jpg")
    urllib.request.urlretrieve(pick["urls"]["raw"]+"&w=2160&q=85&fm=jpg",fn)
    used[pick["id"]]=datetime.date.today().isoformat(); recent.add(pick["id"])
    credits.append({"query":q,"file":fn,"id":pick["id"],"by":pick["user"]["name"],"alt":pick.get("alt_description")})
    print(fn,"|",pick.get("alt_description"),"|",pick["user"]["name"])
json.dump(credits,open(os.path.join(out,"credits.json"),"w"),indent=1)
json.dump(used,open(used_path,"w"),indent=1)
