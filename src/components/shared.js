"use client";
import { useState } from "react";

export var MESI=["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];
export var GIORNI=["Lun","Mar","Mer","Gio","Ven","Sab","Dom"];
export var CL={red:"#C41E2A",redDk:"#9B1520",grey:"#3C3C3C",greyDk:"#2A2A2A",greyMd:"#555",greyLt:"#F2F2F2"};
export var STATI={client:{bg:CL.red,text:"#fff",label:"Cliente OPEX"},busy:{bg:CL.grey,text:"#fff",label:"Altro impegno"},commercial:{bg:"#FF8F00",text:"#fff",label:"Commerciale OPEX"},training:{bg:"#7B1FA2",text:"#fff",label:"Formazione API"}};
export var CLIENT_COLORS=["#E53935","#1E88E5","#43A047","#FB8C00","#8E24AA","#00ACC1","#D81B60","#FFB300","#5E35B1","#00897B","#F4511E","#3949AB","#7CB342","#C62828","#0288D1","#6D4C41","#26A69A","#EC407A","#5C6BC0","#2E7D32","#EF6C00","#AB47BC","#00838F","#FDD835","#AD1457","#1565C0","#4CAF50","#FF7043","#7B1FA2","#009688","#E91E63","#2196F3"];
export var FONT="'DM Sans',sans-serif";
export var sI={padding:"9px 12px",borderRadius:8,border:"1px solid #ddd",fontSize:14,fontFamily:FONT,flex:1,minWidth:0,boxSizing:"border-box",textTransform:"uppercase"};
export var sIPw={padding:"9px 12px",borderRadius:8,border:"1px solid #ddd",fontSize:14,fontFamily:FONT,flex:1,minWidth:0,boxSizing:"border-box",textTransform:"none"};
export var sB={padding:"9px 16px",borderRadius:8,border:"none",background:CL.red,color:"#fff",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:FONT,whiteSpace:"nowrap"};
export var sO={padding:"9px 16px",borderRadius:8,border:"1px solid #ddd",background:"#fff",color:"#555",fontSize:14,cursor:"pointer",fontFamily:FONT};

// === Password policy (sicurezza/NIS2) ===
export var DEFAULT_PASSWORD="Opex2026";

export function validatePassword(pw){
  if(!pw||pw.length<8)return"La password deve avere almeno 8 caratteri";
  if(pw.length>72)return"La password non puo' superare 72 caratteri";
  if(!/[A-Z]/.test(pw))return"Serve almeno una lettera maiuscola";
  if(!/[a-z]/.test(pw))return"Serve almeno una lettera minuscola";
  if(!/[0-9]/.test(pw))return"Serve almeno un numero";
  if(!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(pw))return"Serve almeno un carattere speciale (!@#$% ecc.)";
  if(pw===DEFAULT_PASSWORD)return"Non puoi usare la password di default";
  return"";
}

export function passwordStrength(pw){
  if(!pw)return 0;
  var s=0;
  if(pw.length>=8)s++;
  if(pw.length>=12)s++;
  if(/[A-Z]/.test(pw)&&/[a-z]/.test(pw))s++;
  if(/[0-9]/.test(pw)&&/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(pw))s++;
  return s;
}

export function getClientColor(clients,clientName){
  if(!clientName||!clients)return CL.grey;
  var idx=clients.indexOf(clientName);if(idx<0)return CL.red;
  return CLIENT_COLORS[idx%CLIENT_COLORS.length];}

export function getHalfBg(half,clients){
  if(!half||!half.status)return "transparent";
  if(half.status==="busy")return CL.grey;
  if(half.status==="commercial")return "#FF8F00";
  if(half.status==="training")return "#7B1FA2";
  if(half.status==="client"&&half.client){var cc=getClientColor(clients,half.client);return half.potential&&cc.length===7?cc+"80":cc;}
  return CL.red;}

export function getInitials(half){
  if(!half||!half.status)return "";
  if(half.status==="busy")return "AI";
  if(half.status==="client"&&half.client){
    var words=half.client.trim().split(/\s+/);
    if(words.length>=2)return (words[0][0]+words[1][0]).toUpperCase();
    return half.client.substring(0,2).toUpperCase();}
  return "";}

export function getUsedClients(entries){
  var used={};if(!entries)return[];
  Object.keys(entries).forEach(function(key){var e=entries[key];if(!e)return;
    ["am","pm"].forEach(function(h){var x=e[h];if(x&&x.status==="client"&&x.client)used[x.client]=true;});});
  return Object.keys(used);}

// Numero settimana ISO 8601 (settimana ancorata al giovedi'), calcolato in UTC.
export function isoWeekNum(y,m,d){
  var dt=new Date(Date.UTC(y,m,d));var dow=(dt.getUTCDay()+6)%7;
  dt.setUTCDate(dt.getUTCDate()-dow+3);
  var ft=new Date(Date.UTC(dt.getUTCFullYear(),0,4));var fdw=(ft.getUTCDay()+6)%7;
  ft.setUTCDate(ft.getUTCDate()-fdw+3);
  return 1+Math.round((dt-ft)/(7*86400000));}

// Settimane complete lun-dom che intersecano il mese (anche a cavallo tra due mesi):
// [{num,days:[{y,m,d}x7],isoW,isoY,label}]. Stessa logica della Dashboard.
export function getFullWeeks(year,month){
  var weeks=[],last=new Date(year,month+1,0),first=new Date(year,month,1);
  var dow=(first.getDay()+6)%7;var mon=new Date(year,month,1-dow),n=1;
  function m3(mi){return MESI[mi].substring(0,3);}
  while(mon<=last){
    var days=[];
    for(var i=0;i<7;i++){var dt=new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+i);days.push({y:dt.getFullYear(),m:dt.getMonth(),d:dt.getDate()});}
    var f=days[0],l=days[6],th=days[3];
    weeks.push({num:n,days:days,isoW:isoWeekNum(th.y,th.m,th.d),isoY:String(th.y).substring(2),
      label:f.m===l.m?(f.d+"\u2013"+l.d+" "+m3(l.m)):(f.d+" "+m3(f.m)+"\u2013"+l.d+" "+m3(l.m))});
    n++;mon=new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+7);}
  return weeks;}

