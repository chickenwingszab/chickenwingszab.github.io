"""Gives every file the mark of its own contents, so that an update only makes browsers fetch what really changed.
   python3 server/stamp.py 20261231-71   (the number of the update: goes to version.txt and to the page)
A mark of ten figures is the start of the file's SHA-256: sw.js checks it."""
import hashlib, json, os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); ver = sys.argv[1]; assert re.fullmatch(r'\d{8}-\d+', ver)
sys.path.insert(0, 'server'); import rules; rules.build() # the same rules for the server
one = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:10]
read = lambda f: open(f, encoding='utf-8').read()
def write(f, s):
    if s != read(f): open(f, 'w', encoding='utf-8').write(s)
def put(f, pat, v):
    s, n = re.subn(pat, lambda m: m.group(1) + v + m.group(2), read(f)); assert n, (f, pat); write(f, s)
# the pictures: every one has its own mark, in marks.js, where mark('wear/x.webp') finds it
P = {d: {f[:-5]: one(f'{d}/{f}') for f in sorted(os.listdir(d)) if f.endswith('.webp')} for d in ('home', 'pet', 'spa', 'wear')}
open('marks.js', 'w').write('// Written by server/stamp.py: the mark of every picture, so that a browser keeps it until it changes.\nconst MARKS = ' + json.dumps(P, separators=(',', ':')).replace('},', '},\n') + ", mark = f => { const [d, n] = f.slice(0, -5).split('/'); return `${f}?v=${MARKS[d]?.[n] || 0}`; };\n")
marks = lambda f, pat: write(f, re.sub(pat, lambda m: f'{m.group(1)}?v={one(m.group(1))}', read(f)))
marks('style.css', r'((?:home|wear)/[\w-]+\.webp)(?:\?v=[\w-]+)?')
JS = r'((?<![\w/.-])[a-z][\w.-]*\.js)\?v=[\w-]+'
for f in ('net.js', 'frames.js', 'topup.js'): marks(f, JS) # what these fetch by themselves changes first
for f in ('index.html', 'owner.html', 'move.html'): marks(f, r'((?<![\w/.-])(?:[a-z][\w.-]*\.js|style\.css))\?v=[\w-]+')
marks('index.html', r'(?:(?<=src=")|(?<=href="))(home/[\w-]+\.webp)(?:\?v=[\w-]+)?')
put('index.html', r'(<script [^>]*data-v=")[^"]+(")', ver); open('version.txt', 'w').write(ver + '\n')
