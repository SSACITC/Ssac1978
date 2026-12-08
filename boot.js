(function(){var errs=[],box=null;function add(m){errs.push(String(m).slice(0,200));}
addEventListener("error",function(e){add(e.message||"script error");});
addEventListener("unhandledrejection",function(e){add(e.reason&&e.reason.message||e.reason);});
function ready(){return document.body&&document.body.classList.contains("ready");}
setTimeout(function(){if(ready())return;box=document.createElement("div");box.id="bootWarn";box.style.cssText="position:fixed;left:0;right:0;bottom:0;z-index:99;padding:16px;background:#101a3c;color:#fff;font:14px/1.5 sans-serif;text-align:center;border-top:1px solid #25365f";box.innerHTML="The site is taking too long to load. Please wait a little or refresh. If it stays like this, send this note to the admin:<br><small></small>";box.querySelector("small").textContent=errs.join(" | ")||"no error captured (script.js may be missing or blocked)";document.body.appendChild(box);},15000);
setInterval(function(){if(box&&ready()){box.remove();box=null;}},400);})();
