(function(){
function valid(n){return n&&typeof n.title==="string"&&typeof n.cat==="string"&&/^https:\/\/www\.surfrider\.fr\//.test(n.url||"")&&/^\d{4}-\d{2}-\d{2}$/.test(n.date||"");}
function fmt(iso){return new Date(iso+"T12:00:00").toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"});}
function card(n,cls){var a=document.createElement("article");a.className=cls;a.setAttribute("data-cat",n.cat);
var t=document.createElement("span");t.className="tag";t.textContent=n.cat;
var h=document.createElement("h3"),l=document.createElement("a");l.href=n.url;l.target="_blank";l.rel="noopener";l.textContent=n.title;h.appendChild(l);
var d=document.createElement("time");d.className="date";d.setAttribute("datetime",n.date);d.textContent=fmt(n.date);
a.appendChild(t);a.appendChild(h);a.appendChild(d);return a;}
function load(fallback){return fetch("actualites.json",{cache:"no-cache"}).then(function(r){if(!r.ok){throw new Error("http");}return r.json();}).then(function(j){
if(!Array.isArray(j)){throw new Error("format");}j=j.filter(valid);if(!j.length){throw new Error("vide");}j.sort(function(a,b){return a.date<b.date?1:-1;});return j;})
.catch(function(){return fallback?fallback():[];});}
window.Actus={card:card,load:load};
})();