export function makeKey(y,m,d){return y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");}
export function parseKey(k){var p=k.split("-").map(Number);return{year:p[0],month:p[1]-1,day:p[2]};}
export function daysInMonth(y,m){return new Date(y,m+1,0).getDate();}
export function firstDow(y,m){var d=new Date(y,m,1).getDay();return d===0?6:d-1;}
export function hashPw(s){var h=0;for(var i=0;i<s.length;i++){h=((h<<5)-h)+s.charCodeAt(i);h=h&h;}return"h_"+Math.abs(h).toString(36);}
export function fmtNum(n){return n%1===0?n:n.toFixed(1);}

export function calcAllActuals(entries,consultants){
  var r={};consultants.forEach(function(n){var cE=entries[n]||{};Object.keys(cE).forEach(function(key){
    var e=cE[key];if(!e)return;["am","pm"].forEach(function(h){var x=e[h];if(!x||!x.status||x.status!=="client"||!x.client)return;
    if(!r[x.client])r[x.client]=0;r[x.client]+=0.5;});});});return r;}

export function calcMonthActuals(entries,consultants,year,month){
  var r={byClient:{},totalClient:0,totalBusy:0,totalCommercial:0,totalTraining:0};
  consultants.forEach(function(n){var cE=entries[n]||{};for(var d=1;d<=daysInMonth(year,month);d++){var e=cE[makeKey(year,month,d)];if(!e)continue;
    ["am","pm"].forEach(function(h){var x=e[h];if(!x||!x.status)return;if(x.status==="client"){r.totalClient+=0.5;if(x.client)r.byClient[x.client]=(r.byClient[x.client]||0)+0.5;}else if(x.status==="busy")r.totalBusy+=0.5;else if(x.status==="commercial")r.totalCommercial+=0.5;else if(x.status==="training")r.totalTraining+=0.5;});}});return r;}

// Restituisce la Date della prima giornata in agenda per il cliente indicato
// (mezza giornata o intera, su qualsiasi consulente). Null se non esistono giornate.
// Usato da calcContractTotal per ancorare l'inizio del conteggio al primo
// impegno reale invece che al mese corrente.
export function findClientFirstEntry(clientName,entries,consultants){
  if(!clientName||!entries||!consultants)return null;
  var earliest=null;
  consultants.forEach(function(n){
    var cE=entries[n]||{};
    Object.keys(cE).forEach(function(key){
      var e=cE[key];if(!e)return;
      var hit=false;
      ["am","pm"].forEach(function(h){
        var x=e[h];
        if(x&&x.status==="client"&&x.client===clientName)hit=true;
      });
      if(hit){
        var info=parseKey(key);
        var dt=new Date(info.year,info.month,info.day);
        if(!earliest||dt<earliest)earliest=dt;
      }
    });
  });
  return earliest;
}

// GG contratto = budget * mesi tra il mese di inizio conteggio e la data fine.
// Mese di inizio conteggio:
//   - mese della prima giornata in agenda per il cliente (firstEntryDate),
//   - oppure mese corrente se non esistono giornate (firstEntryDate null).
// Niente filtro sui contratti scaduti: anche per i contratti gia' chiusi viene
// mostrato il totale storico dimensionato sulla durata effettiva del contratto.
// Se e' presente la data di inizio contratto (startDate) il conteggio parte da quel mese,
// con il primo mese proporzionale (vedi clientStartFraction); altrimenti si ancora alla
// prima giornata in agenda (o al mese corrente) come prima.
export function calcContractTotal(budget,endDate,firstEntryDate,startDate){
  if(!budget||!endDate)return 0;
  var end=new Date(endDate);
  var s=parseDateStr(startDate);
  var startBase=s?new Date(s.y,s.m,s.d):(firstEntryDate?firstEntryDate:new Date());
  var d=new Date(startBase.getFullYear(),startBase.getMonth(),1);
  if(end<d)return 0;
  var total=0,first=true;
  while(d<=end){total+=budget*(first&&s?clientStartFraction(startDate,d.getFullYear(),d.getMonth()):1);first=false;d.setMonth(d.getMonth()+1);}
  return total;
}

// Parsing "YYYY-MM-DD" -> {y,m(0-based),d}; null se vuota o non valida.
function parseDateStr(s){
  if(!s)return null;var p=String(s).split("-").map(Number);
  if(p.length!==3||isNaN(p[0])||isNaN(p[1])||isNaN(p[2]))return null;
  return{y:p[0],m:p[1]-1,d:p[2]};}

// Frazione del mese M coperta dal contratto in base alla data di inizio:
// 0 se il contratto inizia dopo il mese, 1 se inizia prima o nessuna data inizio,
// altrimenti giorni lavorativi (lun-ven, esclusi festivi) dal giorno di inizio a fine mese
// diviso i giorni lavorativi dell'intero mese.
export function clientStartFraction(startDate,year,month,customHolidays){
  var s=parseDateStr(startDate);if(!s)return 1;
  var cur=year*12+month,st=s.y*12+s.m;
  if(st>cur)return 0;if(st<cur)return 1;
  var tot=countWorkDays(year,month,customHolidays);if(tot<=0)return 1;
  return countWorkDaysInRange(year,month,s.d,daysInMonth(year,month),customHolidays)/tot;}

// Cliente attivo nel mese M dell'anno Y se inizia entro M (startDate) e la data fine contratto e' >= primo giorno di M.
// Contratto a meta' mese: a fine contratto il mese e' attivo a budget pieno; a inizio contratto e' proporzionale (clientStartFraction).
// Senza data inizio / fine contratto: nessun limite da quel lato (retro-compatibilita').
export function isClientActiveInMonth(endDate,year,month,startDate){
  var s=parseDateStr(startDate);if(s&&(s.y*12+s.m)>(year*12+month))return false;
  if(!endDate)return true;var end=new Date(endDate);if(isNaN(end.getTime()))return true;
  var firstOfMonth=new Date(year,month,1);return end>=firstOfMonth;}

// gg previste di un singolo cliente nel mese M: gg/mese * frazione di inizio contratto, 0 se non attivo.
export function clientPlannedInMonth(budget,endDate,startDate,year,month,customHolidays){
  if(!isClientActiveInMonth(endDate,year,month,startDate))return 0;
  return (budget||0)*clientStartFraction(startDate,year,month,customHolidays);}

// Somma dei gg previsti dei soli clienti attivi nel mese M dell'anno Y.
// Clienti con contratto scaduto o non ancora iniziato non contribuiscono; il mese di inizio e' proporzionale.
export function calcMonthlyPlanned(clients,clientBudgets,clientEndDates,year,month,clientStartDates,customHolidays){
  var bud=clientBudgets||{},ends=clientEndDates||{},starts=clientStartDates||{};
  return (clients||[]).reduce(function(s,c){
    return s+clientPlannedInMonth(bud[c],ends[c],starts[c],year,month,customHolidays);},0);}

// === Festivita' ===
export var HOLIDAY_BG="#000";
export var HOLIDAY_LETTER="F";

function calcEaster(year){
  var a=year%19,b=Math.floor(year/100),c=year%100;
  var d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25);
  var g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30;
  var i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7;
  var m=Math.floor((a+11*h+22*l)/451);
  var month=Math.floor((h+l-7*m+114)/31)-1;
  var day=((h+l-7*m+114)%31)+1;
  return{month:month,day:day};}

