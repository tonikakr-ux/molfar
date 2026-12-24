"""Текст статті (Markdown + блоки Molfar) → HTML. Синтаксис описано в tools/blog/ARTICLE.md."""
import re
from html import escape

TR = dict(zip("абвгґдезиіклмнопрстуфь’'", ["a","b","v","h","g","d","e","z","y","i","k","l","m","n","o","p","r","s","t","u","f","","",""]))
TR.update({"є": "ie", "ж": "zh", "ї": "i", "й": "i", "х": "kh", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "shch", "ю": "iu", "я": "ia"})
CROSS = '<path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z" fill="currentColor"></path>'
BRK = ('<span class="brk"><svg class="c" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M1 7V1h6M33 1h6v6M39 33v6h-6M7 39H1v-6" fill="none" stroke="currentColor" stroke-width="1.33"></path></svg>'
       f'<svg class="plus" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">{CROSS}</svg></span>')
QUOTE = '<svg width="24" height="20" viewBox="0 0 24 20" fill="currentColor"><path d="M0 0h10v11l-5 9H1l3-9H0zM14 0h10v11l-5 9h-4l3-9h-4z"/></svg>'
PERSON = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="1.2"></circle><path d="M4.5 19.5v-2.5c2-1.6 4.6-2.5 7.5-2.5s5.5.9 7.5 2.5v2.5z" fill="none" stroke="currentColor" stroke-width="1.2"></path></svg>'


def glue(html):
    """Короткі слова («з», «і», «чи») не лишаються наприкінці рядка."""
    return re.sub(r"(?<![\w&;])(\w{1,2}) (?=\S)", r"\1&nbsp;", html)


def slugify(text):
    s = "".join(TR.get(ch, ch) for ch in text.lower())
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:60].strip("-") or "rozdil"


