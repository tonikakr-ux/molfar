#!/usr/bin/env python3
"""Збирає сторінки блогу з tools/blog/content.json. Запуск: python3 tools/blog/build.py

Хедер, фото першого екрана, бокова панель і футер беруться з audit.html,
тож блог завжди має ті самі компоненти, що й решта сайту. Сторінки в blog/ руками не правити.

Стаття — запис у content.json і текст tools/blog/articles/<slug>.md. Як додати й опублікувати: tools/blog/ARTICLE.md.
Черговість у списку — як у файлі; закріплена стаття (pinned) рівно одна.
"""
import json, re, shutil, sys
from html import escape
from pathlib import Path
from urllib.parse import quote

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
from blocks import Article, PERSON, glue

ROOT = Path(__file__).resolve().parents[2]
D = json.loads((ROOT / "tools/blog/content.json").read_text(encoding="utf-8"))
SITE = D["site"]
CATS = {c["slug"]: c for c in D["categories"]}
TAGS = {t["slug"]: t for t in D["tags"]}
TYPES = D["types"]
AUTHORS = D["authors"]
ALL = D["articles"]
ARTS = [a for a in ALL if not a.get("unlisted")]  # unlisted — сторінка є, у списках немає
VER = "20261224n"
MAIN = "20261202-1100"
PLACEHOLDER = "placeholder"


def check():
    err = []
    if sum(bool(a.get("pinned")) for a in ARTS) != 1:
        err.append("закріплена стаття має бути рівно одна")
    seen = set(CATS) | set(TYPES) | {"tag", "page"}
    for a in ALL:
        if a["category"] not in TYPES: err.append(f"невідома рубрика: {a['category']}")
        err += [f"невідомий тег: {t}" for t in a["tags"] if t not in TAGS]
        if not (ROOT / a["cover"]["src"]).exists(): err.append(f"немає фото {a['cover']['src']}")
        if a["status"] == PLACEHOLDER: continue
        for k in ("slug", "description", "author") + (("date",) if a["status"] == "published" else ()):
            if not a.get(k): err.append(f"«{a['title']}»: немає {k}")
        for k in ("date", "modified"):
            if a.get(k) and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", a[k]): err.append(f"«{a['title']}»: {k} має бути РРРР-ММ-ДД")
        if not (a.get("date") or a.get("modified")): err.append(f"«{a['title']}»: немає ні date, ні modified")
        if a.get("modified", a.get("date", "")) < a.get("date", ""): err.append(f"«{a['title']}»: modified раніше за date")
        if a.get("author") not in AUTHORS: err.append(f"«{a['title']}»: невідомий автор {a.get('author')}")
        elif "[" in json.dumps(AUTHORS[a["author"]], ensure_ascii=False): err.append(f"«{a['title']}»: автор — плейсхолдер")
        s = a.get("slug") or ""
        if s and not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", s): err.append(f"slug лише латиницею через дефіс: {s}")
        if s in seen: err.append(f"slug уже зайнятий: {s}")
        seen.add(s)
        f = ROOT / "tools/blog/articles" / f"{s}.md"
        if s and not f.exists(): err.append(f"немає тексту {f.relative_to(ROOT)}"); continue
        filled = json.dumps([a[k] for k in ("title", "lead", "description") if a.get(k)] + [a.get("seo_title", "")], ensure_ascii=False)[1:-1] + (f.read_text(encoding="utf-8") if s else "")
        left = re.findall(r"(?<!!)\[[^\]]+\](?!\()", filled)
        if left: err.append(f"{s}: незаповнені плейсхолдери ({len(left)}): {left[0]}")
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
SOCIAL = {  # іконки ті самі, що в картці менеджера на формі
    "linkedin": ("LinkedIn", '<rect x="4" y="10" width="3" height="10" fill="currentColor"></rect><rect x="4" y="4" width="3" height="3" fill="currentColor"></rect><path d="M10 10h3v1.5c.6-1 1.6-1.7 3-1.7 2.7 0 4 1.7 4 4.5V20h-3v-5c0-1.4-.6-2.2-1.8-2.2-1.3 0-2.2.9-2.2 2.4V20h-3z" fill="currentColor"></path>'),
    "facebook": ("Facebook", '<path d="M13.5 21v-8h2.7l.4-3.1h-3.1V8c0-.9.3-1.5 1.6-1.5h1.6V3.7c-.3 0-1.2-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.2H7.6V13h2.7v8z" fill="currentColor"></path>'),
    "telegram": ("Telegram", '<path d="M21 4 2.8 11.2l5.4 1.9L18 7l-7.600 7.200-.3 4.800 2.700-2.700 4.600 3.300z" fill="currentColor"></path>'),
}
icon = lambda n, p: f'<svg width="{n}" height="{n}" viewBox="0 0 24 24" aria-hidden="true">{p}</svg>'


