"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import AdventureMap, { SagaUnlock } from "./AdventureMap";
import AdventureLevel from "./AdventureLevel";
import { MysteryBoxOverlay } from "../BattlePassModal";
import CaptainLog from "../CaptainLog";
import type { Captain, FinishedVoyage, Progress } from "@/lib/voyage";
import { fromRecap, mergeProgress } from "@/lib/voyage";
import { clearCaptainCache, clearLinkedGuest, readLocalRun, voyageRequest } from "@/lib/voyage-client";
import type { AdventureAction, AdventureResponse } from "@/lib/adventure-types";
import { isMuted, playClick, setMuted } from "@/lib/sound";

export default function Adventure(){
  const [data,setData]=useState<AdventureResponse|null>(null);
  const [view,setView]=useState<'map'|'play'>('map');
  const [unlockedSaga,setUnlockedSaga]=useState<number|null>(null);
  const [bossSoundPending,setBossSoundPending]=useState(false);
  useEffect(()=>{
    if(!bossSoundPending)return;
    const timer=setTimeout(()=>setBossSoundPending(false),1800);
    return()=>clearTimeout(timer);
  },[bossSoundPending]);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [muted,setMutedState]=useState(false);
  const [accountOpen,setAccountOpen]=useState(false),[authProgress,setAuthProgress]=useState<Progress|undefined>();
  const inFlight=useRef(false),scope=useRef(0);
  const mysteryFlight=useRef(false),autoOpened=useRef<string|null>(null);
  const [mysteryError,setMysteryError]=useState('');
  const load=useCallback(async()=>{
    const version=++scope.current;
    let d:AdventureResponse|undefined,lastErr:unknown;
    for(let attempt=0;attempt<3;attempt++){
      try{d=await voyageRequest<AdventureResponse>('/api/adventure');break;}
      catch(e){lastErr=e;if(version!==scope.current||attempt===2)throw e;await new Promise(r=>setTimeout(r,350*(attempt+1)));}
    }
    if(!d)throw lastErr??new Error('Could not reach your sea chart.');
    if(version!==scope.current)return;
    setData(d);setError('');setBusy(false);inFlight.current=false;
    return d;
  },[]);
  useEffect(()=>{const f=requestAnimationFrame(()=>setMutedState(isMuted()));void load().catch(e=>setError(e.message));return()=>cancelAnimationFrame(f);},[load]);
  useEffect(()=>{
    const listener=(event:StorageEvent)=>{if(event.key==='luffillion:session-changed'){setView('map');setUnlockedSaga(null);setMysteryError('');autoOpened.current=null;setAccountOpen(false);void load().catch(e=>setError(e.message));}};
    window.addEventListener('storage',listener);return()=>window.removeEventListener('storage',listener);
  },[load]);
  function toggleMute(){const m=!muted;setMuted(m);setMutedState(m);if(!m)playClick();}
  async function openAccount(){
    playClick();setAuthProgress(undefined);const version=scope.current;
    // Reuse the existing account dialog without starting the daily game or its clock.
    try{
      const d=await voyageRequest<{day:string;questions:{id:string}[];captain:Captain|null;checkpoint:Progress|null;finished:FinishedVoyage|null}>('/api/daily');
      if(version!==scope.current)return;
      const ids=d.questions.map(q=>q.id);
      let p=readLocalRun(d.day,ids,d.captain?.id)??{day:d.day,ids,q:{},runs:[]};
      if(d.checkpoint)p=mergeProgress(d.checkpoint,p);
      if(d.finished)p=fromRecap(d.finished)??p;
      setAuthProgress(p);
    }catch{ /* Sign-in remains available if the daily metadata is offline. */ }
    if(version===scope.current)setAccountOpen(true);
  }
  async function sessionChanged(captain:Captain|null,linkedGuest:boolean,keepLogOpen=false){
    const prior=data?.captain?.id;
    await load();setView('map');setUnlockedSaga(null);setMysteryError('');autoOpened.current=null;if(!keepLogOpen)setAccountOpen(false);
    if(prior&&prior!==captain?.id)clearCaptainCache(prior);
    if(linkedGuest&&authProgress)clearLinkedGuest(authProgress.day);
    try{localStorage.setItem('luffillion:session-changed',String(Date.now()));}catch{}
  }
  async function mutate(action:AdventureAction,guess?:string,level?:number){
    if(inFlight.current||mysteryFlight.current||!data)return;
    if(!data.captain){void openAccount();return;}
    inFlight.current=true;setBusy(true);setError('');const version=scope.current;
    try{
      const d=await voyageRequest<AdventureResponse>('/api/adventure','POST',{
        accountId:data.captain.id,action,level,attemptId:data.attempt?.id,cursor:data.attempt?.cursor,guess,
      });
      if(version!==scope.current)return;
      // Only a newly cleared boss unlocks the next saga; replays do not celebrate again.
      const completed=d.profile.completed;
      if(d.attempt?.status==='passed' && completed>data.profile.completed && completed>0 && completed%10===0 && d.attempt.level===completed) {
        // Let the final answer finish before the separate Mystery Box opening begins.
        setBossSoundPending(true);
        if(completed<100) setUnlockedSaga(completed/10+1);
      }
      setData(d);if(action==='start')setView('play');if(action==='abandon')setView('map');
    }catch(e){if(version===scope.current)setError(e instanceof Error?e.message:'Could not reach your sea chart. Try again.');}
    finally{if(version===scope.current){setBusy(false);inFlight.current=false;}}
  }
  function selectLevel(level:number){playClick();void mutate('start',undefined,level);}
  async function resume(){
    if(!data?.attempt||inFlight.current||mysteryFlight.current)return;playClick();setBusy(true);inFlight.current=true;
    const version=scope.current;
    try{const d=await voyageRequest<AdventureResponse>(`/api/adventure?attempt=${data.attempt.id}`);if(version!==scope.current)return;setData(d);setView('play');setError('');}
    catch(e){if(version===scope.current)setError(e instanceof Error?e.message:'Could not resume.');}
    finally{if(version===scope.current){inFlight.current=false;setBusy(false);}}
  }
  const pending=data?.pendingMystery;
  const canReveal=!!pending && !!data?.captain && !unlockedSaga && !accountOpen && data.attempt?.status!=='active';
  const mysteryAction=useCallback(async(action:'open_mystery'|'ack_mystery',level:number)=>{
    if(!data?.captain || mysteryFlight.current)return;
    mysteryFlight.current=true;const version=scope.current;
    try{
      const d=await voyageRequest<AdventureResponse>('/api/adventure','POST',{accountId:data.captain.id,action,level,attemptId:data.attempt?.id});
      if(version===scope.current){setData(d);setMysteryError('');}
    }catch(e){if(version===scope.current)setMysteryError(e instanceof Error?e.message:'Could not open your Mystery Box. Try again.');}
    finally{mysteryFlight.current=false;}
  },[data]);
  useEffect(()=>{
    if(!canReveal||!pending||pending.reward||busy||bossSoundPending)return;
    const key=`${data?.captain?.id}:${pending.level}`;
    if(autoOpened.current===key)return;
    autoOpened.current=key;
    void mysteryAction('open_mystery',pending.level);
  },[canReveal,pending,busy,bossSoundPending,data?.captain?.id,mysteryAction]);
  function abandon(){playClick();if(window.confirm('Abandon this level attempt? Your cleared islands are safe, but this attempt will not unlock a level.'))void mutate('abandon');}
  if(!data)return <main className="adv-loading"><span className="adv-eyebrow">LUFFILLION ADVENTURE</span><h1>Charting the Grand Line…</h1>{error&&<><p role="alert">{error}</p><button type="button" onClick={()=>void load().catch(e=>setError(e.message))}>Try again</button></>}<Link href="/">← Daily voyage</Link></main>;
  return <>
    {unlockedSaga!==null&&<SagaUnlock sagaNumber={unlockedSaga} onClose={()=>setUnlockedSaga(null)}/>}
    {canReveal&&pending&&(bossSoundPending||!pending.reward)&&<div className="adv-mystery-wait" role="status"><div><p>{mysteryError||'Preparing your Mystery Box…'}</p>{mysteryError&&<button type="button" onClick={()=>{setMysteryError('');void mysteryAction('open_mystery',pending.level);}}>Retry Mystery Box ▸</button>}</div></div>}
    {canReveal&&!bossSoundPending&&pending?.reward&&<MysteryBoxOverlay key={`${data.captain?.id}:${pending.level}`} roll={pending.reward} context="adventure" onClose={()=>void mysteryAction('ack_mystery',pending.level)}/>}
    {canReveal&&pending?.reward&&mysteryError&&<div className="adv-mystery-error" role="alert"><p>{mysteryError}</p><button type="button" onClick={()=>{setMysteryError('');if(pending)void mysteryAction(pending.reward?'ack_mystery':'open_mystery',pending.level);}}>Retry Mystery Box ▸</button></div>}
    {accountOpen&&<CaptainLog captain={data.captain} progress={authProgress} clockRunning={!!data.attempt?.question} historyRevision={`adventure:${data.profile.completed}:${data.attempt?.id??''}`} saveMessage="Adventure progress is saved separately from your daily voyage." onSessionChange={sessionChanged} onClose={()=>setAccountOpen(false)}/>}
    {view==='play'&&data.attempt?<AdventureLevel key={data.attempt.id} data={data} busy={busy} error={error} muted={muted} onMute={toggleMute} onMap={()=>setView('map')} onAction={mutate} onSelect={selectLevel} onHintUsed={remaining=>setData(prev=>prev?{...prev,hintTokens:remaining}:prev)}/>
      :<AdventureMap data={data} busy={busy} error={error} onSelect={selectLevel} onResume={()=>void resume()} onAbandon={abandon} onAccount={()=>void openAccount()}/>}
  </>;
}