export function isHoliday(year,month,day,customHolidays){
  var fixed=[[0,1],[0,6],[3,25],[4,1],[5,2],[7,15],[10,1],[11,8],[11,25],[11,26]];
  for(var i=0;i<fixed.length;i++){if(fixed[i][0]===month&&fixed[i][1]===day)return true;}
  var e=calcEaster(year);
  if(e.month===month&&e.day===day)return true;
  var em=new Date(year,e.month,e.day+1);
  if(em.getFullYear()===year&&em.getMonth()===month&&em.getDate()===day)return true;
  var chs=customHolidays||[];
  var key=year+"-"+String(month+1).padStart(2,"0")+"-"+String(day).padStart(2,"0");
  for(var j=0;j<chs.length;j++){if(chs[j].date===key)return true;}
  return false;}

export function getHolidayName(year,month,day,customHolidays){
  var labels={"1-1":"Capodanno","1-6":"Epifania","4-25":"Festa della Liberazione","5-1":"Festa del Lavoro","6-2":"Festa della Repubblica","8-15":"Ferragosto","11-1":"Ognissanti","12-8":"Immacolata Concezione","12-25":"Natale","12-26":"Santo Stefano"};
  var k=(month+1)+"-"+day;
  if(labels[k])return labels[k];
  var e=calcEaster(year);
  if(e.month===month&&e.day===day)return"Pasqua";
  var em=new Date(year,e.month,e.day+1);
  if(em.getFullYear()===year&&em.getMonth()===month&&em.getDate()===day)return"Pasquetta";
  var chs=customHolidays||[];
  var dk=year+"-"+String(month+1).padStart(2,"0")+"-"+String(day).padStart(2,"0");
  for(var i=0;i<chs.length;i++){if(chs[i].date===dk)return chs[i].label||"Festivo";}
  return"";}

