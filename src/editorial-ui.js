export function initEditorial(){
 const header=document.querySelector('.site-header'),toggle=document.querySelector('#menuToggle'),hero=document.querySelector('.studio-intro');
 const close=()=>{header.classList.remove('menu-open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','메뉴 열기');};
 toggle.addEventListener('click',()=>{const open=!header.classList.contains('menu-open');header.classList.toggle('menu-open',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기');});
 document.addEventListener('click',e=>{if(e.target.closest('button[data-view]')||!header.contains(e.target))close();if(e.target.closest('[data-start-styling]'))document.querySelector('#dailyStyling').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('menu-open')){close();toggle.focus();}});
 new IntersectionObserver(([entry])=>document.body.classList.toggle('at-cover',entry.isIntersecting),{rootMargin:'-88px 0px 0px 0px'}).observe(hero);
}
