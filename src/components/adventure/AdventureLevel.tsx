"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, Flag, Swords, Volume2, VolumeX } from "lucide-react";
import AdventureBackdrop from "./AdventureBackdrop";
import { LaughTaleMedallion } from "../ranked/LaughTaleBadge";
import HintTokenButton from "../HintTokenButton";
import { portraitSprite } from "../pixel/runners";
import { spriteDataUrl } from "../pixel/sprite-image";
import { ADVENTURE_LEVELS, ADVENTURE_MAX, ADVENTURE_POINTS, ADVENTURE_QUESTIONS, ADVENTURE_SECONDS, ADVENTURE_SAGAS } from "@/data/adventure/levels";
import type { AdventureAction, AdventureResponse } from "@/lib/adventure-types";
import { characterById, type CharacterId } from "@/data/playable-characters";
import { playAchievement, playClick, playNext, playPull, playSetSail, playTick, playTimeout, playWrong, startRunSound } from "@/lib/sound";

function Runner({characterId,moving}:{characterId:CharacterId;moving:boolean}){
  const [time,setTime]=useState(0);
  useEffect(()=>{if(!moving)return;const id=setInterval(()=>setTime(t=>t+110),110);return()=>clearInterval(id);},[moving]);
  const sprite=portraitSprite(characterId,moving,time);
  const k=sprite.scale??1,box=32*k;
  return <svg viewBox={`0 0 ${box} ${box}`} width="100" height="100" shapeRendering="crispEdges" aria-hidden="true" overflow="visible"><image href={spriteDataUrl(sprite)} x={Math.floor((box-sprite.width)/2)} y={box-k-sprite.height+(sprite.bleed??0)} width={sprite.width} height={sprite.height} style={{imageRendering:"pixelated"}}/></svg>;
}

