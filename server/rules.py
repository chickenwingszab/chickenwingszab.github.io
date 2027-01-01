"""Puts the game's own rules into one module for the server function "purse" (server/purse.ts): python3 server/rules.py  (stamp.py does it too)"""
import os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); read = lambda f: open(os.path.join(R, f), encoding='utf-8').read()
def build():
    s = '// Written by server/rules.py from pets.js, frames.js, race.js and ops.js: change those, not this.\n/* eslint-disable */\n// deno-lint-ignore-file\nconst module = undefined;\n' + '\n'.join(read(f) for f in ('pets.js', 'frames.js', 'race.js', 'ops.js')) + '\nexport { Pets, Frames, Race, Ops };\n'
    p = os.path.join(R, 'server/rules.js')
    if not os.path.exists(p) or open(p, encoding='utf-8').read() != s: open(p, 'w', encoding='utf-8').write(s)
if __name__ == '__main__': build()
