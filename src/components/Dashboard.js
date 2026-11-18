"use client";
import { useState, useMemo } from "react";
import { MESI, CL, FONT, sI, sO, fmtNum, calcMonthActuals, calcMonthlyPlanned, isClientActiveInMonth, clientPlannedInMonth, makeKey, daysInMonth, firstDow, isHoliday } from "./shared";

// Settimane complete lun-dom che intersecano il mese: una settimana a cavallo tra due mesi
// compare per intero (con i giorni del mese adiacente) in entrambi i mesi.
function getWeeksOfMonth(year,month){
  var weeks=[],last=new Date(year,month+1,0);
  var first=new Date(year,month,1);var dow=(first.getDay()+6)%7;
  var mon=new Date(year,month,1-dow);var n=1;
  while(mon<=last){
    var days=[];
    for(var i=0;i<7;i++){var dt=new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+i);days.push({y:dt.getFullYear(),m:dt.getMonth(),d:dt.getDate()});}
    weeks.push({num:n,days:days});n++;
    mon=new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+7);}
  return weeks;}

// Effettive/formazione/giorni lavorativi su un elenco di giorni {y,m,d} (anche di mesi diversi).
// workDays: lun-ven esclusi festivi; effettive: tutti i giorni.
function calcDaysActuals(entries,consultants,days,customHolidays){
  var tot=0,workHalves=0,totTrain=0;
  days.forEach(function(x,i){
    var isHol=isHoliday(x.y,x.m,x.d,customHolidays||[]);
    if(i<5&&!isHol)workHalves+=2;
    var key=makeKey(x.y,x.m,x.d);
    consultants.forEach(function(n){var e=(entries[n]||{})[key];if(!e)return;
      ["am","pm"].forEach(function(h){var st=e[h];if(st&&st.status==="client")tot+=0.5;if(st&&st.status==="training")totTrain+=0.5;});});});
  return{actual:tot,workDays:workHalves/2,training:totTrain};}

function isoWeek(year,month,day){
  var dt=new Date(Date.UTC(year,month,day));
  var dow=(dt.getUTCDay()+6)%7;
  dt.setUTCDate(dt.getUTCDate()-dow+3);
  var firstThursday=new Date(Date.UTC(dt.getUTCFullYear(),0,4));
  var firstDow=(firstThursday.getUTCDay()+6)%7;
  firstThursday.setUTCDate(firstThursday.getUTCDate()-firstDow+3);
  return 1+Math.round((dt-firstThursday)/(7*86400000));}

// workDays: lun-ven esclusi festivi.
// actual (effettive): tutti i giorni, domeniche e festivi compresi (non entrano nei workDays).
function calcWeekActuals(entries,consultants,year,month,startDay,endDay,customHolidays){
  var fd=firstDow(year,month),tot=0,workHalves=0,totTrain=0;
  for(var d=startDay;d<=endDay;d++){
    var dow=(fd+d-1)%7;
    var isHol=isHoliday(year,month,d,customHolidays||[]);
    if(dow<5&&!isHol)workHalves+=2;
    {
      consultants.forEach(function(n){var cE=entries[n]||{};var e=cE[makeKey(year,month,d)];if(!e)return;
        ["am","pm"].forEach(function(h){var x=e[h];
          if(x&&x.status==="client")tot+=0.5;
          if(x&&x.status==="training")totTrain+=0.5;});});}}
  return{actual:tot,workDays:workHalves/2,training:totTrain};}

// monthlyPlanned: array di 12 elementi, una "previste" per ciascun mese
// gia' filtrata sui contratti attivi in quel mese.
function calcYTD(entries,consultants,year,upToMonth,upToWeekEnd,monthlyPlanned,target,customHolidays){
  var totActual=0,totPlanned=0,totTarget=0;
  for(var mi=0;mi<=upToMonth;mi++){var planned=monthlyPlanned[mi]||0;
    if(mi<upToMonth){var a=calcMonthActuals(entries,consultants,year,mi);totActual+=a.totalClient;totPlanned+=planned;totTarget+=target;}
    else{var fd=firstDow(year,mi),days=daysInMonth(year,mi),wdM=0;for(var d=1;d<=days;d++){if((fd+d-1)%7<5&&!isHoliday(year,mi,d,customHolidays||[]))wdM++;}
      var wdU=0;for(var d2=1;d2<=upToWeekEnd;d2++){if((fd+d2-1)%7<5&&!isHoliday(year,mi,d2,customHolidays||[]))wdU++;}
      var ratio=wdM>0?wdU/wdM:0;totPlanned+=planned*ratio;totTarget+=target*ratio;
      var a2=calcWeekActuals(entries,consultants,year,mi,1,upToWeekEnd,customHolidays);totActual+=a2.actual;}}
  return{actual:totActual,planned:totPlanned,target:totTarget};}

