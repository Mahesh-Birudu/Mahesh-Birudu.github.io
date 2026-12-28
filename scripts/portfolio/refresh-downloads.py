"""Refresh intentional public distributions from verified local manifests/builds.
No network, tenant access, secrets, dependencies or recovery material are included.
Run from the repository after building the affected SPFx solutions.
"""
from pathlib import Path
import json,zipfile,shutil,hashlib,xml.etree.ElementTree as ET,os
root=Path(__file__).resolve().parents[2]
download=root/'00-portfolio/projects/dev-stories-intranet/downloads';download.mkdir(parents=True,exist_ok=True)
manifest=json.loads((root/'docs/versions.json').read_text(encoding='utf-8'))
packages=[]
for item in manifest['projects']:
 if not item.get('solution'):continue
 project=root/item['path'];config=json.loads((project/'config/package-solution.json').read_text(encoding='utf-8'))
 source=project/'sharepoint'/config['paths']['zippedPackage']
 if not source.exists():raise SystemExit('Build package first: '+str(source))
 with zipfile.ZipFile(source) as archive:
  app=ET.fromstring(archive.read('AppManifest.xml'))
  if app.attrib.get('Version')!=item['solution']:raise SystemExit('Stale package: '+str(source))
 target=download/source.name;shutil.copyfile(source,target);packages.append(target)
shutil.copyfile(root/'docs/versions.json',download/'versions.json')
shutil.copyfile(root/'docs/INTRANET-SETUP.md',download/'INTRANET-SETUP.md')
shutil.copyfile(root/'docs/RELEASE-2026-12.md',download/'RELEASE-2026-12.md')
templates={
 'profile-cards.html':'libraries/m365-profile-cards/templates/profile-cards.html',
 'profile-cards-loading.html':'libraries/m365-profile-cards/templates/profile-cards-loading.html',
 'document-results.html':'libraries/m365-profile-cards/templates/document-results.html',
 'it-document-results.html':'SiteAssets/InformationTechnology/document-results.html',
 'news-results.html':'SiteAssets/News/news-results.html'}
for name,source in templates.items():
 if (root/source).exists():shutil.copyfile(root/source,download/name)
with zipfile.ZipFile(download/'dev-stories-intranet-packages.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as archive:
 for item in packages:archive.write(item,item.name)
 for name in list(templates)+['versions.json','INTRANET-SETUP.md','RELEASE-2026-12.md']:
  if(download/name).exists():archive.write(download/name,name)
excluded={'node_modules','.git','.heft','temp','dist','lib','lib-commonjs','lib-esm','lib-dts','shared','release','Backup','__pycache__'}
def source_files(folders):
 for folder in folders:
  for current,dirs,files in os.walk(root/folder,followlinks=False):
   dirs[:]=[d for d in dirs if d not in excluded and not (Path(current).name=='sharepoint' and d=='solution')]
   for name in files:
    path=Path(current)/name
    if name.startswith('.env') or path.suffix.lower() in ['.log','.sppkg','.zip','.msapp','.map']:continue
    if any(key in name.lower() for key in ['recovery','backup']):continue
    yield path
def source_zip(target,folders):
 with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as archive:
  for path in source_files(folders):archive.write(path,path.relative_to(root).as_posix())
source_zip(download/'dev-stories-intranet-source.zip',['libraries','webparts','extensions','SiteAssets','scripts','docs'])
profile=root/'00-portfolio/projects/m365-profile-cards/downloads'
shutil.copyfile(download/'m365-profile-cards.sppkg',profile/'m365-profile-cards.sppkg')
shutil.copyfile(download/'profile-cards.html',profile/'profile-cards.html')
source_zip(profile/'source.zip',['libraries/m365-profile-cards','libraries/m365-search-brand','libraries/m365-cache-service'])
sums=[]
for file in sorted(download.iterdir()):
 if file.is_file() and file.name!='SHA256SUMS.txt':sums.append(hashlib.sha256(file.read_bytes()).hexdigest()+'  '+file.name)
(download/'SHA256SUMS.txt').write_bytes(('\n'.join(sums)+'\n').encode('utf-8'))
print('Refreshed',len(packages),'verified production packages, templates, safe source archives and checksums')
