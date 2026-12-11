// Turns the build into the ready-to-upload website folder: site/
//   site/index.html       home page (from public-home/index.html)
//   site/app/index.html   real app (Google sign-in, saves to Firestore)
//   site/demo/index.html  demo (saves on this phone only)
//   site/404.html         public store pages: mydavaonline.github.io/<name>
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync } from 'node:fs';
const html = readFileSync('dist/index.html', 'utf8');
const withBoot = (js) => html.replace('<head>', '<head><script>' + js + '</script>');
rmSync('site', { recursive: true, force: true });
mkdirSync('site/app', { recursive: true });
mkdirSync('site/demo', { recursive: true });
writeFileSync('site/app/index.html', withBoot("window.__MODE__='app';"));
writeFileSync('site/404.html', withBoot("window.__MODE__='public';"));
writeFileSync('site/demo/index.html', withBoot(`window.__MODE__='demo';
window.__DEMO__=true;window.__LOCAL__=true;window.__IS_OWNER__=true;window.__VIEW__=new URLSearchParams(location.search).has('view')?'public':'';
try{window.__DATA__=JSON.parse(localStorage.getItem('mdo_demo')||'null')}catch(e){}
if(!window.__DATA__)window.__DATA__={profile:null,medicines:[]};`));
copyFileSync('public-home/index.html', 'site/index.html');
mkdirSync('site/about', { recursive: true });
copyFileSync('public-home/about/terms.html', 'site/about/terms.html');
copyFileSync('public-home/about/privacy.html', 'site/about/privacy.html');
writeFileSync('site/.nojekyll', '');
console.log('site/ ready to upload');
