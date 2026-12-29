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
function sheetClasses(){return [...new Set((catalogs.traits||[]).filter(x=>x.category==='Rasgos de clase').map(x=>(x.description.match(/Clase:\s*([^\n]+)/i)||[])[1]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));}
function sheetSubclasses(cls){return [...new Set((catalogs.traits||[]).filter(x=>x.category==='Rasgos de subclase'&&(x.description.match(/Clase:\s*([^\n]+)/i)||[])[1]===cls).map(x=>(x.description.match(/Subclase:\s*([^\n]+)/i)||[])[1]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));}
function sheetLineages(species){const d=sheetSpecies().find(x=>x.name===species)?.description||'';if(species==='Tiefling'){const m=d.match(/Elige un legado:\s*([^.]+)/i);return m?[...new Set([...m[1].matchAll(/Abisal|Ctónico|Infernal/gi)].map(x=>x[0][0].toUpperCase()+x[0].slice(1).toLowerCase()))]:[];}const m=d.match(/Elige un linaje:\s*([^.]+)/i)||d.match(/Elige una ascendencia entre seis linajes gigantes:\s*([^.]+)/i);return m?m[1].split(/,| o /).map(x=>x.trim()).filter(Boolean):[];}
function sheetLineageDescription(species,lineage){const d=sheetSpecies().find(x=>x.name===species)?.description||'';if(!lineage)return '';return d.split(/(?<=[.!?])\s+/).filter(sentence=>normalizeText(sentence).includes(normalizeText(lineage))).join(' ');}
function sheetTraitCards(records){if(!records.length)return '<p class="sheet-empty">No hay rasgos disponibles para las opciones seleccionadas y el nivel actual.</p>';return '<div class="sheet-trait-list">'+records.map(x=>'<article class="sheet-trait-card"><strong>'+esc(x.name)+'</strong><p>'+esc(x.description.replace(/^(?:Clase|Subclase|Nivel):[^\n]*\n?/gim,'').trim())+'</p></article>').join('')+'</div>';}
function sheetSelectedSpecies(){return sheetSpecies().find(x=>x.name===sheetData.fields['Especie']);}
function sheetBackgroundSkills(){const bg=(catalogs.general||[]).find(x=>x.category==='Trasfondos'&&x.name===sheetData.fields['Trasfondo']);const line=(bg?.description||'').match(/Competencias en habilidades:\s*([^\n]+)/i);return line?line[1].replace(/\s+y\s+/i,', ').split(',').map(x=>normalizeText(x.trim())):[];}
function sheetClassTraits(){const cls=sheetData.fields['Clase'],sub=sheetData.fields['Subclase'],lvl=Math.max(1,Number(sheetData.fields['Nivel']||1));return (catalogs.traits||[]).filter(x=>{const d=x.description||'',c=(d.match(/Clase:\s*([^\n]+)/i)||[])[1],n=Number((d.match(/Nivel:\s*(\d+)/i)||[])[1]||1);if(x.category==='Rasgos de clase')return c===cls&&n<=lvl;if(x.category==='Rasgos de subclase')return c===cls&&((d.match(/Subclase:\s*([^\n]+)/i)||[])[1]===sub)&&!!sub&&n<=lvl;return false;});}
// Equipo inicial automático: se usa siempre el paquete A del Manual del Jugador 2024.
function sheetCatalogMatch(name){
 const norm=v=>normalizeText(v).replace(/[^a-z0-9 ]/g,'').trim().replace(/\s+/g,' ');
 const aliases={
  'hacha a dos manos':'Hacha a dos manos','hacha de mano':'Hacha de mano','armadura de cuero':'Armadura de cuero',
  'cota de malla':'Cota de malla','camisote de malla':'Camisote de malla','espada larga':'Espada larga',
  'espadon':'Espadón','mangual':'Mangual','hoz':'Hoz','lanza':'Lanza','daga':'Daga','jabalina':'Jabalina',
  'cimitarra':'Cimitarra','espada corta':'Espada corta','arco largo':'Arco largo','arco corto':'Arco corto',
  'escudo':'Escudo','flecha':'Flecha','carcaj':'Carcaj','paquete de explorador':'Paquete de explorador',
  'paquete de explorador de mazmorras':'Paquete de explorador de mazmorras','paquete de artista':'Paquete de artista',
  'paquete de sacerdote':'Paquete de sacerdote','paquete de erudito':'Paquete de erudito','paquete de ladron':'Paquete de ladrón',
  'herramientas de ladron':'Herramientas de ladrón','kit de herborista':'Kit de herborista','simbolo sagrado':'Símbolo sagrado',
  'tunica':'Túnica','libro':'Libro','libro de conjuros':'Libro','herramientas de carpintero':'Herramientas de carpintero',
  'laud':'Laúd','instrumento musical':'Laúd','baston':'Bastón','baston foco arcano':'Bastón','cristal foco arcano':'Cristal','orbe foco arcano':'Orbe'
 };
 const wanted=norm(aliases[norm(name)]||name);
 return (catalogs.items||[]).find(x=>norm(x.name)===wanted||norm(x.name).replace(/s$/,'')===wanted.replace(/s$/,''));
}
function sheetParseEquipmentList(text,source){
 return text.replace(/\s+y\s+(?=\d+\s*(?:po|pl|pe|pc)\b)/gi,', ').replace(/\s+/g,' ').split(/,\s*/).map(part=>part.trim()).filter(Boolean).map(part=>{
  const money=part.match(/^(\d+)\s*(po|pl|pe|pc)\b/i);
  if(money)return {name:money[1]+' '+money[2].toLowerCase(),qty:1,currency:true,source};
  const q=part.match(/^(\d+)\s+(.+)$/),qty=q?Number(q[1]):1,name=q?q[2]:part;
  const catalog=sheetCatalogMatch(name);
  return {name:catalog?.name||name,qty,catalog,source};
 });
}
function sheetBackgroundEquipment(){
 const bg=(catalogs.general||[]).find(x=>x.category==='Trasfondos'&&x.name===sheetData.fields['Trasfondo']);
 const raw=(bg?.description||'').match(/Equipo:\s*([\s\S]*)/i)?.[1]||'';
 const m=raw.match(/\(A\)\s*([\s\S]*?)\s*,?\s*o\s*\(B\)\s*([\s\S]*)/i);
 if(!m)return {bg,raw,options:[],choice:'A',items:[]};
 return {bg,raw,options:[m[1],m[2]],choice:'A',items:sheetParseEquipmentList(m[1],'Trasfondo · '+bg.name)};
}
function sheetBackgroundChoice(){return '';}
function sheetBackgroundItems(){return sheetBackgroundEquipment().items;}
const sheetClassEquipmentPackages={
 'Bárbaro':'Hacha a dos manos, 4 Hachas de mano, Paquete de explorador, 15 po',
 'Bardo':'Armadura de cuero, 2 Dagas, Laúd, Paquete de artista, 19 po',
 'Clérigo':'Camisote de malla, Escudo, Maza, Símbolo sagrado, Paquete de sacerdote, 7 po',
 'Druida':'Armadura de cuero, Escudo, Hoz, Bastón, Paquete de explorador, Kit de herborista, 9 po',
 'Guerrero':'Cota de malla, Espadón, Mangual, 8 Jabalinas, Paquete de explorador de mazmorras, 4 po',
 'Monje':'Lanza, 5 Dagas, Herramientas de carpintero, Paquete de explorador, 11 po',
 'Paladín':'Cota de malla, Escudo, Espada larga, 6 Jabalinas, Símbolo sagrado, Paquete de sacerdote, 9 po',
 'Explorador':'Armadura de cuero tachonado, Cimitarra, Espada corta, Arco largo, 20 Flechas, Carcaj, Ramita de muérdago, Paquete de explorador, 7 po',
 'Pícaro':'Armadura de cuero, 2 Dagas, Espada corta, Arco corto, 20 Flechas, Carcaj, Herramientas de ladrón, Paquete de ladrón, 8 po',
 'Hechicero':'Lanza, 2 Dagas, Cristal (foco arcano), Paquete de explorador de mazmorras, 28 po',
 'Brujo':'Armadura de cuero, Hoz, 2 Dagas, Orbe (foco arcano), Libro (saber oculto), Paquete de erudito, 15 po',
 'Mago':'2 Dagas, Bastón (foco arcano), Túnica, Libro de conjuros, Paquete de erudito, 5 po'
};
function sheetClassEquipment(){
 const cls=sheetData.fields['Clase'],raw=sheetClassEquipmentPackages[cls]||'';
 return raw?{className:cls,items:sheetParseEquipmentList(raw,'Clase · '+cls)}:{className:cls,items:[]};
}
function sheetAutomaticEquipment(){return [...sheetBackgroundItems(),...sheetClassEquipment().items];}
function sheetAutomaticCombatEquipment(){return sheetAutomaticEquipment().filter(e=>e.catalog&&(/arma|armadura|escudo|munición/i.test(e.catalog.type||'')||/flecha|poción/i.test(e.name)));}
function sheetAutomaticWeapons(){return sheetAutomaticCombatEquipment().filter(e=>e.catalog?.type==='Arma');}
function sheetCombatCatalogItems(){
 return (sheetData.combatItems||[]).map((x,i)=>({...x,index:i})).filter(x=>x);
}
function sheetBackgroundCombat(){
 return sheetBackgroundItems().filter(e=>e.catalog&&(/arma|armadura|escudo|poción|munición/i.test(e.catalog.type||'')||/poción/i.test(e.name)));
}
function sheetBackgroundItemCard(e,combat=false){
 const x=e.catalog,weapon=x?.type==='Arma';
 return '<article class="sheet-entry"><strong>'+esc(e.currency?'Monedas: '+e.name:e.qty+' × '+e.name)+'</strong><small>'+esc(e.source||('Trasfondo · '+sheetData.fields['Trasfondo']))+'</small>'+(combat&&weapon?sheetWeaponCard({...x,proficient:sheetWeaponProficientByClass(x)},-1).replace(/<button type="button" data-sheet-weapon-remove="-1">[\s\S]*?<\/button>/,'').replace(/<label class="sheet-check">[\s\S]*?<\/label>/,'').replace(/<label class="sheet-field">[\s\S]*?<\/label>/,''): '<p>'+esc(x?.description||'')+'</p>')+'</article>';
}
function sheetWeaponProficientByClass(w){const cls=sheetData.fields['Clase']||'',name=(w.name||'').toLowerCase(),group=(w.weaponGroup||'').toLowerCase();const simple=group.includes('sencillas'),martial=group.includes('marciales');if(['Bárbaro','Guerrero','Paladín','Explorador'].includes(cls))return simple||martial;if(['Clérigo','Druida','Brujo'].includes(cls))return simple;if(cls==='Monje')return simple||name==='espada corta';if(cls==='Bardo'||cls==='Pícaro')return simple||['ballesta de mano','espada larga','estoque','espada corta'].includes(name);if(['Hechicero','Mago'].includes(cls))return ['daga','dardo','honda','bastón','ballesta ligera'].includes(name);return false;}
function sheetWeaponAdd(x){const a=sheetData.weapons||(sheetData.weapons=[]);if(a.some(w=>w.name===x.name))return;a.push({name:x.name,damage:x.damage||'—',properties:x.properties||'',weaponGroup:x.weaponGroup||'',mastery:x.mastery||'',description:x.description||'',proficient:sheetWeaponProficientByClass(x)});sheetSave();renderSheet();}
function sheetWeaponAbility(w){const p=(w.properties||'').toLowerCase(),g=(w.weaponGroup||'').toLowerCase();if(g.includes('distancia')||p.includes('munición')||p.includes('arrojadiza')&&p.includes('sutil'))return 'Destreza';if(p.includes('sutil'))return Number(sheetData.fields.attr1||10)>Number(sheetData.fields.attr0||10)?'Destreza':'Fuerza';return 'Fuerza';}
function sheetAbilityMod(name){const i=sheetAttrs.indexOf(name);return i<0?0:sheetMod(i);}
function sheetProf(){const lvl=Math.min(20,Math.max(1,Math.floor(Number(sheetData.fields['Nivel'])||1)));return Math.floor((lvl-1)/4)+2;}
function sheetWeaponCard(w,i){const ability=w.ability||sheetWeaponAbility(w),mod=sheetAbilityMod(ability),attack=mod+(w.proficient===false?0:sheetProf()),dice=(w.damage||'').match(/\d+d\d+/i)?.[0]||'—';return '<article class="sheet-combat-card sheet-weapon-card"><div class="sheet-weapon-title"><strong>'+esc(w.name)+'</strong><button type="button" data-sheet-weapon-remove="'+i+'">Quitar</button></div><div class="sheet-weapon-stats"><div><small>Ataque</small><b>'+sheetSign(attack)+'</b></div><div><small>Daño</small><b>'+esc(dice)+(mod>=0?' +':' ')+mod+'</b></div><div><small>Tipo</small><b>'+esc((w.damage||'').replace(/^.*?d\d+\s*/i,'')||'—')+'</b></div></div><small>'+esc(w.properties||'')+(w.mastery?' · Maestría: '+esc(w.mastery):'')+'</small><label class="sheet-check"><input type="checkbox" data-sheet-weapon-prof="'+i+'" '+(w.proficient!==false?'checked':'')+'> Competente</label><label class="sheet-field"><span>Aptitud</span><select data-sheet-weapon-ability="'+i+'">'+['Fuerza','Destreza'].map(a=>'<option '+(ability===a?'selected':'')+'>'+a+'</option>').join('')+'</select></label></article>';}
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
  html+=sheetSelect('Trasfondo','Trasfondo',(catalogs.general||[]).filter(x=>x.category==='Trasfondos').map(x=>x.name))+sheetSelect('Nivel','Nivel',Array.from({length:20},(_,i)=>String(i+1)))+sheetSelect('Alineamiento','Alineamiento',['Legal bueno','Neutral bueno','Caótico bueno','Legal neutral','Neutral','Caótico neutral','Legal malvado','Neutral malvado','Caótico malvado'])+sheetField('Experiencia','Experiencia','number');
  html+='</div>';
  html+='<details class="sheet-advanced"><summary>Detalles adicionales</summary><div class="sheet-grid">'+sheetField('Imagen','URL de imagen')+'</div></details>';
 }
 if(sheetPart===1){
  html+=sheetSectionIntro('Características','Anota las seis puntuaciones. Los modificadores se calculan automáticamente.')+'<div class="sheet-ability-grid">';
  sheetAttrs.forEach((a,i)=>{html+='<article class="sheet-ability"><label>'+a+'<input data-sheet-field="attr'+i+'" type="number" value="'+esc(f['attr'+i]??'10')+'"></label><div class="sheet-modifier"><small>Modificador</small><strong>'+sheetSign(sheetMod(i))+'</strong></div><label class="sheet-check"><input type="checkbox" data-sheet-save="'+i+'" '+(sheetData.saves[i]?'checked':'')+'> Competencia en salvación</label><div class="sheet-save-total">Salvación <b>'+sheetSign(sheetMod(i)+(sheetData.saves[i]?sheetProf():0))+'</b></div></article>';});
  html+='</div><div class="sheet-subsection">'+'<div class="sheet-combat-card"><small>Bonificador por competencia</small><strong>'+sheetSign(sheetProf())+'</strong><p>Calculado automáticamente según el nivel.</p></div>'+'</div>';  html+='<div class="sheet-subsection"><article class="sheet-combat-card"><small>Percepción pasiva</small><strong>'+ (10+sheetCalc('skill11',sheetMod(4)+Math.max(Number(sheetData.skills[11]||0),sheetBackgroundSkills().includes(normalizeText('Percepción'))?1:0)*sheetProf())) +'</strong><p>10 + bonificador de Percepción.</p></article></div>';
 }
 if(sheetPart===2){
  html+=sheetSectionIntro('Combate y estado','Valores defensivos, puntos de golpe y condiciones.')+'<div class="sheet-combat-grid">';
  ['Clase de armadura','Iniciativa','Velocidad','PG actuales','PG máximos','PG temporales','Dados de golpe','Éxitos contra muerte','Fallos contra muerte','Agotamiento'].forEach(k=>html+='<article class="sheet-combat-card">'+sheetField(k,k,'number')+'</article>');
  html+='</div>';
  const weapons=sheetData.weapons||[],autoCombat=sheetAutomaticCombatEquipment(),autoWeapons=sheetAutomaticWeapons();
  html+='<section class="sheet-auto-traits"><h4>Armas equipadas</h4>'+(weapons.length||autoWeapons.length?'<div class="sheet-combat-grid">'+autoWeapons.map(e=>sheetBackgroundItemCard(e,true)).join('')+weapons.map(sheetWeaponCard).join('')+'</div>':'<p class="sheet-empty">El equipo inicial de tu clase y trasfondo aparecerá aquí automáticamente.</p>')+'</section><section class="sheet-auto-traits"><h4>Equipo defensivo y de combate inicial</h4>'+(autoCombat.some(e=>e.catalog?.type!=='Arma')?'<div class="sheet-combat-grid">'+autoCombat.filter(e=>e.catalog?.type!=='Arma').map(e=>sheetBackgroundItemCard(e,true)).join('')+'</div>':'<p class="sheet-empty">No hay otros objetos de combate iniciales.</p>')+'</section><section class="sheet-auto-traits"><h4>Otros objetos de combate</h4>'+(sheetCombatCatalogItems().length?'<div class="sheet-combat-grid">'+sheetCombatCatalogItems().map(x=>sheetBackgroundItemCard({name:x.name,qty:1,catalog:x,source:'Equipo'})).join('')+'</div>':'<p class="sheet-empty">No hay otros objetos de combate añadidos.</p>')+'</section><div class="sheet-subsection">'+sheetArea('Condiciones','Condiciones y efectos activos')+'</div>';
 }
 if(sheetPart===3){
  html+=sheetSectionIntro('Habilidades','Selecciona tu grado de competencia. Los bonificadores se calculan con la característica correspondiente.')+'<article class="sheet-combat-card sheet-passive-perception"><small>Percepción pasiva</small><strong>'+(10+sheetCalc('skill11',sheetMod(4)+Math.max(Number(sheetData.skills[11]||0),sheetBackgroundSkills().includes(normalizeText('Percepción'))?1:0)*sheetProf()))+'</strong><p>10 + bonificador total de Percepción. Se actualiza con tu puntuación, competencia y nivel.</p></article><div class="sheet-skill-list">';
  sheetSkills.forEach(([a,i],j)=>{const manualRank=Number(sheetData.skills[j]||0),backgroundRank=sheetBackgroundSkills().includes(normalizeText(a))?1:0,rank=Math.max(manualRank,backgroundRank),base=sheetMod(i)+rank*sheetProf(),bonus=sheetCalc('skill'+j,base);html+='<article class="sheet-skill"><div class="sheet-skill-top"><strong>'+esc(a)+'</strong><b>'+sheetSign(bonus)+'</b></div><label class="sheet-field"><span>Competencia</span><select data-sheet-skill="'+j+'">'+['Sin competencia','Competente','Pericia'].map((v,k)=>'<option value="'+k+'" '+(rank===k?'selected':'')+' '+(backgroundRank&&k===1?'disabled':'')+'>'+v+(backgroundRank&&k===1?' · trasfondo':'')+'</option>').join('')+'</select></label>'+sheetManual('skill'+j,'Bonificador total',base)+'</article>';});
  html+='</div>';
 }
 if([4,5,6].includes(sheetPart)){
  if(sheetPart===5){
   const sp=sheetSelectedSpecies();if(sp){html+='<section class="sheet-auto-traits"><h4>Rasgos de especie · '+esc(sp.name)+'</h4>'+sheetTraitCards([{name:sp.name,description:sp.description}]);const lineageInfo=sheetLineageDescription(sp.name,f['Linaje']);if(f['Linaje'])html+=sheetTraitCards([{name:f['Linaje'],description:lineageInfo||'Opción de linaje seleccionada.'}]);html+='</section>';}
   if(f['Clase'])html+='<section class="sheet-auto-traits"><h4>Rasgos de clase y subclase · Nivel '+Math.max(1,Number(f['Nivel']||1))+'</h4>'+sheetTraitCards(sheetClassTraits())+'</section>';
   const bg=(catalogs.general||[]).find(x=>x.category==='Trasfondos'&&x.name===f['Trasfondo']);if(bg)html+='<section class="sheet-auto-traits"><h4>Rasgos del trasfondo · '+esc(bg.name)+'</h4>'+sheetTraitCards([{name:bg.name,description:bg.description}])+'</section>';
  }
  const descriptions={4:'Armas, armaduras, objetos y otros elementos que lleva el personaje.',5:'Rasgos, dotes, competencias y capacidades del personaje.',6:'Conjuros conocidos o preparados y otros datos de lanzamiento.'};
  const key=sheetPart===4?'items':sheetPart===5?'traits':'spells';
  html+=sheetSectionIntro(esc(part),descriptions[sheetPart])+'<div class="sheet-actions"><button type="button" class="sheet-primary" data-sheet-catalog>＋ Añadir desde el compendio</button><button type="button" data-sheet-add="custom">＋ Añadir manualmente</button></div><div id="sheetPicker"></div><div class="sheet-entry-list">';
  const arr=sheetData.entries[part]||[];
  if(sheetPart===4){const bgAuto=sheetBackgroundItems(),classAuto=sheetClassEquipment().items;if(bgAuto.length)html+='<section class="sheet-auto-traits"><h4>Equipo del trasfondo · automático</h4><div class="sheet-combat-grid">'+bgAuto.map(e=>sheetBackgroundItemCard(e)).join('')+'</div></section>';if(classAuto.length)html+='<section class="sheet-auto-traits"><h4>Equipo de clase · automático</h4><div class="sheet-combat-grid">'+classAuto.map(e=>sheetBackgroundItemCard(e)).join('')+'</div></section>';}
  if(sheetPart===4&&sheetCombatCatalogItems().length)html+='<h4>Objetos de combate</h4><div class="sheet-combat-grid">'+sheetCombatCatalogItems().map(x=>'<article class="sheet-entry"><strong>'+esc(x.name)+'</strong><p>'+esc(x.description||'')+'</p><button type="button" data-sheet-combat-remove="'+x.index+'">Quitar</button></article>').join('')+'</div>';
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
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.sheetWeaponProf!==undefined){sheetData.weapons[Number(t.dataset.sheetWeaponProf)].proficient=t.checked;sheetSave();renderSheet();}else if(t.dataset.sheetWeaponAbility!==undefined){sheetData.weapons[Number(t.dataset.sheetWeaponAbility)].ability=t.value;sheetSave();renderSheet();}else if(t.dataset.sheetSave!==undefined){sheetData.saves[t.dataset.sheetSave]=t.checked;sheetSave();renderSheet();}else if(t.dataset.sheetSkill!==undefined){sheetData.skills[t.dataset.sheetSkill]=Number(t.value);sheetSave();renderSheet();}else if(t.dataset.sheetField==='Trasfondo'){sheetSave();renderSheet();}else if(t.dataset.sheetField==='Clase'){sheetData.fields['Subclase']='';(sheetData.weapons||[]).forEach(w=>w.proficient=sheetWeaponProficientByClass(w));sheetSave();renderSheet();}else if(t.dataset.sheetField==='Especie'){if(!sheetLineages(t.value).includes(sheetData.fields['Linaje']))sheetData.fields['Linaje']='';sheetSave();renderSheet();}else if(t.dataset.sheetField!==undefined&&(t.dataset.sheetField==='Competencia'||t.dataset.sheetField.startsWith('attr')||['Especie','Clase','Subclase','Nivel','Linaje','Trasfondo'].includes(t.dataset.sheetField)))renderSheet();});
function sheetAdd(name='',desc=''){const p=sheetParts[sheetPart],arr=sheetData.entries[p]||(sheetData.entries[p]=[]),i=arr.length;arr.push({});sheetData.fields[p+'-'+i+'-name']=name;sheetData.fields[p+'-'+i+'-desc']=desc;sheetSave();renderSheet();}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.sheetPart!==undefined){const y=window.scrollY,nav=$('entries').querySelector('.sheet-tabs'),x=nav?nav.scrollLeft:0;sheetPart=Number(b.dataset.sheetPart);renderSheet(y,x);}else if(b.dataset.sheetCombatRemove!==undefined){sheetData.combatItems.splice(Number(b.dataset.sheetCombatRemove),1);sheetSave();renderSheet();}else if(b.dataset.sheetWeaponRemove!==undefined){sheetData.weapons.splice(Number(b.dataset.sheetWeaponRemove),1);sheetSave();renderSheet();}else if(b.dataset.sheetAdd!==undefined)sheetAdd();else if(b.dataset.sheetRemove!==undefined){const p=sheetParts[sheetPart],i=Number(b.dataset.sheetRemove),a=sheetData.entries[p];a.splice(i,1);for(let j=i;j<a.length;j++)for(const k of ['name','desc'])sheetData.fields[p+'-'+j+'-'+k]=sheetData.fields[p+'-'+(j+1)+'-'+k]||'';for(const k of ['name','desc'])delete sheetData.fields[p+'-'+a.length+'-'+k];sheetSave();renderSheet();}else if(b.dataset.sheetCatalog!==undefined){const key=sheetPart===4?'items':sheetPart===5?'traits':'spells',list=catalogs[key]||[],box=$('sheetPicker');box.innerHTML='<label class="sheet-field">Buscar en catálogo<input id="sheetQuery" type="search" placeholder="Escribe un nombre…"></label><div id="sheetMatches"></div>';const show=()=>{const q=normalizeText($('sheetQuery').value);const matches=list.map((x,i)=>({x,i})).filter(({x})=>normalizeText(x.name||x.title||'').includes(q)).slice(0,30);$('sheetMatches').innerHTML=matches.map(({x,i})=>'<button type="button" data-sheet-import="'+i+'">'+esc(x.name||x.title)+'</button>').join('')||'<p class="sheet-empty">No hay coincidencias.</p>';};box.querySelector('input').addEventListener('input',show);show();}else if(b.dataset.sheetImport!==undefined){const key=sheetPart===4?'items':sheetPart===5?'traits':'spells',x=(catalogs[key]||[])[Number(b.dataset.sheetImport)];if(x){if(sheetPart===4&&x.type==='Arma')sheetWeaponAdd(x);else if(sheetPart===4&&(/armadura|escudo|poción|munición/i.test(x.type||'')||/poción/i.test(x.name||''))){(sheetData.combatItems||(sheetData.combatItems=[])).push(x);sheetSave();renderSheet();}else sheetAdd(x.name||x.title||'',x.description||x.statBlock||'');}}});
