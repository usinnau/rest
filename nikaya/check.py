# ⚠️ 임의 수정·추가·삭제 금지: 이 검사(check.py)와 규칙(SPEC.md)은 도반·길벗
# 어느 쪽도 임의로 수정·추가·삭제하지 않는다. 고치려면 연꽃님께 필히 요청해
# 승인받은 뒤에만 한다.
import json, glob, os, re, sys

base = os.path.dirname(os.path.abspath(__file__))


def fail(msg):
    print(f"CHECK_FAIL: {msg}")
    sys.exit(1)


def norm_pali(s):
    # 공백·따옴표 표기만 정규화하고, 글자·생략 표기는 그대로 비교한다.
    s = (s or "").strip()
    s = s.replace("“", '"').replace("”", '"').replace("‘", "'").replace("’", "'")
    return re.sub(r"\s+", " ", s).strip()


files = sorted(glob.glob(os.path.join(base, "[0-9][0-9][0-9][0-9]-[0-9][0-9][0-9][0-9].json")))
if not files:
    fail("no chunk files")

with open(os.path.join(base, "order.json"), "r", encoding="utf-8") as f:
    order = json.load(f)
if not isinstance(order, list):
    fail("order.json is not a list")

# --- order 감사: 나눔 기준(.0 소제목 + x.0.1 부모 제목) 재발 방지 ---
_raw_cache = {}
def _raw_segs(sid):
    if sid not in _raw_cache:
        grp = re.match(r"^(dn|mn|sn|an)", sid).group(1)
        with open(os.path.join(base, "raw", grp, sid + ".json"), encoding="utf-8") as rf:
            _raw_cache[sid] = json.load(rf).get("segs", [])
    return _raw_cache[sid]

_prev_end = {}
_sibling = {}
for _o in order:
    if not (_o.get("headingEn") or "").strip():
        fail(f"order seq {_o['seq']}: headingEn is empty (fill per SPEC empty-heading rule)")
    if "*" in (_o.get("headingEn") or ""):
        fail(f"order seq {_o['seq']}: asterisk in headingEn (TTS may read symbols aloud)")
    _segs = _raw_segs(_o["id"])
    _ids = [x[0] for x in _segs]
    if _o["segStart"] not in _ids or _o["segEnd"] not in _ids:
        fail(f"order seq {_o['seq']}: segStart/segEnd not in raw {_o['id']}")
    _a, _b = _ids.index(_o["segStart"]), _ids.index(_o["segEnd"])
    # 커버리지: 경전별로 구간이 겹침·누락 없이 이어져야 한다
    _expect = _prev_end.get(_o["id"], -1) + 1
    if _a != _expect:
        fail(f"order seq {_o['seq']}: coverage gap/overlap in {_o['id']} (start index {_a}, expected {_expect})")
    _prev_end[_o["id"]] = _b
    # 편 안에 시작점(앞 3세그먼트 제목 묶음) 외 제목 세그먼트 금지
    for _i in range(_a + 3, _b + 1):
        _sid, _en = _segs[_i][0], (_segs[_i][2] if len(_segs[_i]) > 2 else "") or ""
        if re.match(r"\d+(\.\d+)*\.\s", _en) and (_sid.endswith(".0") or re.search(r"\.0\.[12]$", _sid)):
            if _o["part"] == 1 and re.match(r"1\.\s", _en):
                continue  # 경전 첫 편 도입부 뒤 첫 장 제목
            if (_o["id"], _sid) in (("dn22", "dn22:3.0"), ("mn10", "mn10:6.0")):
                continue  # 1.1 호흡과 같은 편으로 확정된 1.2 자세
            fail(f"order seq {_o['seq']}: heading segment {_sid} ({_en}) inside part, split required")
    for _hm in re.finditer(r"(?:^|&\s*)(\d+(?:\.\d+)*)\.\s", _o.get("headingEn") or ""):
        _nums = tuple(map(int, _hm.group(1).split(".")))
        if len(_nums) >= 2:
            _sibling.setdefault((_o["id"], _nums[:-1]), set()).add(_nums[-1])
