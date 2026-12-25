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
menuPanel.addEventListener("click",event=>{if(event.target===menuPanel)setMenu(false)});

const quoteDrawer=document.getElementById("quoteDrawer");
const quoteBackdrop=document.getElementById("quoteBackdrop");
const quoteClose=document.getElementById("quoteClose");
const quoteItemsRoot=document.getElementById("quoteItems");
const quoteEmpty=document.getElementById("quoteEmpty");
const quoteForm=document.getElementById("quoteForm");
const quoteCopy=document.getElementById("quoteCopy");
const quoteToast=document.getElementById("quoteToast");
const menuQuoteButton=document.getElementById("menuQuoteButton");
const quoteStorageKey="mjms-estimate-draft-v1";
let quoteState={items:[],contact:{customer:"",phone:"",memo:""}};
let toastTimer;
let quoteOpener;

try{
  const saved=JSON.parse(localStorage.getItem(quoteStorageKey));
  if(saved&&Array.isArray(saved.items))quoteState={items:saved.items,contact:saved.contact||{customer:"",phone:"",memo:""}};
}catch(error){console.warn("견적 임시 저장값을 불러오지 못했습니다.",error)}

function saveQuote(){
  try {
    localStorage.setItem(quoteStorageKey,JSON.stringify(quoteState));
  } catch {
    showToast("이 기기에 저장할 수 없습니다. 상담 내용을 복사해 주세요.");
  }
}

function setQuote(open, itemId){
  const wasOpen=quoteDrawer.classList.contains("open");
  if(open && !wasOpen) quoteOpener=document.activeElement;
  quoteDrawer.classList.toggle("open",open);
  quoteBackdrop.classList.toggle("open",open);
  quoteDrawer.setAttribute("aria-hidden",String(!open));
  quoteBackdrop.setAttribute("aria-hidden",String(!open));
  document.body.classList.toggle("quote-open",open);
  if(open){
    setMenu(false);
    const body=quoteDrawer.querySelector(".quote-drawer-body");
    const item=[...quoteItemsRoot.children].find(row=>row.dataset.itemId===itemId);
    if(item) body.scrollTop=item.offsetTop-body.offsetTop-12;
    else body.scrollTop=0;
    quoteClose.focus({preventScroll:true});
  }else if(wasOpen){
    const target=menuPanel.contains(quoteOpener) ? menuToggle : quoteOpener;
    target?.focus({preventScroll:true});
  }
}

function quoteOption(value,label,current){
  return `<option value="${value}"${value===current?" selected":""}>${label}</option>`;
}

function escapeValue(value){
  return String(value||"").replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
}

function renderQuote(){
  quoteItemsRoot.innerHTML=quoteState.items.map((item,index)=>`
    <article class="quote-item${item.packagingInquiry?" packaging-inquiry":""}" data-item-id="${escapeValue(item.id)}">
      <div class="quote-item-head"><div><small>ITEM ${String(index+1).padStart(2,"0")}</small><h3>${item.packagingInquiry?"포장 견적 문의":escapeValue(item.name)}</h3></div><button class="quote-remove" type="button" data-action="remove">삭제</button></div>
      <div class="quote-options">
        ${item.packagingInquiry ? `<label class="wide"><span>제품명 또는 부위</span><input data-field="name" type="text" value="${escapeValue(item.name)}" placeholder="예: 한우 등심, 돈육 삼겹살"></label>` : ""}
        <label><span>예상 수량</span><input data-field="quantity" type="text" value="${escapeValue(item.quantity)}" placeholder="예: 월 500팩"></label>
        <label><span>팩 규격</span><input data-field="packSize" type="text" value="${escapeValue(item.packSize)}" placeholder="예: 500g/팩"></label>
        <label><span>포장 방식</span><select data-field="packaging">${quoteOption("상담 후 결정","상담 후 결정",item.packaging)}${quoteOption("진공 포장","진공 포장",item.packaging)}${quoteOption("열성형 진공","열성형 진공",item.packaging)}${quoteOption("스킨 포장","스킨 포장",item.packaging)}${quoteOption("종이 스킨 포장","종이 스킨 포장",item.packaging)}${quoteOption("가스치환 포장","가스치환 포장",item.packaging)}</select></label>
        <label><span>보관·유통</span><select data-field="temperature">${quoteOption("상담 후 결정","상담 후 결정",item.temperature)}${quoteOption("냉장","냉장",item.temperature)}${quoteOption("냉동","냉동",item.temperature)}</select></label>
        <label class="wide"><span>품목 요청사항</span><textarea data-field="memo" rows="2" placeholder="정형 방식, 라벨, 외포장 등">${escapeValue(item.memo)}</textarea></label>
      </div>
    </article>`).join("");
  const count=quoteState.items.length;
  document.querySelectorAll(".quote-count").forEach(el=>el.textContent=count);
  quoteEmpty.hidden=count>0;
  quoteForm.classList.toggle("active",count>0);
  document.querySelectorAll(".quote-product").forEach(card=>{
    const added=quoteState.items.some(item=>item.id===card.dataset.productId);
    card.classList.toggle("is-added",added);
    const button=card.querySelector(".add-quote");
    if(button)button.firstChild.textContent=added?"담긴 품목 ":"견적에 담기 ";
  });
}

