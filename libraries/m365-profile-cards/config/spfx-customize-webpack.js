/** Heft's supported SPFx hook: emit PDF runtime resources as ordinary assets.
 * A webpack Worker entry is deliberately avoided because SPFx ManifestPlugin
 * requires component manifests for async entrypoints.
 */
module.exports = configuration => {
  configuration.module.rules.push({
    resourceQuery: /devstories-pdf-worker/,
    type: 'asset/resource',
    generator: { filename: 'pdf.worker-5.7.284.[contenthash].js' }
  });
  configuration.module.rules.push({
    test: /pdfjs-dist[\\/](cmaps|standard_fonts)[\\/].*\.(bcmap|pfb|ttf)$/,
    type: 'asset/resource',
    generator: { filename: '[name][ext]' }
  });
  configuration.plugins.push({apply(compiler){
    compiler.hooks.thisCompilation.tap('DevStoriesPdfLicenses',compilation=>{
      compilation.hooks.processAssets.tap({name:'DevStoriesPdfLicenses',stage:compiler.webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONAL},()=>{
        const fs=require('node:fs'),path=require('node:path'),root=path.dirname(require.resolve('pdfjs-dist/package.json'));
        for(const directory of ['','cmaps','standard_fonts']){
          for(const file of fs.readdirSync(path.join(root,directory)).filter(name=>name.startsWith('LICENSE'))){
            compilation.emitAsset('pdfjs-5.7.284-license-'+(directory||'pdfjs')+'-'+file+'.txt',new compiler.webpack.sources.RawSource(fs.readFileSync(path.join(root,directory,file))));
          }
        }
      });
    });
  }});
};
