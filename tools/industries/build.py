#!/usr/bin/env python3
"""Сторінки галузей: python3 tools/industries/build.py (потрібен Pillow — читає розміри фото кейсів).
Тексти — content.py. Шапка, «Як ми працюємо», форма й футер беруться з dev-ecommerce.html, картки послуг — з хабів,
рядок кейсу й «Інші галузі» — з index.html. Після їх зміни сторінки перезібрати. industry-*.html руками не правити.
Фото кейсу: img/industries/<назва>.webp (обкладинка), <назва>-2.webp і -3.webp (екрани, якщо є)."""
from PIL import Image
import re,html,json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from content import *
R=str(Path(__file__).resolve().parents[2])+'/'
T=open(R+'dev-ecommerce.html').read()
hubs={h:open(R+h+'.html').read() for h in('development','integrations','marketing','design','support','business-analysis')}
def cut(a,b): i=T.index(a);return T[i:T.index(b,i)]
HEAD=T[:T.index('<!-- 2. ЩО ВХОДИТЬ')]
PROC=cut('<!-- 5. ЯК МИ ПРАЦЮЄМО','<!-- 6. ЧОМУ')
FORM=cut('<!-- 11. ЗАЯВКА',"<!-- 12. ПОВ'ЯЗАНІ")
FOOT=T[T.index('<footer class="ft'):]
ARW='<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z" fill="currentColor"></path></svg>'
MORE=re.search(r'class="pf-more"><span>.*?</span><i>(.*?)</i>',hubs['development'],re.S).group(1)
HOME=open(R+'index.html').read()
OPEN=re.search(r'<span class="pf-open">.*?</span>(?=<span class="pf-imgs">)',HOME,re.S).group(0)
HMORE=re.search(r'<a href="[^"]*" class="pf-more cases__pf-more">.*?</a>',HOME,re.S).group(0).replace('Більше робіт','Усі кейси')
# рядок кейсу: екрани <img>-2, -3 (якщо є), далі обкладинка
import os
def pics_of(im): return [f'{im}-{i}' for i in (2,3) if os.path.exists(R+f'img/industries/{im}-{i}.webp')]+[im]
NICHE=dict(bugeri="Апсайклінг",ethicall="Екоодяг",mfs="Дизайнерський одяг",stada="Виробник ліків",infivex="Ліки й техніка",almeda="Товари для здоров’я",automaster="Автосервіси",importmaster="Авто зі США",ewlimo="Лімузини",agro="Журнал",fabrika="Поліграфія",vita="Мережа клінік",pelts="Стоматологія",yakist="Мережа клінік",mt="Фурнітура",modus="Двері й фурнітура",gurtovenko="Меблі",dnipro="Арматура",shepetivka="Щебінь",ecobeton="Будматеріали",seagate="Перевезення",afina="Термінали")
NICHE["7port"]="Експорт та імпорт"
BR=re.search(r'<span class="brk">.*?</span></summary>',T,re.S).group(0)
e=lambda s:html.escape(s,quote=False)
ph=lambda s:re.sub(r'(\[[^\]]+\])',r'<span class="in-ph">\1</span>',e(s))
def head(ey,a,b,id,act=''):
    return f'<div class="au-head"><div><span class="ey">{ey}</span></div><h2 id="{id}" class="up">{a} <span>{b}</span></h2>{act}</div>'