function CumulativeChart(p){
  var months=p.months,target=p.target,monthlyPlanned=p.monthlyPlanned,cM=p.cM,year=p.year;
  var cumT=[],cumP=[],cumA=[],ct=0,cp=0,ca=0;
  for(var i=0;i<12;i++){ct+=target;cp+=(monthlyPlanned[i]||0);ca+=months[i].actual;cumT.push(ct);cumP.push(cp);cumA.push(ca);}
  var maxC=Math.max(cumT[11]||1,cumP[11]||1,cumA[cM]||1);
  var W=680,H=200,pL=45,pR=10,pT=10,pB=30,gW=W-pL-pR,gH=H-pT-pB;
  function xP(i){return pL+i*(gW/11);}function yP(v){return pT+gH-((v/maxC)*gH);}
  function pts(arr,upTo){var r=[];for(var i=0;i<=upTo;i++)r.push(xP(i)+","+yP(arr[i]));return r.join(" ");}
  var gridEls=[];var steps=5;
  for(var g=0;g<=steps;g++){var gy=pT+(gH/steps)*g;var gv=Math.round(maxC-((maxC/steps)*g));
    gridEls.push(<line key={"gl"+g} x1={pL} y1={gy} x2={W-pR} y2={gy} stroke="#eee" strokeWidth={1}/>);
    gridEls.push(<text key={"gt"+g} x={pL-6} y={gy+4} textAnchor="end" fontSize={9} fill="#999">{fmtNum(gv)}</text>);}
  var lbls=[];for(var j=0;j<12;j++)lbls.push(<text key={"lb"+j} x={xP(j)} y={H-8} textAnchor="middle" fontSize={9} fill={j===cM?CL.red:"#999"} fontWeight={j===cM?700:400}>{MESI[j].substring(0,3)}</text>);
  var dotsA=[];for(var k=0;k<=cM;k++)dotsA.push(<circle key={"da"+k} cx={xP(k)} cy={yP(cumA[k])} r={3} fill={CL.grey}/>);
  return(<div style={{background:"#fff",borderRadius:12,padding:20,border:"1px solid #eee",marginBottom:16}}>
    <h4 style={{margin:"0 0 16px",color:CL.greyDk,fontSize:14}}>Progressivo cumulato {year}</h4>
    <div style={{display:"flex",gap:16,marginBottom:12,fontSize:12}}>
      <div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:20,height:3,background:CL.red,borderRadius:2}}/><span>Target</span></div>
      <div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:20,height:3,background:"#2E7D32",borderRadius:2}}/><span>Previste</span></div>
      <div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:20,height:3,background:CL.grey,borderRadius:2}}/><span>Effettive</span></div></div>
    <svg viewBox={"0 0 "+W+" "+H} style={{width:"100%",height:"auto",maxHeight:220}}>
      {gridEls}{lbls}
      <polyline points={pts(cumT,11)} fill="none" stroke={CL.red} strokeWidth={2.5} strokeDasharray="6,4" strokeLinecap="round" strokeLinejoin="round"/>
      <polyline points={pts(cumP,11)} fill="none" stroke="#2E7D32" strokeWidth={2.5} strokeDasharray="6,4" strokeLinecap="round" strokeLinejoin="round"/>
      <polyline points={pts(cumA,cM)} fill="none" stroke={CL.grey} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/>
      {dotsA}<circle cx={xP(cM)} cy={yP(cumA[cM])} r={5} fill={CL.grey} stroke="#fff" strokeWidth={2}/>
    </svg>
    <p style={{marginTop:8,fontSize:11,color:"#aaa"}}>Tratteggiate = proiezione. Continua = effettivo fino a {MESI[cM]}</p></div>);}