def relink(html, up):
    """Посилання кореневих сторінок → з папки блогу; якорі форми → головна."""
    html = html.replace(' aria-current="page"', "").replace('href="#v2-form"', 'href="index.html#v2-form"')
    html = re.sub(r'(href|src)="(?!https?:|tel:|mailto:|#|/)(?:\./)?([^"]+)"', lambda m: f'{m[1]}="{up}{m[2]}"', html)
    html, n = re.subn(r'<a href="[^"]*"((?: class="[^"]*")?)>Блог</a>', rf'<a href="{up}blog/"\1 aria-current="page">Блог</a>', html)
    return html, n


def cover(a, up, eager):
    c = a["cover"]; load = "" if eager else ' loading="lazy"'
    return f'<div class="bl-card__img" data-mo="photo"><img src="{up}{c["src"]}" alt="{escape(c["alt"])}" width="{c["width"]}" height="{c["height"]}"{load} decoding="async"><i class="ao-b ao-b--l" aria-hidden="true"></i><i class="ao-b ao-b--r" aria-hidden="true"></i></div>'


def day(iso):
    y, m, d = iso.split("-")
    return f'<time datetime="{iso}">{d}.{m}.{y}</time>'


def body_text(a):
    return (ROOT / "tools/blog/articles" / f"{a['slug']}.md").read_text(encoding="utf-8")


def read_time(a):
    """Хвилини читання: ~180 слів за хвилину, якщо read не задано вручну."""
    return a.get("read") or max(1, round(len(re.findall(r"\w+", body_text(a))) / 180))


def split(text, tone, up=""):
    """Кнопка .split сайту → форма на головній."""
    return f'<a href="{up}index.html#v2-form" class="split {tone}"><span class="l">{escape(text)}</span><span class="t">{icon(24, CHEV)}</span></a>'


def card(a, up, tag="h3", featured=False):
    ph = a["status"] == PLACEHOLDER
    if ph:
        when, href = "<span>[ДД.ММ.РРРР]</span>", f'{up}blog/{TYPES[a["category"]]["example"]}/'  # поки статті немає — приклад її типу
    else:
        when, href = day(a.get("date") or a["modified"]), f'{up}blog/{a["slug"]}/'
    if D.get("cards_open"): href = f'{up}blog/{D["cards_open"]}/'  # тимчасово всі картки ведуть на одну статтю
    read = "[N хв]" if ph else f'{read_time(a)} хв'
    dot = '<span aria-hidden="true">·</span>'
    text = f'<p class="bp-featured__text">{escape(a["excerpt"])}</p>\n' if featured and a.get("excerpt") else ""
    return f'''<article class="bl-card{" bp-featured" if featured else ""}" data-mo="rise">
<span class="bl-card__line" aria-hidden="true"></span>
{cover(a, up, featured)}
<div class="bl-card__body">
<div class="bl-card__meta"><span>{TYPES[a["category"]]["name"]}</span>{dot}{when}{dot}<span>{read}</span></div>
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


def breadcrumbs(crumbs, up):
    """Крихти: (JSON-LD, HTML). crumbs — пари (назва, шлях від кореня), останній пункт — поточна сторінка."""
    trail = [("Головна", "")] + crumbs
    data = ld({"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": t, **({"item": f"{SITE}/{p}"} if i < len(trail) else {})} for i, (t, p) in enumerate(trail, 1)]})
    sep = f'<li aria-hidden="true">{icon(14, CHEV)}</li>'
    html = sep.join(
        f'<li><a href="{up}{p or "index.html"}">{escape(t)}</a></li>' if i < len(trail) else f'<li aria-current="page">{escape(t)}</li>'
        for i, (t, p) in enumerate(trail, 1))
    return data, html


def site_header(up):
    header, found = relink(HEADER, up)
    if not found: sys.exit("audit.html: у хедері немає пункту «Блог»")
    return header


def head(title, desc, url, robots, data, up, body_class, og_type="website", extra="", css=""):
    """Спільний початок сторінки: метадані, JSON-LD, стилі."""
    return f'''<!doctype html>