function addQuoteItem(card){
  const id=card.dataset.productId;
  if(!quoteState.items.some(item=>item.id===id)){
    quoteState.items.push({id,name:card.dataset.productName,quantity:"",packSize:"",packaging:"상담 후 결정",temperature:"상담 후 결정",memo:""});
    saveQuote();
    renderQuote();
    showToast(`${card.dataset.productName}을(를) 담았습니다.`);
  }
  setQuote(true,id);
}

function openPackagingQuote(card){
  const packaging=card.dataset.packaging;
  let item=quoteState.items.find(entry=>entry.packagingInquiry && entry.packaging===packaging);
  if(!item){
    item={
      id:"packaging-"+Date.now(),
      packagingInquiry:true,
      name:"",
      packaging,
      quantity:"",
      packSize:"",
      temperature:"상담 후 결정",
      memo:""
    };
    quoteState.items.unshift(item);
    saveQuote();
    renderQuote();
  }
  setQuote(true,item.id);
}

document.querySelectorAll(".packaging-card[data-packaging]").forEach(card=>{
  card.addEventListener("click",()=>{
    card.querySelector(".packaging-quote").focus({preventScroll:true});
    openPackagingQuote(card);
  });
});

quoteDrawer.addEventListener("keydown",event=>{
  if(event.key!=="Tab") return;
  const controls=[...quoteDrawer.querySelectorAll("button,a[href],input,select,textarea")]
    .filter(element=>element.getClientRects().length && !element.disabled);
  const first=controls[0];
  const last=controls.at(-1);
  if(event.shiftKey && document.activeElement===first || !event.shiftKey && document.activeElement===last){
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
});

function showToast(message){
  quoteToast.textContent=message;
  quoteToast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>quoteToast.classList.remove("show"),2200);
}

document.querySelectorAll(".add-quote").forEach(button=>button.addEventListener("click",()=>addQuoteItem(button.closest(".quote-product"))));
document.querySelectorAll(".quote-open").forEach(button=>button.addEventListener("click",()=>setQuote(true)));
menuQuoteButton.addEventListener("click",()=>setQuote(true));
quoteClose.addEventListener("click",()=>setQuote(false));
quoteBackdrop.addEventListener("click",()=>setQuote(false));
document.getElementById("quoteBrowse").addEventListener("click",()=>setQuote(false));

quoteItemsRoot.addEventListener("input",event=>{
  const article=event.target.closest(".quote-item");
  if(!article||!event.target.dataset.field)return;
  const item=quoteState.items.find(entry=>entry.id===article.dataset.itemId);
  if(item){item[event.target.dataset.field]=event.target.value;saveQuote()}
});
quoteItemsRoot.addEventListener("change",event=>{
  if(event.target.dataset.field)event.target.dispatchEvent(new Event("input",{bubbles:true}));
});
quoteItemsRoot.addEventListener("click",event=>{
  const remove=event.target.closest('[data-action="remove"]');
  if(!remove)return;
  const id=remove.closest(".quote-item").dataset.itemId;
  quoteState.items=quoteState.items.filter(item=>item.id!==id);
  saveQuote();renderQuote();showToast("품목을 삭제했습니다.");
});

