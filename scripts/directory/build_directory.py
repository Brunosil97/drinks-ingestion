"""Reference builder for the UK pub directory (spike, 25 December 2026; rules revised 26 December).

This list is NOT every UK pub. About a third of the pubs it misses are in neither source. Measure a new build
against the chains' own venue lists before loading it, and never merge OpenStreetMap in (ODbL is share-alike).

  python build_directory.py extract  --release 2026-12-16.0 --work ./work   # Overture, about 1 GB of memory
  python build_directory.py hygiene  --work ./work                          # food hygiene records, polite rate
  python build_directory.py merge    --work ./work --out directory.csv

Needs: pyarrow, duckdb. No keys. Sources and licences:
  Overture Maps places (CDLA-Permissive-2.0, Apache-2.0 for Foursquare rows, CC0)
  Food Standards Agency hygiene ratings (Open Government Licence v3.0)
"""
import argparse, collections, csv, difflib, json, math, os, re, time, urllib.request

UK = dict(west=-8.7, east=1.8, south=49.8, north=60.9)
PUB_TYPES = ("pub", "gastropub", "irish_pub")
FHRS_TYPES = {7843: "pub", 1: "other", 7842: "other", 7841: "other"}
STOP = set("the pub bar inn and at restaurant hotel jd wetherspoon wetherspoons greene king london ltd limited of tavern hungry horse chef brewer".split())
PUB_WORD = re.compile(r"\b(inn|arms|tavern|pub|public house|ph|head|crown|lion|swan|plough|bell|oak|ship|horse|alehouse|taproom|tap|brewery|bull|anchor|george|railway|wheatsheaf)\b", re.I)
CELL = 0.003
# Names that only look like pubs in the hygiene register, which files clubs and bars under the same type.
CLUB = re.compile(r"\b(clubs?|legion|social|wmc|w m c|institute|welfare|association|assoc|society|masonic|golf|cricket|rugby|football|bowl\w*|tennis|yacht|sailing|sports?|leisure|centre|center|holiday|caravan|theatre|cinema|casino|nightclub|night club|hall|school|church|community|cafe|coffee|pizz\w*|grill|kitchen|catering|events?|hospital|stadium|arena|lounge|cocktails?|wine|gin|student\w*|union|university|airport|bingo|karaoke|snooker|pool|shisha|festival|mobile|function)\b", re.I)
MEMBERS = re.compile(r"\b(clubs?|legion|wmc|w m c|association|assoc|institute|welfare|society|masonic|social cent(re|er))\b", re.I)
BRAND_ONLY = re.compile(r"^\W*(the )?(j\s?d )?(weathers?poons?|wetherspoons?|hungry horse|greene king|chef (and|&) brewer|farmhouse inns)( (plc|ltd|limited))?\W*$", re.I)
PUB_STRICT = re.compile(r"\b(inn|arms|tavern|pub|public house|ph|p h|alehouse|ale house|freehouse|free house|taproom|micropub|brewhouse|brew house|brewery tap)\b", re.I)
PUB_SIGN = re.compile(r"\b(heads?|crown|lion|swan|plough|bells?|oak|ship|horses?|tap|bull|anchor|george|railway|wheatsheaf|hart|fox|hounds|stag|dog|duck|cock|bear|boar|greyhound|star|sun|moon|castle|bridge|mill|farmers?|royal|queens?|kings?|prince\w*|duke|earl|lord|lady|marquis|victoria|albert|nelson|wellington|coach|wagon|waggon|jolly|barrels?|cask|keys|chequers|beehive|bee hive|globe|rose|vine|yew|ash|elm|hop|barley|malt\w*|brewers?|masons?|bricklayers|carpenters|blacksmiths?|smithy|cricketers|shepherds?|travellers|new|old|white|black|red|green|blue|golden|angel|cross|feathers|fleece|lamb|ram|goat|raven|eagle|falcon|pheasants?|partridge|peacock|pelican|unicorn|griffin|dragon|mermaid|dolphin|volunteer|rifle\w*|soldier\w*|sailor\w*|commercial|station|market|junction|navigation|boat|wharf|lock)\b", re.I)
NAME_NOISE = set("the pub bar inn and at restaurant hotel jd wetherspoon wetherspoons ltd limited of tavern public house ph greene king".split())