function generateWeeklyMail(data,year,wMo,weeks,monthlyPlanned,target,months,cM){
  var today=new Date();var todayStart=new Date(today.getFullYear(),today.getMonth(),today.getDate());
  var prevWeek=null;
  for(var wi=weeks.length-1;wi>=0;wi--){if(weeks[wi].endDate<todayStart){prevWeek=weeks[wi];break;}}
  if(!prevWeek)prevWeek=weeks[weeks.length-1];
  var yr2=String(year).substring(2);
  var ytdActual=months.reduce(function(s,m,i){return i<=cM?s+m.actual:s;},0);
  var ytdPlanned=monthlyPlanned.reduce(function(s,p,i){return i<=cM?s+p:s;},0);
  var ytdTarget=target*(cM+1);
  var ytdPct=ytdTarget>0?Math.round((ytdActual/ytdTarget)*100):0;
  var delta=prevWeek.actual-prevWeek.target;
  var lines=[];
  lines.push("REPORT SETTIMANALE OPEX");
  lines.push(MESI[wMo]+" "+year);
  lines.push("Generato il "+today.toLocaleDateString("it-IT"));
  lines.push("");
  lines.push("=== SITUAZIONE YTD (Gennaio - "+MESI[cM]+") ===");
  lines.push("");
  lines.push("Target YTD: "+fmtNum(ytdTarget)+" gg");
  lines.push("Previste YTD: "+fmtNum(ytdPlanned)+" gg");
  lines.push("Effettive YTD: "+fmtNum(ytdActual)+" gg");
  lines.push("Raggiungimento: "+ytdPct+"%");
  lines.push("");
  lines.push("=== SETTIMANA PRECEDENTE: Sett. "+prevWeek.isoW+"/"+prevWeek.isoY+" ("+prevWeek.label+") ===");
  lines.push("");
  lines.push("Giorni lavorativi: "+fmtNum(prevWeek.workDays)+" gg");
  lines.push("Target: "+fmtNum(prevWeek.target)+" gg");
  lines.push("Previste: "+fmtNum(prevWeek.planned)+" gg");
  lines.push("Effettive: "+fmtNum(prevWeek.actual)+" gg");
  lines.push("Formazione API: "+fmtNum(prevWeek.training||0)+" gg");
  lines.push("Delta: "+(delta>=0?"+":"")+fmtNum(delta)+" gg");
  lines.push("");
  lines.push("=== DETTAGLIO SETTIMANE "+MESI[wMo].toUpperCase()+" "+year+" ===");
  lines.push("");
  weeks.forEach(function(w){var d=w.actual-w.target;
    lines.push("Sett. "+w.isoW+"/"+w.isoY+" ("+w.label+") | GG lav: "+fmtNum(w.workDays)+" | Target: "+fmtNum(w.target)+" | Prev: "+fmtNum(w.planned)+" | Eff: "+fmtNum(w.actual)+" | Form. API: "+fmtNum(w.training||0)+" | Delta: "+(d>=0?"+":"")+fmtNum(d));});
  lines.push("");
  lines.push("---");
  lines.push("OPEX Solutions - Report generato automaticamente");
  var subject="Report Settimanale OPEX - Sett. "+prevWeek.isoW+"/"+prevWeek.isoY+" - "+MESI[wMo]+" "+year;
  window.location.href="mailto:?subject="+encodeURIComponent(subject)+"&body="+lines.join("%0D%0A");
}