Object.entries(quoteState.contact).forEach(([key,value])=>{if(quoteForm.elements[key])quoteForm.elements[key].value=value});
quoteForm.addEventListener("input",()=>{
  const data=new FormData(quoteForm);
  quoteState.contact={customer:data.get("customer")||"",phone:data.get("phone")||"",memo:data.get("memo")||""};
  saveQuote();
});

function buildQuoteText(){
  const lines=["[명진엠에스 견적 상담 요청]",""];
  quoteState.items.forEach((item,index)=>{
    lines.push(`${index+1}. ${item.name.trim()||"품목 상담 후 결정"}`);
    lines.push(`- 예상 수량: ${item.quantity||"상담 후 결정"}`);
    lines.push(`- 팩 규격: ${item.packSize||"상담 후 결정"}`);
    lines.push(`- 포장 방식: ${item.packaging}`);
    lines.push(`- 보관·유통: ${item.temperature}`);
    if(item.memo)lines.push(`- 요청사항: ${item.memo}`);
    lines.push("");
  });
  lines.push(`[업체명/성함] ${quoteState.contact.customer||"미입력"}`);
  lines.push(`[연락처] ${quoteState.contact.phone||"미입력"}`);
  if(quoteState.contact.memo)lines.push(`[전체 요청사항] ${quoteState.contact.memo}`);
  return lines.join("\n");
}

quoteCopy.addEventListener("click",async()=>{
  if(!quoteState.items.length){showToast("먼저 견적 품목을 담아주세요.");return}
  const text=buildQuoteText();
  try{await navigator.clipboard.writeText(text)}catch(error){
    const area=document.createElement("textarea");area.value=text;area.style.position="fixed";area.style.opacity="0";document.body.append(area);area.select();document.execCommand("copy");area.remove();
  }
  showToast("상담 내용이 복사되었습니다.");
});

document.addEventListener("keydown",event=>{
  if(event.key!=="Escape")return;
  if(document.getElementById("checkoutModal").classList.contains("open"))setCheckout(false);
  else if(document.getElementById("productModal").classList.contains("open"))setProductModal(false);
  else if(document.getElementById("shopCart").classList.contains("open"))setShopCart(false);
  else if(quoteDrawer.classList.contains("open"))setQuote(false);
  else setMenu(false);
});
renderQuote();

const shopProducts=[
  {id:"beef-grill",name:"한우 구이 모둠",category:"beef",categoryLabel:"한우",price:48000,unit:"500g",description:"구이용으로 즐기기 좋은 부위를 한 팩에 구성한 가정용 모둠",image:"./assets/brochure-product-restored.png",badge:"추천"},
  {id:"beef-bulgogi",name:"한우 불고기",category:"beef",categoryLabel:"한우",price:29000,unit:"500g",description:"일상 반찬과 불고기 요리에 활용하기 좋은 얇은 슬라이스",image:"./assets/products.png",badge:"가정용"},
  {id:"pork-belly",name:"돈육 삼겹살",category:"pork",categoryLabel:"돈육",price:16900,unit:"500g",description:"구이와 캠핑 요리에 활용하기 좋은 소포장 삼겹살",image:"./assets/process.png",badge:"인기"},
  {id:"pork-neck",name:"돈육 목살",category:"pork",categoryLabel:"돈육",price:15900,unit:"500g",description:"담백한 구이와 다양한 요리에 활용하기 좋은 목살",image:"./assets/process.png",badge:"소포장"},
  {id:"gift-set",name:"한우 선물세트 1호",category:"gift",categoryLabel:"선물세트",price:129000,unit:"1세트",description:"소중한 분께 마음을 전할 수 있도록 구성한 한우 세트",image:"./assets/products.png",badge:"선물"},
  {id:"jerky",name:"명진 수제 육포",category:"processed",categoryLabel:"가공식품",price:24000,unit:"200g",description:"간편한 간식과 선물용으로 구성한 육포 제품",image:"./assets/brochure-product-restored.png",badge:"간편식"}
];
const shopCart=document.getElementById("shopCart");
const shopBackdrop=document.getElementById("shopBackdrop");
const shopCartItems=document.getElementById("shopCartItems");
const shopCartEmpty=document.getElementById("shopCartEmpty");
const checkoutOpen=document.getElementById("checkoutOpen");
const checkoutModal=document.getElementById("checkoutModal");
const productModal=document.getElementById("productModal");
const shopCartKey="mjms-shop-cart-v1";
const shopWishKey="mjms-shop-wish-v1";
let shopCartState=[];
let shopWishes=new Set();
let shopCategory="all";
let activeProductId=null;