def extract(a):
    import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq
    kw = dict(anonymous=True, region="us-west-2")
    if os.environ.get("HTTPS_PROXY"): kw["proxy_options"] = os.environ["HTTPS_PROXY"]
    if os.environ.get("SSL_CERT_FILE"): kw["tls_ca_file_path"] = os.environ["SSL_CERT_FILE"]
    d = ds.dataset(f"overturemaps-us-west-2/release/{a.release}/theme=places/type=place/", filesystem=fs.S3FileSystem(**kw), format="parquet")
    f = ((ds.field("bbox", "xmin") > UK["west"]) & (ds.field("bbox", "xmin") < UK["east"])
         & (ds.field("bbox", "ymin") > UK["south"]) & (ds.field("bbox", "ymin") < UK["north"]))
    t = d.to_table(columns=["id", "bbox", "names", "taxonomy", "confidence", "operating_status", "websites", "addresses"], filter=f)
    pq.write_table(t, f"{a.work}/uk.parquet"); print("places in the UK box", t.num_rows)


def hygiene(a):
    def page(kind, n):
        url = f"https://api.ratings.food.gov.uk/Establishments?businessTypeId={kind}&pageSize=5000&pageNumber={n}"
        for wait in (0, 10, 30, 60):
            time.sleep(wait)
            try:
                r = urllib.request.Request(url, headers={"x-api-version": "2", "accept": "application/json", "User-Agent": "uk-pub-directory"})
                return json.load(urllib.request.urlopen(r, timeout=100))
            except Exception as e: err = e
        raise SystemExit(f"hygiene page failed, stop rather than load a partial list: {url} {err}")
    rows = []
    for kind, label in FHRS_TYPES.items():
        n, total = 1, 1
        while n <= total:
            d = page(kind, n); total = d["meta"]["totalPages"]
            for e in d["establishments"]:
                g = e["geocode"] or {}
                rows.append([str(e["FHRSID"]), e["BusinessName"], e["PostCode"], g.get("latitude"), g.get("longitude"), label])
            n += 1; time.sleep(1)
    json.dump(rows, open(f"{a.work}/fhrs.json", "w")); print("hygiene records", len(rows))


def toks(name):
    name = re.sub(r"['’]", "", (name or "").lower())
    words = re.findall(r"[a-z0-9]+", re.sub(r"\b(public house|p\.?\s?h)\b", " ", name)) or re.findall(r"[a-z0-9]+", name)
    return frozenset(w for w in words if w not in STOP) or frozenset(words)

def sim(a, b):
    if not a or not b: return 0
    if a <= b or b <= a: return 1
    return max(len(a & b) / min(len(a), len(b)), difflib.SequenceMatcher(None, " ".join(sorted(a)), " ".join(sorted(b))).ratio())

def name_kind(name):
    if CLUB.search(name): return "club"
    if PUB_STRICT.search(name): return "strict"
    if PUB_SIGN.search(name): return "sign"
    return "the" if re.match(r"the\s", name, re.I) else "plain"

def same_name(a, b, town=""):
    """Tighter than sim(), where one name containing the other is enough. For records with no pub type to back them up."""
    def key(n):
        w = re.findall(r"[a-z0-9]+", re.sub(r"['’`]", "", (n or "").lower().replace("&", " and ")))
        return frozenset(x for x in w if x not in NAME_NOISE) or frozenset(w)
    a, b, t = key(a), key(b), frozenset(re.findall(r"[a-z0-9]+", (town or "").lower()))
    if a == b or (a - t and a - t == b - t): return True
    return difflib.SequenceMatcher(None, " ".join(sorted(a)), " ".join(sorted(b))).ratio() >= .88

def metres(a, b, c, d): return 111320 * math.hypot(a - c, (b - d) * math.cos(math.radians(a)))
def pc(p): return re.sub(r"\s", "", (p or "").upper())

