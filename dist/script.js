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

const chapterSections=[...document.querySelectorAll("[data-chapter]")];
chapterSections.forEach(section=>{
  section.classList.add("chapter-step");
  section.querySelectorAll(".reveal").forEach((el,index)=>{
    el.style.setProperty("--reveal-delay",Math.min(index*70,350)+"ms");
  });
  if(!section.classList.contains("hero")){
    const stamp=document.createElement("span");
    stamp.className="chapter-stamp";
    stamp.setAttribute("aria-hidden","true");
    stamp.textContent=section.dataset.chapter;
    section.prepend(stamp);
  }
});

const observer=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("visible");observer.unobserve(entry.target)}});
},{threshold:.1,rootMargin:"0px 0px -8% 0px"});
document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));

const chapterObserver=new IntersectionObserver(entries=>{
  entries.forEach(entry=>entry.target.classList.toggle("chapter-active",entry.isIntersecting));
},{threshold:.18,rootMargin:"-12% 0px -28% 0px"});
chapterSections.forEach(section=>chapterObserver.observe(section));

const heroBg=document.querySelector(".hero-bg");
const processBg=document.querySelector(".process-bg");
const chapterTransitions=[...document.querySelectorAll(".chapter-transition")];
const progressLabel=document.getElementById("progressLabel");
const progressNumber=document.getElementById("progressNumber");
const progressBar=document.getElementById("progressBar");
progressBar.style.height=(100/chapterSections.length)+"%";
let ticking=false;
function updateScroll(){
  const y=window.scrollY;
  header.classList.toggle("scrolled",y>40);
  if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&window.innerWidth>900){
    heroBg.style.transform="translateY("+(y*.07)+"px) scale(1.04)";
    const process=document.querySelector(".process");
    const rect=process.getBoundingClientRect();
    if(rect.top<window.innerHeight&&rect.bottom>0)processBg.style.transform="translateY("+(-rect.top*.025)+"px) scale(1.06)";
  }
  chapterTransitions.forEach(chapter=>{
    const rect=chapter.getBoundingClientRect();
    const progress=Math.max(0,Math.min(1,(window.innerHeight-rect.top)/(window.innerHeight+rect.height*.35)));
    chapter.style.setProperty("--chapter-progress",progress.toFixed(3));
  });
  let activeIndex=0;
  chapterSections.forEach((section,index)=>{
    const rect=section.getBoundingClientRect();
    if(rect.top<=window.innerHeight*.48)activeIndex=index;
  });
  const active=chapterSections[activeIndex];
  progressLabel.textContent=active.dataset.chapter;
  progressNumber.textContent=String(activeIndex+1).padStart(2,"0")+" / "+String(chapterSections.length).padStart(2,"0");
  progressBar.style.transform="translateY("+(activeIndex*100)+"%)";
  ticking=false;
}
window.addEventListener("scroll",()=>{if(!ticking){requestAnimationFrame(updateScroll);ticking=true}},{passive:true});
updateScroll();
