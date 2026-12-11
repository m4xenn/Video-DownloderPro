const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../src/templates/index.html'),'utf8');
const bulk=fs.readFileSync(require('node:path').join(__dirname,'../src/static/bulk-quality.js'),'utf8');
function section(start,end){return html.slice(html.indexOf(start),html.indexOf(end));}
function element(){return {value:'',innerText:'',className:'',children:[],attributes:{},classList:{add(){},remove(){}},
    setAttribute(k,v){this.attributes[k]=v;},addEventListener(){},appendChild(item){this.children.push(item);},
    replaceChildren(...items){this.children=items;},querySelectorAll(){return this.children;}};}
const nodes=new Map();
const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
let light=false;
const preferences=new Map();
const modes=['light','dark','system'].map(value=>({...element(),value,checked:false}));
const writes=[];
const media={matches:false,addEventListener(event,listener){this.change=listener;}};
const context=vm.createContext({document:{getElementById:get,createElement:element,querySelectorAll:()=>modes,
    documentElement:{classList:{contains:()=>light,toggle(name,value){light=value;}}}},
    window:{matchMedia:()=>media},
    localStorage:{getItem:key=>preferences.get(key),removeItem:key=>preferences.delete(key)},setTimeout:()=>1,
    postJSON:async (route,data)=>{writes.push([route,data.theme]);},
    translations:{tr:{startBtn:'İndir'}},currentLang:'tr',downloadQueue:['https://example.com/a'],
    URL,downloadSubmitting:false,duplicateToken:null,addingLinks:false,
    interfaceText:key=>({linkRequired:'Önce bir bağlantı ekle'})[key],
    videoQualities:[{value:'max',label:'En yüksek'},{value:'720p',label:'720p'}],audioFormats:[{value:'mp3',label:'MP3'}]});
vm.runInContext(bulk.slice(bulk.indexOf('function splitLinks('),bulk.indexOf('function resizeLinkInput('))+
    section('        function updateQualityMenu(type)', '        async function selectFolder()')+
    section('        const systemTheme', '        document.addEventListener("DOMContentLoaded"').replace('{{ saved_theme|default(none)|tojson }}','null')+
    section('        function showToast(', '        // --- 3. İNDİRME')+
    section('        function updateDownloadButtonText()', '        // --- 2. KLASÖR'),context);
get('qualityValue').value='720p';
vm.runInContext("updateQualityMenu('video')",context);
assert.equal(get('qualityValue').value,'720p');
assert.equal(get('qualityText').innerText,'720p');
vm.runInContext("updateQualityMenu('audio')",context);
assert.equal(get('qualityValue').value,'mp3');
assert.equal(modes[2].checked,true);
media.matches=true;
media.change();
assert.equal(light,true);
vm.runInContext("setThemeMode('dark')",context);
assert.equal(light,false);
media.change();
assert.equal(light,false);
vm.runInContext("setThemeMode('light'); setThemeMode('system')",context);
assert.equal(modes[2].checked,true);
assert.equal(light,true);
vm.runInContext("showToast('<img src=x onerror=alert(1)>',true)",context);
assert.equal(get('snackbar').children[1].textContent,'<img src=x onerror=alert(1)>');
assert.equal(get('snackbar').children[1].children.length,0);
vm.runInContext('resetUI()',context);
assert.equal(get('dlBtn').innerText,'İndir (1 Video)');
assert.equal(get('dlBtn').disabled,false);
vm.runInContext('downloadQueue.length=0; updateDownloadButtonText()',context);
assert.equal(get('dlBtn').disabled,true);
assert.equal(get('dlBtn').innerText,'Önce bir bağlantı ekle');
get('urlInput').value='https://example.com/video';
vm.runInContext('updateDownloadButtonText()',context);
assert.equal(get('dlBtn').disabled,false);
assert.equal(get('dlBtn').innerText,'İndir');
vm.runInContext('themeWrite',context).then(()=>{
    assert.deepEqual(writes,[['/set-theme','dark'],['/set-theme','light'],['/set-theme','system']]);
    console.log('Studio, download button, and system theme checks passed');
}).catch(error=>{console.error(error);process.exitCode=1;});
