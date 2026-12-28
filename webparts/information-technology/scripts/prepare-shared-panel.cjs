// Offline staging of the built local npm package's public distribution, never its source/dependencies.
// A normal npm install resolves the same file: dependency. This path reuses installed packages in this repo.
const fs=require('node:fs'),path=require('node:path');
const source=path.resolve(__dirname,'../../../libraries/m365-profile-cards');
const target=path.resolve(__dirname,'../node_modules/m365-profile-cards');
const manifest=JSON.parse(fs.readFileSync(path.join(source,'package.json'),'utf8'));
const files=['shared/branded-details.js','lib/brandedDetails.d.ts','lib/components/BrandedDetailsPanel.d.ts'];
for(const file of files)if(!fs.existsSync(path.join(source,file)))throw Error('Build libraries/m365-profile-cards first; missing '+file);
// A real local-package link already references the producer; never write through it.
if(fs.existsSync(target)&&fs.realpathSync(target)===fs.realpathSync(source)){console.log('Using installed local package link');process.exit(0);}
for(const file of files){fs.mkdirSync(path.dirname(path.join(target,file)),{recursive:true});fs.copyFileSync(path.join(source,file),path.join(target,file));}
fs.writeFileSync(path.join(target,'package.json'),JSON.stringify(manifest,null,2));
console.log('Staged m365-profile-cards '+manifest.version+' public branded-details distribution; no React/source copies.');