try{
  const storedCart=JSON.parse(localStorage.getItem(shopCartKey));
  const storedWishes=JSON.parse(localStorage.getItem(shopWishKey));
  if(Array.isArray(storedCart))shopCartState=storedCart;
  if(Array.isArray(storedWishes))shopWishes=new Set(storedWishes);
}catch(error){console.warn("쇼핑몰 임시 저장값을 불러오지 못했습니다.",error)}

function formatPrice(value){return Number(value).toLocaleString("ko-KR")+"원"}
function getShopProduct(id){return shopProducts.find(product=>product.id===id)}
function saveShop(){localStorage.setItem(shopCartKey,JSON.stringify(shopCartState));localStorage.setItem(shopWishKey,JSON.stringify([...shopWishes]))}
function cartQuantity(){return shopCartState.reduce((sum,item)=>sum+item.qty,0)}
function cartTotal(){return shopCartState.reduce((sum,item)=>{const product=getShopProduct(item.id);return sum+(product?product.price*item.qty:0)},0)}
function syncShopLock(){document.body.classList.toggle("shop-open",shopCart.classList.contains("open")||productModal.classList.contains("open")||checkoutModal.classList.contains("open"))}

function setShopCart(open){
  shopCart.classList.toggle("open",open);shopBackdrop.classList.toggle("open",open);
  shopCart.setAttribute("aria-hidden",String(!open));shopBackdrop.setAttribute("aria-hidden",String(!open));
  if(open){setQuote(false);setMenu(false);setProductModal(false);setTimeout(()=>document.getElementById("shopCartClose").focus(),80)}
  syncShopLock();
}
function setProductModal(open){productModal.classList.toggle("open",open);productModal.setAttribute("aria-hidden",String(!open));syncShopLock()}
function setCheckout(open){checkoutModal.classList.toggle("open",open);checkoutModal.setAttribute("aria-hidden",String(!open));syncShopLock()}

function renderShopProducts(){
  const query=document.getElementById("shopSearch").value.trim().toLowerCase();
  const sort=document.getElementById("shopSort").value;
  let products=shopProducts.filter(product=>(shopCategory==="all"||product.category===shopCategory)&&(!query||product.name.toLowerCase().includes(query)||product.description.toLowerCase().includes(query)));
  if(sort==="low")products.sort((a,b)=>a.price-b.price);
  if(sort==="high")products.sort((a,b)=>b.price-a.price);
  if(sort==="name")products.sort((a,b)=>a.name.localeCompare(b.name,"ko"));
  const grid=document.getElementById("shopProductGrid");
  grid.querySelectorAll(".shop-product-card").forEach(card=>observer.unobserve(card));
  const selectedCategory=document.querySelector("#shopCategories .active");
  document.getElementById("shopResults").textContent =
    selectedCategory.textContent + " · " + products.length + "개 상품";
  if(!products.length){grid.innerHTML='<div class="shop-empty-result">검색 조건에 맞는 상품이 없습니다.</div>';return}
  grid.innerHTML=products.map(product=>`
    <article class="shop-product-card" data-shop-id="${product.id}" data-category="${product.category}">
      <div class="shop-product-image"><img src="${product.image}" alt="${product.name} 예시 이미지"><span>${product.badge}</span><button class="wish-button${shopWishes.has(product.id)?" active":""}" type="button" aria-label="${product.name} 찜하기" aria-pressed="${shopWishes.has(product.id)}">♥</button></div>
      <div class="shop-product-copy"><span>${product.categoryLabel} · ${product.unit}</span><h3>${product.name}</h3><p>${product.description}</p><div class="shop-product-price"><strong>${formatPrice(product.price)}</strong><small>예시 가격</small></div><div class="shop-product-actions"><button class="shop-detail-open" type="button">상세보기</button><button class="shop-add-cart" type="button">장바구니</button></div></div>
    </article>`).join("");
  grid.querySelectorAll(".shop-product-card").forEach((card,index)=>{
    card.style.setProperty("--reveal-delay",Math.min(index * 55, 165) + "ms");
    observer.observe(card);
  });
}