export function Dashboard(p){
  var data=p.data,year=p.year,target=data.targetMensile||0;
  var clients=data.clients||[];
  var clientBudgets=data.clientBudgets||{};
  var clientEndDates=data.clientEndDates||{};
  var clientStartDates=data.clientStartDates||{};
  var customHolidays=data.customHolidays||[];
  var cM=new Date().getMonth();
  var vs=useState("monthly"),viewMode=vs[0],sViewMode=vs[1];
  var ws=useState(null),selWeek=ws[0],sSelWeek=ws[1];
  var sms=useState(null),selMonth=sms[0],sSelMonth=sms[1];
  var wms=useState(cM),wMo=wms[0],sWMo=wms[1];

  // Array delle giornate previste per ciascuno dei 12 mesi: somma dei gg/mese
  // dei soli clienti il cui contratto e' ancora attivo nel mese specifico.
  // I clienti con contratto scaduto prima del primo giorno del mese contano 0.
  var monthlyPlanned=useMemo(function(){var arr=[];for(var mi=0;mi<12;mi++){arr.push(calcMonthlyPlanned(clients,clientBudgets,clientEndDates,year,mi,clientStartDates,customHolidays));}return arr;},[clients,clientBudgets,clientEndDates,clientStartDates,customHolidays,year]);

  var months=useMemo(function(){return MESI.map(function(nome,mi){var a=calcMonthActuals(data.entries,data.consultants,year,mi);return{nome:nome.substring(0,3),actual:a.totalClient,planned:monthlyPlanned[mi]||0,target:target,byClient:a.byClient};});},[data,year,target,monthlyPlanned]);

  var weeks=useMemo(function(){var wks=getWeeksOfMonth(year,wMo);return wks.map(function(w){var wa=calcDaysActuals(data.entries,data.consultants,w.days,customHolidays);
    // Previste/target: somma giorno per giorno (lun-ven non festivi) con il budget/target del mese di appartenenza del giorno.
    var pR=0,tR=0;
    w.days.forEach(function(x,i){if(i<5&&!isHoliday(x.y,x.m,x.d,customHolidays)){
      var pm=x.y===year?(monthlyPlanned[x.m]||0):calcMonthlyPlanned(clients,clientBudgets,clientEndDates,x.y,x.m,clientStartDates,customHolidays);
      pR+=pm/20;tR+=target/20;}});
    var f=w.days[0],l=w.days[6],th=w.days[3];
    var iw=isoWeek(th.y,th.m,th.d);
    var m3=function(mi){return MESI[mi].substring(0,3);};
    var label=f.m===l.m?(f.d+"–"+l.d+" "+m3(l.m)):(f.d+" "+m3(f.m)+"–"+l.d+" "+m3(l.m));
    return{num:w.num,endDate:new Date(l.y,l.m,l.d),endDay:l.d,endMonth:l.m,endYear:l.y,label:label,short:f.d+"/"+(f.m+1)+"–"+l.d+"/"+(l.m+1),actual:wa.actual,planned:pR,target:tR,workDays:wa.workDays,training:wa.training,isoW:iw,isoY:String(th.y).substring(2)};});},[data,year,wMo,monthlyPlanned,clients,clientBudgets,clientEndDates,clientStartDates,target,customHolidays]);

  var ytdData=useMemo(function(){if(selWeek===null)return null;var w=weeks[selWeek];if(!w)return null;
    var inYear=w.endYear===year;var um=inYear?w.endMonth:11;var ud=inYear?w.endDay:daysInMonth(year,11);
    return calcYTD(data.entries,data.consultants,year,um,ud,monthlyPlanned,target,customHolidays);},[selWeek,data,year,wMo,weeks,monthlyPlanned,target,customHolidays]);

  var maxPlanned=monthlyPlanned.length>0?Math.max.apply(null,monthlyPlanned):0;
  var mxM=Math.max(target,maxPlanned,Math.max.apply(null,months.map(function(m){return m.actual;})))||1;
  var mxW=weeks.length>0?Math.max(Math.max.apply(null,weeks.map(function(w){return Math.max(w.actual,w.planned,w.target);})),1):1;
  var ytdActual=months.reduce(function(s,m,i){return i<=cM?s+m.actual:s;},0);
  var ytdPlanned=monthlyPlanned.reduce(function(s,p,i){return i<=cM?s+p:s;},0);
  var ytdTarget=target*(cM+1);

  return(<div>
    <div style={{display:"flex",gap:8,marginBottom:20}}>
      <button onClick={function(){sViewMode("monthly");sSelWeek(null);sSelMonth(null);}} style={{padding:"8px 18px",borderRadius:8,border:"none",fontSize:13,fontWeight:viewMode==="monthly"?700:400,cursor:"pointer",fontFamily:FONT,background:viewMode==="monthly"?CL.red:"#f0f0f0",color:viewMode==="monthly"?"#fff":CL.greyMd}}>Mensile</button>
      <button onClick={function(){sViewMode("weekly");sSelWeek(null);sSelMonth(null);}} style={{padding:"8px 18px",borderRadius:8,border:"none",fontSize:13,fontWeight:viewMode==="weekly"?700:400,cursor:"pointer",fontFamily:FONT,background:viewMode==="weekly"?CL.red:"#f0f0f0",color:viewMode==="weekly"?"#fff":CL.greyMd}}>Settimanale</button></div>

    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:12,marginBottom:20}}>
      <div style={{padding:"12px 16px",background:"#FFF3F3",borderRadius:10,border:"1px solid "+CL.red}}><div style={{fontSize:11,color:CL.greyMd}}>Target YTD</div><div style={{fontSize:22,fontWeight:700,color:CL.red}}>{fmtNum(ytdTarget)}</div></div>
      <div style={{padding:"12px 16px",background:"#E8F5E9",borderRadius:10,border:"1px solid #A5D6A7"}}><div style={{fontSize:11,color:CL.greyMd}}>Previste YTD</div><div style={{fontSize:22,fontWeight:700,color:"#2E7D32"}}>{fmtNum(ytdPlanned)}</div></div>
      <div style={{padding:"12px 16px",background:CL.greyLt,borderRadius:10,border:"1px solid #ddd"}}><div style={{fontSize:11,color:CL.greyMd}}>Effettive YTD</div><div style={{fontSize:22,fontWeight:700,color:CL.greyDk}}>{fmtNum(ytdActual)}</div></div>
      <div style={{padding:"12px 16px",background:ytdActual>=ytdTarget?"#E8F5E9":"#FFF3F3",borderRadius:10,border:"1px solid "+(ytdActual>=ytdTarget?"#A5D6A7":CL.red)}}><div style={{fontSize:11,color:CL.greyMd}}>Raggiungimento YTD</div><div style={{fontSize:22,fontWeight:700,color:ytdActual>=ytdTarget?"#2E7D32":CL.red}}>{ytdTarget>0?Math.round((ytdActual/ytdTarget)*100):0}%</div></div></div>

    {viewMode==="monthly"&&<CumulativeChart months={months} target={target} monthlyPlanned={monthlyPlanned} cM={cM} year={year}/>}

    {viewMode==="monthly"&&<div>
      {function(){var mi=selMonth!==null?selMonth:cM;var m=months[mi];var lbl=selMonth!==null?MESI[selMonth]:MESI[cM];
        return<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:12,marginBottom:20}}>
          <div style={{padding:"14px 18px",background:"#FFF3F3",borderRadius:12,border:"1px solid "+CL.red}}><div style={{fontSize:11,color:CL.greyMd}}>Target {lbl}</div><div style={{fontSize:28,fontWeight:700,color:CL.red}}>{fmtNum(target)}</div></div>
          <div style={{padding:"14px 18px",background:"#E8F5E9",borderRadius:12,border:"1px solid #A5D6A7"}}><div style={{fontSize:11,color:CL.greyMd}}>Richieste {lbl}</div><div style={{fontSize:28,fontWeight:700,color:"#2E7D32"}}>{fmtNum(m.planned)}</div></div>
          <div style={{padding:"14px 18px",background:CL.greyLt,borderRadius:12,border:"1px solid #ddd"}}><div style={{fontSize:11,color:CL.greyMd}}>Effettive {lbl}</div><div style={{fontSize:28,fontWeight:700,color:CL.greyDk}}>{fmtNum(m.actual)}</div></div>
          <div style={{padding:"14px 18px",background:m.actual>=target?"#E8F5E9":"#FFF3F3",borderRadius:12,border:"1px solid "+(m.actual>=target?"#A5D6A7":CL.red)}}><div style={{fontSize:11,color:CL.greyMd}}>vs Target</div><div style={{fontSize:28,fontWeight:700,color:m.actual>=target?"#2E7D32":CL.red}}>{target>0?Math.round((m.actual/target)*100):0}%</div></div></div>;}()}
      <div style={{background:"#fff",borderRadius:12,padding:20,border:"1px solid #eee",marginBottom:16}}>
        <h4 style={{margin:"0 0 16px",color:CL.greyDk,fontSize:14}}>Andamento mensile {year}</h4>
        <div style={{display:"flex",gap:16,marginBottom:16,fontSize:12}}>
          <div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:12,height:12,background:CL.red,borderRadius:2}}/><span>Target</span></div>
          <div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:12,height:12,background:"#2E7D32",borderRadius:2}}/><span>Richieste</span></div>
          <div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:12,height:12,background:CL.grey,borderRadius:2}}/><span>Effettive</span></div></div>
        <div style={{display:"flex",alignItems:"flex-end",gap:4,height:210,overflowX:"auto"}}>{months.map(function(m,i){return(<div key={m.nome} onClick={function(){sSelMonth(selMonth===i?null:i);}} style={{flex:1,minWidth:50,display:"flex",flexDirection:"column",alignItems:"center",opacity:i>cM?.4:1,cursor:i<=cM?"pointer":"default",padding:"2px",borderRadius:6,background:selMonth===i?"#FFF8F0":"transparent",border:selMonth===i?"1px solid #F0C040":"1px solid transparent"}}>
          <div style={{display:"flex",gap:2,alignItems:"flex-end",height:180}}>
            <div style={{width:10,height:Math.max(2,(target/mxM)*180),background:CL.red,borderRadius:"2px 2px 0 0"}}/>
            <div style={{width:10,height:Math.max(2,(m.planned/mxM)*180),background:"#2E7D32",borderRadius:"2px 2px 0 0"}}/>
            <div style={{width:10,height:Math.max(2,(m.actual/mxM)*180),background:CL.grey,borderRadius:"2px 2px 0 0"}}/></div>
          <div style={{fontSize:10,color:i===cM?CL.red:selMonth===i?"#FF8F00":"#888",fontWeight:i===cM||selMonth===i?700:400,marginTop:4}}>{m.nome}</div></div>);})}</div>
        <p style={{marginTop:12,fontSize:11,color:"#aaa"}}>Clicca su un mese per il dettaglio</p></div>
      {selMonth!==null&&selMonth<=cM&&(data.clients||[]).length>0&&<div style={{background:"#fff",borderRadius:12,padding:20,border:"1px solid #F0C040",marginBottom:16}}>
        <h4 style={{margin:"0 0 12px",color:CL.greyDk,fontSize:14}}>Dettaglio per cliente — {MESI[selMonth]} {year}</h4>
        <div style={{overflowX:"auto"}}><table style={{borderCollapse:"collapse",width:"100%",fontSize:13,fontFamily:FONT}}>
          <thead><tr style={{background:"#FFF8F8"}}>
            <th style={{padding:"8px 14px",borderBottom:"2px solid "+CL.red,textAlign:"left"}}>Cliente</th>
            <th style={{padding:"8px",borderBottom:"2px solid "+CL.red,textAlign:"center"}}>Previste</th>
            <th style={{padding:"8px",borderBottom:"2px solid "+CL.red,textAlign:"center"}}>Effettive</th>
            <th style={{padding:"8px",borderBottom:"2px solid "+CL.red,textAlign:"center"}}>Delta</th></tr></thead>
          <tbody>{(data.clients||[]).map(function(c){var eff=months[selMonth].byClient[c]||0;var active=isClientActiveInMonth(clientEndDates[c],year,selMonth,clientStartDates[c]);var bud=clientPlannedInMonth(clientBudgets[c],clientEndDates[c],clientStartDates[c],year,selMonth,customHolidays);var notStarted=!!clientStartDates[c]&&new Date(year,selMonth+1,0)<new Date(clientStartDates[c]+"T00:00:00");var diff=eff-bud;
            return<tr key={c}><td style={{padding:"8px 14px",borderBottom:"1px solid #eee",fontWeight:600,color:CL.greyDk,textAlign:"left"}}>{c}{!active&&<span style={{marginLeft:6,fontSize:10,color:CL.red,fontWeight:700}}>{notStarted?"(non iniziato)":"(scaduto)"}</span>}</td>
              <td style={{padding:"8px",borderBottom:"1px solid #eee",textAlign:"center"}}>{fmtNum(bud)}</td>
              <td style={{padding:"8px",borderBottom:"1px solid #eee",textAlign:"center",fontWeight:700,color:CL.red}}>{fmtNum(eff)}</td>
              <td style={{padding:"8px",borderBottom:"1px solid #eee",textAlign:"center",fontWeight:700,color:diff>=0?"#2E7D32":CL.red}}>{(diff>=0?"+":"")+fmtNum(diff)}</td></tr>;})}
          <tr style={{background:"#FFF8F8"}}><td style={{padding:"8px 14px",borderTop:"2px solid "+CL.red,fontWeight:700,color:CL.greyDk}}>TOTALE</td>
            <td style={{padding:"8px",borderTop:"2px solid "+CL.red,textAlign:"center",fontWeight:700}}>{fmtNum(months[selMonth].planned)}</td>
            <td style={{padding:"8px",borderTop:"2px solid "+CL.red,textAlign:"center",fontWeight:700,color:CL.red}}>{fmtNum(months[selMonth].actual)}</td>
            <td style={{padding:"8px",borderTop:"2px solid "+CL.red,textAlign:"center",fontWeight:700,color:months[selMonth].actual-months[selMonth].planned>=0?"#2E7D32":CL.red}}>{(months[selMonth].actual-months[selMonth].planned>=0?"+":"")+fmtNum(months[selMonth].actual-months[selMonth].planned)}</td></tr>
        </tbody></table></div></div>}
      </div>}

    {viewMode==="weekly"&&<div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"center",marginBottom:16,gap:12}}>
        <button onClick={function(){sSelWeek(null);sWMo(wMo===0?11:wMo-1);}} style={{background:"#fff",border:"1px solid #ddd",borderRadius:8,padding:"6px 12px",cursor:"pointer",fontSize:18}}>&#8249;</button>
        <h2 style={{margin:0,fontSize:18,color:CL.greyDk,minWidth:180,textAlign:"center"}}>{MESI[wMo]} {year}</h2>
        <button onClick={function(){sSelWeek(null);sWMo(wMo===11?0:wMo+1);}} style={{background:"#fff",border:"1px solid #ddd",borderRadius:8,padding:"6px 12px",cursor:"pointer",fontSize:18}}>&#8250;</button>
      </div>
      <div style={{background:"#fff",borderRadius:12,padding:20,border:"1px solid #eee",marginBottom:16}}>
        <div style={{display:"flex",gap:16,marginBottom:16,fontSize:12}}>
          <div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:12,height:12,background:CL.red,borderRadius:2}}/><span>Target</span></div>
          <div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:12,height:12,background:"#2E7D32",borderRadius:2}}/><span>Previste</span></div>
          <div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:12,height:12,background:CL.grey,borderRadius:2}}/><span>Effettive</span></div></div>
        <div style={{display:"flex",alignItems:"flex-end",gap:8,height:210,overflowX:"auto"}}>{weeks.map(function(w,i){var yr2=String(year).substring(2);return(<div key={w.num} onClick={function(){sSelWeek(selWeek===i?null:i);}} style={{flex:1,minWidth:70,display:"flex",flexDirection:"column",alignItems:"center",cursor:"pointer",padding:"4px",borderRadius:8,background:selWeek===i?"#FFF8F0":"transparent",border:selWeek===i?"1px solid #F0C040":"1px solid transparent"}}>
          <div style={{display:"flex",gap:3,alignItems:"flex-end",height:170}}>
            <div style={{width:14,height:Math.max(2,(w.target/mxW)*170),background:CL.red,borderRadius:"2px 2px 0 0"}}/>
            <div style={{width:14,height:Math.max(2,(w.planned/mxW)*170),background:"#2E7D32",borderRadius:"2px 2px 0 0"}}/>
            <div style={{width:14,height:Math.max(2,(w.actual/mxW)*170),background:CL.grey,borderRadius:"2px 2px 0 0"}}/></div>
          <div style={{fontSize:11,color:selWeek===i?CL.red:CL.greyMd,fontWeight:selWeek===i?700:400,marginTop:6}}>{w.isoW+"/"+w.isoY}</div>
          <div style={{fontSize:9,color:"#aaa"}}>{w.short}</div></div>);})}</div>
        <p style={{marginTop:12,fontSize:11,color:"#aaa"}}>Clicca su una settimana per la situazione YTD</p></div>
      <div style={{overflowX:"auto",marginBottom:16}}><table style={{borderCollapse:"collapse",width:"100%",fontSize:13,fontFamily:FONT}}>
        <thead><tr style={{background:"#FFF8F8"}}><th style={{padding:"8px 14px",borderBottom:"2px solid "+CL.red,textAlign:"left"}}>Settimana</th><th style={{padding:"8px",borderBottom:"2px solid "+CL.red}}>GG lav.</th><th style={{padding:"8px",borderBottom:"2px solid "+CL.red}}>Target</th><th style={{padding:"8px",borderBottom:"2px solid "+CL.red}}>Previste</th><th style={{padding:"8px",borderBottom:"2px solid "+CL.red}}>Effettive</th><th style={{padding:"8px",borderBottom:"2px solid "+CL.red,color:"#7B1FA2"}}>Form. API</th><th style={{padding:"8px",borderBottom:"2px solid "+CL.red}}>Delta</th></tr></thead>
        <tbody>{weeks.map(function(w,i){var delta=w.actual-w.target;var yr2=String(year).substring(2);return(<tr key={w.num} onClick={function(){sSelWeek(selWeek===i?null:i);}} style={{cursor:"pointer",background:selWeek===i?"#FFF8F0":"transparent"}}>
          <td style={{padding:"8px 14px",borderBottom:"1px solid #eee",fontWeight:600,color:CL.greyDk,textAlign:"left"}}>Sett. {w.isoW}/{w.isoY} ({w.label})</td>
          <td style={{padding:"8px",borderBottom:"1px solid #eee",textAlign:"center"}}>{fmtNum(w.workDays)}</td>
          <td style={{padding:"8px",borderBottom:"1px solid #eee",textAlign:"center",color:CL.red,fontWeight:600}}>{fmtNum(w.target)}</td>
          <td style={{padding:"8px",borderBottom:"1px solid #eee",textAlign:"center",color:"#2E7D32",fontWeight:600}}>{fmtNum(w.planned)}</td>
          <td style={{padding:"8px",borderBottom:"1px solid #eee",textAlign:"center",fontWeight:700,color:CL.greyDk}}>{fmtNum(w.actual)}</td>
          <td style={{padding:"8px",borderBottom:"1px solid #eee",textAlign:"center",fontWeight:700,color:"#7B1FA2"}}>{w.training?fmtNum(w.training):"-"}</td>
          <td style={{padding:"8px",borderBottom:"1px solid #eee",textAlign:"center",fontWeight:700,color:delta>=0?"#2E7D32":CL.red}}>{(delta>=0?"+":"")+fmtNum(delta)}</td></tr>);})}</tbody></table></div>
      {ytdData&&<div style={{background:"#fff",borderRadius:12,padding:20,border:"1px solid #F0C040"}}>
        <h4 style={{margin:"0 0 12px",color:CL.greyDk,fontSize:14}}>YTD fino a Sett. {weeks[selWeek].isoW}/{weeks[selWeek].isoY} ({weeks[selWeek].endDay} {MESI[weeks[selWeek].endMonth]})</h4>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:12}}>
          <div style={{padding:"12px 16px",background:"#FFF3F3",borderRadius:10,border:"1px solid "+CL.red}}><div style={{fontSize:11,color:CL.greyMd}}>Target YTD</div><div style={{fontSize:22,fontWeight:700,color:CL.red}}>{fmtNum(ytdData.target)}</div></div>
          <div style={{padding:"12px 16px",background:"#E8F5E9",borderRadius:10,border:"1px solid #A5D6A7"}}><div style={{fontSize:11,color:CL.greyMd}}>Previste YTD</div><div style={{fontSize:22,fontWeight:700,color:"#2E7D32"}}>{fmtNum(ytdData.planned)}</div></div>
          <div style={{padding:"12px 16px",background:CL.greyLt,borderRadius:10,border:"1px solid #ddd"}}><div style={{fontSize:11,color:CL.greyMd}}>Effettive YTD</div><div style={{fontSize:22,fontWeight:700,color:CL.greyDk}}>{fmtNum(ytdData.actual)}</div></div>
          <div style={{padding:"12px 16px",background:ytdData.actual>=ytdData.target?"#E8F5E9":"#FFF3F3",borderRadius:10,border:"1px solid "+(ytdData.actual>=ytdData.target?"#A5D6A7":CL.red)}}><div style={{fontSize:11,color:CL.greyMd}}>Raggiungimento</div><div style={{fontSize:22,fontWeight:700,color:ytdData.actual>=ytdData.target?"#2E7D32":CL.red}}>{ytdData.target>0?Math.round((ytdData.actual/ytdData.target)*100):0}%</div></div></div>
        <div style={{marginTop:12,height:10,background:CL.greyLt,borderRadius:5,overflow:"hidden"}}><div style={{height:"100%",width:Math.min(100,ytdData.target>0?(ytdData.actual/ytdData.target)*100:0)+"%",background:ytdData.actual>=ytdData.target?"#2E7D32":CL.red,borderRadius:5}}/></div></div>}
      <div style={{textAlign:"center",marginTop:20}}>
        <button onClick={function(){generateWeeklyMail(data,year,wMo,weeks,monthlyPlanned,target,months,cM);}} style={{padding:"12px 28px",borderRadius:8,border:"none",background:CL.red,color:"#fff",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:FONT}}>Invia Report via Mail</button>
      </div>
    </div>}
  </div>);
}