<html lang="uk">
<head>
<!-- Згенеровано tools/blog/build.py — правити content.json або шаблон, не цей файл -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{robots}
<title>{escape(title)}</title>
<meta name="description" content="{escape(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="{og_type}">
<meta property="og:locale" content="uk_UA">
<meta property="og:site_name" content="Molfar">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(desc)}">
<meta property="og:url" content="{url}">
{extra}{chr(10).join(data)}
{BOOT}
{chr(10).join(relink(s, up)[0] for s in STYLES)}
<link rel="stylesheet" href="{up}css/blog.css?v={VER}">{f'{chr(10)}<link rel="stylesheet" href="{up}css/{css}?v={VER}">{chr(10)}<link rel="expect" href="#ar-cover" blocking="render">' if css else ""}
<script type="speculationrules">{{"prefetch":[{{"where":{{"selector_matches":".bl-card__link"}},"eagerness":"moderate"}}]}}</script>
</head>
<body class="au-page {body_class}">

<div class="page__div">
'''


def foot(up, scripts=""):
    """Спільний кінець сторінки: футер і скрипти."""
    return f'''<!-- FOOTER — без змін із головної -->
{relink(FOOTER, up)[0]}
</div>

<script src="{up}js/main.js?v={MAIN}"></script>
<script src="{up}js/motion.js?v=20261202a"></script>
<script src="{up}js/menu.js?v=20261204a"></script>
<script src="{up}js/ai.js?v=20261221c"></script>
<script src="{up}js/blog.js?v={VER}"></script>
{scripts}<div class="ai-toast" role="status" aria-live="polite"></div>
</body>
</html>
'''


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
        crumb_ld, crumbs_html = breadcrumbs(crumbs, up)
        coll = {"@type": "CollectionPage", "name": info["title"].split(" | ")[0] + suffix, "description": desc, "url": url, "inLanguage": "uk",
                "isPartOf": {"@type": "WebSite", "name": "Molfar", "url": f"{SITE}/"}}
        live = [a for a in ([pinned] if pinned and n == 1 else []) + chunk if a["status"] != PLACEHOLDER]
        if live:
            coll["mainEntity"] = {"@type": "ItemList", "itemListElement": [
                {"@type": "ListItem", "position": i, "url": f"{SITE}/blog/{a['slug']}/", "name": a["title"]} for i, a in enumerate(live, 1)]}
        header = site_header(up)
        feat = ""
        if pinned and n == 1:
            feat = f'''<section class="bp-pin" aria-label="Закріплена стаття">
{card(pinned, up, "h2", True)}
</section>
'''
        more = ' data-more="6"' if len(chunk) > 6 else ""
        body = head(title, desc, url, robots, [crumb_ld, ld(coll)], up, "bp-page") + f'''