function renderShopCart(){
  shopCartState=shopCartState.filter(item=>getShopProduct(item.id)&&item.qty>0);
  shopCartItems.innerHTML=shopCartState.map(item=>{const product=getShopProduct(item.id);return `
    <article class="shop-cart-item" data-cart-id="${item.id}"><img src="${product.image}" alt=""><div class="shop-cart-item-copy"><strong>${product.name}</strong><span>${formatPrice(product.price*item.qty)}</span><div class="shop-qty"><button type="button" data-cart-action="minus" aria-label="수량 줄이기">−</button><b>${item.qty}</b><button type="button" data-cart-action="plus" aria-label="수량 늘리기">＋</button></div></div><button class="shop-cart-remove" type="button" data-cart-action="remove">삭제</button></article>`}).join("");
  const quantity=cartQuantity();const total=cartTotal();
  document.querySelectorAll(".cart-count").forEach(el=>el.textContent=quantity);
  document.getElementById("shopSubtotal").textContent=formatPrice(total);
  document.getElementById("shopTotal").textContent=formatPrice(total);
  document.getElementById("checkoutTotal").textContent=formatPrice(total);
  shopCartEmpty.hidden=quantity>0;checkoutOpen.disabled=quantity===0;
  saveShop();
}

function addShopCart(id,qty=1){
  const existing=shopCartState.find(item=>item.id===id);
  if(existing)existing.qty=Math.min(99,existing.qty+qty);else shopCartState.push({id,qty});
  renderShopCart();showToast(`${getShopProduct(id).name}을(를) 장바구니에 담았습니다.`);
}

function openProductModal(id){
  const product=getShopProduct(id);if(!product)return;activeProductId=id;
  document.getElementById("productModalImage").src=product.image;document.getElementById("productModalImage").alt=product.name+" 예시 이미지";
  document.getElementById("productModalCategory").textContent=product.categoryLabel;
  document.getElementById("productModalTitle").textContent=product.name;
  document.getElementById("productModalDescription").textContent=product.description;
  document.getElementById("productModalUnit").textContent=product.unit;
  document.getElementById("productModalPrice").textContent=formatPrice(product.price);
  document.getElementById("productModalQty").value=1;setProductModal(true);
}

document.getElementById("shopCategories").addEventListener("click",event=>{
  const button=event.target.closest("button[data-category]");
  if(!button || shopCategory===button.dataset.category) return;
  shopCategory=button.dataset.category;
  document.querySelectorAll("#shopCategories button").forEach(item=>{
    item.classList.toggle("active",item===button);
    item.setAttribute("aria-pressed",String(item===button));
  });
  renderShopProducts();
});
document.getElementById("shopSearch").addEventListener("input",renderShopProducts);
document.getElementById("shopSort").addEventListener("change",renderShopProducts);
document.getElementById("shopProductGrid").addEventListener("click",event=>{
  const card=event.target.closest(".shop-product-card");if(!card)return;const id=card.dataset.shopId;
  if(event.target.closest(".wish-button")){const button=event.target.closest(".wish-button");if(shopWishes.has(id))shopWishes.delete(id);else shopWishes.add(id);button.classList.toggle("active",shopWishes.has(id));button.setAttribute("aria-pressed",String(shopWishes.has(id)));saveShop();showToast(shopWishes.has(id)?"찜 목록에 저장했습니다.":"찜 목록에서 삭제했습니다.")}
  else if(event.target.closest(".shop-add-cart"))addShopCart(id);
  else if(event.target.closest(".shop-detail-open"))openProductModal(id);
});
document.querySelectorAll(".shop-cart-open").forEach(button=>button.addEventListener("click",()=>setShopCart(true)));
document.getElementById("shopCartClose").addEventListener("click",()=>setShopCart(false));
shopBackdrop.addEventListener("click",()=>setShopCart(false));
document.getElementById("shopBrowse").addEventListener("click",()=>setShopCart(false));
shopCartItems.addEventListener("click",event=>{const action=event.target.dataset.cartAction;if(!action)return;const id=event.target.closest(".shop-cart-item").dataset.cartId;const item=shopCartState.find(entry=>entry.id===id);if(!item)return;if(action==="plus")item.qty=Math.min(99,item.qty+1);if(action==="minus")item.qty-=1;if(action==="remove"||item.qty<1)shopCartState=shopCartState.filter(entry=>entry.id!==id);renderShopCart()});
document.getElementById("productModalClose").addEventListener("click",()=>setProductModal(false));
productModal.addEventListener("click",event=>{if(event.target===productModal)setProductModal(false)});
document.getElementById("productModalAdd").addEventListener("click",()=>{const qty=Math.max(1,Math.min(99,Number(document.getElementById("productModalQty").value)||1));addShopCart(activeProductId,qty);setProductModal(false);setShopCart(true)});
checkoutOpen.addEventListener("click",()=>{if(!shopCartState.length)return;setShopCart(false);setCheckout(true)});
document.getElementById("checkoutClose").addEventListener("click",()=>setCheckout(false));
checkoutModal.addEventListener("click",event=>{if(event.target===checkoutModal)setCheckout(false)});
document.getElementById("checkoutForm").addEventListener("submit",event=>{event.preventDefault();showToast("주문·결제 연동 전 데모 화면입니다.");setCheckout(false)});
renderShopCart();

