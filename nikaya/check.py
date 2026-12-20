import json, glob, os, re, sys

base = os.path.dirname(os.path.abspath(__file__))
files = sorted(glob.glob(os.path.join(base, "[0-9][0-9][0-9][0-9]-[0-9][0-9][0-9][0-9].json")))
if not files:
    print("CHECK_FAIL: no chunk files"); sys.exit(1)

req_keys = {"seq", "id", "part", "parts", "group", "title", "sub", "body", "by", "date"}
expected_seq = 1
chunks = []
last_id = ""

for fp in files:
    fn = os.path.basename(fp)
    m = re.match(r"^(\d{4})-(\d{4})\.json$", fn)
    assert m, f"bad filename: {fn}"
    f_start, f_end = int(m.group(1)), int(m.group(2))
    assert (f_end - f_start) == 4 and f_start % 5 == 1, f"chunk must be 5-item range: {fn}"
    with open(fp, "r", encoding="utf-8") as f:
        arr = json.load(f)
    assert isinstance(arr, list) and 1 <= len(arr) <= 5, f"bad item count in {fn}"
    for item in arr:
        missing = req_keys - set(item.keys())
        assert not missing, f"missing keys {missing} in {fn}"
        assert item["seq"] == expected_seq, f"seq gap/dup: expected {expected_seq}, got {item['seq']}"
        assert f_start <= item["seq"] <= f_end, f"seq {item['seq']} out of file range {fn}"
        assert len(item["body"].strip()) >= 100, f"body too short at seq {expected_seq}"
        assert len(re.findall(r"\[B:[^\]]+\]", item["body"])) == len(re.findall(r"\[/B\]", item["body"])), f"unmatched [B] tag at seq {expected_seq}"
        assert item["body"].count("[P]") == item["body"].count("[/P]"), f"unmatched [P] tag at seq {expected_seq}"
        assert len(re.findall(r"\[Q:[^\]]+\]", item["body"])) == len(re.findall(r"\[/Q\]", item["body"])), f"unmatched [Q] tag at seq {expected_seq}"
        paras = [p.strip() for p in item["body"].split("\n") if p.strip()]
        for idx_p, p_txt in enumerate(paras):
            for tag_open, tag_close in ((r"\[Q:[^\]]+\]", "[/Q]"), (r"\[B:[^\]]+\]", "[/B]"), (r"\[P\]", "[/P]")):
                has_o = bool(re.search(tag_open, p_txt))
                has_c = (tag_close in p_txt)
                assert has_o == has_c, f"multiline or broken {tag_close} tag at seq {expected_seq}: {p_txt[:30]}"
            if idx_p > 0 and re.search(r"(부처님|세존|여래)(께서|은|는|이)", paras[idx_p - 1]) and not re.search(r"(여쭈|아뢰|물었|청하)", paras[idx_p - 1]) and p_txt.startswith("“"):
                assert p_txt.startswith("[B:"), f"missing [B] marker on Buddha speech at seq {expected_seq}: {p_txt[:30]}"
            if re.search(r"\[B:[^\]]+\]", p_txt):
                assert idx_p + 1 < len(paras) and paras[idx_p + 1].startswith("[P]") and paras[idx_p + 1].endswith("[/P]"), f"[B] must be followed by [P] at seq {expected_seq}"
        assert not re.search(r"\[Q:\s*(부처님|세존|여래)", item["body"]), f"[Q] cannot have Buddha as questioner at seq {expected_seq}"
        q_pos = [m.start() for m in re.finditer(r"\[Q:[^\]]+\]", item["body"])]
        for qi, qp in enumerate(q_pos):
            q_end = q_pos[qi + 1] if qi + 1 < len(q_pos) else len(item["body"])
            assert re.search(r"\[B:[^\]]+\]", item["body"][qp:q_end]), f"[Q] without following [B] answer at seq {expected_seq}"
        for bm in re.finditer(r"\[B:[^\]]+\](.*?)\[/B\]", item["body"], re.S):
            assert bm.group(1).count("“") == bm.group(1).count("”"), f"unbalanced quotes inside [B] at seq {expected_seq}"
        expected_seq += 1
        last_id = item["id"]
    chunks.append({"file": fn, "from": arr[0]["seq"], "to": arr[-1]["seq"], "count": len(arr)})