<!-- ПЕРШИЙ ЕКРАН: крихти, H1, поле AI-агента (компонент хабу .st.au-hero) -->
<div class="st hero__st au-hero bp-hero">{relink(HERO, up)[0]}<div class="st-hd hero__st-hd">{header}</div><div class="hero__div pos-b76 au-hero__txt">
<nav aria-label="Навігаційний шлях"><ol class="au-hero__crumbs">{crumbs_html}</ol></nav>
<h1 class="hero__h1 t-upper">{D["blog"]["h1"][0]} <span class="hero__span">{D["blog"]["h1"][1]}</span></h1>
<form class="bp-ask" role="search" data-ai-ask><span class="bp-ask__ic">{STAR}</span><input class="bp-ask__in" type="search" name="q" autocomplete="off" maxlength="300" aria-label="Запитання до AI-агента Molfar" placeholder="Запитайте AI-агента" data-placeholder-wide="Запитайте AI-агента: яка CRM мені підійде?"><button class="bp-ask__go" type="submit" aria-label="Запитати AI-агента">{icon(24, CHEV)}</button></form>
</div></div>

<!-- Мобільна панель і бокові дії — без змін -->
{relink(DOCK, up)[0]}

<!-- ФІЛЬТР + СТАТТІ (картки .bl-card з головної) -->
<div class="wrap bp-layout">
{nav(up, cat, tag)}
<div class="bp-main">
{feat}<section class="bp-list" aria-labelledby="bp-list-title">
<h2 id="bp-list-title" class="up blog-title__up">{heading[0]}{f' <span class="blog-title__span">{heading[1]}</span>' if heading[1] else ""}</h2>
<div class="bp-grid"{more}>
{chr(10).join(card(a, up) for a in chunk)}
</div>
{pager(path, n, total, up)}
</section>
</div>
</div>

{subscribe()}

''' + foot(up, f'<script src="{up}js/article-open.js?v={VER}"></script>\n')
        out = ROOT / rel / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(body, encoding="utf-8")
        print(f"{rel:34} {len(chunk)} карток")


def social(key, name):
    href = D["links"][key]
    attrs = ' data-placeholder=""' if href == "#" else ' target="_blank" rel="noopener"'
    return f'<a href="{href}"{attrs} class="bp-sub__a up">{name}{icon(24, CHEV)}</a>'


def related(a, n=3):
    """Схожі статті: спершу справжні, серед них — зі спільними темами, далі того самого типу."""
    pool = [x for x in ALL if x is not a]
    score = lambda x: 2 * len(set(x["tags"]) & set(a["tags"])) + (x["category"] == a["category"])
    return sorted(pool, key=lambda x: (x["status"] == PLACEHOLDER, -score(x)))[:n]


def subscribe():
    """Підписка: Telegram і LinkedIn. Один блок для списку й статті."""
    return f'''<!-- ПІДПИСКА: Telegram і LinkedIn -->
<section class="bp-sub" aria-labelledby="bp-sub-title">
<div class="wrap"><div class="bp-sub__box" data-mo="rise">
<div class="bp-sub__txt"><h2 id="bp-sub-title" class="up blog-title__up">Корисне для бізнесу. <span>У вашій стрічці.</span></h2>
<p>Підпишіться, щоб не шукати нові статті самостійно.</p></div>
<div class="bp-sub__act">{social("telegram", "Telegram")}{social("linkedin", "LinkedIn")}</div>
</div></div>
</section>'''


def manager(up):
    """Липка картка менеджера поруч із текстом."""
    m = D["manager"]
    return f'''<aside class="ar-mgr" aria-label="Обговорити проєкт">
