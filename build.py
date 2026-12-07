import pathlib,re
src=pathlib.Path('src');parts=sorted(src.iterdir())
html=''.join(p.read_text() for p in parts)
pathlib.Path('index.html').write_text(html)
mods=re.findall(r'<script type="module">(.*?)</script>',html,re.S)
for i,m in enumerate(mods):pathlib.Path(f'/tmp/niwa_m{i}.mjs').write_text(m)
print('index.html',len(html),'bytes;',len(mods),'module scripts')