class Grid:
    def __init__(self, rows=()):
        self.g = collections.defaultdict(list)
        for r in rows: self.add(r)
    def add(self, r): self.g[(int(r["lat"] // CELL), int(r["lng"] // CELL))].append(r)
    def near(self, lat, lng, radius):
        i, j = int(lat // CELL), int(lng // CELL)
        for x in range(i - 1, i + 2):
            for y in range(j - 2, j + 3):
                for r in self.g.get((x, y), ()):
                    d = metres(lat, lng, r["lat"], r["lng"])
                    if d <= radius: yield d, r


def merge(a):
    import duckdb
    db = duckdb.connect()
    def places(where):
        q = db.execute(f"""
          select id, names.primary n, (bbox.ymin+bbox.ymax)/2 lat, (bbox.xmin+bbox.xmax)/2 lng, confidence c,
                 addresses[1].postcode p, addresses[1].locality l, addresses[1].freeform ad, websites[1] w, taxonomy.primary t
          from '{a.work}/uk.parquet'
          where {where} and coalesce(operating_status,'') <> 'permanently_closed' and names.primary is not null
            and addresses[1].country = 'GB' order by confidence desc, id""").fetchall()
        return [dict(overture_id=r[0], name=r[1], lat=r[2], lng=r[3], conf=r[4] or 0, postcode=r[5], locality=r[6], address=r[7], website=r[8], type=r[9], t=toks(r[1]), fhrs_id=None) for r in q]
    ov = places(f"taxonomy.primary in {PUB_TYPES}")
    # Real pubs Overture files as restaurants, hotels, bars or inns. Only used with something to back them up.
    related = places(f"""taxonomy.primary not in {PUB_TYPES} and confidence >= .95
      and (list_contains(taxonomy.hierarchy, 'food_and_drink') or list_contains(taxonomy.hierarchy, 'lodging'))""")
    # 1. Overture's own repeats
    g, uniq = Grid(), []
    for r in ov:
        if any(sim(r["t"], o["t"]) >= .8 for _, o in g.near(r["lat"], r["lng"], 150)): continue
        uniq.append(r); g.add(r)
    # 2. confirm against hygiene records: pubs first, then restaurants, hotels and other catering
    H = [dict(id=str(x[0]), name=x[1], postcode=x[2], lat=float(x[3]) if x[3] else None, lng=float(x[4]) if x[4] else None, kind=x[5], t=toks(x[1])) for x in json.load(open(f"{a.work}/fhrs.json"))]
    byid = {h["id"]: h for h in H}
    look = {}
    for kind in ("pub", "other"):
        hs = [h for h in H if h["kind"] == kind]; by = collections.defaultdict(list)
        for h in hs:
            if pc(h["postcode"]): by[pc(h["postcode"])].append(h)
        look[kind] = (by, Grid(h for h in hs if h["lat"] is not None))
    def find(r, kind, s_pc, s_geo):
        by, geo = look[kind]
        best = max(((sim(r["t"], h["t"]), h["id"]) for h in by.get(pc(r["postcode"]), ())), default=(0, None))
        if best[0] >= s_pc: return best[1]
        best = max(((sim(r["t"], h["t"]), -d, h["id"]) for d, h in geo.near(r["lat"], r["lng"], 150)), default=(0, 0, None))
        return best[2] if best[0] >= s_geo else None
    for r in uniq: r["fhrs_id"] = find(r, "pub", .6, .75) or find(r, "other", .7, .8)
    # 3. one row per hygiene ID. Overture repeats a pub with pins up to 25 km apart: keep the pin nearest the
    #    hygiene point, and use the hygiene point itself when even the best pin is over 500 m away.
    groups = collections.defaultdict(list)
    for r in uniq:
        if r["fhrs_id"]: groups[r["fhrs_id"]].append(r)
    rows, moved = [], 0
    for k, rs in groups.items():
        h = byid[k]
        if h["lat"] is not None:
            rs.sort(key=lambda r: metres(h["lat"], h["lng"], r["lat"], r["lng"])); r = dict(rs[0])
            if metres(h["lat"], h["lng"], r["lat"], r["lng"]) > 500: r["lat"], r["lng"] = h["lat"], h["lng"]; moved += 1
        else: r = dict(rs[0])
        r["confidence"] = "confirmed"; r["basis"] = "pub+hygiene"; rows.append(r)
    # 3b. a hygiene pub record with a same-name Overture place filed under a related type
    near_related, taken = Grid(related), set()
    for h in H:
        if h["kind"] != "pub" or h["id"] in groups or h["lat"] is None: continue
        c = [(d, r["overture_id"], r) for d, r in near_related.near(h["lat"], h["lng"], 250) if r["overture_id"] not in taken and same_name(h["name"], r["name"], r["locality"])]
        if not c: continue
        r = min(c)[2]; kind = name_kind(r["name"])
        if kind == "club" or (kind == "plain" and r["type"] not in ("restaurant", "inn")): continue
        taken.add(r["overture_id"]); groups[h["id"]].append(r)
        rows.append(dict(r, fhrs_id=h["id"], confidence="confirmed", basis="related+hygiene"))
    # 3c. no hygiene match, but Overture is sure. Skip one standing where a listed pub is: usually its old name.
    #     This replaced "no other hygiene pub in the postcode", which dropped pubs for having a neighbour.
    spot, strong = Grid(rows), []
    for r in [r for r in uniq if not r["fhrs_id"]] + [r for r in related if r["type"] == "inn" and r["overture_id"] not in taken]:
        inn = r["type"] == "inn"; kind = name_kind(r["name"])
        if MEMBERS.search(r["name"]) or (inn and kind not in ("strict", "sign")) or r["conf"] < (.95 if inn else .99): continue
        if any(True for _ in spot.near(r["lat"], r["lng"], 40 if kind == "plain" else 15)): continue
        strong.append(dict(r, confidence="strong" if inn else "likely", basis="inn" if inn else "pub")); spot.add(r)
    rows += strong
    only = [h for h in H if h["kind"] == "pub" and h["id"] not in groups and h["lat"] is not None and PUB_WORD.search(h["name"])
            and not MEMBERS.search(h["name"])]
    rows += [dict(overture_id=None, fhrs_id=h["id"], name=h["name"], lat=h["lat"], lng=h["lng"], postcode=h["postcode"], locality=None, address=None, website=None, t=h["t"], confidence="hygiene_only", basis="hygiene") for h in only]
    # 4. last pass for repeats
    g, out = Grid(), []
    for r in rows:
        if any(sim(r["t"], o["t"]) >= .75 for _, o in g.near(r["lat"], r["lng"], 100)): continue
        out.append(r); g.add(r)
    # 5. "Wetherspoon" is a brand, not a name, and would never match the chain's own list. Take the hygiene name
    #    when exactly one unused pub record shares the postcode.
    used, renamed = {r["fhrs_id"] for r in out}, 0
    for r in out:
        if not BRAND_ONLY.search(r["name"]): continue
        own = byid.get(r["fhrs_id"]); c = [own] if own else [h for h in look["pub"][0].get(pc(r["postcode"]), ()) if h["id"] not in used]
        c = [h for h in c if not BRAND_ONLY.search(h["name"]) and not MEMBERS.search(h["name"])]
        if len(c) == 1: r["name"], r["fhrs_id"] = c[0]["name"], c[0]["id"]; used.add(c[0]["id"]); renamed += 1
    print("brand-only names", sum(bool(BRAND_ONLY.search(r["name"])) for r in out) + renamed, "of which renamed", renamed)
    cols = ["name", "lat", "lng", "address", "locality", "postcode", "website", "confidence", "overture_id", "fhrs_id", "basis"]
    with open(a.out, "w", newline="") as f:
        w = csv.DictWriter(f, cols, extrasaction="ignore"); w.writeheader(); w.writerows(out)
    print(dict(overture=len(ov), unique=len(uniq), confirmed=len(groups), strong=len(strong), hygiene_only=len(only), pins_moved=moved, final=len(out)),
          collections.Counter(r["confidence"] for r in out), collections.Counter(r["basis"] for r in out))


if __name__ == "__main__":
    p = argparse.ArgumentParser(); p.add_argument("step", choices=["extract", "hygiene", "merge"])
    p.add_argument("--work", default="work"); p.add_argument("--release"); p.add_argument("--out", default="directory.csv")
    a = p.parse_args(); os.makedirs(a.work, exist_ok=True); globals()[a.step](a)
