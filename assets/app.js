(function(){
'use strict';
/* ================== Données fictives de démonstration ================== */
var ICON = {
  pelle:'<svg viewBox="0 0 32 32"><path d="M3 24h16v3H3z"/><circle cx="6" cy="25.5" r="1.5"/><circle cx="16" cy="25.5" r="1.5"/><path d="M5 24v-6h8l2 6"/><path d="M8 18v-3h4v3"/><path d="M15 19l6-9 6 4"/><path d="M27 14l1 5-4 1"/></svg>',
  chargeuse:'<svg viewBox="0 0 32 32"><circle cx="8" cy="24" r="3.5"/><circle cx="23" cy="24" r="3.5"/><path d="M4 21v-5h10l2-6h5v11"/><path d="M14 16V10"/><path d="M21 14h4l4 6v4h-2"/><path d="M4 16L1 13v-3h4"/></svg>',
  compacteur:'<svg viewBox="0 0 32 32"><circle cx="8" cy="23" r="5"/><circle cx="24" cy="25" r="3"/><path d="M13 23h8"/><path d="M8 18v-4h10l3 6v3"/><path d="M14 14V9h5l2 5"/></svg>',
  groupe:'<svg viewBox="0 0 32 32"><rect x="3" y="9" width="26" height="15" rx="2"/><path d="M7 24v3M25 24v3"/><path d="M8 13h6v7H8z"/><path d="M18 13h7M18 16h7M18 19h7"/><path d="M16 5l-2 4h4l-2 4" /></svg>',
  chariot:'<svg viewBox="0 0 32 32"><circle cx="9" cy="25" r="3"/><circle cx="21" cy="25" r="3"/><path d="M5 22V12h9l3 6h7v4"/><path d="M27 4v21h3"/><path d="M24 18h3"/><path d="M8 12V7h5l1 5"/></svg>',
  niveleuse:'<svg viewBox="0 0 32 32"><circle cx="6" cy="24" r="3"/><circle cx="24" cy="24" r="3"/><circle cx="30" cy="24" r="1.5"/><path d="M3 21h27"/><path d="M20 21v-9h6v9"/><path d="M3 21l3-6h14"/><path d="M10 21l4 4h-8"/></svg>'
};
var MACH = [
  {id:'mp', img:'mp', nom:'Mini-pelle 3 t', ic:'pelle', prix:38500000, h:130, tarif:22000},
  {id:'cp', img:'cp', nom:'Chargeuse-pelleteuse', ic:'chargeuse', prix:62000000, h:150, tarif:30000},
  {id:'co', img:'co', nom:'Compacteur 12 t', ic:'compacteur', prix:56000000, h:120, tarif:32000},
  {id:'ge', img:'ge', nom:'Groupe électrogène 250 kVA', ic:'groupe', prix:29500000, h:300, tarif:9500},
  {id:'ch', img:'ch', nom:'Chariot élévateur 3 t', ic:'chariot', prix:21500000, h:170, tarif:11000},
  {id:'ni', img:'ni', nom:'Niveleuse 14 t', ic:'niveleuse', prix:118000000, h:140, tarif:55000}
];
var P = { tauxCredit:0.115, fraisDossier:0.01, fraisMin:150000, tauxLoc:0.135, entretien:0.0030, assurance:0.0018 };
var FORM = ['Machine seule','Avec entretien','Entretien et assurance'];
var FORM_H = [
  'Entretien et assurance à votre charge, hors simulation.',
  'Contrat d\'entretien Neemba inclus : visites préventives et pièces d\'usure.',
  'Entretien Neemba et assurance tous risques chantier inclus.'
];
var COL = {cash:'#8C8C8C', cred:'#003B83', loc:'#B39843'};
var SC_NOM = {cash:'Achat comptant', cred:'Financement COFIMBA', loc:'Location longue durée'};

var S = {m:0, apport:20, duree:36, f:0, heures:130, tarif:22000, charges:35, rs:'cred'};

/* ================== Outils ================== */
function fmt(n){ return Math.round(n).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g,' '); }
function F(n){ return fmt(n)+' FCFA'; }
function M(n){ var v=n/1e6; return (v>=100?fmt(v):v.toLocaleString('fr-FR',{maximumFractionDigits:1})).replace(/\u202f|\u00a0/g,' ')+' M FCFA'; }
function pmt(r, n, pv, fv){ fv=fv||0; if(!r) return (pv-fv)/n; var q=Math.pow(1+r,n); return (pv*q - fv)*r/(q-1); }
function $(s){ return document.querySelector(s); }
function $$(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); }
function esc(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
function toast(t){ var e=$('#toast'); e.textContent=t; e.classList.add('on'); clearTimeout(e._t); e._t=setTimeout(function(){e.classList.remove('on');},2600); }

/* ================== Calcul des scénarios ================== */
function residuel(d){ return Math.round(Math.max(0.10, 0.45 - 0.0073*d)*100)/100; }
function calc(){
  var m=MACH[S.m], prix=m.prix, n=S.duree;
  var serv = prix*((S.f>=1?P.entretien:0)+(S.f>=2?P.assurance:0));
  var apport = prix*S.apport/100;
  // Comptant
  var cash = {k:'cash', init:prix, mens:serv, total:prix+serv*n, cum:[]};
  // Crédit COFIMBA
  var fin = prix-apport, frais=Math.max(P.fraisMin, fin*P.fraisDossier);
  var ech = pmt(P.tauxCredit/12, n, fin);
  var cred = {k:'cred', init:apport+frais, fin:fin, frais:frais, ech:ech, mens:ech+serv, interets:ech*n-fin, total:apport+frais+(ech+serv)*n, cum:[]};
  // Location longue durée avec option d'achat
  var rv = residuel(n), oa = prix*rv;
  var loyer = pmt(P.tauxLoc/12, n, prix-apport, oa);
  var loc = {k:'loc', init:apport, loyer:loyer, mens:loyer+serv, oa:oa, rv:rv, totalSans:apport+(loyer+serv)*n, total:apport+(loyer+serv)*n+oa, cum:[]};
  [cash,cred,loc].forEach(function(s){
    for(var i=0;i<=n;i++){ var v=s.init+(s.mens*i); if(s.k==='loc'&&i===n) v+=oa; s.cum.push(v); }
  });
  return {m:m, prix:prix, n:n, serv:serv, apport:apport, cash:cash, cred:cred, loc:loc};
}

/* ================== Simulateur : rendu ================== */
var chCumul, chRenta;
function buildMachines(){
  $('#machines').innerHTML = MACH.map(function(m,i){
    return '<button class="mc'+(i===S.m?' on':'')+'" data-m="'+i+'"><span class="mc-ph" style="background-image:url(assets/img/'+m.img+'.jpg?v=4)"><span class="mc-ic">'+ICON[m.ic]+'</span></span><span class="mc-t"><b>'+esc(m.nom)+'</b><span>'+M(m.prix)+' HT</span></span></button>';
  }).join('');
  $('#fmMach').innerHTML = MACH.map(function(m,i){return '<option value="'+i+'">'+esc(m.nom)+'</option>';}).join('');
}
function renderSim(){
  var r=calc(), n=r.n;
  $$('.mc').forEach(function(b,i){ b.classList.toggle('on', i===S.m); });
  $('#apportV').textContent = S.apport+' %';
  $('#apportF').textContent = 'Soit '+F(r.apport)+' versés à la signature';
  $('#dureeV').textContent = n+' mois';
  $$('#formule button').forEach(function(b){ b.classList.toggle('on', +b.dataset.f===S.f); });
  $('#formuleH').textContent = FORM_H[S.f] + (r.serv? ' Environ '+F(r.serv)+' par mois.' : '');

  if(!$('#hk0')) $('#heroKpi').innerHTML =
    '<div class="hk"><span>Prix machine HT</span><b id="hk0"></b></div>'+
    '<div class="hk"><span>Mensualité COFIMBA</span><b id="hk1"></b></div>'+
    '<div class="hk"><span>Loyer location</span><b id="hk2"></b></div>';
  anim($('#hk0'), r.prix, M); anim($('#hk1'), r.cred.mens, M); anim($('#hk2'), r.loc.mens, M);
  $('#heroPhoto').style.backgroundImage = 'url(assets/img/'+r.m.img+'.jpg?v=4)';
  $('#heroPhoto').setAttribute('data-n', r.m.nom);

  var minTot = Math.min(r.cash.total, r.cred.total, r.loc.total);
  var minInit = Math.min(r.cash.init, r.cred.init, r.loc.init);
  function tag(s){ if(s.init===minInit && s.k!=='cash') return '<span class="tag">Trésorerie préservée</span>'; if(s.total===minTot) return '<span class="tag">Coût total le plus bas</span>'; return ''; }
  var c=r.cash, k=r.cred, l=r.loc;
  $('#scen').innerHTML =
    '<div class="sc'+(tag(c)?' best':'')+'" data-s="cash">'+tag(c)+'<h3><i style="background:'+COL.cash+'"></i>Achat comptant</h3>'+
      '<div class="big">'+M(c.init)+' <small>à la commande</small></div>'+
      '<dl><dt>Mensualité</dt><dd>'+(c.mens?F(c.mens):'aucune')+'</dd><dt>Coût total sur '+n+' mois</dt><dd>'+F(c.total)+'</dd><dt>Propriétaire</dt><dd>immédiatement</dd></dl>'+
      '<p>Le moins cher au total, mais immobilise toute la trésorerie dès le premier jour.</p></div>'+
    '<div class="sc'+(tag(k)?' best':'')+'" data-s="cred">'+tag(k)+'<h3><i style="background:'+COL.cred+'"></i>Financement COFIMBA</h3>'+
      '<div class="big">'+F(k.mens)+' <small>par mois</small></div>'+
      '<dl><dt>Apport et frais de dossier</dt><dd>'+F(k.init)+'</dd><dt>Montant financé</dt><dd>'+F(k.fin)+'</dd><dt>Taux indicatif</dt><dd>'+(P.tauxCredit*100).toLocaleString('fr-FR')+' % par an</dd><dt>Coût du crédit</dt><dd>'+F(k.interets+k.frais)+'</dd><dt>Coût total</dt><dd>'+F(k.total)+'</dd></dl>'+
      '<p>Vous êtes propriétaire dès la livraison, le crédit est remboursé par l\'activité.</p></div>'+
    '<div class="sc'+(tag(l)?' best':'')+'" data-s="loc">'+tag(l)+'<h3><i style="background:'+COL.loc+'"></i>Location longue durée</h3>'+
      '<div class="big">'+F(l.mens)+' <small>par mois</small></div>'+
      '<dl><dt>Premier loyer majoré</dt><dd>'+F(l.init)+'</dd><dt>Option d\'achat en fin de contrat</dt><dd>'+F(l.oa)+'</dd><dt>Coût total sans levée</dt><dd>'+F(l.totalSans)+'</dd><dt>Coût total avec levée</dt><dd>'+F(l.total)+'</dd></dl>'+
      '<p>Option d\'achat de '+Math.round(l.rv*100)+' % du prix : vous rendez la machine ou vous la gardez.</p></div>';

  var labels=[]; for(var i=0;i<=n;i++) labels.push(i===0?'Signature':'M'+i);
  var ds=['cash','cred','loc'].map(function(key){ return {label:SC_NOM[key], data:r[key].cum, borderColor:COL[key], backgroundColor:COL[key], borderWidth:2.5, pointRadius:0, tension:.15, stepped:key==='cash'?false:false}; });
  if(!chCumul){
    chCumul = new Chart($('#chCumul'), {type:'line', data:{labels:labels, datasets:ds}, options:baseOpts({y:function(v){return M(v);}, tip:function(c){return c.dataset.label+' : '+F(c.parsed.y);} })});
  } else { chCumul.data.labels=labels; chCumul.data.datasets.forEach(function(d,i){ d.data=ds[i].data; }); chCumul.update(); }
  renderRenta(r);
}

function renderRenta(r){
  r = r||calc();
  var n=r.n, sc=r[S.rs];
  $('#heuresV').textContent = S.heures+' h';
  $('#chargesV').textContent = S.charges+' % du chiffre';
  $$('#rScen button').forEach(function(b){ b.classList.toggle('on', b.dataset.s===S.rs); });
  var ca = S.heures*S.tarif, marge = ca*(1-S.charges/100);
  var mens = sc.mens, net = marge-mens;
  var cum=[], pm=null, v=-sc.init;
  for(var i=0;i<=n;i++){
    if(i>0){ v+=net; if(S.rs==='loc'&&i===n) v-=sc.oa; }
    cum.push(Math.round(v));
    if(pm===null && v>=0 && i>0) pm=i;
  }
  // Au-delà de la durée, la machine n'a plus de mensualité : point mort sur la marge seule
  if(pm===null && v<0 && marge-r.serv>0){ pm = n + Math.ceil(-v/(marge-r.serv)); }
  var seuilH = Math.ceil(mens/(S.tarif*(1-S.charges/100)));
  var cov = mens? marge/mens : null;
  var ok = net>0;
  var el=$('#verdict'); el.classList.toggle('ko', !ok);
  el.innerHTML = '<b>'+(pm? 'Point mort au mois '+pm : 'Point mort non atteint')+'</b>'+
    '<span>Chiffre facturé '+F(ca)+' par mois, marge après charges '+F(marge)+'. '+
    (mens? (ok? 'La marge couvre '+cov.toLocaleString('fr-FR',{maximumFractionDigits:1})+' fois la mensualité de '+F(mens)+'.' : 'La marge ne couvre pas la mensualité de '+F(mens)+'.')+' Il faut au moins '+seuilH+' h facturées par mois pour la payer.' : 'Aucune mensualité : l\'achat est amorti par la marge cumulée.')+'</span>';
  var labels=[]; for(var j=0;j<=n;j++) labels.push(j===0?'Signature':'M'+j);
  var data = {labels:labels, datasets:[
    {type:'line', label:'Trésorerie cumulée de la machine', data:cum, borderColor:'#143852', borderWidth:2.5, pointRadius:0, fill:{target:'origin', above:'rgba(31,157,107,.18)', below:'rgba(224,162,26,.20)'}, tension:.1, yAxisID:'y'},
    {type:'bar', label:'Marge mensuelle', data:labels.map(function(_,i){return i?Math.round(marge):null;}), backgroundColor:'rgba(0,59,131,.16)', yAxisID:'y2', barPercentage:1, categoryPercentage:.9},
    {type:'line', label:'Mensualité', data:labels.map(function(_,i){return i?Math.round(mens):null;}), borderColor:COL[S.rs]==='#8C8C8C'?'#B39843':COL[S.rs], borderDash:[6,4], borderWidth:2, pointRadius:0, yAxisID:'y2'}
  ]};
  var opts = baseOpts({y:function(v){return M(v);}, tip:function(c){return c.dataset.label+' : '+F(c.parsed.y);} });
  opts.scales.y2 = {position:'right', grid:{display:false}, ticks:{callback:function(v){return M(v);}, color:'#8C8C8C', font:{size:10}}, beginAtZero:true};
  opts.plugins.pm = {at: pm && pm<=n ? pm : null};
  if(!chRenta){ chRenta = new Chart($('#chRenta'), {data:data, options:opts, plugins:[pmPlugin]}); }
  else { chRenta.data=data; chRenta.options.plugins.pm.at=opts.plugins.pm.at; chRenta.update(); }
}
var pmPlugin = {id:'pm', afterDatasetsDraw:function(ch, a, o){
  if(!o || o.at==null) return; var x=ch.scales.x.getPixelForValue(o.at), ca=ch.chartArea, c=ch.ctx;
  c.save(); c.strokeStyle='#1F9D6B'; c.lineWidth=1.5; c.setLineDash([4,3]); c.beginPath(); c.moveTo(x,ca.top); c.lineTo(x,ca.bottom); c.stroke();
  c.setLineDash([]); c.fillStyle='#1F9D6B'; c.font='600 11px Inter, sans-serif'; var t='Point mort M'+o.at; var w=c.measureText(t).width;
  var tx = Math.min(x+6, ca.right-w-4); c.fillText(t, tx, ca.top+12); c.restore();
}};

function baseOpts(o){
  return {responsive:true, maintainAspectRatio:false, animation:{duration:350}, interaction:{mode:'index', intersect:false},
    plugins:{legend:{position:'bottom', labels:{boxWidth:12, boxHeight:12, usePointStyle:true, font:{size:11.5}, color:'#1B2733'}},
      tooltip:{callbacks:{label:o.tip}}},
    scales:{x:{grid:{display:false}, ticks:{maxTicksLimit:9, autoSkip:true, color:'#8C8C8C', font:{size:10.5}, maxRotation:0}},
      y:{grid:{color:'#EEF1F4'}, border:{display:false}, ticks:{callback:o.y, color:'#8C8C8C', font:{size:10.5}, maxTicksLimit:6}}}};
}

/* ================== Offre ================== */
function openModal(){
  $('#fmMach').value = S.m; $('#fmScen').value = S.rs;
  $('#form').hidden=false; $('#done').hidden=true; $('#fErr').textContent='';
  $('#modal').classList.add('on'); $('#modal').setAttribute('aria-hidden','false');
}
function closeModal(){ $('#modal').classList.remove('on'); $('#modal').setAttribute('aria-hidden','true'); }
var offre=null;
function submitForm(e){
  e.preventDefault();
  var f=e.target, bad=[];
  ['ent','contact','tel','sect'].forEach(function(n){ var el=f[n]; var ko=!el.value.trim(); el.classList.toggle('bad',ko); if(ko) bad.push(n); });
  if(bad.length){ $('#fErr').textContent='Merci de compléter les champs en rouge.'; return; }
  S.m=+f.mach.value; S.rs=f.scen.value; renderSim();
  var r=calc(), num='OFF-2611-'+(1000+Math.floor((Date.now()/1000)%9000));
  offre={num:num, ent:f.ent.value.trim(), contact:f.contact.value.trim(), tel:f.tel.value.trim(), sect:f.sect.value, r:r, sc:f.scen.value};
  var html = offreHTML(offre);
  $('#offrePrev').innerHTML = '<div class="of" style="transform-origin:top left">'+html+'</div>';
  $('#print').innerHTML = '<div class="of">'+html+'</div>';
  $('#form').hidden=true; $('#done').hidden=false;
  $('#mT').textContent='Offre indicative '+num;
}
function offreHTML(o){
  var r=o.r, n=r.n;
  function row(k, a,b,c){ return '<tr class="'+(o.sc===k?'sel':'')+'"><td>'+a+'</td><td class="r">'+b+'</td><td class="r">'+c+'</td></tr>'; }
  return '<div class="of-h"><img src="assets/logo-neemba.svg?v=1" alt="Neemba"><div><b>Offre de financement indicative</b><br>'+o.num+' du 30/11/2026<br>Valable 30 jours</div></div>'+
  '<div class="of-b"><h3>'+esc(o.ent)+'</h3>'+
  '<table><tr><td>Contact</td><td class="r">'+esc(o.contact)+', '+esc(o.tel)+'</td></tr><tr><td>Secteur</td><td class="r">'+esc(o.sect)+'</td></tr>'+
  '<tr><td>Machine</td><td class="r">'+esc(r.m.nom)+', '+F(r.prix)+' HT</td></tr><tr><td>Apport, durée, formule</td><td class="r">'+S.apport+' %, '+n+' mois, '+FORM[S.f].toLowerCase()+'</td></tr></table>'+
  '<table><thead><tr><th>Scénario</th><th class="r">Mensualité HT</th><th class="r">Coût total HT</th></tr></thead><tbody>'+
  row('cash','Achat comptant (à la commande : '+F(r.cash.init)+')', r.cash.mens?F(r.cash.mens):'aucune', F(r.cash.total))+
  row('cred','Financement COFIMBA (apport et frais : '+F(r.cred.init)+')', F(r.cred.mens), F(r.cred.total))+
  row('loc','Location longue durée (option d\'achat : '+F(r.loc.oa)+')', F(r.loc.mens), F(r.loc.total))+
  '</tbody></table>'+
  '<p>Scénario retenu : <b>'+SC_NOM[o.sc]+'</b>. Hypothèse d\'activité : '+S.heures+' h facturées par mois à '+F(S.tarif)+' de l\'heure.</p>'+
  '<p>Prochaine étape : votre commercial Neemba vous recontacte pour confirmer la configuration de la machine et vous présenter l\'offre COFIMBA définitive.</p>'+
  '<p class="nb">Données fictives de démonstration. Prix, taux et frais indicatifs, hors taxes, sans valeur d\'offre ferme. La décision de financement relève de COFIMBA, en partenariat avec le groupe COFINA. Démonstration préparée par Yelema.</p></div>';
}

/* ================== Portefeuille ================== */
var STAT = [
  {k:'sim', nom:'Simulation', c:'#8C8C8C', etape:'Rappeler le client pour confirmer le besoin'},
  {k:'rec', nom:'Dossier reçu', c:'#3B82C4', etape:'Compléter les pièces et transmettre à COFIMBA'},
  {k:'etu', nom:'En étude', c:'#E0A21A', etape:'Réponse COFIMBA attendue'},
  {k:'acc', nom:'Accordé', c:'#1F9D6B', etape:'Planifier la livraison et la mise en route'},
  {k:'liv', nom:'Livré', c:'#143852', etape:'Suivi des échéances'}
];
var SITES=['Abidjan','San Pedro','Bouaké'];
var SECT=['BTP','Mines et carrières','Énergie','Agro-industrie','Logistique'];
var CLIENTS=['Bati Kouassi et Fils','Sotrava Bouaké','Carrières du Bandama','Ets Yao Terrassement','Eburnie Routes','Solaire Nord Énergie','Agro Sassandra','Transit Lagunaire','Gbêkê Construction','Koné Matériaux','SCI Les Rôniers','Atlantique Granulats','Hévéa du Sud-Ouest','Cacao Port Services','Daloa Génie Civil','Volta Électrique','Bassam BTP','Kossou Hydro Services','Ets Diabaté Bâtiment','Logis Port San Pedro','Mont Tonkpi Mines','Yamoussoukro Pavage','Sahel Froid Industrie','Comoé Agri Services','Ivoire Forage','Plateau Manutention','Tiassalé Sablière','Ets Ouattara Énergie','Bongouanou Travaux','Lagune Entrepôts','Man Carrière Granite','Korhogo Coton Logistique','Abengourou Bois','Grand Lahou Remblais','Soubré Palmeraies','Akwaba Location Engins'];
var COMM=['A. Kouamé','F. Bamba','M. Traoré','S. N\'Guessan','R. Diallo'];
var CIV=['M.','Mme','M.','M.','Mme'];
var NOMS=['Kouadio','Coulibaly','Aka','Konan','Touré','Brou','Yapi','Koffi','Sangaré','Gnagne'];
var MOIS=['décembre 2026','janvier 2027','février 2027'];
var MOIS_C=['déc. 2026','janv. 2027','févr. 2027'];
var MOIS_N=['déc.','janv.','févr.'];
var DOS=[];
(function gen(){
  var seed=7; function rnd(){ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; }
  var dist=['liv','liv','liv','liv','liv','liv','liv','liv','liv','liv','liv','liv','acc','acc','acc','acc','acc','etu','etu','etu','etu','etu','etu','rec','rec','rec','rec','rec','sim','sim','sim','sim','sim','sim','liv','acc'];
  var siteW=[0,0,0,0,0,1,1,1,2,2];
  for(var i=0;i<36;i++){
    var st=dist[i], site=SITES[siteW[Math.floor(rnd()*siteW.length)]], m=Math.floor(rnd()*MACH.length);
    var sect = SECT[Math.floor(rnd()*SECT.length)];
    if(MACH[m].id==='ni'||MACH[m].id==='co') sect = rnd()<.7?'BTP':'Mines et carrières';
    if(MACH[m].id==='ge') sect = rnd()<.6?'Énergie':'Agro-industrie';
    if(MACH[m].id==='ch') sect = rnd()<.6?'Logistique':'Agro-industrie';
    var prix=MACH[m].prix*(0.95+rnd()*0.1), ap=[10,15,20,25,30][Math.floor(rnd()*5)], d=[24,36,36,48,48,36][Math.floor(rnd()*6)];
    var fin=Math.round(prix*(1-ap/100)/100000)*100000, ech=Math.round(pmt(P.tauxCredit/12,d,fin)/1000)*1000;
    var jour=[5,10,15,20,25][Math.floor(rnd()*5)], deja = st==='liv'? 2+Math.floor(rnd()*(d-6)) : 0;
    DOS.push({id:'COF-26-'+String(118+i*3).padStart(4,'0'), client:CLIENTS[i], site:site, sect:sect, m:m, mach:MACH[m].nom, fin:fin, ap:ap, d:d, st:st, ech:ech, jour:jour, deja:deja,
      comm:COMM[Math.floor(rnd()*COMM.length)], contact:CIV[i%5]+' '+NOMS[Math.floor(rnd()*NOMS.length)],
      livr: st==='acc'? (rnd()<.6?1:2) : 0});
  }
})();
function echeancesDe(d){
  // Livré : échéances sur les 3 mois. Accordé : démarrage le mois suivant la livraison prévue.
  var out=[];
  for(var k=0;k<3;k++){
    if(d.st==='liv' && d.deja+k+1<=d.d) out.push({mois:k, n:d.deja+k+1, montant:d.ech});
    if(d.st==='acc' && k>=d.livr) out.push({mois:k, n:k-d.livr+1, montant:d.ech});
  }
  return out;
}
var FIL={site:'', sect:'', mach:'', st:''};
function filtres(){ return DOS.filter(function(d){ return (!FIL.site||d.site===FIL.site)&&(!FIL.sect||d.sect===FIL.sect)&&(FIL.mach===''||d.m===+FIL.mach); }); }
var ICK={
  dos:'<svg viewBox="0 0 24 24"><path d="M4 4h10l6 6v10H4z"/><path d="M14 4v6h6"/></svg>',
  enc:'<svg viewBox="0 0 24 24"><path d="M3 7h18v10H3z"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/></svg>',
  ok:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.6L16 9.5"/></svg>',
  cal:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  bell:'<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>'
};
var chStat, chEch, chSite, chSect;
function renderPf(){
  var L=filtres(), Lt = FIL.st? L.filter(function(d){return d.st===FIL.st;}) : L;
  var tot=L.reduce(function(a,d){return a+d.fin;},0);
  var accLiv=L.filter(function(d){return d.st==='acc'||d.st==='liv';});
  var ech3=[0,0,0], nbEch=0, rels=[];
  L.forEach(function(d){ echeancesDe(d).forEach(function(e){ ech3[e.mois]+=e.montant; nbEch++; rels.push({d:d,e:e}); }); });
  $('#kpis').innerHTML =
    kpi(ICK.dos,'Dossiers en cours',L.length)+
    kpi(ICK.enc,'Montant des dossiers',M(tot))+
    kpi(ICK.ok,'Accordés ou livrés',M(accLiv.reduce(function(a,d){return a+d.fin;},0)))+
    kpi(ICK.cal,'Échéances sur 3 mois',M(ech3[0]+ech3[1]+ech3[2]))+
    kpi(ICK.bell,'Rappels programmés',nbEch);
  $('#pipe').innerHTML = STAT.map(function(s){
    var l=L.filter(function(d){return d.st===s.k;});
    return '<button class="st'+(FIL.st===s.k?' on':'')+'" data-st="'+s.k+'" style="background:'+s.c+'"><b>'+l.length+'</b><span>'+s.nom+'</span><br><span>'+M(l.reduce(function(a,d){return a+d.fin;},0))+'</span></button>';
  }).join('');
  // Graphes
  var stN = STAT.map(function(s){return L.filter(function(d){return d.st===s.k;}).length;});
  chStat = upd(chStat,'#chStat',{type:'doughnut', data:{labels:STAT.map(function(s){return s.nom;}), datasets:[{data:stN, backgroundColor:STAT.map(function(s){return s.c;}), borderWidth:2, borderColor:'#fff'}]},
    options:{responsive:true, maintainAspectRatio:false, cutout:'62%', plugins:{legend:{position:'right', labels:{boxWidth:12, usePointStyle:true, font:{size:11.5}}}, tooltip:{callbacks:{label:function(c){return c.label+' : '+c.parsed+' dossiers';}}}},
      onClick:function(e,els){ if(els.length){ var k=STAT[els[0].index].k; FIL.st = FIL.st===k?'':k; renderPf(); } }}});
  var echSite = SITES.map(function(s){ var a=[0,0,0]; L.forEach(function(d){ if(d.site===s) echeancesDe(d).forEach(function(e){a[e.mois]+=e.montant;}); }); return a; });
  var sCol=['#143852','#B39843','#3B82C4'];
  chEch = upd(chEch,'#chEch',{type:'bar', data:{labels:MOIS_C, datasets:SITES.map(function(s,i){return {label:s, data:echSite[i], backgroundColor:sCol[i], borderRadius:4, stack:'a'};})},
    options:barOpts(false)});
  var bySite = SITES.map(function(s){return L.filter(function(d){return d.site===s;}).reduce(function(a,d){return a+d.fin;},0);});
  chSite = upd(chSite,'#chSite',{type:'bar', data:{labels:SITES, datasets:STAT.map(function(st){ return {label:st.nom, data:SITES.map(function(s){return L.filter(function(d){return d.site===s&&d.st===st.k;}).reduce(function(a,d){return a+d.fin;},0);}), backgroundColor:st.c, stack:'a', borderRadius:3}; })},
    options:barOpts(false)});
  var bySect = SECT.map(function(s){return L.filter(function(d){return d.sect===s;}).reduce(function(a,d){return a+d.fin;},0);});
  chSect = upd(chSect,'#chSect',{type:'bar', data:{labels:SECT, datasets:[{label:'Montant financé', data:bySect, backgroundColor:['#25455E','#003B83','#B39843','#5C8FB8','#8C8C8C'], borderRadius:5}]},
    options:barOpts(true)});
  // Tableau
  var stOf={}; STAT.forEach(function(s){stOf[s.k]=s;});
  var order={sim:0,rec:1,etu:2,acc:3,liv:4};
  Lt = Lt.slice().sort(function(a,b){ return order[a.st]-order[b.st] || b.fin-a.fin; });
  $('#nbDos').textContent = Lt.length+' dossier'+(Lt.length>1?'s':'')+(FIL.st?' ('+stOf[FIL.st].nom.toLowerCase()+')':'');
  $('#tbl tbody').innerHTML = Lt.map(function(d){
    var s=stOf[d.st], et = d.st==='liv'? 'Échéance du '+d.jour+' '+MOIS_N[0] : (d.st==='acc'? 'Livraison en '+MOIS[d.livr] : s.etape);
    return '<tr data-id="'+d.id+'"><td><b>'+d.id+'</b></td><td>'+esc(d.client)+(d.ia?' <span class="badge-ia">Agent IA</span>':'')+'<small class="sub">'+d.site+'</small></td><td>'+esc(d.mach)+'</td><td class="r">'+M(d.fin)+'</td><td><span class="pill" style="background:'+s.c+'">'+s.nom+'</span></td><td>'+et+'</td></tr>';
  }).join('') || '<tr><td colspan="6">Aucun dossier pour ces filtres.</td></tr>';
  // Relances : J-5 avant chaque échéance, triées par date
  rels.sort(function(a,b){ return a.e.mois-b.e.mois || a.d.jour-b.d.jour; });
  var agentRel = L.filter(function(d){return d.ia;}).map(function(d){
    return '<li class="ia" data-id="'+d.id+'"><div class="d">2<small>déc.</small></div><div class="who"><b>'+esc(d.client)+'</b><span>Rappeler le client sur l\'offre '+esc(d.offre)+'</span></div><span class="ch ia">Agent IA</span></li>';
  }).join('');
  $('#rel').innerHTML = agentRel + rels.slice(0,14).map(function(x){
    var j=x.d.jour-5, mo=x.e.mois, lib = j<=0? (30+j)+' '+(mo===0?'nov.':MOIS_N[mo-1]) : j+' '+MOIS_N[mo];
    return '<li data-id="'+x.d.id+'" data-m="'+mo+'"><div class="d">'+lib.split(' ')[0]+'<small>'+lib.split(' ')[1]+'</small></div><div class="who"><b>'+esc(x.d.client)+'</b><span>Échéance '+x.e.n+' de '+F(x.e.montant)+' le '+x.d.jour+' '+MOIS_N[mo]+'</span></div><span class="ch">SMS et e-mail</span></li>';
  }).join('') + (rels.length>14? '<li class="more" style="cursor:default;grid-template-columns:1fr"><span class="legend-note">et '+(rels.length-14)+' autres rappels programmés sur la période</span></li>' : '') || '<li style="cursor:default;grid-template-columns:1fr">Aucune échéance sur la période pour ces filtres.</li>';
}
function kpi(ic,l,v){ return '<div class="kpi"><div class="ki">'+ic+'</div><div><span>'+l+'</span><b>'+v+'</b></div></div>'; }
function barOpts(h){
  var o={responsive:true, maintainAspectRatio:false, indexAxis:h?'y':'x', plugins:{legend:{display:!h, position:'bottom', labels:{boxWidth:12, usePointStyle:true, font:{size:11}}}, tooltip:{callbacks:{label:function(c){return (c.dataset.label?c.dataset.label+' : ':'')+F(h?c.parsed.x:c.parsed.y);}}}},
    scales:{x:{stacked:!h, grid:{display:h, color:'#EEF1F4'}, ticks:{color:'#5E6B78', font:{size:11}}}, y:{stacked:!h, grid:{display:!h, color:'#EEF1F4'}, border:{display:false}, ticks:{color:'#5E6B78', font:{size:11}}}}};
  var ax = h? o.scales.x : o.scales.y; ax.ticks.callback=function(v){return M(v);}; ax.ticks.maxTicksLimit=5;
  return o;
}
function upd(ch, sel, cfg){ if(ch){ ch.data=cfg.data; ch.update(); return ch; } return new Chart($(sel), cfg); }

function openDossier(id, moisRel){
  var d=DOS.filter(function(x){return x.id===id;})[0]; if(!d) return;
  var s=STAT.filter(function(x){return x.k===d.st;})[0], idx=STAT.indexOf(s);
  var ech=echeancesDe(d);
  var html = '<span class="pill" style="background:'+s.c+'">'+s.nom+'</span>'+
    '<div class="steps">'+STAT.map(function(x,i){return '<i style="background:'+(i<=idx?x.c:'')+'"></i>';}).join('')+'</div>'+
    '<dl class="kv"><dt>Client</dt><dd>'+esc(d.client)+'</dd><dt>Contact</dt><dd>'+esc(d.contact)+'</dd><dt>Site Neemba</dt><dd>'+d.site+'</dd><dt>Secteur</dt><dd>'+d.sect+'</dd><dt>Machine</dt><dd>'+esc(d.mach)+'</dd>'+
    '<dt>Montant financé</dt><dd>'+F(d.fin)+'</dd><dt>Apport</dt><dd>'+d.ap+' %</dd><dt>Durée</dt><dd>'+d.d+' mois</dd><dt>Mensualité indicative</dt><dd>'+F(d.ech)+'</dd><dt>Commercial</dt><dd>'+d.comm+'</dd></dl>';
  if(ech.length){
    html += '<div class="msg-h">Échéancier des 3 prochains mois</div><table class="ech">'+ech.map(function(e){return '<tr><td>Échéance '+e.n+' sur '+d.d+'</td><td>'+d.jour+' '+MOIS[e.mois]+'</td><td class="r"><b>'+F(e.montant)+'</b></td></tr>';}).join('')+'</table>';
    var e0 = ech.filter(function(e){return e.mois===(moisRel==null?ech[0].mois:+moisRel);})[0]||ech[0];
    html += '<div class="msg-h">Rappel automatique prévu 5 jours avant, SMS et e-mail (exemple)</div>'+
      '<div class="msg">Bonjour '+esc(d.contact)+',\n\nNous espérons que votre '+esc(d.mach.toLowerCase())+' vous donne entière satisfaction sur vos chantiers.\n\nPour rappel, l\'échéance n° '+e0.n+' de votre financement COFIMBA, d\'un montant de '+F(e0.montant)+', arrive le '+d.jour+' '+MOIS[e0.mois]+'.\n\nSi le règlement est déjà effectué, merci de ne pas tenir compte de ce message. Pour toute question, votre commercial '+d.comm+' reste à votre disposition.\n\nBelle journée,\nL\'équipe Neemba Côte d\'Ivoire, site de '+d.site+'</div>'+
      '<p class="mini">Second rappel à J+3 uniquement si le règlement n\'est pas constaté. Aucun envoi réel dans cette démonstration.</p>';
  } else {
    html += '<div class="msg-h">Prochaine étape</div><div class="msg">'+(d.next? esc(d.next) : s.etape+'.')+'</div>';
    if(d.mail) html += '<div class="msg-h">E-mail préparé par l\'agent (non envoyé)</div><div class="msg">'+esc(d.mail)+'</div>';
  }
  html += '<div class="m-act" style="justify-content:flex-start"><button class="btn ghost" id="drTest">Tester le rappel</button></div>';
  $('#drT').textContent = d.id;
  $('#drB').innerHTML = html;
  $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); $('#drawer').setAttribute('aria-hidden','false');
  $('#drTest').onclick=function(){ toast(ech.length? 'Rappel simulé : rien n\'a été envoyé.' : 'Aucune échéance à rappeler pour ce dossier.'); };
}
function closeDrawer(){ $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); $('#drawer').setAttribute('aria-hidden','true'); }


