const header=document.getElementById("siteHeader");
const menuToggle=document.getElementById("menuToggle");
const menuPanel=document.getElementById("menuPanel");

function setMenu(open){
  menuPanel.classList.toggle("open",open);
  menuPanel.setAttribute("aria-hidden",String(!open));
  menuToggle.setAttribute("aria-expanded",String(open));
  menuToggle.setAttribute("aria-label",open?"전체 메뉴 닫기":"전체 메뉴 열기");
  document.body.classList.toggle("menu-open",open);
}

menuToggle.addEventListener("click",()=>setMenu(!menuPanel.classList.contains("open")));
menuPanel.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>setMenu(false)));
document.addEventListener("keydown",event=>{if(event.key==="Escape")setMenu(false)});

const observer=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("visible");observer.unobserve(entry.target)}});
},{threshold:.16});
document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));

const heroBg=document.querySelector(".hero-bg");
const processBg=document.querySelector(".process-bg");
let ticking=false;
function updateScroll(){
  const y=window.scrollY;
  header.classList.toggle("scrolled",y>40);
  if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
    heroBg.style.transform="translateY("+(y*.12)+"px) scale(1.04)";
    const process=document.querySelector(".process");
    const rect=process.getBoundingClientRect();
    if(rect.top<window.innerHeight&&rect.bottom>0)processBg.style.transform="translateY("+(-rect.top*.045)+"px) scale(1.08)";
  }
  ticking=false;
}
window.addEventListener("scroll",()=>{if(!ticking){requestAnimationFrame(updateScroll);ticking=true}},{passive:true});
updateScroll();
