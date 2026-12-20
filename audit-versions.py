from pathlib import Path
import re,zipfile,io
root=Path.cwd()
files=[root/'docs/INTRANET-SETUP.md',root/'00-portfolio/projects/dev-stories-intranet/index.html']
for p in files:
 s=p.read_text(encoding='utf-8-sig')
 for a,b in [('1.5.1.0','1.5.2.0'),('1.0.6.0','1.0.11.0'),('2.0.1.0','2.0.4.0')]:s=s.replace(a,b)
 s=re.sub(r'(extensions/m365-extensions\s*\|\s*)1\.5\.2\.0',r'\g<1>1.8.10.0',s)
 s=re.sub(r'(webparts/m365-search-verticals\s*\|\s*)1\.0\.0\.0',r'\g<1>1.0.1.0',s)
 s=s.replace('header mega menu in 1.5.2.0','header mega menu in 1.8.10.0').replace('Intranet assistant update — 1.8.3','Intranet assistant update').replace('Version 1.8.8 adds','The current header release (1.8.10.0) includes')
 p.write_text(s,encoding='utf-8')
downloads=root/'00-portfolio/projects/dev-stories-intranet/downloads'
(downloads/'INTRANET-SETUP.md').write_bytes((root/'docs/INTRANET-SETUP.md').read_bytes())
for archive in [downloads/'dev-stories-intranet-packages.zip',downloads/'dev-stories-intranet-source.zip',root/'00-portfolio/projects/m365-profile-cards/downloads/source.zip']:
 with zipfile.ZipFile(archive) as z: contents={e.filename:(e,z.read(e)) for e in z.infolist()}
 out=io.BytesIO()
 with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
  for name,(entry,data) in contents.items():
   candidate=(downloads/name) if archive.name=='dev-stories-intranet-packages.zip' else root/name
   if candidate.is_file() and not name.endswith('.zip'):data=candidate.read_bytes()
   z.writestr(entry,data)
 archive.write_bytes(out.getvalue())
# Cache labels describe the current deployed release, not an old header version.
p=root/'00-portfolio/projects/dev-stories-intranet/demo.html';s=p.read_text().replace('1.8.8-demo2','1.8.10-demo');p.write_text(s)
print('Updated guide copies and refreshed all three existing archives from matching repository paths.')
