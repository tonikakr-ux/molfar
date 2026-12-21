#!/usr/bin/env python3
"""Збирає сторінки блогу з tools/blog/content.json. Запуск: python3 tools/blog/build.py

Хедер, фото першого екрана, бокова панель і футер беруться з audit.html,
тож блог завжди має ті самі компоненти, що й решта сайту. Сторінки в blog/ руками не правити.

Опублікувати статтю: status "published", slug, title, date (РРРР-ММ-ДД), read (хв),
cover {src, alt, width, height} — фото 4:3; сторінка blog/<slug>/index.html має вже існувати.
Черговість у списку — як у файлі; закріплена стаття (pinned) рівно одна.
"""
import json, re, shutil, sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
D = json.loads((ROOT / "tools/blog/content.json").read_text(encoding="utf-8"))
SITE = D["site"]
CATS = {c["slug"]: c for c in D["categories"]}
TAGS = {t["slug"]: t for t in D["tags"]}
ARTS = D["articles"]
VER = "20261221b"
PLACEHOLDER = "placeholder"


def check():
    err = []
    if sum(bool(a.get("pinned")) for a in ARTS) != 1:
        err.append("закріплена стаття має бути рівно одна")
    seen = set(CATS) | {"tag", "page"}
    for a in ARTS:
        if a["category"] not in CATS: err.append(f"невідома рубрика: {a['category']}")
        err += [f"невідомий тег: {t}" for t in a["tags"] if t not in TAGS]
        if not (ROOT / a["cover"]["src"]).exists(): err.append(f"немає фото {a['cover']['src']}")
        if a["status"] == PLACEHOLDER: continue
        for k in ("slug", "date", "read"):
            if not a.get(k): err.append(f"«{a['title']}»: немає {k}")
        s = a.get("slug")
        if s in seen: err.append(f"slug уже зайнятий: {s}")
        seen.add(s)
        if s and not (ROOT / "blog" / s / "index.html").exists(): err.append(f"немає сторінки blog/{s}/index.html")
    if err: sys.exit("Помилки в content.json:\n- " + "\n- ".join(err))


SRC = (ROOT / "audit.html").read_text(encoding="utf-8")


def cut(pattern, what):
    m = re.search(pattern, SRC, re.S)
    if not m: sys.exit(f"audit.html: не знайдено {what}")
    return m.group(0)


HEADER = cut(r'<header class="header__header">.*?</header>', "хедер")
DOCK = cut(r'<div class="rb-stack dock__rb-stack">.*?(?=\n<!-- |\n<section)', "бокову панель")
FOOTER = cut(r'<footer class="ft footer__ft">.*?</footer>', "футер")
STYLES = re.findall(r'<link rel="stylesheet" href="css/(?!theme-scroll)[^"]+">', SRC)
BOOT = cut(r'<script>\(function\(\)\{var r=document\.documentElement.*?</script>', "стартовий скрипт")
HERO = cut(r'<div class="pst hero__pst au-photo">.*?<div class="grain hero__grain"></div>', "фото першого екрана")

CHEV = '<path d="M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z" fill="currentColor"></path>'
BACK = '<path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z" fill="currentColor"></path>'
STAR = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4c1 5 3 7 8 8-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-8zM18 14c.4 2 1 2.6 3 3-2 .4-2.6 1-3 3-.4-2-1-2.6-3-3 2-.4 2.6-1 3-3z" fill="currentColor"></path></svg>'
icon = lambda n, p: f'<svg width="{n}" height="{n}" viewBox="0 0 24 24" aria-hidden="true">{p}</svg>'


def relink(html, up):
    """Посилання кореневих сторінок → з папки блогу; якорі форми → головна."""
    html = html.replace(' aria-current="page"', "").replace('href="#v2-form"', 'href="index.html#v2-form"')
    html = re.sub(r'(href|src)="(?!https?:|tel:|mailto:|#|/)(?:\./)?([^"]+)"', lambda m: f'{m[1]}="{up}{m[2]}"', html)
    html, n = re.subn(r'<a href="[^"]*"((?: class="[^"]*")?)>Блог</a>', rf'<a href="{up}blog/"\1 aria-current="page">Блог</a>', html)
    return html, n


def cover(a, up, eager):
    c = a["cover"]; load = "" if eager else ' loading="lazy"'
    return f'<div class="bl-card__img" data-mo="photo"><img src="{up}{c["src"]}" alt="{escape(c["alt"])}" width="{c["width"]}" height="{c["height"]}"{load} decoding="async"></div>'