class Article:
    """Розбирає текст і накопичує: toc — заголовки H2, faq — пари питання/відповідь, images — шляхи фото."""

    def __init__(self, text, up, root, split, manager="", cta=None):
        self.up, self.root, self.split, self.manager, self.cta = up, root, split, manager, cta or {}
        self.toc, self.faq, self.images, self.errors, self.ids = [], [], [], [], set()
        self.words = len(re.findall(r"\w+", text))
        self.html = self.blocks(text.replace("\r\n", "\n").split("\n"))

    # ---- рядок: **жирний**, *курсив*, `код`, [посилання](адреса) ----
    def inline(self, t):
        t = escape(t.strip(), quote=False)
        t = re.sub(r"`([^`]+)`", r"<code>\1</code>", t)
        t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
        t = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", t)
        return re.sub(r"\[([^\[\]]+)\]\(([^)\s]+)\)", lambda m: self.link(m[1], m[2]), t)

    def link(self, text, href):
        if re.match(r"https?://", href): return f'<a href="{escape(href)}" target="_blank" rel="noopener">{text}</a>'
        if re.match(r"(#|mailto:|tel:)", href): return f'<a href="{escape(href)}">{text}</a>'
        if ":" in href.split("/")[0]:
            self.errors.append(f"недозволена адреса посилання: {href}"); return text
        path = href.lstrip("/")
        return f'<a href="{self.up}{escape(path)}">{text}</a>'

    def heading_id(self, text):
        base = i = slugify(re.sub(r"[\[\]*`]", "", text)); n = 2
        while i in self.ids: i = f"{base}-{n}"; n += 1
        self.ids.add(i); return i

    def blocks(self, lines):
        out, i, n = [], 0, len(lines)
        special = re.compile(r"(#{2,3} |[-*] |\d+\. |> |\||!\[|:::)")
        while i < n:
            ln = lines[i].rstrip()
            if not ln: i += 1; continue
            if ln.startswith(":::"):
                name, _, arg = ln[3:].strip().partition(" "); body = []; i += 1
                while i < n and lines[i].strip() != ":::": body.append(lines[i]); i += 1
                if i >= n: self.errors.append(f"блок :::{name} не закрито")
                i += 1
                fn = getattr(self, "b_" + name, None)
                if not fn: self.errors.append(f"невідомий блок :::{name}"); continue
                out.append(fn(arg.strip(), body)); continue
            if m := re.match(r"(#{1,6}) (.+)", ln):
                lvl = len(m[1]); i += 1
                if lvl not in (2, 3): self.errors.append(f"у тексті дозволено лише ## і ###: {ln}"); continue
                if lvl == 3 and not self.toc: self.errors.append(f"### стоїть перед першим ##: {ln}")
                hid = self.heading_id(m[2])
                if lvl == 2: self.toc.append((hid, m[2]))
                out.append(f'<h{lvl} id="{hid}">{self.inline(m[2])}</h{lvl}>'); continue
            if m := re.match(r'!\[([^\]]*)\]\((\S+?)(?: "(.*)")?\)$', ln):
                out.append(self.image(*m.groups())); i += 1; continue
            if ln.startswith("|"):
                rows = []
                while i < n and lines[i].startswith("|"): rows.append(lines[i]); i += 1
                out.append(self.table(rows)); continue
            if re.match(r"([-*]|\d+\.) ", ln):
                tag = "ol" if ln[0].isdigit() else "ul"; items = []
                while i < n and (m := re.match(r"(?:[-*]|\d+\.) (.+)", lines[i])): items.append(m[1]); i += 1
                out.append(self.list(items, tag)); continue
            para = []
            while i < n and lines[i].strip() and not (para and special.match(lines[i])): para.append(lines[i].strip().removeprefix("> ")); i += 1
            out.append(f"<p>{self.inline(' '.join(para))}</p>")
        # сусідні варіанти порівняння — в одну сітку
        html = "\n".join(out)
        return re.sub(r'(?:<div class="ar-opt".*?</div><!--/opt-->\n?)+', lambda m: f'<div class="ar-opts">\n{m[0].replace("<!--/opt-->", "").rstrip()}\n</div>\n', html, flags=re.S)

    def list(self, items, tag="ul"):
        return f"<{tag}>\n" + "\n".join(f"<li>{self.inline(x)}</li>" for x in items) + f"\n</{tag}>"

    def image(self, alt, src, caption):
        f = self.root / src
        if not alt: self.errors.append(f"фото без alt: {src}")
        if not f.exists(): self.errors.append(f"немає фото: {src}"); return ""
        self.images.append(src)
        w, h = image_size(f)
        cap = f"<figcaption>{self.inline(caption)}</figcaption>" if caption else ""
        return f'<figure class="ar-fig"><div class="ar-fig__img" data-mo="photo"><img src="{self.up}{escape(src)}" alt="{escape(alt)}" width="{w}" height="{h}" loading="lazy" decoding="async"></div>{cap}</figure>'

    def table(self, rows, caption=""):
        cells = [[c.strip() for c in r.strip().strip("|").split("|")] for r in rows]
        if len(cells) < 3 or not all(re.fullmatch(r":?-+:?", c) for c in cells[1]):
            self.errors.append("таблиця: другий рядок має бути |---|---|"); return ""
        if len({len(r) for r in cells}) > 1: self.errors.append(f"таблиця: різна кількість колонок ({' / '.join(cells[0])})")
        head = "".join(f'<th scope="col" role="columnheader">{self.inline(c)}</th>' for c in cells[0])
        body = "\n".join('<tr role="row">' + "".join(f'<th scope="row" role="rowheader">{self.inline(c)}</th>' if k == 0 else f'<td role="cell">{self.inline(c)}</td>' for k, c in enumerate(r)) + "</tr>" for r in cells[2:])
        cap = f"<caption>{self.inline(caption)}</caption>" if caption else ""
        label = escape(re.sub(r"[*`]", "", caption) or "Таблиця: " + ", ".join(cells[0]))
        pair = " ar-table--pair" if len(cells[0]) == 3 else ""  # два варіанти: на мобайлі без прокрутки вбік; role — бо display:grid знімає семантику таблиці
        return f'<div class="ar-table{pair}" role="region" aria-label="{label}" tabindex="0" data-mo="rise"><table role="table">{cap}<thead role="rowgroup"><tr role="row">{head}</tr></thead>\n<tbody role="rowgroup">\n{body}\n</tbody></table></div>'

    # ---- блоки ::: ----
    def b_table(self, arg, body): return self.table([x for x in body if x.strip()], arg)

    def b_summary(self, arg, body):
        return f'<div class="ar-sum" data-mo="rise"><p class="ar-sum__t up">{self.inline(arg or "Коротко")}</p>\n{self.blocks(body)}\n<!--AI--></div>'

    def callout(self, kind, title, body):
        return f'<div class="ar-note ar-note--{kind}" role="note" data-mo="rise"><p class="ar-note__t"><span class="ey">{self.inline(title)}</span></p>\n{self.blocks(body)}</div>'

    def b_note(self, arg, body): return self.callout("info", arg or "Варто знати", body)
    def b_important(self, arg, body): return self.callout("alert", arg or "Важливо", body)

    def b_quote(self, arg, body):
        name, _, role = arg.partition("|")
        who = f'<figcaption><b>{self.inline(name)}</b>{f"<span>{self.inline(role)}</span>" if role.strip() else ""}</figcaption>' if name.strip() else ""
        return f'<figure class="ar-quote" data-mo="rise"><span class="ar-quote__m" aria-hidden="true">{QUOTE}</span><div><blockquote>{self.blocks(body)}</blockquote>{who}</div></figure>'

    def pairs(self, body):
        return [tuple(self.inline(x) for x in ln.split("|", 1)) for ln in body if "|" in ln]

    def b_facts(self, arg, body):
        return '<dl class="ar-facts" data-mo="rise">' + "".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in self.pairs(body)) + "</dl>"

    def b_results(self, arg, body):
        return '<ul class="ar-res" data-mo="rise">' + "".join(f'<li><b class="up">{a}</b><span>{b}</span></li>' for a, b in self.pairs(body)) + "</ul>"

    def b_option(self, arg, body):
        plus = [x[2:] for x in body if x.startswith("+ ")]; minus = [x[2:] for x in body if x.startswith("- ")]
        fit = " ".join(x.strip() for x in body if x.strip() and x[:2] not in ("+ ", "- "))
        part = lambda t, items, c: f'<p class="ar-opt__l">{t}</p><ul class="ar-opt__{c}">' + "".join(f"<li>{self.inline(x)}</li>" for x in items) + "</ul>" if items else ""
        hid = self.heading_id(arg)
        return f'<div class="ar-opt" data-mo="rise"><h3 id="{hid}">{self.inline(arg)}</h3>{part("Переваги", plus, "p")}{part("Обмеження", minus, "m")}{f"<p class={chr(34)}ar-opt__fit{chr(34)}>{self.inline(fit)}</p>" if fit else ""}</div><!--/opt-->'

    def b_cta(self, arg, body):
        """Без тексту — універсальна плашка з content.json («cta»); свій заголовок, текст і кнопка її перекривають."""
        title, _, btn = (x.strip() for x in arg.partition("|"))
        title, btn = title or self.cta["title"], btn or self.cta["button"]
        if not any(x.strip() for x in body): body = self.cta["text"]
        return f'<aside class="ar-cta" aria-label="Зв’язатися з Molfar" data-mo="rise">{self.manager}<div class="ar-cta__txt"><p class="ar-cta__t up">{glue(self.inline(title))}</p>\n<div class="ar-cta__b">{self.blocks(body)}</div>{self.split(btn, "light")}</div></aside>'

    def b_faq(self, arg, body):
        items = []
        for ln in body:
            if ln.startswith("? "): items.append([ln[2:].strip(), []])
            elif ln.strip() and items: items[-1][1].append(ln.strip())
        out = []
        for k, (q, a) in enumerate(items, 1):
            text = " ".join(a)
            if not text: self.errors.append(f"FAQ без відповіді: {q}")
            self.faq.append((q, re.sub(r"\[([^\[\]]+)\]\([^)]+\)", r"\1", text).replace("**", "")))
            out.append(f'<details class="fq faq__fq"{" open" if k == 1 else ""}><summary class="faq__summary"><span class="fq-n">{k:02}</span><span class="faq__span"><span class="up faq__up--v2">{self.inline(q)}</span></span>{BRK}</summary><p class="faq__p">{self.inline(text)}</p></details>')
        return '<div class="ar-faq">\n' + "\n".join(out) + "\n</div>"

    def b_sources(self, arg, body):
        return f'<div class="ar-src"><p class="ar-src__t">{self.inline(arg or "Джерела")}</p>\n{self.blocks(body)}</div>'


