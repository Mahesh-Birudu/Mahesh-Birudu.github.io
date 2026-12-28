const esbuild=require('esbuild');
esbuild.buildSync({entryPoints:['src/brandedDetails.ts'],outfile:'shared/branded-details.js',bundle:true,platform:'browser',format:'cjs',target:'es2020',external:['react','react-dom','@fluentui/*','@mahesh/m365-search-brand']});
console.log('Built public branded-details subpath with external React / Fluent UI.');