export default function AdventureLevel({data,busy,error,muted,onMute,onMap,onAction,onSelect,onHintUsed}:{
  data:AdventureResponse;busy:boolean;error:string;muted:boolean;onMute:()=>void;onMap:()=>void;
  onAction:(action:AdventureAction,guess?:string)=>Promise<void>;onSelect:(level:number)=>void;
  /** Called after a Hint Token is spent so the parent refetches the token count. */
  onHintUsed?:(remaining:number)=>void;
}){
  const attempt=data.attempt!;
  const level=ADVENTURE_LEVELS[attempt.level-1],saga=ADVENTURE_SAGAS[level.saga-1];
  const done=attempt.status!=="active",passed=attempt.status==="passed",boss=Boolean(attempt.bossMode);
  const [guess,setGuess]=useState('');
  const [timer,setTimer]=useState<{deadline:number;remaining:number}|null>(null);
  const [moving,setMoving]=useState(false);
  const input=useRef<HTMLInputElement>(null);
  const lastEffect=useRef(''),lastTick=useRef(''),expiring=useRef(false);
  const runTimer=useRef<ReturnType<typeof setTimeout>|null>(null),stopSteps=useRef<(()=>void)|null>(null);
  useEffect(()=>()=>{if(runTimer.current)clearTimeout(runTimer.current);stopSteps.current?.();},[]);
  useEffect(()=>{
    const deadline=attempt.deadline;
    if(!deadline)return;
    const server=data.serverNow,started=performance.now();
    const tick=()=>setTimer({deadline,remaining:Math.min(ADVENTURE_SECONDS,Math.max(0,Math.ceil((deadline-(server+performance.now()-started))/1000)))});
    const id=setInterval(tick,100);
    return()=>clearInterval(id);
  },[data.serverNow,attempt.deadline]);
  // A newly started question must never inherit the previous question's timer.
  const remaining=attempt.deadline ? (timer?.deadline===attempt.deadline?timer.remaining:Math.min(ADVENTURE_SECONDS,Math.max(0,Math.ceil((attempt.deadline-data.serverNow)/1000)))) : ADVENTURE_SECONDS;
  const questionId=attempt.question?.id;
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{setGuess('');if(questionId)input.current?.focus();});
    return()=>cancelAnimationFrame(frame);
  },[attempt.id,attempt.cursor,questionId]);
  useEffect(()=>{
    if(!attempt.question||remaining>0||busy||expiring.current)return;
    expiring.current=true;
    void onAction('timeout').finally(()=>{expiring.current=false;});
  },[attempt.question,remaining,busy,onAction]);
  useEffect(()=>{
    if(!attempt.question||remaining>5||remaining<1)return;
    const key=`${attempt.id}:${attempt.cursor}:${remaining}`;
    if(lastTick.current!==key){lastTick.current=key;playTick(remaining<=3);}
  },[remaining,attempt.id,attempt.cursor,attempt.question]);
  useEffect(()=>{
    const key=`${attempt.id}:${attempt.cursor}:${data.feedback?.kind}:${data.serverNow}`;
    if(!data.feedback||lastEffect.current===key)return;
    lastEffect.current=key;
    if(data.feedback.kind==='correct'){
      const depth=attempt.lastResult?.depth??1;
      const tier=depth>=5?'epic':depth>=3?'rare':'uncommon';
      // Never let the final boss fanfare overlap the saga/box sequence.
      if(!(level.boss && passed)) playPull(tier);
      const frame=requestAnimationFrame(()=>setMoving(true));
      if(runTimer.current)clearTimeout(runTimer.current);
      stopSteps.current?.();
      const stop=startRunSound(tier);stopSteps.current=stop;
      runTimer.current=setTimeout(()=>{stop();setMoving(false);if(passed&&!level.boss)playAchievement();},1200);
      return()=>cancelAnimationFrame(frame);
    }
    if(data.feedback.kind==='wrong')playWrong();
    if(data.feedback.kind==='expired')playTimeout();
  },[data.feedback,data.serverNow,attempt.id,attempt.cursor,attempt.lastResult?.depth,passed,level.boss]);

  const suggestion=data.feedback?.kind==='wrong'?data.feedback.suggestion??null:null;
  const [missed,setMissed]=useState('');
  function takeSuggestion(){if(!suggestion||busy)return;playClick();void onAction('guess',suggestion);setGuess('');}
  function submit(e:FormEvent){
    e.preventDefault();if(busy)return;
    const typed=guess.trim();
    // Pressing Enter again takes the "did you mean" answer.
    if(suggestion&&(!typed||typed.toLowerCase()===missed.toLowerCase()))return takeSuggestion();
    if(!typed)return;
    playClick();setMissed(typed);void onAction('guess',typed);setGuess('');
  }
  const last=attempt.lastResult;
  return <main className={`adv-play adv-play-saga-${level.saga}`} style={{'--saga-color':saga.color} as CSSProperties}>
    <AdventureBackdrop saga={level.saga}/>
    <header className="adv-play-header"><button type="button" onClick={()=>{playClick();onMap();}}><ArrowLeft size={16}/> Island map</button><span>ADVENTURE · LEVEL {level.number}</span><button type="button" onClick={onMute} aria-label={muted?'Unmute sound effects':'Mute sound effects'}>{muted?<VolumeX size={18}/>:<Volume2 size={18}/>}</button></header>
    <section className="adv-play-hud"><div><p className="adv-eyebrow">{level.boss?'BOSS CHALLENGE':saga.name.toUpperCase()}</p><h1>{level.name}</h1><p>{level.difficulty}</p></div><div className="adv-play-score"><span>{boss?attempt.correct:attempt.score}<small> / {boss?3:700}</small></span><p>{boss?"ANSWERS FOUND":`TARGET ${level.target} PTS`}</p></div></section>
    <div className="adv-round-dots" aria-label="Question progress">{attempt.outcomes.map((status,i)=><span key={i} className={status==='solved'?'is-correct':status==='expired'?'is-expired':i===attempt.cursor?'is-current':''} aria-label={`Question ${i+1}: ${status??(i===attempt.cursor?'current':'not started')}`}>{status==='solved'?'✓':status==='expired'?'×':i+1}</span>)}</div>
    <section className="adv-question px-box px-scan" aria-live="polite">
      {done?<>
        <p className="adv-eyebrow">{passed?'ISLAND CLEARED':attempt.status==='abandoned'?'VOYAGE ABANDONED':'NOT QUITE THERE YET'}</p>
        <h2>{passed?(level.number===100?'You are the Pirate King!':level.boss?'Boss defeated!':'Onward, captain.'):"Another voyage awaits."}</h2>
        <p>{boss?<>{attempt.correct}/3 answers found · {passed?'Boss defeated!':'Find three before time runs out.'}</>:<>{attempt.correct}/7 correct · <strong>{attempt.score}/{ADVENTURE_MAX} points</strong> · {passed?'Target reached.':`${level.target} points needed.`}</>}</p>
        {passed&&level.number===100&&<div className="adv-earned-title"><LaughTaleMedallion size={96}/><span><small>NEW BADGE</small><strong>You reached Laugh Tale</strong><small>It now shows next to your name</small></span></div>}
        {passed&&level.boss&&<p className="adv-badge-note">✓ {saga.name} badge added to your Captain&apos;s Log.</p>}
        {passed&&level.number<100&&<p className="adv-badge-note">Level {level.number+1} · {ADVENTURE_LEVELS[level.number].name} is unlocked.</p>}
        <div className="adv-result-actions"><button type="button" className="adv-primary" disabled={busy} onClick={()=>{playNext();onSelect(passed&&level.number<100?level.number+1:level.number);}}>{passed&&level.number<100?'NEXT LEVEL ▸':'RETRY LEVEL ↻'}</button><button type="button" className="adv-secondary" onClick={()=>{playClick();onMap();}}>VIEW MAP</button></div>
        {attempt.recap&&<details className="adv-recap"><summary onClick={playClick}>{boss?'Review answers ↓':'Review all 7 answers ↓'}</summary><ol>{attempt.recap.map((r,i)=><li key={i}><p>{i+1}. {r.prompt}</p><strong className={r.correct?'text-emerald-300':'text-rose-300'}>{boss?(r.answer?`Your answers: ${r.answer}`:'No answers found'):(r.correct?`✓ ${r.answer} · +100`:'Time expired · 0 pts')}</strong><span>Accepted: {r.accepted.join(' / ')}</span></li>)}</ol></details>}
      </>:attempt.question?<>
        <p className="adv-eyebrow">{boss?'BOSS CHALLENGE · NAME THREE':`QUESTION ${attempt.cursor+1} OF 7 · ${attempt.question.depth>=5?'DEEP LORE':attempt.question.depth>=3?'STORY DETAIL':'CORE LORE'}`}</p>
        <h2>{attempt.question.prompt}</h2><p>{attempt.question.hint}</p><span className="adv-question-value">{boss?'25 SECONDS · WRONG ANSWER −3 SECONDS':'100 POINTS · UNLIMITED GUESSES UNTIL THE TIMER ENDS'}</span>
        {boss&&<div className="adv-boss-answers" aria-label="Answers found">{Array.from({length:3},(_,i)=><span key={i}>{attempt.bossAnswers?.[i]??'???'}</span>)}</div>}
        <div className="mt-2 flex justify-center">
          <HintTokenButton key={`${attempt.id}:${attempt.cursor}`} mode="adventure" tokens={data.hintTokens??0} attemptId={attempt.id} questionIndex={attempt.cursor} answered={attempt.bossAnswers} disabled={busy || remaining === 0} fillDisabled={busy || remaining === 0} onUseAnswer={answer=>{if(busy || remaining === 0)return;playClick();setGuess(answer);void onAction('guess',answer);}} onConsumed={remainingTokens=>onHintUsed?.(remainingTokens)} />
        </div>
      </>:<>
        <p className="adv-eyebrow">{last?`QUESTION ${attempt.cursor} COMPLETE`:level.boss?'PREPARE FOR THE BOSS':'YOUR NEXT ISLAND'}</p>
        {last?<><h2 className={last.correct?'text-emerald-200':'text-rose-200'}>{last.correct?'+100 points!':"Time's up."}</h2><p>{last.correct?last.answer:'No points this question. Keep sailing.'}</p></>:<><h2>{level.boss?'Ready for a real challenge?':'Ready to set sail?'}</h2><p>{boss?'Name three different answers to one question before time runs out.':<>Seven questions about this arc. Reach <strong>{level.target} points</strong> to clear the level.</>}</p><p>{boss?'25 seconds total · wrong answers cost 3 seconds.':'25 seconds per question · 100 points per correct answer.'}<br/>Your progress is saved. Retry as often as you like.</p></>}
        <button type="button" className="adv-primary" disabled={busy} onClick={()=>{last?playNext():playSetSail();void onAction('begin');}}>{busy?'READYING…':last?'NEXT QUESTION ▸':'⚓ SET SAIL ▸'}</button>
        <small>The next question stays hidden until you start its timer.</small>
      </>}
      {error&&<p role="alert" className="adv-error">{error}</p>}
    </section>
    <div className={`adv-traveler ${moving?'is-moving':''}`} style={{left:`${15+(boss?attempt.correct/3:attempt.score/ADVENTURE_MAX)*68}%`}}><Runner characterId={data.equippedCharacter} moving={moving}/><span>{characterById(data.equippedCharacter).shortName}</span></div>
    {attempt.question&&!done&&<footer className="adv-answer-bar">
      {data.feedback?.kind==='duplicate'&&<div className="adv-feedback" role="status">Already found! Try a different answer.</div>}
      {data.feedback?.kind==='wrong'&&<div className="adv-feedback" role="status">{suggestion?<button type="button" disabled={busy} onClick={takeSuggestion}>{boss?'−3 seconds! ':''}Did you mean <strong>{suggestion}</strong>? <span className="hidden sm:inline">Press Enter</span><span className="sm:hidden">Use this answer</span> ▸</button>:boss?'Not quite. −3 seconds!':"Not quite. Keep guessing—there's no penalty."}</div>}
      <form onSubmit={submit}><div className={`adv-clock ${remaining<=5?'urgent':''}`} aria-label={`${remaining} seconds remaining`}><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="24"/><circle cx="28" cy="28" r="24" style={{strokeDasharray:150.8,strokeDashoffset:150.8*(1-remaining/ADVENTURE_SECONDS)}}/></svg><span>{remaining}</span></div>
        <input ref={input} value={guess} onChange={e=>setGuess(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&e.repeat)e.preventDefault();}} maxLength={256} placeholder="Type one answer…" aria-label="Adventure answer" autoComplete="off" disabled={remaining===0}/>
        <button type="submit" disabled={busy||(!guess.trim()&&!suggestion)||remaining===0} className="adv-primary">{busy?'…':'ANSWER ▸'}</button>
      </form><p><Flag size={12}/> {boss?`${attempt.correct} / 3 answers found`:`${attempt.score} / ${level.target} points to clear`} {level.boss&&<Swords size={12}/>}</p>
    </footer>}
  </main>;
}