export function countWorkDays(year,month,customHolidays){
  var fd=firstDow(year,month),days=daysInMonth(year,month),count=0;
  for(var d=1;d<=days;d++){var dow=(fd+d-1)%7;if(dow<5&&!isHoliday(year,month,d,customHolidays))count++;}
  return count;}

export function countWorkDaysInRange(year,month,startDay,endDay,customHolidays){
  var fd=firstDow(year,month),count=0;
  for(var d=startDay;d<=endDay;d++){var dow=(fd+d-1)%7;if(dow<5&&!isHoliday(year,month,d,customHolidays))count++;}
  return count;}

export function listHolidaysForYear(year,customHolidays){
  var result=[];
  var fixed=[{m:0,d:1,l:"Capodanno"},{m:0,d:6,l:"Epifania"},{m:3,d:25,l:"Festa della Liberazione"},{m:4,d:1,l:"Festa del Lavoro"},{m:5,d:2,l:"Festa della Repubblica"},{m:7,d:15,l:"Ferragosto"},{m:10,d:1,l:"Ognissanti"},{m:11,d:8,l:"Immacolata Concezione"},{m:11,d:25,l:"Natale"},{m:11,d:26,l:"Santo Stefano"}];
  fixed.forEach(function(f){result.push({year:year,month:f.m,day:f.d,label:f.l,isCustom:false});});
  var e=calcEaster(year);
  result.push({year:year,month:e.month,day:e.day,label:"Pasqua",isCustom:false});
  var em=new Date(year,e.month,e.day+1);
  result.push({year:year,month:em.getMonth(),day:em.getDate(),label:"Pasquetta",isCustom:false});
  var chs=customHolidays||[];
  chs.forEach(function(ch){
    var parts=ch.date.split("-").map(Number);
    if(parts.length===3)result.push({year:parts[0],month:parts[1]-1,day:parts[2],label:ch.label||"Festivo",isCustom:true});});
  result.sort(function(a,b){return(a.month*31+a.day)-(b.month*31+b.day);});
  return result;}

