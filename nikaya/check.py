import json, glob, os, re, sys

base = os.path.dirname(os.path.abspath(__file__))


def fail(msg):
    print(f"CHECK_FAIL: {msg}")
    sys.exit(1)


def norm_pali(s):
    s = (s or "").strip()
    for ch in ("“", "”", "‘", "’"):
        s = s.replace(ch, "")
    return re.sub(r"\s+", " ", s).strip()


files = sorted(glob.glob(os.path.join(base, "[0-9][0-9][0-9][0-9]-[0-9][0-9][0-9][0-9].json")))
if not files:
    fail("no chunk files")

with open(os.path.join(base, "order.json"), "r", encoding="utf-8") as f:
    order = json.load(f)
if not isinstance(order, list):
    fail("order.json is not a list")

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
        seq = item["seq"]
        if seq < 1 or seq > len(order):
            fail(f"seq {seq}: out of order.json range (1..{len(order)})")
        ord_item = order[seq - 1]
        if ord_item.get("seq") != seq:
            fail(f"seq {seq}: order.json seq mismatch ({ord_item.get('seq')!r})")
        for key in ("id", "part", "parts", "segStart", "segEnd"):
            if item.get(key) != ord_item.get(key):
                fail(f"seq {seq}: order.json mismatch {key}: item={item.get(key)!r} order={ord_item.get(key)!r}")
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
        if re.search(r"원문의\s*반복\s*생략|생략\s*부호|반복\s*생략\s*부호", item["body"]):
            fail(f"seq {seq}: meta explanation inserted in body (keep …pe… as-is, no explanatory note)")
        body_no_p = re.sub(r"\[P\].*?\[/P\]", "", item["body"], flags=re.S)
        if "…pe…" in body_no_p or re.search(r"\bpe\b", body_no_p):
            fail(f"seq {seq}: pe notation in Korean body (use …… in body, …pe… only inside [P])")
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
            ss, se = item.get("segStart", ""), item.get("segEnd", "")
            if not ss or not se:
                fail(f"seq {item['seq']}: missing segStart/segEnd (required for lossless check)")
            grp = re.match(r"^(dn|mn|sn|an)", item["id"])
            if not grp:
                fail(f"seq {item['seq']}: unknown nikaya id {item['id']!r}")
            raw_path = os.path.join(base, "raw", grp.group(1), item["id"] + ".json")
            if not os.path.exists(raw_path):
                fail(f"seq {item['seq']}: raw file not found: {raw_path}")
            with open(raw_path, encoding="utf-8") as rf:
                raw_segs = json.load(rf).get("segs", [])
            ids = [s[0] for s in raw_segs]
            if ss not in ids or se not in ids:
                fail(f"seq {item['seq']}: segStart/segEnd ({ss}~{se}) not found in {item['id']}.json")
            i0, i1 = ids.index(ss), ids.index(se)
            if i1 < i0:
                fail(f"seq {item['seq']}: segEnd before segStart")
            pali_by_id = {s[0]: (s[1] if len(s) > 1 else "") for s in raw_segs}
            paras_all = [p.strip() for p in body.split("\n") if p.strip()]
            b_paras = [p for p in paras_all if p.startswith("[B:")]
            p_paras = [p for p in paras_all if p.startswith("[P]")]
            if len(b_paras) != len(p_paras):
                fail(f"seq {item['seq']}: [B]/[P] count mismatch ({len(b_paras)} vs {len(p_paras)})")
            prev_b_idx = -1
            prev_p_end = -1
            for j, p_txt in enumerate(paras_all):
                if not p_txt.startswith("[B:"):
                    continue
                bm = re.match(r"^\[B:([^\]]+)\](.*)\[/B\]$", p_txt, re.S)
                if not bm:
                    fail(f"seq {item['seq']}: malformed [B] paragraph: {p_txt[:40]}")
                sid = bm.group(1)
                if sid not in ids:
                    fail(f"seq {item['seq']}: [B] segment {sid} not found in {item['id']}.json")
                if not (i0 <= ids.index(sid) <= i1):
                    fail(f"seq {item['seq']}: [B] segment {sid} outside {ss}~{se}")
                if j + 1 >= len(paras_all) or not paras_all[j + 1].startswith("[P]"):
                    fail(f"seq {item['seq']}: [B:{sid}] must be followed by [P]")
                pm = re.match(r"^\[P\](.*)\[/P\]$", paras_all[j + 1], re.S)
                if not pm:
                    fail(f"seq {item['seq']}: malformed [P] paragraph for {sid}")
                p_norm = norm_pali(pm.group(1))
                # 덩어리 박스: 앞머리 원문 생략 표기(…pe…)는 허용하고,
                # 나머지는 [B] 세그먼트부터 이어지는 연속 세그먼트 팔리어 합본과 일치해야 한다.
                p_norm = re.sub(r"^(?:…|\.\.\.)\s*pe\s*(?:…|\.\.\.)\s*", "", p_norm)
                si = ids.index(sid)
                if si <= prev_b_idx:
                    fail(f"seq {item['seq']}: [B] segment ids not in increasing order at {sid}")
                if si <= prev_p_end:
                    fail(f"seq {item['seq']}: [P] segment overlap at {sid} (segment already covered by previous box)")
                prev_b_idx = si
                joined = ""
                p_ok = False
                p_end = si
                for k in range(si, i1 + 1):
                    seg_pali = norm_pali(pali_by_id.get(ids[k], ""))
                    joined = f"{joined} {seg_pali}".strip() if seg_pali else joined
                    if joined == p_norm:
                        p_ok = True
                        p_end = k
                        break
                    if len(joined) > len(p_norm):
                        break
                if not p_ok:
                    fail(f"seq {item['seq']}: [P] pali mismatch for {sid}")
                prev_p_end = p_end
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
