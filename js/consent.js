(function(){var b=document.getElementById("consent"),k="swellr_geo_consent";if(!b)return;
try{if(localStorage.getItem(k))return;}catch(e){return;}
b.hidden=false;
b.querySelectorAll("button").forEach(function(x){x.addEventListener("click",function(){try{localStorage.setItem(k,x.getAttribute("data-v"));}catch(e){}b.hidden=true;});});})();
