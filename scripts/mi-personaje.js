// Ficha libre: un único personaje, guardado local.
const sheetKey='compendio-mi-personaje-v1';
const sheetAttrs=['Fuerza','Destreza','Constitución','Inteligencia','Sabiduría','Carisma'];
const sheetSkills=[['Acrobacias',1],['Arcanos',3],['Atletismo',0],['Engaño',5],['Historia',3],['Interpretación',5],['Intimidación',5],['Investigación',3],['Juego de manos',1],['Medicina',4],['Naturaleza',3],['Percepción',4],['Perspicacia',4],['Persuasión',5],['Religión',3],['Sigilo',1],['Supervivencia',4],['Trato con animales',4]];
const sheetParts=['Identidad','Características','Combate y estado','Habilidades','Ataques y equipo','Rasgos y competencias','Conjuros','Historia y personalidad'];
const sheetShort=['Identidad','Características','Combate','Habilidades','Equipo','Rasgos','Conjuros','Historia'];
let sheetData={fields:{},skills:{},saves:{},entries:{'Ataques y equipo':[],'Rasgos y competencias':[],'Conjuros':[]},weapons:[],overrides:{}},sheetPart=0;
try{const d=JSON.parse(localStorage.getItem(sheetKey)||'null');if(d)sheetData={...sheetData,...d};}catch(e){}
function sheetSave(){try{localStorage.setItem(sheetKey,JSON.stringify(sheetData));}catch(e){alert('No se pudo guardar la ficha en este dispositivo.');}}
const sheetMod=i=>Math.floor((Number(sheetData.fields['attr'+i]??10)-10)/2);
const sheetSign=n=>n>=0?'+'+n:String(n);
const sheetField=(key,label,type='text',hint='')=>'<label class="sheet-field">'+esc(label)+'<input data-sheet-field="'+esc(key)+'" type="'+type+'" value="'+esc(sheetData.fields[key]??'')+'" '+(hint?'placeholder="'+esc(hint)+'"':'')+'></label>';
const sheetArea=(key,label)=>'<label class="sheet-field">'+esc(label)+'<textarea data-sheet-field="'+esc(key)+'">'+esc(sheetData.fields[key]??'')+'</textarea></label>';
function sheetCalc(key,base){return sheetData.overrides[key]!==undefined&&sheetData.overrides[key]!==''?Number(sheetData.overrides[key]):base;}
function sheetManual(key,label,base){return '<details class="sheet-advanced"><summary>Ajuste manual</summary><label class="sheet-field">'+esc(label)+'<input type="number" data-sheet-override="'+esc(key)+'" placeholder="'+base+'" value="'+esc(sheetData.overrides[key]??'')+'"></label><small>Déjalo vacío para usar el cálculo automático.</small></details>';}
function sheetSectionIntro(title,desc){return '<div class="sheet-section-heading"><h3>'+title+'</h3><p>'+desc+'</p></div>';}
function sheetSelect(key,label,options){const value=sheetData.fields[key]??'';return '<label class="sheet-field">'+esc(label)+'<select data-sheet-field="'+esc(key)+'"><option value="">Seleccionar…</option>'+options.map(v=>'<option value="'+esc(v)+'" '+(value===v?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';}
function sheetSpecies(){return (catalogs.general||[]).filter(x=>x.category==='Especies');}
function sheetClasses(){return [...new Set((catalogs.traits||[]).filter(x=>x.category==='Rasgos de clase').map(x=>(x.description.match(/Clase:\s*([^\\n]+)/i)||[])[1]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));}
function sheetSubclasses(cls){return [...new Set((catalogs.traits||[]).filter(x=>x.category==='Rasgos de subclase'&&(x.description.match(/Clase:\s*([^\\n]+)/i)||[])[1]===cls).map(x=>(x.description.match(/Subclase:\s*([^\\n]+)/i)||[])[1]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));}
function sheetLineages(species){const rec=sheetSpecies().find(x=>x.name===species),d=rec?.description||'';const m=d.match(/(?:Elige un linaje|Elige una ascendencia|Elige un antepasado dracónico)[:.]?\\s*([^\\n.]+)/i);return m?m[1].split(/,| o /).map(x=>x.trim()).filter(Boolean):[];}
function sheetTraitCards(records){if(!records.length)return '<p class="sheet-empty">No hay rasgos disponibles para las opciones seleccionadas y el nivel actual.</p>';return '<div class="sheet-trait-list">'+records.map(x=>'<article class="sheet-trait-card"><strong>'+esc(x.name)+'</strong><p>'+esc(x.description.replace(/^(?:Clase|Subclase|Nivel):[^\\n]*\\n?/gim,'').trim())+'</p></article>').join('')+'</div>';}
function sheetSelectedSpecies(){return sheetSpecies().find(x=>x.name===sheetData.fields['Especie']);}
function sheetClassTraits(){const cls=sheetData.fields['Clase'],sub=sheetData.fields['Subclase'],lvl=Math.max(1,Number(sheetData.fields['Nivel']||1));return (catalogs.traits||[]).filter(x=>{const d=x.description||'',c=(d.match(/Clase:\\s*([^\\n]+)/i)||[])[1],n=Number((d.match(/Nivel:\\s*(\\d+)/i)||[])[1]||1);if(x.category==='Rasgos de clase')return c===cls&&n<=lvl;if(x.category==='Rasgos de subclase')return c===cls&&((d.match(/Subclase:\\s*([^\\n]+)/i)||[])[1]===sub)&&!!sub&&n<=lvl;return false;});}
function sheetWeaponAdd(x){const a=sheetData.weapons||(sheetData.weapons=[]);if(a.some(w=>w.name===x.name))return;a.push({name:x.name,damage:x.damage||'—',properties:x.properties||'',weaponGroup:x.weaponGroup||'',mastery:x.mastery||'',description:x.description||'',proficient:true});sheetSave();renderSheet();}
function sheetWeaponAbility(w){const p=(w.properties||'').toLowerCase(),g=(w.weaponGroup||'').toLowerCase();if(g.includes('distancia')||p.includes('munición')||p.includes('arrojadiza')&&p.includes('sutil'))return 'Destreza';if(p.includes('sutil'))return Number(sheetData.fields.attr1||10)>Number(sheetData.fields.attr0||10)?'Destreza':'Fuerza';return 'Fuerza';}
function sheetAbilityMod(name){const i=sheetAttrs.indexOf(name);return i<0?0:sheetMod(i);}
function sheetProf(){const lvl=Math.max(1,Number(sheetData.fields['Nivel']||1));return Math.floor((lvl-1)/4)+2;}
function sheetWeaponCard(w,i){const ability=w.ability||sheetWeaponAbility(w),mod=sheetAbilityMod(ability),attack=mod+(w.proficient===false?0:sheetProf()),dice=(w.damage||'').match(/\\d+d\\d+/i)?.[0]||'—';return '<article class="sheet-combat-card sheet-weapon-card"><div class="sheet-weapon-title"><strong>'+esc(w.name)+'</strong><button type="button" data-sheet-weapon-remove="'+i+'">Quitar</button></div><div class="sheet-weapon-stats"><div><small>Ataque</small><b>'+sheetSign(attack)+'</b></div><div><small>Daño</small><b>'+esc(dice)+(mod>=0?' +':' ')+mod+'</b></div><div><small>Tipo</small><b>'+esc((w.damage||'').replace(/^.*?d\\d+\\s*/i,'')||'—')+'</b></div></div><small>'+esc(w.properties||'')+(w.mastery?' · Maestría: '+esc(w.mastery):'')+'</small><label class="sheet-check"><input type="checkbox" data-sheet-weapon-prof="'+i+'" '+(w.proficient!==false?'checked':'')+'> Competente</label><label class="sheet-field"><span>Aptitud</span><select data-sheet-weapon-ability="'+i+'">'+['Fuerza','Destreza'].map(a=>'<option '+(ability===a?'selected':'')+'>'+a+'</option>').join('')+'</select></label></article>';}
function renderSheet(restoreY=null,restoreTabs=null){
 $('sectionSearch').parentElement.style.display='none';$('filters').style.display='none';$('count').style.display='none';$('empty').style.display='none';$('catalogError').hidden=true;$('entries').style.display='block';
 const f=sheetData.fields,part=sheetParts[sheetPart];
 let html='<div class="sheet"><div class="sheet-status"><span>Ficha libre</span><span>Guardado automático en este dispositivo</span></div><nav class="sheet-tabs" aria-label="Secciones de la ficha">'+sheetParts.map((p,i)=>'<button type="button" data-sheet-part="'+i+'" aria-pressed="'+(i===sheetPart)+'" title="'+esc(p)+'">'+sheetShort[i]+'</button>').join('')+'</nav><div class="sheet-content">';
 if(sheetPart===0){
  html+=sheetSectionIntro('Identidad','Selecciona las opciones del personaje. Sus rasgos se actualizarán automáticamente.')+'<div class="sheet-grid sheet-identity">';
  html+=sheetField('Nombre del personaje','Nombre del personaje')+sheetField('Jugador','Jugador');
  html+=sheetSelect('Especie','Especie',sheetSpecies().map(x=>x.name));
  const lineages=sheetLineages(f['Especie']);html+=lineages.length?sheetSelect('Linaje','Linaje / ascendencia',lineages):sheetField('Linaje','Linaje / ascendencia');
  html+=sheetSelect('Clase','Clase',sheetClasses());
  const subs=sheetSubclasses(f['Clase']);html+=subs.length?sheetSelect('Subclase','Subclase',subs):sheetField('Subclase','Subclase');
  html+=sheetField('Trasfondo','Trasfondo')+sheetField('Nivel','Nivel','number')+sheetSelect('Alineamiento','Alineamiento',['Legal bueno','Neutral bueno','Caótico bueno','Legal neutral','Neutral','Caótico neutral','Legal malvado','Neutral malvado','Caótico malvado'])+sheetField('Experiencia','Experiencia','number');
  html+='</div>';
  const sp=sheetSelectedSpecies();if(sp)html+='<section class="sheet-auto-traits"><h4>Rasgos de especie · '+esc(sp.name)+'</h4>'+sheetTraitCards([{name:sp.name,description:sp.description}])+'</section>';
  if(f['Clase'])html+='<section class="sheet-auto-traits"><h4>Rasgos de clase y subclase · Nivel '+Math.max(1,Number(f['Nivel']||1))+'</h4>'+sheetTraitCards(sheetClassTraits())+'</section>';
  html+='<details class="sheet-advanced"><summary>Detalles adicionales</summary><div class="sheet-grid">'+sheetField('Imagen','URL de imagen')+'</div></details>';
 }
 if(sheetPart===1){
  html+=sheetSectionIntro('Características','Anota las seis puntuaciones. Los modificadores se calculan automáticamente.')+'<div class="sheet-ability-grid">';
  sheetAttrs.forEach((a,i)=>{html+='<article class="sheet-ability"><label>'+a+'<input data-sheet-field="attr'+i+'" type="number" value="'+esc(f['attr'+i]??'10')+'"></label><div class="sheet-modifier"><small>Modificador</small><strong>'+sheetSign(sheetMod(i))+'</strong></div><label class="sheet-check"><input type="checkbox" data-sheet-save="'+i+'" '+(sheetData.saves[i]?'checked':'')+'> Competencia en salvación</label><div class="sheet-save-total">Salvación <b>'+sheetSign(sheetMod(i)+(sheetData.saves[i]?Number(f['Competencia']||2):0))+'</b></div></article>';});
  html+='</div><div class="sheet-subsection">'+sheetField('Competencia','Bonificador por competencia','number','Ej. 2')+'</div>';
 }
 if(sheetPart===2){
  html+=sheetSectionIntro('Combate y estado','Valores defensivos, puntos de golpe y condiciones.')+'<div class="sheet-combat-grid">';
  ['Clase de armadura','Iniciativa','Velocidad','PG actuales','PG máximos','PG temporales','Dados de golpe','Éxitos contra muerte','Fallos contra muerte','Agotamiento'].forEach(k=>html+='<article class="sheet-combat-card">'+sheetField(k,k,'number')+'</article>');
  html+='</div>';
  const weapons=sheetData.weapons||[];html+='<section class="sheet-auto-traits"><h4>Armas equipadas</h4>'+(weapons.length?'<div class="sheet-combat-grid">'+weapons.map(sheetWeaponCard).join('')+'</div>':'<p class="sheet-empty">Añade armas desde la sección Equipo para ver aquí sus bonificadores y daño.</p>')+'</section><div class="sheet-subsection">'+sheetArea('Condiciones','Condiciones y efectos activos')+'</div>';
 }
 if(sheetPart===3){
  html+=sheetSectionIntro('Habilidades','Selecciona tu grado de competencia. Los bonificadores se calculan con la característica correspondiente.')+'<div class="sheet-skill-list">';
  sheetSkills.forEach(([a,i],j)=>{const rank=Number(sheetData.skills[j]||0),base=sheetMod(i)+rank*Number(f['Competencia']||2),bonus=sheetCalc('skill'+j,base);html+='<article class="sheet-skill"><div class="sheet-skill-top"><strong>'+esc(a)+'</strong><b>'+sheetSign(bonus)+'</b></div><label class="sheet-field"><span>Competencia</span><select data-sheet-skill="'+j+'">'+['Sin competencia','Competente','Pericia'].map((v,k)=>'<option value="'+k+'" '+(rank===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+sheetManual('skill'+j,'Bonificador total',base)+'</article>';});
  html+='</div>';
 }
 if([4,5,6].includes(sheetPart)){
  const descriptions={4:'Armas, armaduras, objetos y otros elementos que lleva el personaje.',5:'Rasgos, dotes, competencias y capacidades del personaje.',6:'Conjuros conocidos o preparados y otros datos de lanzamiento.'};
  const key=sheetPart===4?'items':sheetPart===5?'traits':'spells';
  html+=sheetSectionIntro(esc(part),descriptions[sheetPart])+'<div class="sheet-actions"><button type="button" class="sheet-primary" data-sheet-catalog>＋ Añadir desde el compendio</button><button type="button" data-sheet-add="custom">＋ Añadir manualmente</button></div><div id="sheetPicker"></div><div class="sheet-entry-list">';
  const arr=sheetData.entries[part]||[];
  if(sheetPart===4&&(sheetData.weapons||[]).length)html+='<h4 class="sheet-list-heading">Armas añadidas · también aparecen en Combate</h4><div class="sheet-combat-grid">'+sheetData.weapons.map((w,i)=>'<article class="sheet-entry"><strong>'+esc(w.name)+'</strong><p>'+esc(w.damage)+' · '+esc(w.properties)+'</p><button type="button" data-sheet-weapon-remove="'+i+'">Quitar arma</button></article>').join('')+'</div>';
  if(!arr.length&&!((sheetPart===4)&&(sheetData.weapons||[]).length))html+='<p class="sheet-empty">Todavía no has añadido elementos a esta sección.</p>';
  arr.forEach((e,i)=>{html+='<article class="sheet-entry"><div class="sheet-entry-head"><strong>Elemento '+(i+1)+'</strong><button type="button" class="sheet-remove" data-sheet-remove="'+i+'">Eliminar</button></div>'+sheetField(part+'-'+i+'-name','Nombre')+sheetArea(part+'-'+i+'-desc','Descripción')+'</article>';});
  html+='</div>';
 }
 if(sheetPart===7){
  html+=sheetSectionIntro('Historia y personalidad','Describe el pasado, las motivaciones y los vínculos del personaje.')+'<div class="sheet-grid">';
  ['Edad','Altura','Peso'].forEach(k=>html+=sheetField(k,k));
  html+='</div><div class="sheet-subsection">'+['Descripción física','Personalidad','Ideales','Vínculos','Defectos','Historia','Aliados y organizaciones','Notas de campaña'].map(k=>sheetArea(k,k)).join('')+'</div>';
 }
 html+='</div></div>';$('entries').innerHTML=html;
 if(restoreTabs!==null){const nav=$('entries').querySelector('.sheet-tabs');if(nav)nav.scrollLeft=restoreTabs;}
 if(restoreY!==null){requestAnimationFrame(()=>window.scrollTo(0,restoreY));}
}
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.sheetField!==undefined){sheetData.fields[t.dataset.sheetField]=t.value;sheetSave();}if(t.dataset.sheetOverride!==undefined){sheetData.overrides[t.dataset.sheetOverride]=t.value;sheetSave();}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.sheetWeaponProf!==undefined){sheetData.weapons[Number(t.dataset.sheetWeaponProf)].proficient=t.checked;sheetSave();renderSheet();}else if(t.dataset.sheetWeaponAbility!==undefined){sheetData.weapons[Number(t.dataset.sheetWeaponAbility)].ability=t.value;sheetSave();renderSheet();}else if(t.dataset.sheetSave!==undefined){sheetData.saves[t.dataset.sheetSave]=t.checked;sheetSave();renderSheet();}else if(t.dataset.sheetSkill!==undefined){sheetData.skills[t.dataset.sheetSkill]=Number(t.value);sheetSave();renderSheet();}else if(t.dataset.sheetField!==undefined&&(t.dataset.sheetField==='Competencia'||t.dataset.sheetField.startsWith('attr')||['Especie','Clase','Subclase','Nivel','Linaje'].includes(t.dataset.sheetField)))renderSheet();});
function sheetAdd(name='',desc=''){const p=sheetParts[sheetPart],arr=sheetData.entries[p]||(sheetData.entries[p]=[]),i=arr.length;arr.push({});sheetData.fields[p+'-'+i+'-name']=name;sheetData.fields[p+'-'+i+'-desc']=desc;sheetSave();renderSheet();}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.sheetPart!==undefined){const y=window.scrollY,nav=$('entries').querySelector('.sheet-tabs'),x=nav?nav.scrollLeft:0;sheetPart=Number(b.dataset.sheetPart);renderSheet(y,x);}else if(b.dataset.sheetWeaponRemove!==undefined){sheetData.weapons.splice(Number(b.dataset.sheetWeaponRemove),1);sheetSave();renderSheet();}else if(b.dataset.sheetAdd!==undefined)sheetAdd();else if(b.dataset.sheetRemove!==undefined){const p=sheetParts[sheetPart],i=Number(b.dataset.sheetRemove),a=sheetData.entries[p];a.splice(i,1);for(let j=i;j<a.length;j++)for(const k of ['name','desc'])sheetData.fields[p+'-'+j+'-'+k]=sheetData.fields[p+'-'+(j+1)+'-'+k]||'';for(const k of ['name','desc'])delete sheetData.fields[p+'-'+a.length+'-'+k];sheetSave();renderSheet();}else if(b.dataset.sheetCatalog!==undefined){const key=sheetPart===4?'items':sheetPart===5?'traits':'spells',list=catalogs[key]||[],box=$('sheetPicker');box.innerHTML='<label class="sheet-field">Buscar en catálogo<input id="sheetQuery" type="search" placeholder="Escribe un nombre…"></label><div id="sheetMatches"></div>';const show=()=>{const q=normalizeText($('sheetQuery').value);const matches=list.map((x,i)=>({x,i})).filter(({x})=>normalizeText(x.name||x.title||'').includes(q)).slice(0,30);$('sheetMatches').innerHTML=matches.map(({x,i})=>'<button type="button" data-sheet-import="'+i+'">'+esc(x.name||x.title)+'</button>').join('')||'<p class="sheet-empty">No hay coincidencias.</p>';};box.querySelector('input').addEventListener('input',show);show();}else if(b.dataset.sheetImport!==undefined){const key=sheetPart===4?'items':sheetPart===5?'traits':'spells',x=(catalogs[key]||[])[Number(b.dataset.sheetImport)];if(x){if(sheetPart===4&&x.type==='Arma')sheetWeaponAdd(x);else sheetAdd(x.name||x.title||'',x.description||x.statBlock||'');}}});
