const fs=require('node:fs')
const path=require('node:path')
const modules=module.paths.find(dir=>fs.existsSync(path.join(dir,'three/build/three.min.js')))
if(!modules)throw Error('Install dependencies with npm ci')
const resolve=p=>p.startsWith('node_modules/')?path.join(modules,p.slice(13)):p
const read=p=>fs.readFileSync(resolve(p),'utf8')
const data=p=>fs.readFileSync(resolve(p)).toString('base64')
const isPublic=process.argv.includes('--public')
const dist=isPublic?'dist/public':'dist'
const {voices,meta}=require('./teddy/bundle.cjs')(isPublic)
const lines=n=>read('pack/'+n+'.txt').trim().split(/\r?\n/).map(s=>s.trim())
const words=[...lines('winter'),...lines('party')].map(s=>s.split('|')), pictures=lines('draw')
const unique=values=>new Set(values.map(x=>x.toLowerCase().replaceAll('ё','е'))).size
if(words.some(w=>w.length!==4||w.some(s=>!s)||unique(w)!==4)||unique(words.map(w=>w[0]))!==words.length||unique(pictures)!==pictures.length||words.length<560||pictures.length<56)throw Error('Check decks')
let fonts='',licenses=''
for(const name of ['nunito','rubik']){
 const dir='node_modules/@fontsource-variable/'+name+'/'
 licenses+=read(dir+'LICENSE')+'\n'
 for(const lang of ['latin','cyrillic']){
  fonts+=`@font-face{font-family:${name};font-weight:300 ${name==='rubik'?900:1000};src:url(data:font/woff2;base64,${data(dir+'files/'+name+'-'+lang+'-wght-normal.woff2')}) format("woff2");${lang==='cyrillic'?'unicode-range:U+0400-052F;':''}}\n`
 }
}
const icons=read('pack/symbols.svg')
const aim=read('pack/aim.html')
const ball=read('pack/ball.js')
const js=[
 read('node_modules/qrcode-generator/qrcode.js'),
 `const WORDS=${JSON.stringify(words)}, PICS=${JSON.stringify(pictures)}, AIM=${JSON.stringify(aim)}`,
 read('pack/music.js'),
 `const VOICES=${JSON.stringify(voices)}, LINES=${read('pack/lines.json')}, TEDDY=${JSON.stringify(meta)}`,
 ball,read('pack/sled.js'),read('pack/league.js'),read('pack/play.js'),read('pack/drawing.js'),read('pack/host.js'),read('pack/teddy/host-teddy.js'),read('pack/votes.js')
].join('\n;\n')
const scripts=['plombir','theatre','costume','body3d','face3d','props3d','clock3d','scene','show','moments','transition','narration','preview','tutorial-action','tutorial-table','lesson','focus']
const script=read('node_modules/three/build/three.min.js')+'\n;'+js+'\n;'+scripts.map(n=>read('pack/'+n+'.js')).join('\n;')
licenses+=read('node_modules/three/LICENSE')
new Function(script)
const css=fonts+['style','scene','votes','preview','transition','lesson','studio','drawing'].map(s=>read('pack/'+s+'.css')).join('\n').replace(/studio\.webp/g,()=> 'data:image/webp;base64,'+data('art/studio.webp')).replace(/(league|games|stage)\.png/g,p=>'data:image/png;base64,'+data('art/'+p))
const html=read('pack/index.html').replace('<!--symbols-->',()=>icons).replace('/*css*/',()=>css).replace('/*js*/',()=>script).replace('<!--license-->',()=>'<!--'+licenses+read('pack/qr-license.txt')+'-->')
fs.mkdirSync(dist,{recursive:true})
fs.writeFileSync(dist+'/Снежная лига.html',html)
console.log(words.length,'cards,',pictures.length,'pictures,',html.length,'chars')
