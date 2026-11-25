"""VITIP.ONE migration: page buttons (.btn*, .linkbtn) -> framework <Button>. Usage: btnconvert.py <pages dir> <file>..."""
import re, os, sys

IMPORT = "import { Button } from '@vitip/web-framework/ui';"
ATTR = r'(?:\s+[\w:-]+(?:=(?:"[^"]*"|\{(?:[^{}]|\{[^{}]*\})*\}))?)'
OPEN = re.compile(r'<(button|Link|a)(' + ATTR + r'*?)\s+className="((?:btn|linkbtn)(?:\s[^"]*)?)"')

def mapping(cls):
    toks = cls.split()
    extra = []
    if toks[0] == 'linkbtn':
        rest = [t for t in toks[1:]]
        if 'danger-link' in rest:
            rest.remove('danger-link'); extra.append('text-destructive')
        return ' variant="link" size="sm"', ['h-auto', 'p-0'] + extra + rest
    variant = ' variant="secondary"'
    size = ''
    rest = []
    for t in toks[1:]:
        if t == 'btn-primary': variant = ''
        elif t == 'btn-danger': variant = ' variant="destructive"'
        elif t == 'btn-danger-outline': variant = ' variant="outline"'; extra += ['border-destructive', 'text-destructive']
        elif t == 'btn-ghost': variant = ' variant="ghost"'
        elif t == 'btn-sm': size = ' size="sm"'
        elif t == 'btn-link': variant = ' variant="link"'; size = ' size="sm"'; extra += ['h-auto', 'p-0']
        else: rest.append(t)
    return variant + size, extra + rest

def convert(s):
    out, i, n = [], 0, 0
    while True:
        m = OPEN.search(s, i)
        if not m:
            out.append(s[i:]); break
        tag, before, cls = m.group(1), m.group(2), m.group(3)
        out.append(s[i:m.start()])
        close = f'</{tag}>'
        j = s.index(close, m.end())
        nested = re.search(r'<' + tag + r'[\s>]', s[m.end():j])
        assert not nested, s[m.start():j][:160]
        rest = s[m.end():j]
        vp, classes = mapping(cls)
        cn = f' className="{" ".join(classes)}"' if classes else ''
        if tag == 'button':
            out.append(f'<Button{vp}{cn}{before}' + rest + '</Button>')
        else:
            out.append(f'<Button asChild{vp}{cn}><{tag}{before}' + rest + close + '</Button>')
        i = j + len(close)
        n += 1
    return ''.join(out), n

root = sys.argv[1]
for f in sys.argv[2:]:
    p = os.path.join(root, f)
    raw = open(p, 'rb').read().decode('utf-8')
    crlf = '\r\n' in raw
    s = raw.replace('\r\n', '\n') if crlf else raw
    s2, n = convert(s)
    if n and IMPORT not in s2:
        last = [m.end() for m in re.finditer(r"^import [^\n]*;\n", s2, re.M)][-1]
        s2 = s2[:last] + IMPORT + '\n' + s2[last:]
    if crlf: s2 = s2.replace('\n', '\r\n')
    open(p, 'wb').write(s2.encode('utf-8'))
    left = len(re.findall(r'className="(?:btn|linkbtn)\b', s2))
    print(f'{f}: {n} converted, {left} left')
