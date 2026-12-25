"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Anchor, ArrowLeft, Check, Compass, LockKeyhole, Swords, Trophy } from "lucide-react";
import IslandArt from "./IslandArt";
import CharacterPortrait from "../CharacterPortrait";
import PixelEmblem from "../pixel-emblems";
import { LaughTaleMedallion, LaughTaleTag } from "../ranked/LaughTaleBadge";
import MatchAnalyticsButton from "../MatchAnalytics";
import { ADVENTURE_LEVELS, ADVENTURE_SAGAS, ADVENTURE_MAX } from "@/data/adventure/levels";
import type { AdventureResponse } from "@/lib/adventure-types";
import { playClick } from "@/lib/sound";

// Original pixel scenery built from shapes, not a background picture.
function AdventureShip(){
  return <svg viewBox="0 0 220 160" shapeRendering="crispEdges" aria-hidden="true">
    <path d="M18 119h190l-14 22H43z" fill="#402c2a"/><path d="M28 119h174l-13 15H47z" fill="#9e593f"/><path d="M47 134h142l-5 4H51z" fill="#eabf77"/>
    <path d="M43 112h141v7H43z" fill="#e1b777"/><path d="M60 103h78v9H60z" fill="#a16d4a"/><path d="M71 96h59v8H71z" fill="#e6be79"/>
    <path d="M113 26h5v84h-5z" fill="#59422f"/><path d="M117 30h50v51h-50z" fill="#f7e4b0"/><path d="M117 34h46v42h-46z" fill="#fff4d0"/><path d="M111 40H78v38h33z" fill="#dfcca1"/><path d="M81 43h30v31H81z" fill="#f2e5c1"/>
    <path d="M114 18h30v11h-30z" fill="#dc6250"/><path d="M138 18h8v4h-8zM142 25h6v4h-6z" fill="#dc6250"/>
    <path d="M43 113V99h4v14zm133 0V99h4v14z" fill="#efd099"/><path d="M43 99h137v4H43z" fill="#efd099"/>
    <circle cx="191" cy="114" r="12" fill="#e2a454" stroke="#593c2a" strokeWidth="3"/><circle cx="191" cy="114" r="5" fill="#ffdc91"/>
    <path d="M21 146h37v3H21zm47 4h46v3H68zm57-4h40v3h-40zm47 4h31v3h-31z" fill="#c9fbf0"/>
  </svg>;
}

// Draw the anchors as pixel art so their appearance stays consistent across devices.
function PixelAnchor(){
  return <svg className="adv-pixel-anchor" viewBox="0 0 15 17" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
    <path fill="currentColor" d="M6 0h3v1h1v3H9v1H8v2h4v2H8v5h2v-1h1v-1h1v-2h3v3h-1v1h-1v1h-2v1H8v1H6v-1H4v-1H2v-1H1v-1H0v-3h3v2h1v1h1v1h1V9H2V7h4V5H5V4H4V1h2zm0 1v3h3V1z"/>
  </svg>;
}

