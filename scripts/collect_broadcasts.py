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

# 공개 채널 주소만 쓴다(사이트의 멤버 데이터와 같은 값).
CHANNELS = [
    ("yuni", "아야츠노 유니", "45e71a76e949e16a34764deb962f9d9f"),
    ("huya", "사키하네 후야", "36ddb9bb4f17593b60f1b63cec86611d"),
    ("hina", "시라유키 히나", "b044e3a3b9259246bc92e863e7d3f3b8"),
    ("mashiro", "네네코 마시로", "4515b179f86b67b4981e16190817c580"),
    ("lize", "아카네 리제", "4325b1d5bbc321fad3042306646e2e50"),
    ("tabi", "아라하시 타비", "a6c4ddb09cdb160478996007bff35296"),
    ("shibuki", "텐코 시부키", "64d76089fba26b180d9c9e48a32600d9"),
    ("rin", "아오쿠모 린", "516937b5f85cbf2249ce31b0ad046b0f"),
    ("nana", "하나코 나나", "4d812b586ff63f8a2946e64fa860bbf5"),
    ("riko", "유즈하 리코", "8fd39bb8de623317de90654718638b10"),
    ("toa", "시즈키 토아", "2299fad4bebb504b0978e1ec08b2f7d3"),
    ("rang", "코가네 랑", "c657aa3592260a2b59669a72ec151936"),
    ("hiyori", "하나요 히요리", "49d2c3cf8f0b2843d934ec15e82bb54c"),
    ("mary", "토키노 메리", "792acf9ca28b42918710327e14b06b68"),
]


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
    for member_id, name, channel_id in CHANNELS:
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