last_seq = expected_seq - 1
with open(os.path.join(base, "catalog.json"), "r", encoding="utf-8") as f:
    cat = json.load(f)
assert cat.get("lastSeq") == last_seq, f"catalog lastSeq mismatch: {cat.get('lastSeq')} != {last_seq}"
assert [{k: c[k] for k in ("file", "from", "to", "count")} for c in cat.get("chunks", [])] == chunks, "catalog chunks mismatch"

sidx_items = []
for fp in files:
    with open(fp, "r", encoding="utf-8") as f:
        for item in json.load(f):
            body = item["body"]
            qa_list = []
            qm_list = list(re.finditer(r"\[Q:([^|\]]+)\|([^\]]+)\](.*?)\[/Q\]", body, re.S))
            for qi, qm in enumerate(qm_list):
                q_end = qm_list[qi + 1].start() if qi + 1 < len(qm_list) else len(body)
                bm = re.search(r"\[B:[^\]]+\](.*?)\[/B\]", body[qm.end():q_end], re.S)
                qa_list.append({
                    "who": qm.group(1).strip(),
                    "topic": qm.group(2).strip(),
                    "q": re.sub(r"\s+", " ", qm.group(3)).strip()[:140],
                    "b": re.sub(r"\s+", " ", bm.group(1)).strip()[:180] if bm else ""
                })
            clean_txt = re.sub(r"\[P\].*?\[/P\]", " ", body, flags=re.S)
            clean_txt = re.sub(r"\[/?(?:Q|B)(?::[^\]]+)?\]", " ", clean_txt)
            clean_txt = re.sub(r"\s+", " ", clean_txt).strip()
            if item["seq"] >= 12:
                ss, se = item.get("segStart", ""), item.get("segEnd", "")
                if not ss or not se:
                    fail(f"seq {item['seq']}: missing segStart/segEnd (required for lossless check)")
                grp = re.match(r"^(dn|mn|sn|an)", item["id"])
                if grp:
                    raw_path = os.path.join(base, "raw", grp.group(1), item["id"] + ".json")
                    if os.path.exists(raw_path):
                        raw_segs = json.load(open(raw_path, encoding="utf-8")).get("segs", [])
                        ids = [s[0] for s in raw_segs]
                        if ss not in ids or se not in ids:
                            fail(f"seq {item['seq']}: segStart/segEnd ({ss}~{se}) not found in {item['id']}.json")
                        i0, i1 = ids.index(ss), ids.index(se)
                        if i1 < i0:
                            fail(f"seq {item['seq']}: segEnd before segStart")
                        en_len = sum(len(s[2]) for s in raw_segs[i0:i1+1] if len(s) > 2 and s[2])
                        if en_len >= 1200 and len(clean_txt) < en_len * 0.30:
                            fail(f"seq {item['seq']}: possible abridgement (ko={len(clean_txt)} < 30% of en={en_len})")
            sidx_items.append({
                "seq": item["seq"],
                "id": item["id"],
                "title": item["title"],
                "sub": item.get("sub", ""),
                "qa": qa_list,
                "txt": clean_txt
            })
sidx_path = os.path.join(base, "search-index.json")
with open(sidx_path, "w", encoding="utf-8") as f:
    json.dump({"lastSeq": last_seq, "rev": cat.get("rev", 1), "items": sidx_items}, f, ensure_ascii=False, separators=(",", ":"))
print(f"CHECK_PASS: {last_seq} items across {len(chunks)} chunk(s), lastId={last_id}, search-index={len(sidx_items)}")
