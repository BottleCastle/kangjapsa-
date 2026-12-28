#!/usr/bin/env python3
"""data/tips.json의 내용을 index.html의 정적 카드 영역에 그대로 렌더한다.

JavaScript(검색·광고 크롤러 포함)가 실행되지 않아도 꿀팁 12건(이후 늘어나는 전체)과
추천템 카드의 제목·날짜·요약 3줄·제휴 링크를 HTML에서 그대로 읽을 수 있게 한다.
브라우저에서 app.js가 실행되면 기존과 똑같은 마크업으로 다시 그리므로 화면은 동일하다.

사용법:  python3 scripts/build_static.py   (gangjapsa-site/ 안에서 실행)
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
TIPS = ROOT / "data" / "tips.json"

START = "<!-- STATIC_CARDS:START -->"
END = "<!-- STATIC_CARDS:END -->"


def esc(value) -> str:
    """app.js의 escapeHtml과 같은 규칙으로 이스케이프한다."""
    s = "" if value is None else str(value)
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
        .replace("'", "&#39;")
    )


def format_date(iso: str) -> str:
    if not iso:
        return ""
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})", str(iso))
    if m:
        return f"{m.group(1)}.{m.group(2)}.{m.group(3)}"
    return str(iso)


def badge_class(category: str) -> str:
    if category == "스마트폰·보안":
        return "badge--security"
    if category == "AI·부업":
        return "badge--ai"
    if category == "추천템":
        return "badge--product"
    return "badge--default"


def tip_card_html(tip: dict) -> str:
    cat = tip.get("category", "") or ""
    items = tip.get("summary") if isinstance(tip.get("summary"), list) else []
    lis = []
    for item in items:
        if isinstance(item, dict):
            label = item.get("label", "") or ""
            text = item.get("text", "") or ""
        else:
            label = ""
            text = str(item or "")
        lis.append(
            '<li><span class="check" aria-hidden="true">✓</span>'
            '<span class="summary-body">'
            + (f'<span class="summary-label">{esc(label)}</span>' if label else "")
            + (f'<span class="summary-text">{esc(text)}</span>' if text else "")
            + "</span></li>"
        )
    summary = f'<ul class="summary">{"".join(lis)}</ul>' if lis else ""
    date = (
        f'<span class="card-date">{esc(format_date(tip.get("date")))}</span>'
        if tip.get("date")
        else ""
    )
    icon = (
        f'<span class="card-icon" aria-hidden="true">{esc(tip.get("icon"))}</span>'
        if tip.get("icon")
        else ""
    )
    source = (
        f'<p class="card-source">{esc(tip.get("source"))}</p>' if tip.get("source") else ""
    )
    return (
        f'<article class="card card-tip" data-category="{esc(cat)}" data-id="{esc(tip.get("id", ""))}">'
        f'<div class="card-top"><span class="badge {badge_class(cat)}">{esc(cat)}</span>{date}</div>'
        f'<div class="card-head">{icon}<h2 class="card-title">{esc(tip.get("title", ""))}</h2></div>'
        f"{summary}{source}</article>"
    )


def product_card_html(p: dict) -> str:
    cat = p.get("category") or "추천템"
    note = p.get("note") or "기준가 · 가격 변동 가능"
    cta_label = p.get("cta_label") or ""
    url = p.get("url") or ""
    if not cta_label and url:
        cta_label = (
            "네이버에서 현재가 확인"
            if re.search(r"naver\.me|naver\.com", url, re.I)
            else "쿠팡에서 현재가 확인"
        )
    cta = (
        f'<a class="cta" href="{esc(url)}" target="_blank" rel="sponsored nofollow noopener noreferrer">'
        f'{esc(cta_label)} <span aria-hidden="true">→</span></a>'
        if url
        else ""
    )
    date = (
        f'<span class="card-date">{esc(format_date(p.get("date")))} 기준</span>'
        if p.get("date")
        else ""
    )
    icon = (
        f'<span class="card-icon" aria-hidden="true">{esc(p.get("icon"))}</span>'
        if p.get("icon")
        else ""
    )
    desc = (
        f'<p class="product-desc">{esc(p.get("description"))}</p>'
        if p.get("description")
        else ""
    )
    price = f'<span class="price">{esc(p.get("price"))}</span>' if p.get("price") else ""
    return (
        f'<article class="card card-product" data-category="{esc(cat)}" data-id="{esc(p.get("id", ""))}">'
        f'<div class="card-top"><span class="badge {badge_class(cat)}">{esc(cat)}</span>{date}</div>'
        f'<div class="card-head">{icon}<h2 class="card-title">{esc(p.get("title", ""))}</h2></div>'
        f"{desc}"
        f'<div class="product-bottom"><div class="price-block">{price}'
        f'<span class="price-note">{esc(note)}</span></div>{cta}</div></article>'
    )


def build() -> int:
    data = json.loads(TIPS.read_text(encoding="utf-8"))
    tips = data.get("tips") or []
    products = data.get("products") or []

    # app.js의 '전체' 화면과 같은 순서: 꿀팁은 날짜 내림차순, 그 뒤 추천템
    tips_sorted = sorted(tips, key=lambda t: str(t.get("date") or ""), reverse=True)
    cards = [tip_card_html(t) for t in tips_sorted] + [product_card_html(p) for p in products]

    html = INDEX.read_text(encoding="utf-8")
    if START not in html or END not in html:
        print(f"index.html에서 {START} / {END} 마커를 찾지 못했습니다.", file=sys.stderr)
        return 1

    block = START + "\n" + "\n".join(cards) + "\n" + END
    pattern = re.compile(re.escape(START) + r".*?" + re.escape(END), re.S)
    new_html = pattern.sub(lambda _m: block, html, count=1)

    # 헤더의 최근 업데이트 날짜도 tips.json 기준으로 맞춘다.
    updated = data.get("updated_at") or ""
    if updated:
        new_html = re.sub(
            r'(<span id="updated-date">).*?(</span>)',
            lambda m: m.group(1) + esc(format_date(updated)) + m.group(2),
            new_html,
            count=1,
        )

    if new_html != html:
        INDEX.write_text(new_html, encoding="utf-8")
        print(f"index.html 정적 카드 갱신 완료: 꿀팁 {len(tips)}건 · 추천템 {len(products)}건")
    else:
        print("변경 없음 (이미 최신)")
    return 0


if __name__ == "__main__":
    raise SystemExit(build())