for _sid, _end in _prev_end.items():
    if _end != len(_raw_segs(_sid)) - 1:
        fail(f"order coverage: {_sid} does not reach last segment")
# 형제 번호 누락 금지 (예: 2.2·2.3은 있는데 2.1이 없음)
for (_sid, _parent), _kids in _sibling.items():
    if sorted(_kids) != list(range(1, max(_kids) + 1)):
        fail(f"order sibling heading missing in {_sid} parent {_parent}: {sorted(_kids)}")

req_keys = {"seq", "id", "part", "parts", "group", "title", "sub", "body", "segStart", "segEnd", "by", "date"}
GROUP_BY_PREFIX = {"dn": "디가 니까야", "mn": "맛지마 니까야", "sn": "상윳따 니까야", "an": "앙굿따라 니까야"}
_title_by_id = {}
try:
    with open(os.path.join(base, "glossary.json"), encoding="utf-8") as _gf:
        _glossary_titles = json.load(_gf).get("titles", {})
except Exception:
    _glossary_titles = {}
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
        extra = set(item.keys()) - req_keys
        assert not extra, f"extra keys {extra} in {fn} (fixed 12-key schema)"
        if item.get("by") not in ("doban", "gilbeot"):
            fail(f"seq {item.get('seq')}: by must be doban or gilbeot, got {item.get('by')!r}")
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", item.get("date") or ""):
            fail(f"seq {item.get('seq')}: date must be YYYY-MM-DD, got {item.get('date')!r}")
        _prefix = re.match(r"^(dn|mn|sn|an)", item.get("id") or "")
        if not _prefix or item.get("group") != GROUP_BY_PREFIX[_prefix.group(1)]:
            fail(f"seq {item.get('seq')}: group {item.get('group')!r} does not match id {item.get('id')!r}")
        if not (item.get("title") or "").strip() or not (item.get("sub") or "").strip():
            fail(f"seq {item.get('seq')}: title/sub must not be empty")
        if re.match(r"제\d+장", item.get("sub", "")):
            fail(f"seq {item['seq']}: sub must not start with chapter number: {item['sub']!r}")
        if item["id"] in _title_by_id and _title_by_id[item["id"]] != item["title"]:
            fail(f"seq {item['seq']}: title changed within {item['id']}: {item['title']!r} != {_title_by_id[item['id']]!r}")
        _title_by_id[item["id"]] = item["title"]
        _gt = _glossary_titles.get(item["id"])
        if _gt and _gt != item["title"]:
            fail(f"seq {item['seq']}: title must match glossary titles[{item['id']!r}]: {item['title']!r} != {_gt!r}")
        _body = item.get("body") or ""
        if _body != _body.strip() or "\n\n\n" in _body or re.search(r" \n", _body):
            fail(f"seq {item['seq']}: body leading/trailing space or double blank line")
        if '"' in _body or "'" in _body:
            fail(f"seq {item['seq']}: straight quotes forbidden, use curly quotes")
        _body_no_tags = re.sub(r"\[[^\]]+\]", "", _body)
        if re.search(r"[#<>~^_=+|\\]", _body_no_tags):
            fail(f"seq {item['seq']}: symbol in body (TTS may read symbols aloud)")
        for _d in re.finditer(r"\d+", _body_no_tags):
            _ctx = _body_no_tags[max(0, _d.start() - 2):_d.end() + 12]
            if not re.search(r"제" + _d.group(0) + r"경이 끝났다", _body_no_tags) and not re.match(r"(?:^|\n\n)" + _d.group(0) + r"\.\s", _body_no_tags[max(0, _d.start() - 2):]):
                fail(f"seq {item['seq']}: arabic numeral in body (use Korean numerals): {_d.group(0)}")
        for _qm in re.finditer(r"\[Q:([^|\]]+)\|([^\]]+)\]", _body):
            _who, _topic = _qm.group(1).strip(), _qm.group(2).strip()
            if not _who or not _topic or len(_topic) > 20 or re.search(r"[.!?。]", _topic):
                fail(f"seq {item['seq']}: [Q] who/topic rule broken: {_who!r}|{_topic!r}")
        _l_marks = list(re.finditer(r"\[L:(\d+)/(\d+)\|([^\]|]+)\]", _body))
        if _body.count("[L") != len(_l_marks):
            fail(f"seq {item.get('seq')}: malformed [L] list marker")
        if _l_marks:
            # 한 편에 나열이 여러 개일 수 있다: 1/N에서 새 나열이 시작된다
            _l_groups = []
            for _m in _l_marks:
                if int(_m.group(1)) == 1 or not _l_groups:
                    _l_groups.append([])
                _l_groups[-1].append(_m)
            for _g in _l_groups:
                _l_total = int(_g[0].group(2))
                if [int(m.group(1)) for m in _g] != list(range(1, _l_total + 1)) or any(int(m.group(2)) != _l_total for m in _g):
                    fail(f"seq {item.get('seq')}: [L] markers must run 1/N..N/N in order for each list")
                if len({m.group(3).strip() for m in _g}) != 1:
                    fail(f"seq {item.get('seq')}: [L] title must be the same list title for every item in a list")
            for _lm in _l_marks:
                _summary = _lm.group(3).strip()
                if not _summary or len(_summary) > 20 or re.search(r"[.!?。]", _summary):
                    fail(f"seq {item.get('seq')}: [L] summary must be a short phrase: {_summary!r}")
                if _lm.start() != 0 and _body[_lm.start() - 2:_lm.start()] != "\n\n":
                    fail(f"seq {item.get('seq')}: [L] marker must start a paragraph")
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
        _heads = [p for p in item["body"].split("\n\n") if re.match(r"\d+(\.\d+)*\.\s", p.strip())]
        if _heads:
            fail(f"seq {seq}: numbered heading line in body {_heads} (headings belong in title/sub only)")
        # 머리말(group·경전 번호·title·sub)과 겹치는 제목 줄을 본문 맨 앞에 반복 금지
        _title_core = re.split(r"\s*\(", item.get("title", ""))[0].strip()
        _sub_core = re.sub(r"^제\d+장\s*·\s*", "", item.get("sub", "")).strip()
        for _p in [x.strip() for x in item["body"].split("\n\n")[:3]]:
            _is_coll = bool(re.fullmatch(r"(디가|맛지마|상윳따|앙굿따라) 니까야 \d+", _p))
            _is_num = bool(re.fullmatch(r"\d+(?:\.\d+)*\.\s+.{1,70}", _p)) and (not _sub_core or _sub_core in _p or not _p.endswith(("다.", "요.")))
            _is_title = item.get("part") == 1 and len(_p) <= 60 and not _p.endswith((".", "다", "요")) and bool((_title_core and _title_core in _p) or "—" in _p)
            if _is_coll or _is_num or _is_title:
                fail(f"seq {seq}: heading line repeated at body start: {_p!r} (headings belong in group/title/sub only)")
            break
        assert len(item["body"].strip()) >= 30, f"body too short at seq {expected_seq}"  # 제목 줄 제외 후 짧은 편(예: seq11 99자) 허용, 축약은 길이 비율 검사가 담당
        assert len(re.findall(r"\[B:[^\]]+\]", item["body"])) == len(re.findall(r"\[/B\]", item["body"])), f"unmatched [B] tag at seq {expected_seq}"
        assert item["body"].count("[P]") == item["body"].count("[/P]"), f"unmatched [P] tag at seq {expected_seq}"
        assert len(re.findall(r"\[Q:[^\]]+\]", item["body"])) == len(re.findall(r"\[/Q\]", item["body"])), f"unmatched [Q] tag at seq {expected_seq}"
        paras = [p.strip() for p in item["body"].split("\n") if p.strip()]
        for idx_p, p_txt in enumerate(paras):
            for tag_open, tag_close in ((r"\[Q:[^\]]+\]", "[/Q]"), (r"\[B:[^\]]+\]", "[/B]"), (r"\[P\]", "[/P]")):
                has_o = bool(re.search(tag_open, p_txt))
                has_c = (tag_close in p_txt)
                assert has_o == has_c, f"multiline or broken {tag_close} tag at seq {expected_seq}: {p_txt[:30]}"
            if idx_p > 0 and re.search(r"(부처님|세존|여래)(께서|은|는|이)", paras[idx_p - 1]) and not re.search(r"(여쭈|아뢰|물었|청하|대답|답하|화답|말씀드)", paras[idx_p - 1]) and p_txt.startswith("“") and not re.search(r"^“\s*(?:그러하옵니다|그렇습니다|예|네)[,\s]*(?:세존이시여|부처님이시여|선서이시여)", p_txt):
                assert p_txt.startswith("[B:"), f"missing [B] marker on Buddha speech at seq {expected_seq}: {p_txt[:30]}"
            if re.search(r"\[B:[^\]]+\]", p_txt):
                assert idx_p + 1 < len(paras) and paras[idx_p + 1].startswith("[P]") and paras[idx_p + 1].endswith("[/P]"), f"[B] must be followed by [P] at seq {expected_seq}"
        if "*" in item.get("title", "") or "*" in item.get("sub", "") or "*" in item["body"]:
            fail(f"seq {seq}: asterisk in title/sub/body (TTS may read symbols aloud)")
        if re.search(r"원문의\s*반복\s*생략|생략\s*부호|반복\s*생략\s*부호", item["body"]):
            fail(f"seq {seq}: meta explanation inserted in body (keep …pe… as-is, no explanatory note)")
        body_no_p = re.sub(r"\[P\].*?\[/P\]", "", item["body"], flags=re.S)
        for _hm in re.finditer(r"([가-힣]+) ?\(([一-鿿]+)\)", item["title"]+" "+item["sub"]):
            if _hm.group(0) in ("마하수다사나경 (大善見王經)",): continue
            if len(_hm.group(1)) != len(_hm.group(2)): fail(f"seq {seq}: title hanja mismatch {_hm.group(0)!r}")
        if re.search(r"(제자은|승가은|부처은|아난다은)", body_no_p):
            fail(f"seq {seq}: particle error")
        for _hm in re.finditer(r"([가-힣]+)\(([一-鿿]+)\)", body_no_p):
            if _hm.group(0) in ("끄샤뜨리야(刹帝利)",):
                continue
            if len(_hm.group(1)) != len(_hm.group(2)):
                fail(f"seq {seq}: hanja reading length mismatch {_hm.group(0)!r}")
        dup = re.search(r"([가-힣]{2,})\s+\1\b", body_no_p)
        if dup:
            # 원전 자체의 반복(예: sādhu sādhu 찬탄)은 허용한다
            _segs = _raw_segs(item["id"])
            _ids = [x[0] for x in _segs]
            _a, _b = _ids.index(item["segStart"]), _ids.index(item["segEnd"])
            _pali = " ".join(x[1] for x in _segs[_a:_b + 1])
            if not re.search(r"([A-Za-zĀāĪīŪūṀṁṂṃṄṅÑñṬṭḌḍṆṇḶḷ]{2,})\s+\1\b", _pali):
                fail(f"seq {seq}: duplicated word in body: {dup.group(1)}")
        if "…pe…" in body_no_p or re.search(r"\bpe\b", body_no_p):
            fail(f"seq {seq}: pe notation in Korean body (use …… in body, …pe… only inside [P])")
        # 원문에 없는 말줄임은 축약이다: 우리말 말줄임 수가 원문 구간 생략 표시(…) 수보다 많으면 차단
        _kor_ell = body_no_p.count("……") + len(re.findall(r"(?<!…)…(?!…)", body_no_p))
        if _kor_ell:
            _segs = _raw_segs(item["id"])
            _ids = [x[0] for x in _segs]
            _a, _b = _ids.index(item["segStart"]), _ids.index(item["segEnd"])
            _raw_ell = " ".join(x[1] for x in _segs[_a:_b + 1]).count("…")
            if _kor_ell > _raw_ell:
                fail(f"seq {seq}: ellipsis in Korean body ({_kor_ell}) exceeds raw abbreviation marks ({_raw_ell}); translate in full")
        # 나열 항목 합침 차단 1: 평문 한 문단에 말줄임 2개 이상이면 항목 합침이다 ([B] 박스 안은 한 문단 원칙 예외)
        _paras_all = item["body"].split("\n\n")
        for _p in _paras_all:
            _ps = _p.strip()
            if _ps.startswith(("[B:", "[P]", "[Q:")):
                continue
            if _ps.count("……") >= 2:
                fail(f"seq {seq}: enumeration items merged in one paragraph ({_ps.count('……')} ellipses in one plain paragraph; one paragraph per item)")
        # 나열 항목 합침 차단 2: 'N 가지 요소를 갖추었다' 도입·맺음 사이 항목 문단 수 = N (도입 위치 무관, 열한 이상 포함)
        _NUM_KO = {"두": 2, "세": 3, "네": 4, "다섯": 5, "여섯": 6, "일곱": 7, "여덟": 8, "아홉": 9, "열": 10,
                   "열한": 11, "열두": 12, "열세": 13, "열네": 14, "열다섯": 15, "열여섯": 16, "열일곱": 17, "열여덟": 18, "열아홉": 19, "스물": 20}
        _NUM_PAT = "|".join(sorted(_NUM_KO, key=len, reverse=True))
        for _ii, _p in enumerate(_paras_all):
            _intro = re.fullmatch(r".+ (" + _NUM_PAT + r") 가지 요소를 갖추었다\.", _p.strip())
            if not _intro or " 이 " + _intro.group(1) + " 가지" in _p:
                continue
            _n = _NUM_KO[_intro.group(1)]
            _close = [i for i in range(_ii + 1, len(_paras_all))
                      if re.fullmatch(r".+ 이 " + _intro.group(1) + r" 가지 요소를 갖추었다\.", _paras_all[i].strip())]
            if _close and _close[0] - _ii - 1 != _n:
                fail(f"seq {seq}: enumeration items merged or missing ({_close[0] - _ii - 1} item paragraphs for {_n} elements; one paragraph per item)")
            # [L] 표시 빠뜨림 차단: 요소를 갖추었다 나열은 같은 전체 개수의 [L] 표시가 있어야 한다
            if _n not in {int(x) for x in re.findall(r"\[L:\d+/(\d+)\|", item["body"])}:
                fail(f"seq {seq}: [L] list markers missing for {_n}-element enumeration (add [L:1/{_n}|title]..[L:{_n}/{_n}|title])")
        # [L] 표시 빠뜨림 차단 2: 개수를 밝히지 않아도 같은 틀로 되풀이되는 평문 항목 문단은 나열이다
        # (예: '이렇게 어떤 이들은 … 설명합니다' 네 견해, '저는 … 자아를 받아들입니다' 세 자아)
        _plain = [p.strip() for p in _paras_all if not p.strip().startswith(("[B:", "[P]", "[Q:"))]
        for _frame in (r"이렇게 어떤 이들은 .+ 설명합니다\.", r"저는 .+를 받아들입니다\."):
            _hits = [p for p in _plain if re.search(_frame, p)]
            if len(_hits) >= 3 and len(set(_hits)) == len(_hits):
                _marked = [p for p in _hits if p.startswith("[L:")]
                if len(_marked) != len(_hits):
                    fail(f"seq {seq}: [L] list markers missing for {len(_hits)} parallel item paragraphs ({_frame!r}; add [L:1/{len(_hits)}|title]..[L:{len(_hits)}/{len(_hits)}|title])")
        # 부처님 질문 정형구(원문 따옴표 시작)가 박스 없이 평문으로 남으면 차단
        _segs = _raw_segs(item["id"]); _ids = [x[0] for x in _segs]
        _a, _b = _ids.index(item["segStart"]), _ids.index(item["segEnd"])
        _bids = set(re.findall(r"\[B:([^\]]+)\]", item["body"]))
        _box_exceptions = {"dn23:15.6"}  # 화자가 부처님이 아닌 꾸마라까사파 (2027-01-02 연꽃님 승인)
        for _s in _segs[_a:_b + 1]:
            if _s[0] in _box_exceptions:
                continue
            if re.match(r"^“(Taṁ kiṁ maññasi|Kiṁ pana te|Sakkā, mahārāja|Puccha, mahārāja|Tena hi, mahārāja, bhāsassū|Yassadāni tvaṁ|Api nu|kathaṁ gottosi|byākarohi dāni)", _s[1]) and _s[0] not in _bids:
                fail(f"seq {seq}: Buddha direct question {_s[0]} missing [B]+[P] box")
        # 문장 수 축약 차단: 영문 원문 문장 대비 우리말 문장이 크게 적으면 의심 (원문 생략 구간 제외)
        _eng = " ".join(x[2] for x in _segs[_a:_b + 1] if len(x) > 2)
        _raw_ell = " ".join(x[1] for x in _segs[_a:_b + 1]).count("…")
        _es = len(re.findall(r"[.!?](?:\s|$|’|”)", _eng))
        _body_plain = re.sub(r"\[/?[A-Z][^\]]*\]", " ", body_no_p)
        _ks = len(re.findall(r"[.!?](?:\s|$|”|’)", _body_plain))
        if _es >= 10 and _raw_ell == 0 and _ks < _es * 0.8:
            fail(f"seq {seq}: possible sentence abridgement (ko sentences {_ks} < 80% of en {_es})")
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
assert cat.get("lastId") == last_id, f"catalog lastId mismatch: {cat.get('lastId')} != {last_id}"
assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", cat.get("updated") or ""), "catalog updated must be YYYY-MM-DD"
assert isinstance(cat.get("rev"), int) and cat["rev"] >= 1, "catalog rev must be positive int"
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
            clean_txt = re.sub(r"\[L:\d+/\d+\|([^\]]+)\]", r" \1 ", clean_txt)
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
                # [P]는 [B] 세그먼트부터 이어지는 연속 세그먼트 팔리어 합본과
                # 공백·따옴표 정규화 후 정확히 일치해야 한다(앞머리 …pe…도 원문 세그먼트에 있어야 함).
                if len(bm.group(2)) > len(pm.group(1)) * 1.5:
                    fail(f"seq {item['seq']}: [B] translation much longer than [P] for {sid} (truncated [P]?)")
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
            def _is_heading_seg(_s):
                _loc = _s[0].split(":", 1)[-1]
                # 0.x = 모음·경전명, x.0 / x.0.1 / x.0.2 = 장·소제목 (머리말 정보로만 표시)
                return bool(re.fullmatch(r"0\.\d+", _loc) or re.search(r"\.0(?:\.[12])?$", _loc))
            en_len = sum(len(s[2]) for s in raw_segs[i0:i1+1] if len(s) > 2 and s[2] and not _is_heading_seg(s))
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
# --- 각주(notes.json) 안전장치: SPEC 6절 ---
# 편당 번역 각주 5개·사용자 각주 5개 초과, 같은 seq·word·occ(및 같은 편 같은 단어) 중복,
# 다른 편 같은 단어·같은 설명 중복, word가 본문에 없음/occ 초과를 차단한다.
_notes_path = os.path.join(base, "notes.json")
if not os.path.exists(_notes_path):
    fail("notes.json not found (각주 사전이 있어야 한다)")