<div class="ar-mgr__who"><img src="{up}{m["photo"]}" alt="" width="736" height="925" loading="lazy" decoding="async"><p>{escape(m["name"])}<span>{escape(m["role"])}</span></p></div>
{split("Обговорити проєкт", "light", up)}
</aside>'''


def heading_text(t):
    """H1: слово з дефісом і короткі слова («і», «чи», «в») не відриваються від сусідів."""
    return glue(re.sub(r"(?<=\w)-(?=\w)", "-&#8288;", escape(t)))


def socials(who, cls, keys=None):
    """Іконки соцмереж людини; адреса «#» — заглушка."""
    out = ""
    for key, href in who.get("social", {}).items():
        if keys and key not in keys: continue
        label, path = SOCIAL[key]
        attrs = 'data-placeholder=""' if href == "#" else 'target="_blank" rel="noopener me"'
        out += f'<a href="{escape(href)}" {attrs} class="sm-btn {cls}" aria-label="{escape(who["name"])}: {label}" title="{label}">{icon(22, path)}</a>'
    return out


def cta_manager(up):
    """Ліва частина плашки-заклику: картка менеджера з форми контактів, без кнопки месенджера."""
    m = D["manager"]
    who = next((a for a in AUTHORS.values() if a["name"] == m["name"]), {**m, "social": {}})
    return (f'<div class="ar-cta__who"><img src="{up}{m["photo"]}" alt="{escape(m["name"])}, {escape(m["role"][0].lower() + m["role"][1:])}" width="736" height="925" loading="lazy" decoding="async">'
            f'<div class="ar-cta__id"><p><b>{escape(m["name"])}</b><span>{escape(m["role"])}</span></p><div>{socials(who, "ar-author__s", ("linkedin", "facebook"))}</div></div></div>')


def author_card(who, name, up):
    """Плашка автора: фото, ім'я, посада, опис; у правому куті — соцмережі (адреса «#» — заглушка)."""
    photo = f'<img src="{up}{who["photo"]}" alt="{escape(who["name"])}" width="160" height="160" loading="lazy" decoding="async">' if who.get("photo") else PERSON
    soc = socials(who, "ar-author__s")
    return f'''<div class="ar-author" data-mo="rise"><span class="ar-ava">{photo}</span>
