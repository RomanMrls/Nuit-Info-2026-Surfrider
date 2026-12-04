(function(){
var P="swellr_";
function keys(){var k=[];try{for(var i=0;i<localStorage.length;i++){var n=localStorage.key(i);if(n&&n.indexOf(P)===0)k.push(n);}}catch(e){}return k;}
function $(id){return document.getElementById(id);}
var gb=document.querySelectorAll("#geo button"),gs=$("geo-s");
function paint(v){gb.forEach(function(b){b.setAttribute("aria-pressed",b.getAttribute("data-v")===v?"true":"false");});
gs.textContent=v==="granted"?"Localisation autorisée. Ta position n’est lue qu’à l’ouverture et à la fin de ta session.":v==="denied"?"Localisation refusée. Tu choisiras ta plage à la main.":"Aucun choix enregistré pour l’instant.";}
var cur=null;try{cur=localStorage.getItem(P+"geo_consent");}catch(e){}
paint(cur);
gb.forEach(function(b){b.addEventListener("click",function(){var v=b.getAttribute("data-v");
try{localStorage.setItem(P+"geo_consent",v);}catch(e){gs.textContent="Impossible d’enregistrer ton choix dans ce navigateur.";return;}paint(v);});});
$("exp").addEventListener("click",function(){
var d={exporte_le:new Date().toISOString(),donnees:{}};
keys().forEach(function(k){try{d.donnees[k.slice(P.length)]=localStorage.getItem(k);}catch(e){}});
var n=Object.keys(d.donnees).length;
var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:"application/json"}));
a.download="swellr-mes-donnees.json";document.body.appendChild(a);a.click();a.remove();
$("exp-s").textContent=n?"Fichier téléchargé ("+n+(n>1?" éléments":" élément")+").":"Fichier téléchargé. Aucune donnée Swellr n’est stockée dans ce navigateur.";});
var dc=$("del-c"),db=$("del");
db.addEventListener("click",function(){dc.hidden=false;db.hidden=true;$("del-y").focus();});
$("del-n").addEventListener("click",function(){dc.hidden=true;db.hidden=false;db.focus();});
$("del-y").addEventListener("click",function(){keys().forEach(function(k){try{localStorage.removeItem(k);}catch(e){}});
dc.hidden=true;db.hidden=false;paint(null);$("del-s").textContent="Données de cet appareil effacées.";});
})();
