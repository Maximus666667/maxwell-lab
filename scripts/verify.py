from pathlib import Path
import re,subprocess
root=Path(__file__).resolve().parents[1]
errors=[]
for name in ('index.html','style.css','app.js','physics.js','interface.js','software-renderer.js','vendor/three.module.js','vendor/LICENSE.txt'):
 if not (root/'dist'/name).is_file(): errors.append('Missing site file: dist/'+name)
for p in (root/'dist').rglob('*'):
 if p.suffix not in ('.html','.css','.js') or 'vendor' in p.parts:continue
 s=p.read_text()
 refs=re.findall(r"(?:src|href)=[\"']([^\"']+)|(?:from\s*|import\s*)[\"']([^\"']+)|url\(['\"]?([^)'\"]+)",s)
 for group in refs:
  ref=next(x for x in group if x).split('?')[0].split('#')[0]
  if not ref or ':' in ref or ref.startswith('/'):continue
  if not (p.parent/ref).exists(): errors.append('Missing reference: '+str(p.relative_to(root))+' -> '+ref)
for p in (root/'dist').glob('*.js'):
 q=subprocess.run(['node','--input-type=module','--check'],input=p.read_text(),text=True,capture_output=True)
 if q.returncode:errors.append(str(p)+': '+q.stderr)
if errors:print('\n'.join(errors));raise SystemExit(1)
print('PASS: required site files, local references, JavaScript syntax.')
