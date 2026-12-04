(function(){
var box=document.getElementById("latest");if(!box)return;
window.Actus.load().then(function(j){if(!j.length){return;}box.textContent="";
j.slice(0,3).forEach(function(n){box.appendChild(window.Actus.card(n,"tile news-t"));});});
})();