// Shown once for a newly cleared saga boss, without changing the saved progress.
export function SagaUnlock({sagaNumber,onClose}:{sagaNumber:number;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const saga=ADVENTURE_SAGAS[sagaNumber-1];
  const island=ADVENTURE_LEVELS.find(level=>level.saga===sagaNumber);
  useEffect(()=>{dialog.current?.showModal();},[]);
  if(!saga||!island)return null;
  return <dialog ref={dialog} className="adv-unlock" aria-labelledby="adv-unlock-title" aria-describedby="adv-unlock-description" onCancel={e=>{e.preventDefault();onClose();}}>
    <div className="adv-unlock-scene" style={{'--saga-color':saga.color} as CSSProperties}>
      <div className="adv-unlock-stars" aria-hidden="true">✦ <span>✧</span> ✦ <span>✧</span> ✦</div>
      <p className="adv-unlock-kicker">⚓ THE GRAND LINE AWAITS ⚓</p>
      <div className="adv-unlock-art" aria-hidden="true">
        <div className="adv-unlock-ring"/>
        <div className="adv-unlock-island"><IslandArt arc={island.arc}/></div>
        <div className="adv-unlock-shadow"><IslandArt arc={island.arc}/></div>
        <div className="adv-unlock-lock"><LockKeyhole size={27}/><span>?</span></div>
        <div className="adv-unlock-flash"/>
      </div>
      <div className="adv-unlock-copy">
        <p className="adv-unlock-label">✦ SAGA {String(saga.number).padStart(2,'0')} UNLOCKED ✦</p>
        <h2 id="adv-unlock-title">{saga.name}</h2>
        <p id="adv-unlock-description">{saga.subtitle} · Your next adventure is ready.</p>
      </div>
      <button type="button" className="adv-unlock-continue" onClick={onClose} autoFocus>CONTINUE THE VOYAGE ▸</button>
    </div>
  </dialog>;
}

export default function AdventureMap({data,busy,error,onSelect,onResume,onAbandon,onAccount}:{
  data:AdventureResponse;busy:boolean;error:string;onSelect:(level:number)=>void;onResume:()=>void;onAbandon:()=>void;onAccount:()=>void;
}){
  const {profile,captain,attempt}=data;
  const next=ADVENTURE_LEVELS[Math.min(profile.completed,99)];
  const [chart,setChart]=useState(next.saga);
  const active=attempt?.status==="active"?attempt:null;
  const best=new Map(profile.clears.map(c=>[c.level,c.bestScore]));
  function jump(saga:number){playClick();setChart(saga);document.getElementById(`adventure-saga-${saga}`)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}
  return <main className="adventure-map">
    <header className="adv-topbar">
      <Link href="/" onClick={playClick} className="adv-back"><ArrowLeft size={16}/> Daily voyage</Link>
      <div className="adv-brand"><Anchor size={20}/><span>LUFFILLION <small>ADVENTURE</small></span></div>
      <div className="flex items-center gap-2">
        <MatchAnalyticsButton captain={captain} variant="adventure" />
        <button type="button" onClick={onAccount} className="adv-account">{captain?captain.username:"Sign in / Join the crew"}</button>
      </div>
    </header>
    <div className="adv-page">
      <section className="adv-command-deck" aria-labelledby="adv-command-title">
        <div className="adv-lobby-scene" aria-hidden="true">
          <div className="adv-lobby-sky"/><div className="adv-lobby-sun"/>
          <div className="adv-lobby-cloud cloud-one"/><div className="adv-lobby-cloud cloud-two"/><div className="adv-lobby-cloud cloud-three"/>
          <div className="adv-lobby-mountains"/><div className="adv-lobby-sea"/><div className="adv-lobby-waves"/>
          <div className="adv-lobby-destination"><IslandArt arc={next.arc}/></div>
          <div className="adv-lobby-vessel"><AdventureShip/><div className="adv-lobby-captain"><CharacterPortrait characterId={data.equippedCharacter} size={104}/></div></div>
        </div>
        <div className="adv-lobby-topline"><span>✦ THE GRAND LINE ✦</span><span>STORY MODE · 100 LEVELS</span></div>
        <div className="adv-deck-copy">
          <p className="adv-deck-kicker"><PixelAnchor/> <span>A JOURNEY OF A LIFETIME</span> <PixelAnchor/></p>
          <h1 id="adv-command-title">GRAND LINE<br/><em>ADVENTURE</em></h1>
          <p className="adv-deck-description">Your story. Your crew. Your course.</p>
          <button type="button" className="adv-deck-sail" disabled={busy} onClick={()=>{playClick();if(!captain)onAccount();else if(active)onResume();else onSelect(next.number);}}>
            <Anchor size={21}/><span>{busy?'CHARTING COURSE…':!captain?'SIGN IN TO SET SAIL':active?'RESUME VOYAGE':profile.completed===100?'REVISIT FINAL ISLAND':'SET SAIL'}</span><b>➜</b>
          </button>
          <button type="button" className="adv-deck-chart" onClick={()=>{playClick();document.getElementById('adventure-sea-chart')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}}>VIEW SEA CHART ↓</button>
        </div>
        <div className="adv-lobby-captain-label"><small>YOUR CAPTAIN</small><strong>{captain?captain.username:'READY TO SAIL'}{profile.ultimate.earned&&<LaughTaleTag/>}</strong></div>
        <div className="adv-lobby-island-label"><small>{profile.completed===100?'FINAL DESTINATION':'NEXT DESTINATION'} · LV {String(next.number).padStart(2,'0')}</small><strong>{next.name}</strong><span>{next.boss?"NAME 3 TO CLEAR":`${next.target} POINTS TO CLEAR`}</span></div>
        <div className="adv-deck-progress"><div><span>YOUR ADVENTURE</span><strong>{profile.completed}<small> / 100 LEVELS CLEARED</small></strong></div><div className="adv-deck-progress-track" role="progressbar" aria-label="Adventure islands cleared" aria-valuemin={0} aria-valuemax={100} aria-valuenow={profile.completed}><i style={{width:`${profile.completed}%`}}/></div><span>{profile.completed===100?'JOURNEY COMPLETE':`${100-profile.completed} LEVELS AWAIT`}</span></div>
      </section>
      <div id="adventure-sea-chart" className="adv-chart-heading"><div><p className="adv-eyebrow">✦ THE GRAND LINE AWAITS ✦</p><h2>THE SEA CHART</h2><p className="adv-chart-subtitle">Ten sagas. A hundred levels. One unforgettable journey.</p></div><span className="adv-chart-heading-count"><b>{profile.completed}</b> / 100<br/><small>LEVELS CLEARED</small></span></div>
      <div className="adv-layout">
        <aside className="adv-aside">
          <div className="adv-passport">
            <div className="adv-passport-head"><CharacterPortrait characterId={data.equippedCharacter} size={68}/><div><p className="adv-eyebrow">{captain?`CAPTAIN ${captain.username}`:"YOUR JOURNEY STARTS HERE"}</p><h2>{profile.completed===100?"Grand Line conquered":"Grand Line Adventure"}</h2><span>{profile.completed} / 100 levels cleared</span></div></div>
            <div className="adv-progress"><div style={{width:`${profile.completed}%`}}/></div>
            <p className="adv-next-title">{profile.completed<100?<>Next island: <strong>level {profile.unlockedThrough}</strong>.</>:<>The Grand Line is yours. <strong>All 100 islands.</strong></>}</p>
            <div className="adv-laugh-tale"><LaughTaleMedallion size={52} dim={!profile.ultimate.earned}/><p>{profile.ultimate.earned?<><strong>Laugh Tale badge earned.</strong> It shows next to your name.</>:<>Clear level 100 to wear the <strong>Laugh Tale badge</strong> next to your name.</>}</p></div>
            <div className="adv-current-island"><IslandArt arc={next.arc}/></div>
            <p className="adv-eyebrow">{profile.completed===100?"FINAL ISLAND REACHED":"CURRENT COURSE"}</p>
            <h3>Level {next.number} · {next.name}</h3>
            <p className="adv-small">{next.boss?"Name 3 in 25 seconds":`${next.target}/${ADVENTURE_MAX} points to clear`} · {next.difficulty}</p>
            <button type="button" disabled={busy} className="adv-primary" onClick={()=>onSelect(active?.level??next.number)}>{busy?"CHARTING COURSE…":active?"RESUME YOUR VOYAGE ▸":profile.completed===100?"REVISIT LAUGH TALE ▸":"SAIL TO THIS LEVEL ▸"}</button>
            <button type="button" className="adv-quiet" onClick={()=>{playClick();document.getElementById(`adventure-level-${next.number}`)?.scrollIntoView({block:'center',behavior:'smooth'});}}>Find my next level ↓</button>
          </div>
          <div className="adv-rules">
            <h3>THE PIRATE CODE</h3>
            <p>Regular islands have 7 questions, 25 seconds each. Every correct answer earns 100 points.</p>
            <p>Finish all seven and meet the score target to unlock the next island. Bosses challenge you to name three answers in 25 seconds. Retry as often as you like.</p>
            <p>Boss wrong answers cost 3 seconds. Adventure never uses your daily attempt or changes the daily leaderboard.</p>
          </div>
        </aside>
        <div className="adv-chart">
          <nav className="adv-saga-nav" aria-label="Jump to saga">
            {ADVENTURE_SAGAS.map(s=>{
              const locked=s.number>next.saga;
              return <button type="button" key={s.number} onClick={()=>jump(s.number)} aria-pressed={chart===s.number} title={locked?`View locked saga ${s.number}`:s.name} aria-label={locked?`Saga ${s.number}: locked, view mystery map`:s.name} style={{'--saga-color':locked?'#778c8f':s.color} as CSSProperties}>
                <span>{String(s.number).padStart(2,'0')}</span><span>{locked?'???':s.name}</span>{locked?<LockKeyhole size={12}/>:profile.completed>=s.number*10&&<Check size={12}/>}</button>;
            })}
          </nav>
          {!captain&&<div className="adv-callout"><LockKeyhole size={18}/><p>Explore the sea chart. <button type="button" onClick={onAccount}>Sign in or create an account</button> to begin level 1 and save your voyage.</p></div>}
          {active&&<div className="adv-resume"><div><p className="adv-eyebrow">A VOYAGE IS IN PROGRESS</p><p>Level {active.level} · {ADVENTURE_LEVELS[active.level-1].name}</p><small>A started question&apos;s timer keeps running when you leave.</small></div><button type="button" onClick={onResume} disabled={busy}>Resume ▸</button><button type="button" onClick={onAbandon} disabled={busy} className="adv-abandon">Abandon</button></div>}
          {error&&<p role="alert" className="adv-error">{error}</p>}
          <div className="adv-map-key"><span><i className="key-current"/> Available</span><span><i className="key-cleared"/> Cleared</span><span><i className="key-locked"/> Locked</span><span><Swords size={12}/> Boss</span></div>
          {ADVENTURE_SAGAS.map(saga=>{
            const levels=ADVENTURE_LEVELS.filter(l=>l.saga===saga.number);
            const cleared=Math.max(0,Math.min(10,profile.completed-(saga.number-1)*10));
            const mystery=saga.number>next.saga;
            return <section key={saga.number} id={`adventure-saga-${saga.number}`} className={`adv-saga ${mystery?"is-mystery":""} ${next.saga===saga.number && profile.completed<100?"is-current-saga":""}`} style={{'--saga-color':mystery?'#8ab3ab':saga.color} as CSSProperties} aria-labelledby={`saga-title-${saga.number}`}>
              <div className="adv-saga-heading"><div className={`adv-saga-crest ${mystery?'is-mystery':''}`}><span className="adv-crest-art"><PixelEmblem kind={saga.emblem} size={40}/></span><span>{String(saga.number).padStart(2,'0')}</span></div><div className="adv-saga-heading-copy"><p className="adv-eyebrow">SAGA {String(saga.number).padStart(2,'0')} · LEVELS {(saga.number-1)*10+1}—{saga.number*10}</p><h2 id={`saga-title-${saga.number}`}>{mystery?'???':saga.name}</h2><p>{mystery?`Clear level ${(saga.number-1)*10} to reveal this saga.`:saga.subtitle}</p></div><span className="adv-saga-clear">{mystery?<LockKeyhole size={20}/>:cleared===10?<Trophy size={20}/>:<>{cleared}<small>/10</small></>}<small>{mystery?'LOCKED':' CLEARED'}</small></span></div>
              <div className="adv-saga-meter" role="progressbar" aria-label={`${mystery?`Saga ${saga.number}`:saga.name} levels cleared`} aria-valuemin={0} aria-valuemax={10} aria-valuenow={cleared}>{Array.from({length:10},(_,i)=><i key={i} className={i<cleared?'is-filled':''}/>)}</div>
              <div className="adv-level-grid">
                <svg className="adv-route adv-route-desktop" viewBox="0 0 1000 360" preserveAspectRatio="none" aria-hidden="true"><path d="M100 82H900V262H100"/></svg>
                <svg className="adv-route adv-route-mobile" viewBox="0 0 500 900" preserveAspectRatio="none" aria-hidden="true"><path d="M125 82H375V262H125V442H375V622H125V802H375"/></svg>
                {levels.map((level,index)=>{
                  const locked=level.number>profile.unlockedThrough, done=level.number<=profile.completed;
                  const current=level.number===next.number&&!done&&!locked;
                  const row=Math.floor(index/5),col=row%2===0?index%5:4-index%5;
                  const mobileRow=Math.floor(index/2),mobileCol=mobileRow%2===0?index%2:1-index%2;
                  return <button type="button" key={level.number} id={`adventure-level-${level.number}`} data-level={level.number} data-state={locked?'locked':done?'cleared':'available'} data-current={current||undefined}
                    disabled={locked||busy} onClick={()=>onSelect(level.number)} title={mystery?`Level ${level.number}: locked`:locked?`Clear level ${level.number-1} to unlock`:level.name}
                    aria-label={mystery?`Level ${level.number}: unknown, locked.`:`Level ${level.number}: ${level.name}. ${locked?'Locked':done?'Cleared, replay available':'Available'}. ${level.boss?"Name three answers in 25 seconds":`Target ${level.target} points`}.`}
                    className={`adv-level ${level.boss&&!mystery?'adv-boss':''} ${mystery?'is-mystery':''}`}
                    style={{'--col':col+1,'--row':row+1,'--mcol':mobileCol+1,'--mrow':mobileRow+1} as CSSProperties}>
                    <span className="adv-level-art"><span className="adv-island-ring" aria-hidden="true"/><span className="adv-island-figure"><IslandArt arc={level.arc}/></span>{mystery&&<span className="adv-mystery-mark" aria-hidden="true">?</span>}<span className="adv-level-status">{locked?<LockKeyhole size={12}/>:done?<Check size={14}/>:<Anchor size={14}/>}</span></span>
                    <span className="adv-level-number">{level.boss&&!mystery&&<Swords size={12}/>} LEVEL {String(level.number).padStart(2,'0')}</span>
                    <span className="adv-level-name">{mystery?"???":level.number===100?"Pirate King Final":level.boss?"Boss Challenge":level.name}</span>
                    <span className="adv-level-flag">{current?"✦ NEXT STOP":done?"✓ CLEARED":locked?"LOCKED":level.boss?"⚔ BOSS":"AVAILABLE"}</span>
                    <span className="adv-level-score">{done?(level.boss?'Boss cleared':`Best ${best.get(level.number)??0} / 700`):locked?'Uncharted':level.boss?'Name 3 in 25s':`Target ${level.target} pts`}</span>
                  </button>;
                })}
              </div>
              <div className="adv-saga-footer"><span>⚑ {mystery?`Clear level ${(saga.number-1)*10} to reveal this saga`:cleared===10?"✓ Saga badge earned":`Clear level ${saga.number*10} to earn this saga's badge`}</span></div>
            </section>;
          })}
          <footer className="adv-map-footer"><Anchor size={20}/><p>The journey is the treasure.</p><span>Laugh Tale is a fan-imagined destination; its full canonical appearance remains unrevealed.</span><Link href="/" onClick={playClick}>← Return to the daily voyage</Link></footer>
        </div>
      </div>
    </div>
  </main>;
}
