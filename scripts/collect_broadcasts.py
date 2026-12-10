#!/usr/bin/env python3
"""치지직 공개 다시보기 목록에서 멤버별 방송 기록(뱅온·방종)을 뽑아 둔다.

- 치지직 채널 다시보기 목록(공개 API)만 읽는다. 로그인·키가 필요 없다.
- 다시보기 한 편의 '올라온 시각'은 방송이 끝난 시각, '길이'는 방송 시간이라
  시작 시각 = 올라온 시각 - 길이 로 계산한다. (분 단위까지 정확)
- 이미 있는 기록은 지우지 않고 합친다. 목록에서 사라진 지난 방송도 남는다.
- 새 기록이 없으면 파일을 건드리지 않는다(불필요한 커밋을 만들지 않는다).
"""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "data" / "broadcasts.json"

KST = timezone(timedelta(hours=9))
KEEP_DAYS = 8           # 7일 화면에 여유를 조금 둔다
SIZE = 30               # 채널마다 최근 다시보기 30편까지 본다
SLEEP = 0.4             # 채널 사이 간격
API = "https://api.chzzk.naver.com/service/v1/channels/{cid}/videos?page=0&size={size}&sortType=LATEST"
UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/122.0 Safari/537.36"
)

# 멤버와 공개 채널 주소는 사이트의 멤버 데이터(assets/js/data.js)에서 그대로 읽는다.
DATA_JS = ROOT / "assets" / "js" / "data.js"
CHZZK_RE = re.compile(r'"chzzk":\s*"https://chzzk\.naver\.com/([0-9a-f]+)"')
ID_RE = re.compile(r'"id":\s*"([a-z]+)"')
NAME_RE = re.compile(r'"name":\s*"([^"]+)"')


def load_channels() -> list[tuple[str, str, str]]:
    """data.js 의 members 배열에서 (id, 이름, 채널 ID) 를 뽑는다."""
    try:
        text = DATA_JS.read_text(encoding="utf-8")
    except OSError as exc:
        print(f"멤버 데이터를 읽지 못했습니다: {exc}", file=sys.stderr)
        return []
    block = text[text.index('"members"'):text.index('"songs"')] if '"songs"' in text else text
    found: list[tuple[str, str, str]] = []
    current_id = ""
    current_name = ""
    for line in block.splitlines():
        m = ID_RE.search(line)
        if m:
            current_id, current_name = m.group(1), ""
        n = NAME_RE.search(line)
        if n and current_id:
            current_name = n.group(1)
        c = CHZZK_RE.search(line)
        if c and current_id:
            found.append((current_id, current_name or current_id, c.group(1)))
            current_id, current_name = "", ""
    return found


def fetch(url: str) -> dict:
    req = urllib.request.Request(url, headers={
        "User-Agent": UA,
        "Accept": "application/json",
        "Referer": "https://chzzk.naver.com/",
    })
    with urllib.request.urlopen(req, timeout=20) as res:
        return json.loads(res.read().decode("utf-8"))


def parse_kst(stamp: str) -> datetime | None:
    """'2026-12-09 01:05:27' (KST) 를 시간대 있는 datetime 으로."""
    text = str(stamp or "").strip().replace("T", " ")
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M"):
        try:
            return datetime.strptime(text[:19], fmt).replace(tzinfo=KST)
        except ValueError:
            continue
    return None


def iso(dt: datetime) -> str:
    return dt.strftime("%Y-%m-%dT%H:%M")


def read_old() -> list[dict]:
    if not OUT.exists():
        return []
    try:
        data = json.loads(OUT.read_text(encoding="utf-8"))
    except (ValueError, OSError):
        return []
    items = data.get("items") if isinstance(data, dict) else None
    return [row for row in (items or []) if isinstance(row, dict) and row.get("m") and row.get("no")]


def collect(cutoff: datetime) -> list[dict]:
    found: list[dict] = []
    channels = load_channels()
    if len(channels) < 10:
        print(f"멤버 데이터에서 채널을 {len(channels)}개만 찾았습니다. 그대로 둡니다.", file=sys.stderr)
        return []
    for member_id, name, channel_id in channels:
        url = API.format(cid=channel_id, size=SIZE)
        try:
            payload = fetch(url)
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, ValueError) as exc:
            print(f"[skip] {name}: {exc}", file=sys.stderr)
            time.sleep(SLEEP)
            continue

        rows = ((payload or {}).get("content") or {}).get("data") or []
        added = 0
        for row in rows:
            if not isinstance(row, dict) or row.get("videoType") != "REPLAY":
                continue
            end = parse_kst(row.get("publishDate"))
            length = int(row.get("duration") or 0)
            if not end or length <= 0:
                continue
            start = end - timedelta(seconds=length)
            if end < cutoff:
                continue
            found.append({
                "m": member_id,
                "no": int(row.get("videoNo") or 0),
                "t": str(row.get("videoTitle") or "").strip(),
                "s": iso(start),
                "e": iso(end),
                "min": max(1, round(length / 60)),
                "c": str(row.get("videoCategoryValue") or "").strip(),
            })
            added += 1
        print(f"[ok] {name}: {added}편")
        time.sleep(SLEEP)
    return found


def main() -> int:
    now = datetime.now(KST)
    cutoff = now - timedelta(days=KEEP_DAYS)

    old = read_old()
    fresh = collect(cutoff)

    merged: dict[tuple[str, int], dict] = {}
    for row in old + fresh:
        try:
            end = parse_kst(row.get("e", ""))
        except Exception:  # noqa: BLE001 - 형식이 깨진 기록은 버린다
            end = None
        if end and end < cutoff:
            continue
        merged[(str(row["m"]), int(row["no"]))] = row

    items = sorted(merged.values(), key=lambda r: (r.get("s") or "", r.get("m") or ""))

    old_items = sorted(old, key=lambda r: (r.get("s") or "", r.get("m") or ""))
    if items == old_items:
        print("바뀐 기록이 없어 파일을 그대로 둡니다.")
        return 0

    if not items:
        print("받아온 기록이 없어 파일을 그대로 둡니다.", file=sys.stderr)
        return 1

    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "generated": now.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "source": "치지직 채널 다시보기 목록 (공개)",
        "note": "올라온 시각은 방송이 끝난 때, 길이는 방송 시간이에요. 다시보기가 남아 있는 방송만 기록돼요.",
        "days": 7,
        "items": items,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(items)}편을 {OUT.relative_to(ROOT)} 에 적었습니다.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