def image_size(path):
    """Ширина й висота PNG / JPEG / WebP без сторонніх бібліотек."""
    b = path.read_bytes()
    if b[:8] == b"\x89PNG\r\n\x1a\n": return int.from_bytes(b[16:20], "big"), int.from_bytes(b[20:24], "big")
    if b[:4] == b"RIFF":
        k = b[12:16]
        if k == b"VP8X": return 1 + int.from_bytes(b[24:27], "little"), 1 + int.from_bytes(b[27:30], "little")
        if k == b"VP8L": v = int.from_bytes(b[21:25], "little"); return (v & 0x3FFF) + 1, (v >> 14 & 0x3FFF) + 1
        return int.from_bytes(b[26:28], "little") & 0x3FFF, int.from_bytes(b[28:30], "little") & 0x3FFF
    i = 2
    while i < len(b) - 9:
        if b[i] != 0xFF: i += 1; continue
        if 0xC0 <= b[i + 1] <= 0xCF and b[i + 1] not in (0xC4, 0xC8, 0xCC): return int.from_bytes(b[i + 7:i + 9], "big"), int.from_bytes(b[i + 5:i + 7], "big")
        i += 2 + int.from_bytes(b[i + 2:i + 4], "big")
    raise ValueError(f"невідомий формат зображення: {path}")
