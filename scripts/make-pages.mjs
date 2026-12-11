// Turns the build into: Page.html (for Apps Script) and docs/index.html (the public demo).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const html = readFileSync('dist/index.html', 'utf8');
writeFileSync('Page.html', html);
const boot = `<script>
window.__DEMO__=true;window.__IS_OWNER__=true;window.__VIEW__=new URLSearchParams(location.search).has('view')?'public':'';
window.__APP_URL__='https://mydavaonline.github.io/demo/';
try{window.__DATA__=JSON.parse(localStorage.getItem('mdo_demo')||'null')}catch(e){}
if(!window.__DATA__)window.__DATA__={profile:null,medicines:[]};
</script>`;
mkdirSync('docs', { recursive: true });
writeFileSync('docs/index.html', html.replace('<head>', '<head>' + boot));
writeFileSync('docs/.nojekyll', '');
console.log('Page.html and docs/index.html updated');