def more(t,h,cls=''): return f'<a href="{h}" class="pf-more{cls}"><span>{t}</span><i>{MORE}</i></a>'
def split(t,h,c): return f'<a href="{h}" class="split {c}"><span class="l">{t}</span><span class="t">{ARW}</span></a>'
def others(k):
    """«Інші галузі»: секція «Галузі» з головної без поточної галузі; картки — без змін, номери ті самі"""
    s=re.search(r'<section class="industries__section".*?</section>',HOME,re.S).group(0)
    s,n=re.subn(rf'<a href="industry-{k}\.html" class="ind-card[^"]*">.*?</a>\n','',s,flags=re.S);assert n==1,k
    s=s.replace('class="ind-card on"','class="ind-card"').replace('class="ind-card"','class="ind-card on"',1)
    s=s.replace('<section class="industries__section"','<section class="industries__section in-oth" aria-labelledby="in-oth-title"')
    s=s.replace('<span class="ey">Галузі</span>','<span class="ey">Інші галузі</span>')
    s=re.sub(r'<h2 class="up industries__up">.*?</h2>','<h2 class="up industries__up" id="in-oth-title">Працюємо <span class="industries__span">не лише з вашою галуззю.</span></h2>',s,flags=re.S)
    s=s.replace('<b>01</b> / 08',f'<b>01</b> / 0{len(ORDER)-1}')
    return '<!-- 12. ІНШІ ГАЛУЗІ: секція «Галузі» з головної, картки ті самі -->\n'+s+'\n'
def svc(id):
    for h,s in hubs.items():
        m=re.search(rf'<article class="au-svc" id="svc-{id}".*?</article>',s,re.S)
        if m:
            c=m.group(0).replace(f'svc-{id}',f'rel-{id}')
            c=re.sub(r'<dt>Вартість</dt><dd>.*?</dd>','<dt>Вартість</dt><dd>[від €…]</dd>',c,flags=re.S)
            c=re.sub(r'<dt>Термін</dt><dd>.*?</dd>','<dt>Термін</dt><dd>[від … тижнів]</dd>',c,flags=re.S).replace(' au-svc__fact--free','')
            c=re.sub(r'<a href="(#[^"]*)"([^>]*class="au-svc__more")',rf'<a href="{h}.html#svc-{id}"\2',c)
            c=re.sub(r'<button[^>]*class="au-svc__more".*?</button>','',c,flags=re.S) if 'au-svc__more' in c and '<a ' not in c else c
            assert '<a ' in c,(id,c[-500:])
            return c
    raise KeyError(id)
def dims(p):
    w,h=Image.open(R+p).size
    return f' width="{w}" height="{h}"'