with open(_notes_path, "r", encoding="utf-8") as f:
    _notes_doc = json.load(f)
if not isinstance(_notes_doc, dict) or not isinstance(_notes_doc.get("notes"), list):
    fail("notes.json: notes list required")
if not isinstance(_notes_doc.get("rev"), int) or _notes_doc["rev"] < 1:
    fail("notes.json: rev must be positive int")
_body_by_seq = {}
for _fp in files:
    with open(_fp, "r", encoding="utf-8") as _f:
        for _item in json.load(_f):
            _screen = re.sub(r"\[P\].*?\[/P\]", " ", _item["body"], flags=re.S)
            _screen = re.sub(r"\[L:\d+/\d+\|[^\]]+\]", " ", _screen)
            _screen = re.sub(r"\[/?(?:Q|B)(?::[^\]]+)?\]", " ", _screen)
            _body_by_seq[_item["seq"]] = _screen
_note_keys = set()
_note_seq_word = set()
_note_word_text = {}
_note_count_by_seq = {}
for _n in _notes_doc["notes"]:
    if not isinstance(_n, dict) or set(_n) != {"seq", "word", "occ", "status", "by", "text"}:
        fail(f"notes.json: entry keys must be seq,word,occ,status,by,text: {_n!r}")
    _seq, _word, _occ = _n["seq"], _n["word"], _n["occ"]
    if not isinstance(_seq, int) or _seq not in _body_by_seq:
        fail(f"notes.json: seq {_seq!r} not in translated items")
    if not isinstance(_word, str) or not _word.strip():
        fail(f"notes.json seq {_seq}: word is empty")
    if not isinstance(_occ, int) or _occ < 1:
        fail(f"notes.json seq {_seq} word {_word!r}: occ must be positive int")
    if _n["status"] not in ("done", "pending"):
        fail(f"notes.json seq {_seq} word {_word!r}: status must be done/pending")
    if _n["by"] not in ("doban", "gilbeot", "user"):
        fail(f"notes.json seq {_seq} word {_word!r}: by must be doban/gilbeot/user")
    if not isinstance(_n["text"], str) or (_n["status"] == "done" and not _n["text"].strip()):
        fail(f"notes.json seq {_seq} word {_word!r}: done note needs text")
    if re.search(r"[一-鿿]", _word):
        fail(f"notes.json seq {_seq} word {_word!r}: hanja in note word")
    _hm = re.match(r"^([가-힣]+)\(([一-鿿]+)\)", _n["text"])
    if _hm and len(_hm.group(1)) != len(_hm.group(2)):
        fail(f"notes.json seq {_seq}: hanja reading length mismatch {_hm.group(0)!r}")
    if re.match(r"^[가-힣]+\([一-鿿]+\)\s", _n["text"]):
        fail(f"notes.json seq {_seq}: missing particle after hanja at note start")
    _grp = "user" if _n["by"] == "user" else "translator"
    _key = (_seq, _grp)
    _note_count_by_seq[_key] = _note_count_by_seq.get(_key, 0) + 1
    if _note_count_by_seq[_key] > 5:
        fail(f"notes.json seq {_seq}: more than 5 {_grp} notes in one item")
    if (_seq, _word, _occ) in _note_keys:
        fail(f"notes.json: duplicate seq/word/occ {_seq}/{_word}/{_occ}")
    _note_keys.add((_seq, _word, _occ))
    if (_seq, _word) in _note_seq_word:
        fail(f"notes.json seq {_seq}: same word noted twice in one item: {_word!r}")
    _note_seq_word.add((_seq, _word))
    _norm_text = re.sub(r"\s+", " ", _n["text"]).strip()
    if _norm_text:
        _prev_seq = _note_word_text.get((_word, _norm_text))
        if _prev_seq is not None and _prev_seq != _seq:
            fail(f"notes.json: same word+text duplicated across seq {_prev_seq} and {_seq}: {_word!r}")
        _note_word_text[(_word, _norm_text)] = _seq
    _found = _body_by_seq[_seq].count(_word)
    if _found == 0:
        fail(f"notes.json seq {_seq}: word not in body: {_word!r}")
    if _occ > _found:
        fail(f"notes.json seq {_seq}: occ {_occ} exceeds body occurrences {_found} for {_word!r}")

