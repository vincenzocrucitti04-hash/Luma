const { chromium }=require("playwright");
(async()=>{
const browser=await chromium.launch({args:["--no-sandbox"]});
try{
for(const [width,height,dpr] of [[1440,900,1],[1920,1080,2]]){
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr});
await page.goto("http://127.0.0.1:3100");
await page.waitForTimeout(1000);
for(const city of ["Milano","Napoli","Bolzano"]){
const button=page.locator(".pin").filter({hasText:city});
const r=await button.boundingBox();
await page.mouse.move(r.x+7,r.y+7,{steps:10});
await page.evaluate(()=>{
const land=document.querySelector(".land")
const frames=[];
window.stats=new Promise(resolve=>{
land.parentElement.addEventListener("click",()=>{
function sample(t){
const r=land.getBoundingClientRect();
frames.push([t,r.left,r.top,r.right,r.bottom]);
if(frames.length<3||document.querySelector("[data-moving]")) requestAnimationFrame(sample)
else resolve({gap:Math.round(Math.max(...frames.slice(1).map((f,i)=>f[0]-frames[i][0]))),peak:Math.round(Math.max(...frames.slice(1).map((f,i)=>Math.max(...f.slice(1).map((v,j)=>Math.abs(v-frames[i][j+1]))))))})
}
requestAnimationFrame(sample)
},{once:true})
})
});
await page.mouse.click(r.x+7,r.y+7);
console.log(width,city,await page.evaluate(()=>window.stats));
await page.getByLabel("Chiudi",{exact:true}).click();
await page.waitForTimeout(840);
}
await page.close()
}
}finally{await browser.close()}
})()
