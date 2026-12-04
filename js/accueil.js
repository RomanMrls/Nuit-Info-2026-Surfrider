(function(){
var box=document.getElementById("latest");if(!box)return;
Actus.load().then(function(j){if(!j.length)return;box.textContent="";
j.slice(0,3).forEach(function(n){box.appendChild(Actus.card(n,"tile news-t"));});});
})();