def card(a, up, tag="h3", featured=False):
    ph = a["status"] == PLACEHOLDER
    if ph:
        when, href = "<span>[ДД.ММ.РРРР]</span>", '#" data-placeholder="'
    else:
        y, m, d = a["date"].split("-")
        when, href = f'<time datetime="{a["date"]}">{d}.{m}.{y}</time>', f'{up}blog/{a["slug"]}/'
    read = "[N хв]" if ph else f'{a["read"]} хв'
    dot = '<span aria-hidden="true">·</span>'
    text = f'<p class="bp-featured__text">{escape(a["excerpt"])}</p>\n' if featured and a.get("excerpt") else ""
    return f'''<article class="bl-card{" bp-featured" if featured else ""}" data-mo="rise">
<span class="bl-card__line" aria-hidden="true"></span>
{cover(a, up, featured)}
<div class="bl-card__body">
<div class="bl-card__meta"><span>{CATS[a["category"]]["name"]}</span>{dot}{when}{dot}<span>{read}</span></div>
<{tag} class="bl-card__title"><a href="{href}" class="bl-card__link"><span>{escape(a["title"])}</span></a></{tag}>
{text}<div class="bl-card__foot"><span class="bl-btn" aria-hidden="true"><span class="bl-btn__text">Читати статтю</span><span class="bl-btn__icon">{icon(24, CHEV)}</span></span></div>
</div>
</article>'''


def pager(path, n, total, up):
    if total < 2: return ""
    url = lambda i: f"{up}{path}" + ("" if i == 1 else f"page/{i}/")
    out = []
    if n > 1: out.append(f'<li><a class="bp-pager__a" href="{url(n-1)}" rel="prev" aria-label="Попередня сторінка">{icon(24, BACK)}</a></li>')
    for i in range(1, total + 1):
        cur = ' aria-current="page"' if i == n else ""
        out.append(f'<li><a class="bp-pager__a" href="{url(i)}"{cur} aria-label="Сторінка {i}">{i}</a></li>')
    if n < total: out.append(f'<li><a class="bp-pager__a bp-pager__a--next" href="{url(n+1)}" rel="next" aria-label="Наступна сторінка">{icon(24, CHEV)}</a></li>')
    return '<nav class="bp-pager" aria-label="Сторінки блогу"><ul>' + "".join(out) + "</ul></nav>"


def nav(up, cat=None, tag=None):
    """Один фільтр: рубрики й теми в одному рядку."""
    li = lambda href, name, on: f'<li><a href="{up}{href}"{" aria-current=" + chr(34) + "page" + chr(34) if on else ""}>{name}</a></li>'
    items = [li("blog/", "Усі статті", not cat and not tag)]
    items += [li(f"blog/{s}/", c["name"], s == cat) for s, c in CATS.items()]
    items += [li(f"blog/tag/{s}/", t["name"], s == tag) for s, t in TAGS.items()]
    return f'<nav class="bp-filter" aria-label="Категорії блогу"><ul>{"".join(items)}</ul></nav>'


def ld(obj):
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", **obj}, ensure_ascii=False).replace("</", "<\\/") + "</script>"


