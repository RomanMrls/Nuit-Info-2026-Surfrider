(function(){
var box=document.getElementById("news"),fc=document.getElementById("fc"),ct=document.getElementById("count"),cur="all",data=[];
function chips(){var cats=[];data.forEach(function(n){if(cats.indexOf(n.cat)<0)cats.push(n.cat);});
fc.textContent="";[["all","Tout"]].concat(cats.map(function(c){return[c,c];})).forEach(function(p){
var b=document.createElement("button");b.className="fchip";b.setAttribute("data-f",p[0]);b.setAttribute("aria-pressed",p[0]===cur?"true":"false");b.textContent=p[1];
b.addEventListener("click",function(){cur=p[0];chips();show();});fc.appendChild(b);});}
function show(){box.textContent="";var n=0;data.forEach(function(x){if(cur==="all"||x.cat===cur){box.appendChild(window.Actus.card(x,"card"));n++;}});ct.textContent=n+(n>1?" articles":" article");}
function fromPage(){return Array.prototype.map.call(box.querySelectorAll(".card"),function(c){var a=c.querySelector("a");return{cat:c.getAttribute("data-cat"),title:a.textContent,url:a.href,date:c.querySelector("time").getAttribute("datetime")};});}
window.Actus.load(fromPage).then(function(j){data=j;chips();show();});
})();