/* ================== Animation des chiffres ================== */
var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function anim(el, v, f, ms){
  if(!el) return; f=f||fmt; var from = el._v==null? 0 : el._v; el._v=v;
  if(RM || from===v){ el.textContent=f(v); return; }
  var t0=null, d=ms||650;
  cancelAnimationFrame(el._raf);
  function step(t){ if(!t0) t0=t; var k=Math.min(1,(t-t0)/d), e=1-Math.pow(1-k,3); el.textContent=f(from+(v-from)*e); if(k<1) el._raf=requestAnimationFrame(step); else el.textContent=f(v); }
  el._raf=requestAnimationFrame(step);
}
var impDone=false;
function countImpact(){
  if(impDone) return; impDone=true;
  $$('#impact [data-count]').forEach(function(el,i){ setTimeout(function(){ anim(el, +el.dataset.count, function(x){return String(Math.round(x));}, 1100); }, i*150); });
}

/* ================== Agent IA, conseiller financement (simulé dans la page) ================== */
var NUMW = {un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6};
var MKEY = [
  {id:'ni', re:/niveleuse/},
  {id:'co', re:/compacteur|rouleau/},
  {id:'ge', re:/groupe|electrogene|kva/},
  {id:'ch', re:/chariot|elevateur/},
  {id:'cp', re:/chargeuse|pelleteuse|tractopelle/},
  {id:'mp', re:/mini[- ]?pelle|pelle/}
];
function norm(t){ return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
function lire(txt){
  var t = norm(txt), out = {txt:txt, mach:[], site:null, sect:null, treso:'moy', contrat:0, besoin:0, apport:null, client:null, lieu:null};
  // Machines et quantités
  var used = t;
  MKEY.forEach(function(k){
    var m = used.match(new RegExp('(?:^|[^a-z0-9])(\\d+|un|une|deux|trois|quatre|cinq|six)?\\s*(?:x\\s*)?(?:[a-z]+\\s)?(' + k.re.source + ')[a-z]*'));
    if(m){
      var q = m[1]? (NUMW[m[1]] || +m[1]) : 1;
      if(!(q>0 && q<20)) q=1;
      out.mach.push({i: MACH.map(function(x){return x.id;}).indexOf(k.id), q:q});
      used = used.replace(m[0], ' ');
    }
  });
  // Lieu et site Neemba le plus proche
  var LIEUX = [['bouake','Bouaké','Bouaké'],['korhogo','Korhogo','Bouaké'],['yamoussoukro','Yamoussoukro','Bouaké'],['odienne','Odienné','Bouaké'],['man','Man','Bouaké'],
    ['san pedro','San Pedro','San Pedro'],['san-pedro','San Pedro','San Pedro'],['soubre','Soubré','San Pedro'],['daloa','Daloa','San Pedro'],['sassandra','Sassandra','San Pedro'],
    ['abidjan','Abidjan','Abidjan'],['bassam','Grand-Bassam','Abidjan'],['yopougon','Abidjan','Abidjan'],['abengourou','Abengourou','Abidjan']];
  var best=null;
  for(var i=0;i<LIEUX.length;i++){
    var mm = t.match(new RegExp('(\\b(?:a|au|vers|pres de|region de)\\s+)?\\b'+LIEUX[i][0]+'\\b'));
    if(mm){ var sc = (mm[1]?0:1000)+mm.index; if(!best||sc<best.sc) best={sc:sc, l:LIEUX[i]}; }
  }
  if(best){ out.lieu=best.l[1]; out.site=best.l[2]; }
  if(!out.site){ out.site='Abidjan'; }
  // Secteur
  if(/carriere|mine|granulat|\bor\b/.test(t)) out.sect='Mines et carrières';
  else if(/route|chantier|btp|terrassement|batiment|genie civil/.test(t)) out.sect='BTP';
  else if(/cacao|hevea|usine|agro|palmier|anacarde|cafe/.test(t)) out.sect='Agro-industrie';
  else if(/energie|solaire|electri|mairie|hopital|clinique/.test(t)) out.sect='Énergie';
  else if(/entrepot|logistique|port|transit|magasin/.test(t)) out.sect='Logistique';
  else out.sect='BTP';
  // Trésorerie
  if(/treso\w*\s*(serree|tendue|faible|limitee|juste)|peu de treso|pas de treso|manque de treso|cash serre/.test(t)) out.treso='bas';
  else if(/treso\w*\s*(confortable|solide|bonne|saine)|beaucoup de treso|cash disponible/.test(t)) out.treso='haut';
  // Contrat et durée du besoin
  var c = t.match(/contrat\D{0,25}?(\d+|un|deux|trois|quatre|cinq)\s*(ans?|mois)/);
  if(c){ var n = NUMW[c[1]]||+c[1]; out.contrat = /an/.test(c[2])? n*12 : n; }
  var b = t.match(/(?:pour|pendant|sur)\s*(\d+|un|deux|trois|six|huit|dix|douze)\s*mois/);
  var NB = {six:6,huit:8,dix:10,douze:12,un:1,deux:2,trois:3};
  if(b && !c){ out.besoin = NB[b[1]]||+b[1]; }
  else { var b2 = t.match(/(\d+)\s*mois\s*(seulement|uniquement)?/); if(b2 && !c) out.besoin=+b2[1]; }
  var a = t.match(/apport\D{0,12}(\d{1,2})\s*%/); if(a) out.apport=+a[1];
  // Client : premier segment s'il ressemble à une raison sociale
  var seg = txt.split(/[,;\n]/)[0].trim().split(/\s+(?:à|a|au|de|sur)\s+(?=[A-ZÉ])/)[0];
  if(seg && /^[A-ZÉÈ]/.test(seg) && seg.split(' ').length<=5 && !MKEY.some(function(k){return k.re.test(norm(seg));}) && !/^(carri[eè]re\b|chantier|usine|entrep|projet|client)/i.test(seg)) out.client=seg;
  return out;
}
function conseiller(b){
  var d = {f:0, sc:'cred', apport:20, duree:36, why:[]};
  if(b.sect==='Mines et carrières') d.f=1;
  if(b.besoin && b.besoin<18){
    d.sc='loc'; d.apport=b.apport!=null?b.apport:10; d.duree=12;
    d.why=['Besoin de '+b.besoin+' mois seulement : acheter immobiliserait du capital pour une machine qui restera ensuite à l\'arrêt.',
           'La location longue durée COFIMBA sur 12 mois, la durée la plus courte, couvre le chantier avec un apport limité à '+d.apport+' %.',
           'À la fin, le client rend la machine ou lève l\'option d\'achat s\'il a un nouveau chantier.'];
  } else if(b.treso==='bas' && b.contrat){
    d.sc='cred'; d.apport=b.apport!=null?b.apport:10; d.duree=Math.max(12,Math.min(48,Math.round(b.contrat/6)*6));
    d.why=['Trésorerie serrée : apport réduit à '+d.apport+' %, le reste est financé par COFIMBA.',
           'Crédit étalé sur '+d.duree+' mois, calé sur le contrat de '+(b.contrat%12?b.contrat+' mois':(b.contrat/12)+' ans')+' : les échéances sont payées par les revenus du contrat.',
           'Le client est propriétaire dès la livraison'+(d.f?' ; entretien Neemba inclus, car l\'usage en carrière est intensif.':', sans loyer à vie.')];
  } else if(b.treso==='bas'){
    d.sc='loc'; d.apport=b.apport!=null?b.apport:10; d.duree=36;
    d.why=['Trésorerie serrée et pas de contrat long qui garantit les revenus : la location préserve le cash.',
           'Premier loyer limité à '+d.apport+' %, loyers fixes sur 36 mois, faciles à prévoir.',
           'Option d\'achat en fin de contrat si l\'activité se confirme.'];
  } else if(b.treso==='haut'){
    d.sc='cred'; d.apport=b.apport!=null?b.apport:30; d.duree=24;
    d.why=['Trésorerie confortable : apport de '+d.apport+' % et durée courte de 24 mois, pour payer le moins d\'intérêts.',
           'Le crédit COFIMBA garde une réserve de trésorerie pour l\'exploitation, contrairement à un achat comptant.',
           'Le client est propriétaire dès la livraison.'];
  } else {
    d.sc='cred'; d.apport=b.apport!=null?b.apport:20; d.duree=b.contrat? Math.max(12,Math.min(48,Math.round(b.contrat/6)*6)) : 36;
    d.why=['Projet sans contrainte particulière : le crédit COFIMBA est l\'équilibre entre coût et trésorerie.',
           'Apport de '+d.apport+' %, durée de '+d.duree+' mois'+(b.contrat?', alignée sur le contrat':'')+'.',
           'Le client est propriétaire dès la livraison.'];
  }
  return d;
}
function chiffrer(b, d){
  var keep = {m:S.m, apport:S.apport, duree:S.duree, f:S.f};
  var lignes = b.mach.map(function(x){
    S.m=x.i; S.apport=d.apport; S.duree=d.duree; S.f=d.f; var r=calc();
    return {m:MACH[x.i], q:x.q, r:r, sc:r[d.sc]};
  });
  S.m=keep.m; S.apport=keep.apport; S.duree=keep.duree; S.f=keep.f;
  var T={prix:0, init:0, mens:0, total:0, alt:{cash:0,cred:0,loc:0}, altM:{cash:0,cred:0,loc:0}};
  lignes.forEach(function(l){ T.prix+=l.r.prix*l.q; T.init+=l.sc.init*l.q; T.mens+=l.sc.mens*l.q; T.total+=l.sc.total*l.q;
    ['cash','cred','loc'].forEach(function(k){ T.alt[k]+=l.r[k].init*l.q; T.altM[k]+=l.r[k].mens*l.q; }); });
  return {lignes:lignes, T:T};
}
var IA_SEQ=0, IA_LAST=null;
function machLib(l){ return (l.q>1? l.q+' × ':'')+l.m.nom; }
function runIA(){
  var txt = $('#iaTxt').value.trim();
  if(!txt){ $('#iaTxt').classList.add('bad'); toast('Décrivez d\'abord le projet du client.'); return false; }
  $('#iaTxt').classList.remove('bad');
  var b = lire(txt);
  var steps = ['Lecture du projet','Choix des machines Neemba','Comparaison des 3 montages','Offre et e-mail rédigés','Relance créée dans le portefeuille'];
  $('#iaSteps').innerHTML = steps.map(function(x){return '<li>'+x+'</li>';}).join('');
  $('#iaGo').disabled=true;
  var lis=$$('#iaSteps li'), k=0, delay = window.__CAPTURE? 60 : 380;
  (function tick(){
    if(k>0) lis[k-1].classList.add('ok');
    if(k<lis.length){ lis[k].classList.add('run'); k++; setTimeout(tick, delay); }
    else { $('#iaGo').disabled=false; finIA(b); }
  })();
  return true;
}
function finIA(b){
  if(!b.mach.length){
    $('#iaOut').innerHTML = '<div class="card ia-res"><div class="ia-q"><b>Il me manque la machine</b><span>Précisez l\'engin souhaité (chargeuse, mini-pelle, compacteur, niveleuse, groupe électrogène ou chariot élévateur) et je prépare le financement.</span></div></div>';
    return;
  }
  var d = conseiller(b), c = chiffrer(b, d), T=c.T;
  IA_SEQ++;
  var id = 'COF-26-'+String(300+IA_SEQ).padStart(4,'0'), num='OFF-2611-'+(2400+IA_SEQ);
  var client = b.client || 'Client à préciser';
  var contact = 'Madame, Monsieur';
  var mlib = c.lignes.map(machLib).join(' et ');
  var mail = 'Objet : votre offre de financement Neemba, '+mlib+'\n\n'+contact+',\n\n'+
    'Suite à notre échange sur votre projet'+(b.lieu?' à '+b.lieu:'')+', voici la solution que nous vous proposons avec COFIMBA, notre partenaire financier du groupe COFINA : '+SC_NOM[d.sc].toLowerCase()+' sur '+d.duree+' mois.\n\n'+
    '• '+(d.sc==='loc'?'Premier loyer':'Apport et frais de dossier')+' : '+F(T.init)+'\n'+
    '• '+(d.sc==='loc'?'Loyer':'Mensualité')+' : '+F(T.mens)+' HT par mois'+(d.f?', entretien Neemba inclus':'')+'\n'+
    '• Machine'+(c.lignes.length>1||c.lignes[0].q>1?'s':'')+' : '+mlib+', '+F(T.prix)+' HT\n\n'+
    'Pourquoi ce choix : '+d.why[0].charAt(0).toLowerCase()+d.why[0].slice(1)+'\n\n'+
    'Vous trouverez l\'offre indicative '+num+' en pièce jointe. Elle reste valable 30 jours ; la décision de financement appartient à COFIMBA. Je vous propose un point mercredi 2 décembre pour en parler.\n\n'+
    'Bien cordialement,\nVotre commercial Neemba, site de '+b.site;
  // Dossier dans le portefeuille
  DOS = DOS.filter(function(x){ return !(x.ia && x.client===client); });
  DOS.unshift({id:id, client:client, site:b.site, sect:b.sect, m:c.lignes[0].m? MACH.indexOf(c.lignes[0].m):0, mach:mlib, fin:Math.round((T.prix-(d.sc==='cash'?T.prix:T.prix*d.apport/100))/100000)*100000,
    ap:d.apport, d:d.duree, st:'sim', ech:Math.round(T.mens/1000)*1000, jour:5, deja:0, comm:'Agent IA', contact:'À préciser', livr:0,
    ia:true, offre:num, mail:mail, next:'Rappeler '+client+' le mercredi 2 décembre pour présenter l\'offre '+num+' (relance créée par l\'agent IA).'});
  pfDone && renderPf();
  IA_LAST = {b:b, d:d, c:c, id:id, num:num, client:client, mail:mail};
  var alt = ['cash','cred','loc'].map(function(k){
    var on = k===d.sc;
    return '<div class="alt'+(on?' on':'')+'"><i style="background:'+COL[k]+'"></i><b>'+SC_NOM[k]+'</b><span>'+(k==='cash'? M(T.alt.cash)+' à la commande' : M(T.altM[k])+' par mois')+'</span>'+(on?'<em>Choisi</em>':'')+'</div>';
  }).join('');
  var ph = c.lignes.map(function(l){ return '<div class="ia-m"><span class="ia-mph" style="background-image:url(assets/img/'+l.m.img+'.jpg?v=4)">'+(l.q>1?'<em>× '+l.q+'</em>':'')+'</span><b>'+esc(l.m.nom)+'</b><span>'+M(l.r.prix)+' HT l\'unité</span></div>'; }).join('');
  $('#iaOut').innerHTML =
   '<div class="card ia-res">'+
     '<div class="ia-head"><div><span class="eyebrow">Recommandation de l\'agent</span><h2>'+SC_NOM[d.sc]+' sur '+d.duree+' mois</h2><p class="mini" style="margin:2px 0 0">'+esc(client)+' · '+b.sect+' · '+(b.lieu||b.site)+' · site Neemba de '+b.site+'</p></div><span class="ia-badge"><svg viewBox="0 0 24 24"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/></svg>Agent IA</span></div>'+
     '<div class="ia-ms">'+ph+'</div>'+
     '<div class="ia-kpi"><div><span>'+(d.sc==='loc'?'Loyer mensuel':'Mensualité')+'</span><b id="iaK1"></b></div><div><span>'+(d.sc==='loc'?'Premier loyer':'Apport et frais')+'</span><b id="iaK2"></b></div><div><span>Prix total HT</span><b id="iaK3"></b></div></div>'+
     '<div class="ia-why"><b>Pourquoi ce choix</b><ol>'+d.why.map(function(w){return '<li>'+esc(w)+'</li>';}).join('')+'</ol></div>'+
     '<div class="alts">'+alt+'</div>'+
     '<div class="ia-act"><button class="btn gold" id="iaOffre"><svg viewBox="0 0 24 24"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"/></svg>Offre en PDF</button><button class="btn ghost" id="iaSim">Ajuster dans le simulateur</button><button class="btn ghost" id="iaPf">Voir la relance</button></div>'+
   '</div>'+
   '<div class="card ia-mail"><div class="h-row"><h2><svg class="h2i" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>E-mail au client, prêt à relire</h2><span class="pill" style="background:#8C8C8C">Non envoyé</span></div><div class="msg">'+esc(mail)+'</div><div class="m-act" style="justify-content:flex-start"><button class="btn ghost" id="iaCopy">Copier l\'e-mail</button></div></div>'+
   '<div class="card ia-rel"><span class="ch-ic sm"><svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg></span><div><b>Relance créée dans le portefeuille</b><span>Dossier '+id+' au statut Simulation : rappeler '+esc(client)+' le mercredi 2 décembre.</span></div></div>';
  anim($('#iaK1'), T.mens, F); anim($('#iaK2'), T.init, F); anim($('#iaK3'), T.prix, M);
  $('#iaOffre').onclick = function(){
    $('#print').innerHTML = '<div class="of">'+offreIA(IA_LAST)+'</div>';
    if(window.__CAPTURE){ toast('Offre prête à imprimer'); return; } window.print();
  };
  $('#iaSim').onclick = function(){ S.apport=d.apport; S.duree=d.duree; S.f=d.f; S.rs=d.sc; $('#apport').value=d.apport; $('#duree').value=d.duree; go('sim'); setMachine(c.lignes[0].m? MACH.indexOf(c.lignes[0].m):0); renderRenta(); };
  $('#iaPf').onclick = function(){ go('pf'); setTimeout(function(){ openDossier(id); }, 250); };
  $('#iaCopy').onclick = function(){ try{ navigator.clipboard.writeText(mail); }catch(e){} toast('E-mail copié. Rien n\'a été envoyé.'); };
  if(window.innerWidth<1000) $('#iaOut').scrollIntoView({behavior: window.__CAPTURE?'auto':'smooth', block:'start'});
}
function offreIA(o){
  var d=o.d, T=o.c.T;
  return '<div class="of-h"><img src="assets/logo-neemba.svg?v=3" alt="Neemba"><div><b>Offre de financement indicative</b><br>'+o.num+' du 30/11/2026<br>Valable 30 jours</div></div>'+
  '<div class="of-b"><h3>'+esc(o.client)+'</h3>'+
  '<table><tr><td>Secteur et lieu</td><td class="r">'+o.b.sect+', '+(o.b.lieu||o.b.site)+'</td></tr><tr><td>Site Neemba</td><td class="r">'+o.b.site+'</td></tr><tr><td>Montage retenu</td><td class="r">'+SC_NOM[d.sc]+', '+d.duree+' mois, apport '+d.apport+' %, '+FORM[d.f].toLowerCase()+'</td></tr></table>'+
  '<table><thead><tr><th>Machine</th><th class="r">Qté</th><th class="r">Prix HT</th><th class="r">'+(d.sc==='loc'?'Loyer':'Mensualité')+' HT</th></tr></thead><tbody>'+
  o.c.lignes.map(function(l){ return '<tr><td>'+esc(l.m.nom)+'</td><td class="r">'+l.q+'</td><td class="r">'+F(l.r.prix*l.q)+'</td><td class="r">'+F(l.sc.mens*l.q)+'</td></tr>'; }).join('')+
  '<tr class="sel"><td>Total</td><td></td><td class="r">'+F(T.prix)+'</td><td class="r">'+F(T.mens)+'</td></tr></tbody></table>'+
  '<p><b>Pourquoi ce choix</b></p><ol>'+d.why.map(function(w){return '<li>'+esc(w)+'</li>';}).join('')+'</ol>'+
  '<p class="nb">Données fictives de démonstration. Prix, taux et frais indicatifs, hors taxes, sans valeur d\'offre ferme. Aucune notation du client ni contrôle d\'identité. La décision de financement relève de COFIMBA, en partenariat avec le groupe COFINA. Démonstration préparée par Yelema.</p></div>';
}
function initIA(){
  $('#iaChips').addEventListener('click', function(e){ var b=e.target.closest('button'); if(!b) return; $('#iaTxt').value=b.dataset.t; $$('#iaChips button').forEach(function(x){x.classList.toggle('on',x===b);}); runIA(); });
  $('#iaGo').addEventListener('click', runIA);
  $('#iaTxt').addEventListener('keydown', function(e){ if(e.key==='Enter' && (e.ctrlKey||e.metaKey)) runIA(); });
}

/* ================== Navigation et événements ================== */
var pfDone=false;
function go(t){
  $$('.tab').forEach(function(b){ b.classList.toggle('on', b.dataset.tab===t); });
  $$('.view').forEach(function(v){ v.classList.toggle('on', v.id==='v-'+t); });
  if(t==='pf'){ renderPf(); pfDone=true; }
  if(t==='sim' && chCumul){ chCumul.resize(); }
  if(t==='ia') countImpact();
  try{ history.replaceState(null,'',{pf:'#portefeuille',sim:'#simulateur',ia:'#conseiller'}[t]); }catch(e){}
  window.scrollTo(0,0);
}
function init(){
  Chart.defaults.font.family='Inter, system-ui, sans-serif';
  buildMachines();
  $('#fSite').innerHTML += SITES.map(function(s){return '<option>'+s+'</option>';}).join('');
  $('#fSect').innerHTML += SECT.map(function(s){return '<option>'+s+'</option>';}).join('');
  $('#fMach').innerHTML += MACH.map(function(m,i){return '<option value="'+i+'">'+esc(m.nom)+'</option>';}).join('');
  setMachine(0, true);
  $('#machines').addEventListener('click', function(e){ var b=e.target.closest('.mc'); if(b) setMachine(+b.dataset.m); });
  $('#apport').addEventListener('input', function(e){ S.apport=+e.target.value; renderSim(); });
  $('#duree').addEventListener('input', function(e){ S.duree=+e.target.value; renderSim(); });
  $('#formule').addEventListener('click', function(e){ var b=e.target.closest('button'); if(b){ S.f=+b.dataset.f; renderSim(); } });
  $('#heures').addEventListener('input', function(e){ S.heures=+e.target.value; renderRenta(); });
  $('#tarif').addEventListener('input', function(e){ var v=+e.target.value; if(v>0){ S.tarif=v; renderRenta(); } });
  $('#charges').addEventListener('input', function(e){ S.charges=+e.target.value; renderRenta(); });
  $('#rScen').addEventListener('click', function(e){ var b=e.target.closest('button'); if(b){ S.rs=b.dataset.s; renderRenta(); } });
  $('#scen').addEventListener('click', function(e){ var c=e.target.closest('.sc'); if(c){ S.rs=c.dataset.s; renderRenta(); $('.renta').scrollIntoView({behavior:'smooth', block:'start'}); } });
  $$('.tab').forEach(function(b){ b.addEventListener('click', function(){ go(b.dataset.tab); }); });
  $('#btnOffre').addEventListener('click', openModal);
  $('#mX').addEventListener('click', closeModal); $('#mCancel').addEventListener('click', closeModal); $('#mClose').addEventListener('click', closeModal);
  $('#modal').addEventListener('click', function(e){ if(e.target.id==='modal') closeModal(); });
  $('#form').addEventListener('submit', submitForm);
  $('#btnPrint').addEventListener('click', function(){ if(window.__CAPTURE){ toast('Impression lancée'); return; } window.print(); });
  ['fSite','fSect','fMach'].forEach(function(id){ $('#'+id).addEventListener('change', function(e){ FIL[{fSite:'site',fSect:'sect',fMach:'mach'}[id]]=e.target.value; renderPf(); }); });
  $('#fReset').addEventListener('click', function(){ FIL={site:'',sect:'',mach:'',st:''}; ['fSite','fSect','fMach'].forEach(function(id){$('#'+id).value='';}); renderPf(); });
  $('#pipe').addEventListener('click', function(e){ var b=e.target.closest('.st'); if(b){ FIL.st = FIL.st===b.dataset.st?'':b.dataset.st; renderPf(); } });
  $('#tbl').addEventListener('click', function(e){ var tr=e.target.closest('tr[data-id]'); if(tr) openDossier(tr.dataset.id); });
  $('#rel').addEventListener('click', function(e){ var li=e.target.closest('li[data-id]'); if(li) openDossier(li.dataset.id, li.dataset.m); });
  $('#drX').addEventListener('click', closeDrawer); $('#scrim').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function(e){ if(e.key==='Escape'){ closeDrawer(); closeModal(); } });
  initIA();
  if(location.hash==='#portefeuille') go('pf'); else if(location.hash==='#simulateur') go('sim'); else go('ia');
}
function setMachine(i, first){
  S.m=i; var m=MACH[i];
  S.heures=m.h; S.tarif=m.tarif;
  $('#heures').value=m.h; $('#tarif').value=m.tarif;
  renderSim();
}
window.__fin = {runIA:function(t){ $('#iaTxt').value=t; return runIA(); }, go:go, S:S, calc:calc, dos:DOS, openDossier:openDossier, closeDrawer:closeDrawer, openModal:openModal, closeModal:closeModal, setMachine:setMachine, fil:function(k,v){ FIL[k]=v; var sel={site:'#fSite',sect:'#fSect',mach:'#fMach'}[k]; if(sel) $(sel).value=v; renderPf(); }};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
