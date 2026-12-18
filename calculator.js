"use strict";
const rates = {
 Visa: [80,248,340,406,472,535,604,690,755,818,889,949,1019],
 Master: [80,248,340,406,472,535,604,690,755,818,889,949,1019],
 Elo: [140,303,405,471,537,600,669,755,820,883,954,1014,1084],
 Amex: [null,398,500,566,632,695,764,850,915,978,1049,1109,1179]
};
const names = ["Débito","Crédito à vista",...Array.from({length:11},(_,i)=>(i+2)+"x")];
const currency = n => new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(n/100);
const percent = n => (n/100).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})+"%";
function parseAmount(raw) {
 let s=raw.trim().replace(/^R\$\s*/i,"").replace(/\s/g,"");
 if (!s) return null;
 if (s.includes(",")) {
  if (!/^\d+(?:\.\d{3})*,\d{0,2}$/.test(s)) return null;
  s=s.replace(/\./g,"").replace(",",".");
 } else if (/^\d{1,3}(?:\.\d{3})+$/.test(s)) s=s.replace(/\./g,"");
 if (!/^\d+(?:\.\d{0,2})?$/.test(s)) return null;
 const [whole, k=""]=s.split(".");
 const cents=Number(whole)*100+Number(k.padEnd(2,"0"));
 return Number.isSafeInteger(cents)&&cents>=0&&cents<=100000000000 ? cents:null;
}
function calculate(net,rate) {
 const gross = Math.ceil(net*10000/(10000-rate));
 return {gross,fee:gross-net,net};
}
if (typeof module!=="undefined") module.exports={rates,names,parseAmount,calculate};
if (typeof document!=="undefined") {
 const $=id=>document.getElementById(id);
 const amount=$("amount"),payment=$("payment"),copy=$("copy");
 const brand=()=>document.querySelector('input[name="brand"]:checked').value;
 let currentGross=null;
 function updateOptions(preferred) {
  payment.replaceChildren();
  names.forEach((name,i)=>{
   if(rates[brand()][i]!==null) payment.add(new Option(name,i));
  });
  payment.value=String(preferred);
  if(payment.selectedIndex===-1)payment.value="1";
 }
 function update(){
  const n=parseAmount(amount.value), i=Number(payment.value), r=rates[brand()][i];
  $("status").textContent="";
  $("rate").textContent=percent(r);
  $("installmentLine").hidden=i<2;
  $("installmentLine").style.display=i<2?"none":"flex";
  if (n===null){
   $("error").textContent=amount.value.trim()?"Digite um valor válido, como 100,00.":"Informe o valor desejado.";
   amount.setAttribute("aria-invalid","true");
   ["total","fee","net","installment"].forEach(id=>$(id).textContent="—");
   copy.disabled=true;currentGross=null;return;
  }
  $("error").textContent="";
  amount.removeAttribute("aria-invalid");
  const result=calculate(n,r);
  currentGross=result.gross;
  $("total").textContent=currency(result.gross);
  $("fee").textContent=currency(result.fee);
  $("net").textContent=currency(result.net);
  $("installment").textContent=i+"x de "+currency(Math.round(result.gross/i));
  copy.disabled=false;
 }
 amount.addEventListener("input",update);
 amount.addEventListener("focus",()=>amount.select());
 amount.addEventListener("blur",()=>{
  let n=parseAmount(amount.value);
  if(n!==null) amount.value=(n/100).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
 });
 document.querySelectorAll('input[name="brand"]').forEach(el=>el.addEventListener("change",()=>{updateOptions(Number(payment.value));update()}));
 payment.addEventListener("change",update);
 copy.addEventListener("click",async()=>{
  if(currentGross===null)return;
  const value=(currentGross/100).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
  try{
   if(navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
   else {
    const temp=document.createElement("textarea");temp.value=value;temp.style.position="fixed";temp.style.opacity="0";document.body.append(temp);temp.select();
    const copied=document.execCommand("copy");temp.remove();if(!copied)throw Error("copy");
   }
   $("status").textContent="Valor copiado: R$ "+value;
  }catch{$("status").textContent="Não foi possível copiar. Selecione o valor acima.";}
 });
 names.forEach((name,i)=>{
  const tr=document.createElement("tr"); const th=document.createElement("th");th.scope="row";th.textContent=name;tr.append(th);
  Object.values(rates).forEach(row=>{const td=document.createElement("td");td.textContent=row[i]===null?"—":percent(row[i]);tr.append(td)});
  $("ratesBody").append(tr);
 });
 updateOptions(2);update();
}