# 전편 조사(2026-12-25)에서 나온 반복 오류 기계 검사
_FORBIDDEN = [";", "·", "!", ":", "보시(布施)오", "보시(布施)는", "보시(布施)고", "살펴보시(布施)", "업(業)신여", "그런 식(識)", "지혜(智慧)로운", "존재가(在家)", "존재(有)", "대범천(梵天)", "추락(墮落)", "집착(取)", "변정천", "요지부동", "인멸", "거룩함에서 난", "영혼과 몸", "청정한 삶", "웨살리", "찰제리", "계목", "학습 조항", "왕께 대해", "돌아오지 않음라고", "돌아오지 않음고", "거짓 말", "지각있는", "지각없는", "딴것", "카페트", "파빌리온", "무작위(無作)", "사문(沙門)과경", "일곱 백", "계행의 무리", "요리조리", "청소한다", "야만인", "집회소", "도깨비", "성책", "정미한", "공원", "다락집", "봉토", "개창자", "선가의", "주조된", "자문관", "옴과 감", "오두막", "독수리봉", "범행자", "왁자지껄", "환영합니다", "칙칙한", "요구르트", "축성", "용장", "휴게소", "명상하며", "영혼", "화장품", "집주인", "감정적", "화신", "긍정적", "감각 기관", "공동묘지", "원금", "포화", "세련", "음운론", "우주론", "베일", "현관", "대화법", "양반", "봉록", "소유지", "학생", "자금", "당밀", "지하 세계", "물상추", "발효", "술법", "길거리 시장", "취향", "노예", "둥둥북", "하사품", "소금밭", "족성", "여러분", "터번", "유모", "재판정", "경치", "무관심", "동산지기", "고양되고", "실타래", "쳐부수", "뇌물", "순찰", "객사", "숙소", "번거로운", "이봐", "작별", "움켜쥔", "암시"]
for _seq, _screen in _body_by_seq.items():
    for _bad in _FORBIDDEN:
        if _bad in _screen:
            fail(f"seq {_seq}: forbidden pattern {_bad!r} (점검표)")
    if re.search(r"\((?=[^)]*[一-鿿])(?=[^)]*[가-힣])[^)]*\)", _screen):
        fail(f"seq {_seq}: hanja parenthesis contains hangul")
    if re.search(r"\((?![^)]*[一-鿿])[^)]*[가-힣][^)]*\)", _screen):
        fail(f"seq {_seq}: hangul explanation parenthesis in body")