export var EMPTY={consultants:[],clients:[],clientBudgets:{},clientEndDates:{},clientStartDates:{},consultantEmails:{},entries:{},admins:[],targetMensile:0,userFlags:{},customHolidays:[]};

export async function loadAll(){try{var res=await fetch("/api/data?t="+Date.now());if(!res.ok)return Object.assign({},EMPTY);var d=await res.json();return Object.assign({},EMPTY,d);}catch(e){return Object.assign({},EMPTY);}}
export async function saveAll(fd){try{var res=await fetch("/api/data",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(fd)});var r=await res.json();return r.ok;}catch(e){return false;}}

export function Logo(p){return(<img src="/Logo_Opex.jpg" alt="OPEX" style={{height:p.h||36,objectFit:"contain"}}/>);}

export function Legenda(p){
  var clients=p.clients||[],entries=p.entries||{};
  var used=getUsedClients(entries);
  var hasBusy=false,hasComm=false,hasTrain=false;
  Object.keys(entries).forEach(function(key){var e=entries[key];if(!e)return;
    ["am","pm"].forEach(function(h){if(e[h]&&e[h].status==="busy")hasBusy=true;if(e[h]&&e[h].status==="commercial")hasComm=true;if(e[h]&&e[h].status==="training")hasTrain=true;});});
  return(<div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:16,alignItems:"center"}}>
    {used.map(function(c){return<div key={c} style={{display:"flex",alignItems:"center",gap:4}}>
      <div style={{width:13,height:13,borderRadius:4,background:getClientColor(clients,c)}}/><span style={{fontSize:11,color:CL.greyMd}}>{c}</span></div>;})}
    {hasBusy&&<div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:13,height:13,borderRadius:4,background:CL.grey}}/><span style={{fontSize:11,color:CL.greyMd}}>Altro impegno</span></div>}
    {hasComm&&<div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:13,height:13,borderRadius:4,background:"#FF8F00"}}/><span style={{fontSize:11,color:CL.greyMd}}>Commerciale OPEX</span></div>}
    {hasTrain&&<div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:13,height:13,borderRadius:4,background:"#7B1FA2"}}/><span style={{fontSize:11,color:CL.greyMd}}>Formazione API</span></div>}
  </div>);
}