const chapterSections=[...document.querySelectorAll("[data-chapter]")];
chapterSections.forEach(section=>{
  section.classList.add("chapter-step");
  section.querySelectorAll(".reveal").forEach((el,index)=>{
    el.style.setProperty("--reveal-delay",Math.min(index*55,165)+"ms");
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
},{threshold:0,rootMargin:"0px 0px -24px 0px"});
document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));
renderShopProducts();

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
const navigationLinks=document.querySelectorAll(".desktop-nav a, .menu-panel nav a");
const sectionGroups={
  products:"business", "quote-catalog":"inquiry", facility:"quality", history:"about",
  process:"business", contact:"contact", home:"home"
};
let currentSection;
const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
function updateScroll(){
  const y=window.scrollY;
  header.classList.toggle("scrolled",y>40);
  if(!reducedMotion.matches&&window.innerWidth>900){
    if(y<window.innerHeight) heroBg.style.transform="translateY("+(y*.07)+"px) scale(1.04)";
    const process=document.querySelector(".process");
    const rect=process.getBoundingClientRect();
    if(rect.top<window.innerHeight&&rect.bottom>0)processBg.style.transform="translateY("+(-rect.top*.025)+"px) scale(1.06)";
  }
  chapterTransitions.forEach(chapter=>{
    if(reducedMotion.matches) return;
    const rect=chapter.getBoundingClientRect();
    if(rect.top>window.innerHeight || rect.bottom<0) return;
    const progress=Math.max(0,Math.min(1,(window.innerHeight-rect.top)/(window.innerHeight*.7)));
    chapter.style.setProperty("--chapter-progress",progress.toFixed(3));
  });
  let activeIndex=0;
  chapterSections.forEach((section,index)=>{
    const rect=section.getBoundingClientRect();
    if(rect.top<=window.innerHeight*.48)activeIndex=index;
  });
  const active=chapterSections[activeIndex];
  if(active!==currentSection){
    currentSection=active;
    progressLabel.textContent=active.dataset.chapter;
    progressNumber.textContent=String(activeIndex+1).padStart(2,"0")+" / "+String(chapterSections.length).padStart(2,"0");
    progressBar.style.transform="translateY("+(activeIndex*100)+"%)";
    navigationLinks.forEach(link=>{
      const target=link.hash.slice(1);
      const selected=link.closest(".desktop-nav") ? (sectionGroups[active.id] || active.id) : active.id;
      if(target===selected) link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    });
  }
  ticking=false;
}
window.addEventListener("scroll",()=>{if(!ticking){requestAnimationFrame(updateScroll);ticking=true}},{passive:true});
window.addEventListener("resize",updateScroll);
updateScroll();