def pos_cls(p): return "img-pos--"+p.replace("%","").replace(" ","-")
def page(k):
    d=I[k];n=d['n'];no=ORDER.index(k)+1;img=f'img/ind-{ {"industrial":"industrial"}.get(k,k)}.jpg'
    url=f'https://molfar.net/industries/{k}/'
    H=HEAD
    cost="Залежить від обсягу: скільки модулів, інтеграцій і даних переносити. [Ціна — уточнити.] Після розмови надсилаємо оцінку за етапами."
    faq=[("Скільки це коштує?",cost),("Скільки часу займає перший етап?","[Термін — уточнити.] Починаємо з найпотрібнішого модуля, щоб ви користувалися системою до завершення всього проєкту.")]+d['faq']
    ld=[{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Головна","item":"https://molfar.net/"},{"@type":"ListItem","position":2,"name":"Галузі","item":"https://molfar.net/industries/"},{"@type":"ListItem","position":3,"name":n}]},
     {"@context":"https://schema.org","@type":"Service","name":d['title'],"description":d['lead'],"audience":{"@type":"BusinessAudience","name":n},"provider":{"@type":"Organization","name":"Molfar","url":"https://molfar.net/"}},
     {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faq]}]
    H=re.sub(r'<title>.*?</title>',lambda m:f"<title>{d['title']} | Molfar</title>",H)
    H=re.sub(r'<meta name="description" content="[^"]*">',lambda m:f'<meta name="description" content="{html.escape(d["lead"])}">',H)
    H=re.sub(r'<link rel="canonical"[^>]*>',f'<link rel="canonical" href="{url}">',H)
    H=re.sub(r'(<script type="application/ld\+json">.*?</script>\n?)+',lambda m:''.join(f'<script type="application/ld+json">{json.dumps(x,ensure_ascii=False)}</script>\n' for x in ld),H,count=1,flags=re.S)
    H=H.replace('</head>','<link rel="stylesheet" href="css/industry.css?v=20270101a">\n</head>')
    H=re.sub(r'<!-- Сторінка підпослуги.*?-->','<!-- Сторінка галузі, згенерована за шаблоном (claude/INDUSTRY_PAGE.md). -->',H)
    H=re.sub(r'<body[^>]*>',f'<body class="au-page sv-page in-page" data-industry="{n}">',H)
    H=H.replace('<li><a href="development.html" aria-current="page">','<li><a href="development.html">')
    H=re.sub(r'<div class="pst hero__pst au-photo">.*?</div>',f'<div class="pst hero__pst au-photo in-photo"><img class="au-photo__img {pos_cls(d["pos"])}" src="{img}" alt="{n}: фото" fetchpriority="high" decoding="async"{dims(img)}></div>',H,count=1,flags=re.S)
    H=H.replace('<div class="st hero__st au-hero">','<div class="st hero__st au-hero in-hero">')
    H=H.replace('<li><a href="development.html">Розробка</a></li><li aria-hidden="true">','<li><a href="industries.html">Галузі</a></li><li aria-hidden="true">')
    H=re.sub(r'<li aria-current="page">.*?</li>',f'<li aria-current="page">{n}</li>',H)
    H=re.sub(r'<h1 .*?</h1>',f'<h1 class="hero__h1 t-upper">{d["h"][0]} <span class="hero__span">{d["h"][1]}</span></h1>',H,flags=re.S)
    H=re.sub(r'<p class="au-hero__lead">.*?</p>',lambda m:f'<p class="au-hero__lead">{d["lead"]}</p>',H,flags=re.S)
    b=[H]
    b.append(f'''<!-- 2. БОЛІ ГАЛУЗІ → послуга, що їх закриває -->
<section class="au-reasons" id="au-reasons" aria-labelledby="au-reasons-title"><div class="wrap">
{head("Болі галузі","Впізнали свою ситуацію?","Є рішення.","au-reasons-title")}
<div class="au-reasons__grid">
'''+'\n'.join(f'<article class="au-reason" data-mo="rise"><span class="au-reason__n" aria-hidden="true">/0{i}</span><div class="au-reason__body"><h3 class="au-reason__title">{t}</h3><p class="au-reason__text">{x}</p><div class="au-reason__rec"><span class="au-reason__cap">Рекомендуємо</span>{more(r[0],r[1])}</div></div></article>' for i,(t,x,r) in enumerate(d['pains'],1))+'\n</div></div></section>\n')
    PN=["Старт","Розвиток","Система"]
    def pk(i,p):
        pre='' if not i else f'<li class="in-pack__all">Усе з пакета «{PN[i-1]}»</li>'
        return f'''<article class="in-pack" data-mo="rise"><h3 class="in-pack__t">{PN[i]}</h3><p class="in-pack__w">{p[0]}.</p>
<ul class="in-pack__l">{pre}{"".join(f"<li>{x}</li>" for x in p[1])}</ul>
<dl class="in-pack__f"><div><dt>Вартість</dt><dd>[від €…]</dd></div><div><dt>Термін</dt><dd>[від … тижнів]</dd></div></dl>
<a href="#v2-form" class="in-pack__a" data-pack="{PN[i]}"><span>Обговорити «{PN[i]}»</span><i>{ARW}</i></a></article>'''
    b.append(f'''<!-- 3. ПАКЕТНІ РІШЕННЯ -->
<section class="in-packs" id="in-packs" aria-labelledby="in-packs-title"><div class="wrap">
{head("Пакетні рішення","Почніть з малого.","Решту додамо, коли знадобиться.","in-packs-title")}
<div class="in-packs__g">'''+'\n'.join(pk(i,p) for i,p in enumerate(d['packs']))+'</div></div></section>\n')
    # інтеграції: вкладки за напрямом і плитки систем, як «Технології» на головній. Знак — перша літера, доки немає логотипа
    groups=[(a,sy.split(', ')) for a,sy,_,_ in d['integ']]
    tab=lambda n,c,g:f'<button type="button" class="in-int__tab" data-g="{g}" aria-pressed="{"false" if g else "true"}">{n}<span>{c}</span></button>'
    b.append(f"""<!-- 4. ІНТЕГРАЦІЇ: вкладки за напрямом, плитки систем (css/industry.css .in-int, js/industry.js) -->
<section class="in-int" id="in-int" aria-labelledby="in-int-title"><div class="wrap">
{head("Інтеграції","З’єднаємо з тим,","чим ви вже користуєтеся.","in-int-title",'<div class="au-head__act">'+more("Усі інтеграції","integrations.html")+'</div>')}
<div class="in-int__b"><div class="in-int__tabs" role="group" aria-label="Напрям інтеграції">"""+tab('Усі',sum(len(x) for _,x in groups),'')+''.join(tab(n,len(x),i) for i,(n,x) in enumerate(groups,1))+"""</div>
<ul class="in-int__g">
"""+'\n'.join(f'<li class="in-int__i" data-g="{i}"><span class="in-int__m" aria-hidden="true">{x[0].upper()}</span><span>{ph(x[0].upper()+x[1:])}<span class="sr-only"> — {n}</span></span></li>' for i,(n,g) in enumerate(groups,1) for x in g)+'\n</ul></div></div></section>\n')
    c=d['lead_case']
    rows=[(c['slug'],c['name'],c['img'],c['tags'])]+[(s,nm,im,[t,NICHE[im]]) for s,nm,im,t,_ in d['cases']]
    def row(s,nm,im,tags):
        fs=pics_of(im)
        pics=''
        for n_,x in enumerate(fs,1):
            w,h=Image.open(R+f'img/industries/{x}.webp').size
            pics+=f'<img src="img/industries/{x}.webp" alt="{nm} — фото {n_}" width="{round(w*133/h)}" height="133" loading="lazy">'
        return f'<a href="{P}{s}" class="pf-row"><span class="pf-name">{nm}</span><span class="pf-tags">'+''.join(f'<span class="pf-tag">{t}</span>' for t in tags)+f'</span>{OPEN}<span class="pf-imgs">{pics}</span></a>'
    b.append(f"""<!-- 5. КЕЙСИ ГАЛУЗІ: секція головної (css/base.css .pf, css/cases.css, js/cases.js) -->
<section id="v2-cases" class="pf cases__pf">
<div class="pf-head"><span class="ey">Кейси галузі</span><h2 class="pf-h2">Що ми вже зробили <br><span>у цій галузі.</span></h2>{HMORE}</div>
<div>
"""+'\n'.join(row(*r) for r in rows)+'\n</div></section>\n')
    b.append(f'''<!-- 6. СПЕЦИФІКА ГАЛУЗІ -->
<section class="sv-scope in-spec" id="in-spec" aria-labelledby="in-spec-title"><div class="wrap">
{head("Специфіка","Що враховуємо","ще до першого макета.","in-spec-title")}
<ol class="cg">'''+''.join(f'<li><div class="cg__c{" is-on" if i==1 else ""}"><h3 class="cg__t">{t}</h3><span class="cg__n" aria-hidden="true">{i}</span><div class="cg__m"><div><p class="cg__d">{x}</p></div></div></div></li>' for i,(t,x) in enumerate(d['spec'],1))+'</ol></div></section>\n')
    b.append(re.sub(r'<h2 class="up sa-h2">.*?</h2>','<h2 class="up sa-h2">Чотири кроки. <span class="process-compact__span">Без сюрпризів.</span></h2>',PROC,flags=re.S).replace('<!-- 5.','<!-- 7.'))
    b.append(f'''<!-- 8. ПОСЛУГИ ДЛЯ ГАЛУЗІ -->
<section class="au-audits in-svc" id="in-svc" aria-labelledby="in-svc-title"><div class="wrap">
{head("Послуги","З чого починають","компанії вашої галузі.","in-svc-title",'<div class="au-head__act">'+more("Усі послуги","index.html#v2-services")+'</div>')}
<div class="au-svc-grid" role="list">'''+'\n'.join(svc(x) for x in d['svc'])+'</div></div></section>\n')
    b.append('''<!-- 9. FAQ -->
<section class="faq__section" id="v2-faq"><div class="wrap faq__wrap"><div class="faq__div"><span class="ey">FAQ</span></div>
<div class="faq__div--v2"><div class="faq__div--v3"><h2 class="up faq__up">Часті питання</h2></div><div class="faq__div--v4">
'''+'\n'.join(f'<details class="fq faq__fq"{" open" if i==1 else ""}><summary class="faq__summary"><span class="fq-n">0{i}</span><span class="faq__span"><span class="up faq__up--v2">{q}</span></span>{BR}<p class="faq__p t-16">{a}</p></details>' for i,(q,a) in enumerate(faq,1))+'\n</div></div></div></section>\n')
    b.append(f'''<!-- 10. SEO-ТЕКСТ -->
<section class="seo__section sv-seo" id="v2-seo"><div class="wrap seo__wrap"><div class="seo__div"><span class="ey">Про рішення</span></div><div class="seo__div--v2 sv-seo__main"><article class="sv-seo__text">
<h2 class="up seo__up">{d["title"]}</h2><div class="seo-box"><p class="seo__p t-16">{d["lead"]}</p>
<h3 class="sv-seo__h">Що автоматизуємо</h3><ul class="sv-seo__list t-16">{"".join(f"<li>{t}: {x[0].lower()+x[1:]}</li>" for t,x,_ in d["steps"])}</ul>
<h3 class="sv-seo__h">З чим інтегруємо</h3><ul class="sv-seo__list t-16">{"".join(f"<li>{a}: {s}</li>" for a,s,_,_ in d["integ"])}</ul>
<h3 class="sv-seo__h">Як почати</h3><p class="seo__p t-16">Розкажіть, як процес працює зараз і що в ньому забирає найбільше часу. Ми запропонуємо перший етап, оцінимо його й покажемо, що можна додати згодом.</p></div>
<button type="button" class="seo-btn">Читати більше +</button></article></div></div></section>
''')
    F=FORM.replace('<!-- 11. ЗАЯВКА — форма з хабу; послуга вписана в поле задачі -->','<!-- 11. ЗАЯВКА: галузь вписана в поле задачі -->')
    F=re.sub(r'<h2 class="up fd__up">.*?</h2>',f'<h2 class="up fd__up">Розкажіть про свій процес. <span class="fd__span--v5">Запропонуємо перший етап.</span></h2>',F,flags=re.S)
    F=F.replace('aria-label="Заявка: Розробка інтернет-магазину"',f'aria-label="Заявка: {n}"').replace('>Розробка інтернет-магазину. </textarea>',f'>Галузь: {n}. </textarea>')
    b.append(F)
    b.append(others(k))
    FT=FOOT.replace('<a href="development.html" aria-current="page">','<a href="development.html">')
    FT=FT.replace(f'<a href="industry-{k}.html">',f'<a href="industry-{k}.html" aria-current="page">')
    assert FT.count('href="industry-')==len(ORDER),'у футері dev-ecommerce.html немає посилань на галузі'
    FT=FT.replace('<script src="js/service.js','<script src="js/industry.js?v=20261231a"></script>\n<script src="js/service.js')
    b.append(FT)
    s='\n'.join(b)
    left=[w for w in('інтернет-магазину</span>','Розробка інтернет-магазину') if w in s and k not in()]
    if left:print(k,'leftover',left)
    open(R+f'industry-{k}.html','w').write(s)
for k in ORDER: page(k)
print('ok')