# 반복 문장 대조: 같은 팔리어 [P]는 같은 번역이어야 한다(한문 괄호 차이 제외)
_pali_kor = {}
for _fp in files:
    with open(_fp, "r", encoding="utf-8") as _f:
        for _item in json.load(_f):
            for _kor, _pali in re.findall(r"\[B:[^\]]+\](.*?)\[/B\]\s*\[P\](.*?)\[/P\]", _item["body"], flags=re.S):
                _norm = re.sub(r"\([一-鿿]+\)", "", _kor).strip()
                _prev = _pali_kor.get(_pali.strip())
                if _prev is not None and _prev != _norm and not _pali.strip().startswith("Ahaṁ kho"):
                    fail(f"seq {_item['seq']}: repeated pali translated differently: {_pali.strip()[:60]!r}")
                _pali_kor[_pali.strip()] = _norm
# 한문 사전 대조: 본문 한문 괄호는 nikaya.js 뜻 사전에 있어야 한다
_index_path = os.path.join(os.path.dirname(base), "nikaya.js")
if os.path.exists(_index_path):
    with open(_index_path, "r", encoding="utf-8") as _f:
        _dict_keys = set(re.findall(r'"([一-鿿]+)":', _f.read()))
    for _seq, _screen in _body_by_seq.items():
        for _h in re.findall(r"\(([一-鿿]+)\)", _screen):
            if _h not in _dict_keys:
                fail(f"seq {_seq}: hanja not in meaning dictionary: {_h}")

sidx_path = os.path.join(base, "search-index.json")
with open(sidx_path, "w", encoding="utf-8") as f:
    json.dump({"lastSeq": last_seq, "rev": cat.get("rev", 1), "items": sidx_items}, f, ensure_ascii=False, separators=(",", ":"))
print(f"CHECK_PASS: {last_seq} items across {len(chunks)} chunk(s), lastId={last_id}, search-index={len(sidx_items)}")