def page(path, info, items, crumbs, heading, cat=None, tag=None, pinned=None):
    per = D["per_page"]; total = max(1, -(-len(items) // per))
    for n in range(1, total + 1):
        rel = path + ("" if n == 1 else f"page/{n}/")
        up = "../" * rel.count("/")
        chunk = items[(n - 1) * per:n * per]
        suffix = "" if n == 1 else f" — сторінка {n}"
        title = info["title"] if n == 1 else info["title"].replace(" | ", f"{suffix} | ", 1)
        desc = info["description"] + ("" if n == 1 else f" Сторінка {n}.")
        url = f"{SITE}/{rel}"
        robots = ('<!-- Сторінка тегу: noindex лишається НАЗАВЖДИ, також після запуску сайту -->\n<meta name="robots" content="noindex, follow">' if tag else
                  '<!-- Макет закрито від індексації, як і решту сайту. Після запуску сайту — прибрати цей рядок -->\n<meta name="robots" content="noindex, nofollow">')
        trail = [("Головна", "")] + crumbs
        crumb_ld = ld({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": i, "name": t, **({"item": f"{SITE}/{p}"} if i < len(trail) else {})} for i, (t, p) in enumerate(trail, 1)]})
        coll = {"@type": "CollectionPage", "name": " ".join(info["h1"]) + suffix, "description": desc, "url": url, "inLanguage": "uk",
                "isPartOf": {"@type": "WebSite", "name": "Molfar", "url": f"{SITE}/"}}
        live = [a for a in ([pinned] if pinned and n == 1 else []) + chunk if a["status"] != PLACEHOLDER]
        if live:
            coll["mainEntity"] = {"@type": "ItemList", "itemListElement": [
                {"@type": "ListItem", "position": i, "url": f"{SITE}/blog/{a['slug']}/", "name": a["title"]} for i, a in enumerate(live, 1)]}
        sep = f'<li aria-hidden="true">{icon(14, CHEV)}</li>'
        crumbs_html = sep.join(
            f'<li><a href="{up}{p or "index.html"}">{t}</a></li>' if i < len(trail) else f'<li aria-current="page">{t}</li>'
            for i, (t, p) in enumerate(trail, 1))
        header, found = relink(HEADER, up)
        if not found: sys.exit("audit.html: у хедері немає пункту «Блог»")
        lead = f'<p class="au-hero__lead">{info["lead"]}</p>' if n == 1 else ""
        feat = ""
        if pinned and n == 1:
            feat = f'''<section class="bp-pin" aria-label="Закріплена стаття">
{card(pinned, up, "h2", True)}
</section>
'''
        more = ' data-more="6"' if len(chunk) > 6 else ""
        body = f'''<!doctype html>
<html lang="uk">
<head>
<!-- Згенеровано tools/blog/build.py — правити content.json або шаблон, не цей файл -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{robots}
<title>{escape(title)}</title>
<meta name="description" content="{escape(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="uk_UA">
<meta property="og:site_name" content="Molfar">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(desc)}">
<meta property="og:url" content="{url}">
{crumb_ld}
{ld(coll)}
{BOOT}
{chr(10).join(relink(s, up)[0] for s in STYLES)}
<link rel="stylesheet" href="{up}css/blog.css?v={VER}">
</head>
<body class="au-page bp-page">

<div class="page__div">

<!-- ПЕРШИЙ ЕКРАН: крихти, H1, вступ, поле AI-агента (компонент хабу .st.au-hero) -->
<div class="st hero__st au-hero bp-hero">{relink(HERO, up)[0]}<div class="st-hd hero__st-hd">{header}</div><div class="hero__div pos-b76 au-hero__txt">
<nav aria-label="Навігаційний шлях"><ol class="au-hero__crumbs">{crumbs_html}</ol></nav>
<h1 class="hero__h1 t-upper{" bp-hero__h1--tag" if tag else ""}">{info["h1"][0]} <span class="hero__span">{info["h1"][1]}{suffix}</span></h1>
{lead}
<form class="bp-ask" role="search" data-ai-ask><span class="bp-ask__ic">{STAR}</span><input class="bp-ask__in" type="search" name="q" autocomplete="off" maxlength="300" aria-label="Запитання до AI-агента Molfar" placeholder="Запитайте AI-агента" data-placeholder-wide="Запитайте AI-агента: яка CRM мені підійде?"><button class="bp-ask__go" type="submit" aria-label="Запитати AI-агента">{icon(24, CHEV)}</button></form>
</div></div>

<!-- Мобільна панель і бокові дії — без змін -->
{relink(DOCK, up)[0]}

<!-- ФІЛЬТР + СТАТТІ (картки .bl-card з головної) -->
<div class="wrap bp-layout">
{nav(up, cat, tag)}
<div class="bp-main">
{feat}<section class="bp-list" aria-labelledby="bp-list-title">
<h2 id="bp-list-title" class="up blog-title__up">{heading[0]} <span class="blog-title__span">{heading[1]}</span></h2>
<div class="bp-grid"{more}>
{chr(10).join(card(a, up) for a in chunk)}
</div>
{pager(path, n, total, up)}
</section>
</div>
</div>

<!-- ПІДПИСКА: Telegram і LinkedIn -->
<section class="bp-sub" aria-labelledby="bp-sub-title">
<div class="wrap"><div class="bp-sub__box" data-mo="rise">
<div class="bp-sub__txt"><h2 id="bp-sub-title" class="up blog-title__up">Корисне для бізнесу. <span>У вашій стрічці.</span></h2>
<p>Підпишіться, щоб не шукати нові статті самостійно.</p></div>
<div class="bp-sub__act">{social("telegram", "Telegram")}{social("linkedin", "LinkedIn")}</div>
</div></div>
</section>

<!-- FOOTER — без змін із головної -->
{relink(FOOTER, up)[0]}
</div>

<script src="{up}js/main.js?v=20261202-1100"></script>
<script src="{up}js/motion.js?v=20261202a"></script>
<script src="{up}js/menu.js?v=20261204a"></script>
<script src="{up}js/ai.js?v=20261221c"></script>
<script src="{up}js/blog.js?v={VER}"></script>
<div class="ai-toast" role="status" aria-live="polite"></div>
</body>
</html>
'''
        out = ROOT / rel / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(body, encoding="utf-8")
        print(f"{rel:34} {len(chunk)} карток")


def social(key, name):
    href = D["links"][key]
    attrs = ' data-placeholder=""' if href == "#" else ' target="_blank" rel="noopener"'
    return f'<a href="{href}"{attrs} class="bp-sub__a up">{name}{icon(24, CHEV)}</a>'


def main():
    check()
    for old in list((ROOT / "blog").glob("**/page")): shutil.rmtree(old)
    pin = next(a for a in ARTS if a.get("pinned"))
    page("blog/", D["blog"], [a for a in ARTS if a is not pin], [("Блог", "blog/")], ("Усі статті.", "Свіже від команди."), pinned=pin)
    for s, c in CATS.items():
        page(f"blog/{s}/", c, [a for a in ARTS if a["category"] == s], [("Блог", "blog/"), (c["name"], f"blog/{s}/")],
             ("Статті категорії", f"«{c['name']}»."), cat=s)
    for s, t in TAGS.items():
        info = {**t, "h1": ["Тема:", t["name"]], "title": f"{t['name']}: статті за темою | Блог Molfar", "description": t["lead"]}
        page(f"blog/tag/{s}/", info, [a for a in ARTS if s in a["tags"]], [("Блог", "blog/"), (t["name"], f"blog/tag/{s}/")],
             ("Статті за темою", f"«{t['name']}»."), tag=s)


main()