<div class="ar-author__txt"><span class="ar-by__l">Автор статті</span><p class="ar-author__n up">{name}</p>{f'<p class="ar-author__r">{escape(who["role"])}</p>' if who.get("role") else ""}{f'<p class="ar-author__b">{escape(who["bio"])}</p>' if who.get("bio") else ""}</div>
{f'<div class="ar-author__soc">{soc}</div>' if soc else ""}</div>'''


def article(a):
    """Сторінка статті. Один шаблон для новин, гайдів, порівнянь і кейсів."""
    up, rel, demo = "../../", f"blog/{a['slug']}/", a["status"] == "draft"
    kind, cat, who = TYPES[a["category"]], CATS.get(a["category"]), AUTHORS[a["author"]]
    url, img = f"{SITE}/{rel}", f"{SITE}/{a['cover']['src']}"
    art = Article(body_text(a), up, ROOT, lambda t, tone: split(t, tone, up), cta_manager(up), D["cta"])
    if not art.toc: art.errors.append("немає жодного заголовка ##")
    if art.errors: sys.exit(f"Помилки в articles/{a['slug']}.md:\n- " + "\n- ".join(art.errors))

    title = a.get("seo_title") or f"{a['title']} | Molfar"
    crumbs = [("Блог", "blog/")] + ([(cat["name"], f"blog/{a['category']}/")] if cat else []) + [(a["title"], rel)]
    crumb_ld, crumbs_html = breadcrumbs(crumbs, up)
    crumbs_html = crumbs_html.split('<li aria-hidden="true">')
    crumbs_html = '<li aria-hidden="true">'.join(crumbs_html[:2])  # назва статті є в H1, рубрика — у тегах
    robots = ('<!-- Чернетка: noindex, поки в content.json не стане status "published" -->\n<meta name="robots" content="noindex, nofollow">' if demo else
              '<!-- Макет закрито від індексації, як і решту сайту. Після запуску сайту — прибрати цей рядок -->\n<meta name="robots" content="noindex, nofollow">')
    org = {"@type": "Organization", "name": "Molfar", "url": f"{SITE}/"}
    data = {"@type": kind["schema"], "headline": a["title"], "description": a["description"], "image": [img], "inLanguage": "uk",
            "articleSection": kind["name"], "keywords": [TAGS[t]["name"] for t in a["tags"]],
            "mainEntityOfPage": {"@type": "WebPage", "@id": url}, "publisher": org}
    og = f'<meta property="og:image" content="{img}">\n<meta property="og:image:alt" content="{escape(a["cover"]["alt"])}">\n<meta name="twitter:card" content="summary_large_image">\n'
    lds = [crumb_ld]
    pub, mod = a.get("date"), a.get("modified") or a["date"]
    person = who.get("type", "Person")
    data.update({**({"datePublished": pub} if pub else {}), "dateModified": mod, "wordCount": art.words,
                 "author": {"@type": person, "name": who["name"], **({"jobTitle": who["role"]} if who.get("role") and person == "Person" else {}), **({"url": who["url"]} if who.get("url") else {})}})
    og += (f'<meta property="article:published_time" content="{pub}">\n' if pub else "") + f'<meta property="article:modified_time" content="{mod}">\n<meta property="article:section" content="{escape(kind["name"])}">\n'
    tag = lambda label, val: f'<li><span class="ar-tags__l">{label}</span><span class="ar-tag">{val}</span></li>'
    dates = (tag("Опубліковано", day(pub)) if pub else "") + (tag("Оновлено", ('<span class="ar-tag__x">оновлено&nbsp;</span>' if pub else "") + day(mod)) if mod != pub else "") + tag("Читання", f'{read_time(a)} хв<span class="ar-tag__x">&nbsp;читання</span>')
    if art.faq:
        lds.append(ld({"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": t}} for q, t in art.faq]}))
    lds.insert(1, ld(data))

    ava = f'<span class="ar-ava"><img src="{up}{who["photo"]}" alt="" width="48" height="48" loading="lazy" decoding="async"></span>' if who.get("photo") else f'<span class="ar-ava">{PERSON}</span>'
    name = f'<a href="{escape(who["url"])}" rel="author">{escape(who["name"])}</a>' if who.get("url") else escape(who["name"])
    label = f'<a class="ar-tag ar-tag--cat" href="{up}blog/{a["category"]}/">{kind["name"]}</a>' if cat else f'<span class="ar-tag ar-tag--cat">{kind["name"]}</span>'

    ask = quote(f"Стисло перекажи статтю й поясни головне для мого бізнесу: {url}")
    ai = "".join(f'<a class="ai-ex-btn" href="{h}{ask}" target="_blank" rel="noopener" aria-label="Обговорити статтю в {n}" title="{n}"><img src="{up}img/ai-mark-{k}.png" alt="" width="20" height="20"></a>'
                 for k, n, h in (("claude", "Claude", "https://claude.ai/new?q="), ("chatgpt", "ChatGPT", "https://chatgpt.com/?q="), ("perplexity", "Perplexity", "https://www.perplexity.ai/search?q=")))
    text = art.html.replace("<!--AI-->", f'<div class="ar-ai"><span>Обговорити статтю з AI</span><span class="ai-ex-b">{ai}</span></div>', 1).replace("<!--AI-->", "")

    toc = ""
    if len(art.toc) >= 3:  # короткій новині зміст не потрібен
        items = "\n".join(f'<li><a href="#{i}">{escape(re.sub(r"[*`]", "", t))}</a></li>' for i, t in art.toc)
        first = re.sub(r"[*`]", "", art.toc[0][1])
        toc = f'''<nav class="ar-toc" aria-label="Зміст статті"><details open><summary><span class="ar-toc__now">{escape(first)}</span>{icon(24, '<path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z" fill="currentColor"></path>')}</summary>
