#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
마음 쉼터(shimteo-site) '올리기 전' 1차 문지기.

사용법:
    python3 check_site.py                 # 현재 작업트리의 index.html 기준으로 검사
    python3 check_site.py --ref <커밋>     # 특정 커밋 기준으로 검사(pre-push 훅이 사용)

검사 항목:
    1) origin/main 최신을 가져온다(fetch). 네트워크 오류 등이면 안내 후 중단(종료 코드 2).
    2) 현재 작업이 서버 최신 커밋(origin/main) 위에서 출발했는지 확인한다. 아니면 FAIL.
    3) origin/main:index.html 대비 삭제(-) 줄이 30줄을 초과하면 FAIL(길벗 기준과 동일: > 30줄).
       예외: 커밋 메시지에 [allow-large-delete] 가 있거나 환경변수 ALLOW_LARGE_DELETE=1.
    4) HTML/JS 기본 검사:
       - <script type="module"> 1개 이상, 주요 태그(html/head/body/script/style) 짝 맞음
       - #siteVer 존재
       - index.html 이 바뀌었으면 #siteVer 문자열 갱신 여부 확인(안 바뀌면 경고, 통과)
    5) 통과 시 SITE_CHECK_PASS 출력 후 종료 코드 0.

종료 코드: 0 = 통과, 1 = 차단(FAIL), 2 = 검사 불가(오류)
"""
import argparse
import os
import re
from pathlib import Path
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
INDEX_NAME = "index.html"
THRESHOLD = 30           # 이 줄 수를 '초과'하면 차단 (30줄 삭제까지 허용, 31줄부터 차단)
ALLOW_TAG = "[allow-large-delete]"
ALLOW_ENV = "ALLOW_LARGE_DELETE"

SITEVER_RE = re.compile(r'<[^>]*\bid\s*=\s*["\']siteVer["\'][^>]*>([^<]*)<', re.IGNORECASE)
MODULE_SCRIPT_RE = re.compile(r'<script\b[^>]*\btype\s*=\s*["\']module["\'][^>]*>', re.IGNORECASE)


def git(args, binary=False):
    """git 명령을 ROOT 에서 실행해 CompletedProcess 를 돌려준다."""
    return subprocess.run(
        ["git", "-C", ROOT] + args,
        capture_output=True,
        text=not binary,
        encoding=None if binary else "utf-8",
        errors=None if binary else "replace",
    )


def out(msg=""):
    print(msg, flush=True)


def fail(msg, code=1):
    out(f"SITE_CHECK_FAIL: {msg}")
    sys.exit(code)


def main():
    ap = argparse.ArgumentParser(add_help=True)
    ap.add_argument("--ref", default=None,
                    help="검사할 커밋(예: HEAD 또는 pre-push가 넘긴 sha). 없으면 작업트리의 index.html을 검사")
    args = ap.parse_args()

    from_hook = os.environ.get("SITE_CHECK_FROM_HOOK") == "1"

    # --- 1) 서버 최신 가져오기 -------------------------------------------------
    out("[1/4] origin/main 최신 가져오기 (git fetch origin main) ...")
    r = git(["fetch", "origin", "main"])
    if r.returncode != 0:
        err = (r.stderr or r.stdout or "").strip()
        out(err[-1200:] if err else "(git 출력 없음)")
        fail("origin/main을 가져오지 못했습니다(네트워크 오류 등). 최신 서버 상태를 확인할 수 없어 "
             "덮어쓰기 사고를 막기 위해 검사를 중단합니다. 연결을 확인한 뒤 다시 실행하세요.", code=2)

    r = git(["rev-parse", "--verify", "origin/main^{commit}"])
    if r.returncode != 0:
        fail("origin/main 커밋을 찾을 수 없습니다. (원격 브랜치 이름을 확인하세요)", code=2)
    origin_sha = r.stdout.strip()
    out(f"      origin/main = {origin_sha[:9]}")

    # --- 검사 대상 결정 --------------------------------------------------------
    # ref 가 있으면(훅 모드) 그 커밋의 index.html 이 실제로 push 될 내용이다.
    target_ref = args.ref
    if target_ref is not None:
        r = git(["rev-parse", "--verify", f"{target_ref}^{{commit}}"])
        if r.returncode != 0:
            fail(f"검사 대상 커밋을 찾을 수 없습니다: {target_ref}", code=2)
        target_sha = r.stdout.strip()
        mode = f"커밋 {target_sha[:9]}"
        r = git(["show", f"{target_sha}:{INDEX_NAME}"], binary=True)
        if r.returncode != 0:
            fail(f"{INDEX_NAME} 이(가) 커밋 {target_sha[:9]} 에 없습니다. 사이트 진입 파일이 빠지면 안 됩니다.")
        cur_bytes = r.stdout
    else:
        target_sha = None
        mode = "작업트리"
        index_path = os.path.join(ROOT, INDEX_NAME)
        if not os.path.isfile(index_path):
            fail(f"{INDEX_NAME} 파일이 없습니다: {index_path}")
        with open(index_path, "rb") as f:
            cur_bytes = f.read()

    cur_text = cur_bytes.decode("utf-8", errors="replace")
    out(f"      검사 대상: {mode} ({len(cur_text.splitlines())}줄)")

    # --- 2) 최신본 기반 확인 ---------------------------------------------------
    out("[2/4] 최신본(origin/main) 기반 확인 ...")
    ancestor_ref = target_sha if target_sha is not None else "HEAD"
    r = git(["merge-base", "--is-ancestor", "origin/main", ancestor_ref])
    if r.returncode != 0:
        if target_sha is None:
            r2 = git(["rev-parse", "--short=9", "HEAD"])
            head_short = r2.stdout.strip() if r2.returncode == 0 else "HEAD"
        else:
            head_short = target_sha[:9]
        fail(
            f"현재 작업({head_short})이 서버 최신 커밋(origin/main {origin_sha[:9]}) 위에서 출발하지 않았습니다. "
            "옛 커밋 기준으로 사이트를 덮어쓸 위험이 있어 차단합니다. "
            "`git pull --rebase origin main` 으로 최신본을 받은 뒤 다시 시도하세요."
        )
    out("      OK: origin/main 위에서 출발함")

    # --- 3) 대량 삭제 차단 -----------------------------------------------------
    out(f"[3/4] {INDEX_NAME} 대량 삭제 검사 (기준: 삭제 {THRESHOLD}줄 초과 시 차단) ...")
    base_exists = git(["cat-file", "-e", f"origin/main:{INDEX_NAME}"]).returncode == 0
    base_bytes = b""
    deleted = 0
    if base_exists:
        r = git(["show", f"origin/main:{INDEX_NAME}"], binary=True)
        if r.returncode == 0:
            base_bytes = r.stdout
            base_text = base_bytes.decode("utf-8", errors="replace")
        else:
            fail(f"origin/main:{INDEX_NAME} 을(를) 읽지 못했습니다.")
        # 삭제(-) 줄 수를 git diff --numstat 으로 정확히 센다.
        if target_sha is not None:
            diff_args = ["diff", "--no-ext-diff", "--numstat", "origin/main", target_sha, "--", INDEX_NAME]
        else:
            diff_args = ["diff", "--no-ext-diff", "--numstat", "origin/main", "--", INDEX_NAME]
        r = git(diff_args)
        numstat = r.stdout.strip()
        if numstat:
            parts = numstat.splitlines()[0].split("\t")
            if len(parts) >= 2 and parts[1].isdigit():
                deleted = int(parts[1])
            elif len(parts) >= 2 and parts[1] == "-":
                fail(f"{INDEX_NAME} 을(를) 텍스트로 비교할 수 없습니다(바이너리로 인식됨).")
    else:
        base_text = ""
        out(f"      origin/main 에 {INDEX_NAME} 이(가) 없어 삭제 0줄로 계산합니다.")

    if deleted > THRESHOLD:
        allowed = os.environ.get(ALLOW_ENV) == "1"
        tag_hit = False
        # 커밋 메시지 예외: origin/main..대상 커밋의 모든 커밋 + 대상 커밋 자체
        if target_sha is not None:
            r = git(["log", "--format=%B", f"origin/main..{target_sha}"])
            msgs = r.stdout if r.returncode == 0 else ""
            r = git(["log", "-1", "--format=%B", target_sha])
            msgs += "\n" + (r.stdout if r.returncode == 0 else "")
        else:
            r = git(["log", "--format=%B", "origin/main..HEAD"])
            msgs = r.stdout if r.returncode == 0 else ""
            r = git(["log", "-1", "--format=%B", "HEAD"])
            msgs += "\n" + (r.stdout if r.returncode == 0 else "")
        tag_hit = ALLOW_TAG in msgs
        if allowed or tag_hit:
            why = f"환경변수 {ALLOW_ENV}=1" if allowed else f"커밋 메시지에 {ALLOW_TAG}"
            out(f"      허용: 삭제 {deleted}줄 > {THRESHOLD}줄 이지만 예외({why})가 있어 통과합니다.")
        else:
            fail(
                f"{INDEX_NAME} 삭제 {deleted}줄 > {THRESHOLD}줄 — 대량 삭제로 차단합니다. "
                "옛날 파일이 덮어쓰였거나 내용이 사라졌는지 확인하세요. "
                f"정말 필요하면 커밋 메시지에 {ALLOW_TAG} 를 넣거나 {ALLOW_ENV}=1 로 실행하세요."
            )
    else:
        out(f"      OK: 삭제 {deleted}줄 <= {THRESHOLD}줄")

    # --- 4) HTML/JS 기본 검사 --------------------------------------------------
    out("[4/4] HTML/JS 기본 검사 ...")
    if not cur_text.strip():
        fail(f"{INDEX_NAME} 내용이 비어 있습니다.")

    if not re.search(r"<!doctype\s+html", cur_text, re.IGNORECASE):
        fail("<!DOCTYPE html> 선언이 없습니다.")

    module_count = len(MODULE_SCRIPT_RE.findall(cur_text))
    if module_count < 1:
        fail('<script type="module"> 이(가) 1개도 없습니다.')

    tag_problems = []
    for tag, required in (("html", True), ("head", True), ("body", True), ("script", True), ("style", False)):
        opens = len(re.findall(rf"<{tag}\b", cur_text, re.IGNORECASE))
        closes = len(re.findall(rf"</{tag}\s*>", cur_text, re.IGNORECASE))
        if required and opens < 1:
            tag_problems.append(f"<{tag}> 열림 태그 없음")
        if opens != closes:
            tag_problems.append(f"<{tag}> {opens}개 / </{tag}> {closes}개 (짝 불일치)")
    if tag_problems:
        fail("태그 짝 검사 실패: " + "; ".join(tag_problems))

    m_cur = SITEVER_RE.search(cur_text)
    if not m_cur:
        fail('#siteVer 요소가 없습니다.')
    cur_ver = m_cur.group(1).strip()
    if not cur_ver:
        fail("#siteVer 내용이 비어 있습니다.")

    changed = True
    if base_exists:
        changed = cur_bytes != base_bytes
    if not changed:
        out(f"      OK: {INDEX_NAME} 변경 없음 (siteVer={cur_ver}, module script {module_count}개, 태그 짝 맞음)")
    else:
        m_base = SITEVER_RE.search(base_text) if base_exists else None
        base_ver = m_base.group(1).strip() if m_base else ""
        if base_ver and cur_ver == base_ver:
            out(f"      경고: {INDEX_NAME} 이(가) 바뀌었는데 #siteVer 문자열이 그대로입니다 ({cur_ver}). "
                "브라우저 캐시 갱신을 위해 버전 문자열을 올리는 것을 권장합니다. (경고이므로 통과)")
        elif base_ver:
            out(f"      OK: #siteVer 갱신 확인 ({base_ver} -> {cur_ver})")
        else:
            out(f"      OK: #siteVer={cur_ver} (이전 기준에 siteVer 없음)")
        out(f"      OK: module script {module_count}개, 태그 짝 맞음")

    # 패널 공간은 본채와 분리 파일 전체에서 정확히 1개씩이어야 합니다.
    # 중복되면 실제 패널이 숨겨져 메뉴 먹통·겹침이 됩니다.
    from collections import Counter
    panel_ids = Counter()
    for fname in [INDEX_NAME] + sorted(str(x) for x in Path(".").glob("*.js")):
        try:
            txt = Path(fname).read_text(encoding="utf-8")
        except Exception:
            continue
        for pid in re.findall(r'id="(panel-[^"]+|diagramPanel)"', txt):
            panel_ids[pid] += 1
    dup = [f"{k} {v}개" for k, v in panel_ids.items() if v != 1]
    if dup:
        fail("패널 중복 검사 실패: " + ", ".join(dup))
    out(f"      OK: 패널 {len(panel_ids)}개 각 1개")

    # 중복 id 전체, 열기 버튼 존재, 모듈 버전 일치 검사
    all_ids = Counter()
    module_texts = {}
    for fname in [INDEX_NAME] + sorted(str(x) for x in Path(".").glob("*.js")):
        try:
            txt = Path(fname).read_text(encoding="utf-8")
        except Exception:
            continue
        module_texts[fname] = txt
        for i in re.findall(r'id="([^"${}]+)"', txt):
            all_ids[i] += 1
    dup_ids = [f"{k} {v}개" for k, v in all_ids.items() if v > 1]
    if dup_ids:
        fail("중복 id 검사 실패: " + ", ".join(dup_ids[:20]))
    for btn in re.findall(r"openBtnId:\s*'([^']+)'", cur_text):
        if all_ids.get(btn, 0) != 1:
            fail(f"열기 버튼 #{btn} 이(가) {all_ids.get(btn, 0)}개입니다.")
    m_vers = re.search(r"const PAGE_VERS = \{([^}]+)\}", cur_text)
    if not m_vers:
        fail("PAGE_VERS(파일별 버전 표)가 없습니다.")
    page_vers = dict(re.findall(r"(\w+):'([^']+)'", m_vers.group(1)))
    for name, ver in page_vers.items():
        if not re.fullmatch(r"v\d{6}-\d{4}[ab]", ver):
            fail(f"PAGE_VERS.{name} 버전 형식 오류: {ver}")
        if not Path(f"{name}.js").exists():
            fail(f"모듈 파일 {name}.js 이(가) 없습니다.")
    for name in re.findall(r"import\('\./([a-z]+)\.js\?v=' \+ PAGE_VERS\.(\w+)\)", cur_text):
        if name[0] != name[1] or name[0] not in page_vers:
            fail(f"모듈 {name[0]}.js 버전 연결이 PAGE_VERS와 맞지 않습니다.")
    # 모듈이 쓰는 ctx 이름이 로더 표에 있는지 검사 (이름 변경으로 조용히 깨지는 것 방지)
    for name in page_vers:
        txt = module_texts.get(f"{name}.js", "")
        used = set(re.findall(r"\bctx\.(\w+)", txt))
        for grp in re.findall(r"const \{([^}]+)\} = ctx;", txt):
            used |= {x.strip().split(":")[0].strip() for x in grp.split(",") if x.strip()}
        # 오디오·캔버스 ctx는 모듈 내부 변수라 제외
        used -= {"arc","beginPath","clearRect","close","createBiquadFilter","createBuffer","createBufferSource","createGain","createOscillator","currentTime","destination","drawImage","ellipse","fill","fillRect","fillStyle","fillText","font","getImageData","imageSmoothingEnabled","imageSmoothingQuality","lineCap","lineJoin","lineTo","lineWidth","measureText","moveTo","putImageData","restore","sampleRate","save","scale","setTransform","stroke","strokeRect","strokeStyle","textAlign","textBaseline","translate"}
        if name == "diagram":
            provided = {"onClose"}
        else:
            block = cur_text[cur_text.find("const PAGE_LOADERS"):cur_text.find("let nikayaApi")]
            provided = set(re.findall(r"\b(\w+)\b", block))
        missing = sorted(u for u in used if u not in provided and u not in ("saved","sgStore","pager","radio","sound","bell","mask","nick","backup","lunar","reminders","jaeStore","candleStore","breathStore","lanternStore","lanternMine","gonggwaStore"))
        if missing:
            fail(f"{name}.js가 쓰는 ctx 이름이 로더 표에 없습니다: {', '.join(missing)}")
    # 다른 파일이 만드는 요소를 const로 붙잡으면, 그 페이지가 나중에 탑재될 때 null이 됩니다.
    id_owner = {}
    for fname, txt in module_texts.items():
        for i in re.findall(r'id="([^"${}]+)"', txt):
            id_owner.setdefault(i, fname)
    for fname, txt in module_texts.items():
        for var, i in re.findall(r"(?m)^const\s+(\w+)\s*=\s*\$\('#([\w-]+)'\)", txt):
            owner = id_owner.get(i)
            if owner and owner != fname and owner != INDEX_NAME and not i.startswith("panel-"):
                fail(f"{fname}가 {owner}의 #{i}를 const로 붙잡고 있습니다. 나중에 탑재되면 null이 됩니다.")
    out(f"      OK: 중복 id 0건, 열기 버튼·파일별 모듈 버전·ctx 연결·늦은 탑재 연결 일치")

    out("SITE_CHECK_PASS")
    sys.exit(0)


if __name__ == "__main__":
    main()
