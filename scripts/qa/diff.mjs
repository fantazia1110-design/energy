/**
 * Pixel-compare two screenshot folders made by shots.mjs. Prints per-image changed-pixel ratio. Exit 1 if any differ.
 * Usage: node scripts/qa/diff.mjs <dirA> <dirB> [tolerance=0]   (needs python3 + Pillow)
 */
import { spawnSync } from 'node:child_process';
const [,, a, b, tol='0'] = process.argv;
const py = `
import sys,os
from PIL import Image, ImageChops
a,b,tol=sys.argv[1],sys.argv[2],float(sys.argv[3]); bad=0; n=0
for f in sorted(os.listdir(a)):
    if not f.endswith('.png') or not os.path.exists(os.path.join(b,f)): continue
    x=Image.open(os.path.join(a,f)).convert('RGB'); y=Image.open(os.path.join(b,f)).convert('RGB'); n+=1
    if x.size!=y.size: print('SIZE',f,x.size,y.size); bad+=1; continue
    d=ImageChops.difference(x,y).getbbox()
    if d:
        px=sum(1 for p in ImageChops.difference(x,y).convert('L').getdata() if p>8)
        r=px/(x.size[0]*x.size[1])
        if r>tol: print('DIFF',f,'%.5f'%r,d); bad+=1
print('compared',n,'different',bad); sys.exit(1 if bad else 0)
`;
const r = spawnSync('python3', ['-c', py, a, b, tol], { stdio: 'inherit' });
process.exit(r.status ?? 1);