<ol>
{items}
</ol></details></nav>
'''
    html = head(title, a["description"], url, robots, lds, up, "bp-page ar-page", "article", og, "article.css") + f'''
<!-- Перехід із картки: обробник потрібен до першого кадру, тому тут, а не в кінці сторінки -->
<script src="{up}js/article-open.js?v={VER}"></script>
<!-- ПЕРШИЙ ЕКРАН: крихти, H1, теги (рубрика, автор, дата, час читання), нижче фото на всю ширину -->
<div class="st hero__st ar-hero"><div class="st-hd hero__st-hd">{site_header(up)}</div>
<nav class="ar-crumbs" aria-label="Навігаційний шлях"><ol class="au-hero__crumbs">{crumbs_html}</ol></nav>
<div class="ar-hero__txt">
<h1 class="hero__h1 t-upper" id="ar-title">{heading_text(a["title"])}</h1>
<ul class="ar-tags" aria-label="Про статтю"><li><span class="ar-tags__l">Рубрика</span>{label}</li><li><span class="ar-tags__l">Автор</span><span class="ar-tag ar-tag--who">{ava}{name}</span></li>{dates}</ul>
</div>
<div class="ar-cover" id="ar-cover"><img src="{up}{a["cover"]["src"]}" alt="{escape(a["cover"]["alt"])}" width="{a["cover"]["width"]}" height="{a["cover"]["height"]}" fetchpriority="high" decoding="async"></div>
</div>

<!-- Мобільна панель і бокові дії — без змін -->
{relink(DOCK, up)[0]}

<main class="ar-main">
<!-- ЗМІСТ + ТЕКСТ (tools/blog/articles/{a["slug"]}.md) -->
<div class="wrap ar-layout">
<div class="ar-side">
{toc}{manager(up)}
</div>
<div class="ar-col">
<article class="ar-body" aria-labelledby="ar-title">
{text}
</article>
{author_card(who, name, up)}
</div>
</div>

<!-- СХОЖІ СТАТТІ: картки .bl-card -->
<section class="wrap ar-rel" aria-labelledby="ar-rel-title">
<h2 id="ar-rel-title" class="up blog-title__up">Читайте також. <span class="blog-title__span">Схожі матеріали.</span></h2>
<div class="bp-grid">
{chr(10).join(card(x, up) for x in related(a))}
</div>
<div class="ar-rel__nav" hidden><button type="button" aria-label="Попередня стаття" disabled>{icon(24, BACK)}</button><button type="button" aria-label="Наступна стаття">{icon(24, CHEV)}</button></div>
</section>
</main>

{subscribe()}

''' + foot(up, f'<script src="{up}js/article.js?v={VER}"></script>\n')
    out = ROOT / rel / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    print(f"{rel:34} стаття, {len(art.toc)} розділів")


def main():
    check()
    shutil.rmtree(ROOT / "blog", ignore_errors=True)  # папка blog/ повністю генерується
    pin = next(a for a in ARTS if a.get("pinned"))
    page("blog/", D["blog"], [a for a in ARTS if a is not pin], [("Блог", "blog/")], ("Усі статті", ""), pinned=pin)
    for s, c in CATS.items():
        page(f"blog/{s}/", c, [a for a in ARTS if a["category"] == s], [("Блог", "blog/"), (c["name"], f"blog/{s}/")],
             ("Статті категорії", f"«{c['name']}»."), cat=s)
    for s, t in TAGS.items():
        info = {**t, "title": f"{t['name']}: статті за темою | Блог Molfar", "description": t["lead"]}
        page(f"blog/tag/{s}/", info, [a for a in ARTS if s in a["tags"]], [("Блог", "blog/"), (t["name"], f"blog/tag/{s}/")],
             ("Статті за темою", f"«{t['name']}»."), tag=s)
    for a in ALL:
        if a["status"] != PLACEHOLDER: article(a)


main()
