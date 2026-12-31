// Run with Node 24 from the project root. No network, game accounts or audio files.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {test} = require('node:test');
const {stripTypeScriptTypes} = require('node:module');
const read = path => fs.readFileSync(path,'utf8');
const bridge = read('public/arena/audio-session.js');
function world(parent, prefixed=false, install=true) {
  const document = Object.assign(new EventTarget(), {
    currentScript: {hasAttribute: () => !!parent}, hidden:false,
  });
  const observers = new Set();
  const window = Object.assign(new EventTarget(), {
    parent, document, location:{pathname:'/ranked'}, contexts:[], observers,
    setTimeout(fn){this.expire=fn}, clearTimeout(){this.expire=null},
    frameElement: parent && {isConnected:true, ownerDocument:parent.document,parentNode:parent.document},
  });
  class Context extends EventTarget {
    constructor() {
      super(); this.state='suspended'; this.outputLatency=.01; this.sampleRate=48000;
      this.currentTime=0; this.destination={}; this.started=0; this.resumes=0;
      this.allowed=window.active; window.contexts.push(this);
    }
    stateTo(s){this.state=s;this.dispatchEvent(new Event('statechange'))}
    async resume(){
      this.resumes++;
      if(this.state==='closed') throw Error('closed');
      if(this.allowed || window.active){this.allowed=true;this.stateTo('running')}
    }
    async close(){this.stateTo('closed')}
    createBuffer(){return {}}
    decodeAudioData(){return Promise.resolve({duration:8})}
    createGain(){
      const param=()=>({value:1,setTargetAtTime(v){this.value=v}});
      return {connect:n=>n,disconnect(){},gain:param(),frequency:param(),threshold:param(),ratio:param(),
        attack:param(),release:param(),knee:param(),playbackRate:param(),start:()=>this.started++,stop(){}};
    }
    createAnalyser(){return this.createGain()}
    createBufferSource(){return this.createGain()}
    createDynamicsCompressor(){return this.createGain()}
    createBiquadFilter(){return this.createGain()}
  }
  window[prefixed?'webkitAudioContext':'AudioContext']=Context;
  window.parent ||= window;
  const env=vm.createContext({window, document,requestAnimationFrame:fn=>fn(),Ve:(o,k,v)=>o[k]=v,
    MutationObserver:class {constructor(cb){this.cb=cb} observe(){observers.add(this.cb)} disconnect(){observers.delete(this.cb)}},
    localStorage:{getItem:()=>null,setItem(){}}
  });
  window.run=code=>vm.runInContext(code,env);
  if(install)window.run(bridge);
  window.gesture=(kind='click')=>{
    window.active=true;
    const event=new Event(kind);Object.defineProperty(event,'isTrusted',{value:true});
    window.dispatchEvent(event);window.active=false;
  };
  return window;
}
function engine(w,name) {
  const source=read('public/arena/'+name+'.js');
  const start=source.indexOf('async start(){if(this.ctx)');
  const a=source.lastIndexOf('class{constructor(',start);
  const b=source.indexOf('this.ctx=null}}',start);
  assert(a>0 && b>start);
  const Audio=w.run('('+source.slice(a,b+'this.ctx=null}}'.length)+')');
  return new Audio(async()=>new ArrayBuffer(8),{music:{m1:[5,100]},sfx:{tick:[0,.1]}},{},['m1']);
}
test('control reproduces the blocked context after a lobby click',async()=>{
  const host=world(null,false,false);host.gesture();
  const child=world(host,false,false);const audio=engine(child,'roulette');
  await audio.start();assert.equal(audio.ctx.state,'suspended');
});
for(const name of ['davy-back','roulette','raid','showdown','voyage']){
  test(name+' delayed start, mute, interrupted return, repeated visits and teardown',async()=>{
    const html=read('public/arena/'+name+'.html');
    assert(html.includes('data-arena') && html.indexOf('audio-session.js')<html.indexOf('/arena/'+name+'.js'));
    const host=world(null,name==='raid');
    for(const event of ['click','touchend','keydown']){
      host.gesture(event);
      const reserved=host.contexts.at(-1);
      const child=world(host,name==='raid');
      const audio=engine(child,name);
      audio.mute(true);
      await audio.start();await audio.all;
      assert.equal(audio.ctx,reserved);assert.equal(audio.ctx.state,'running');
      const prior=reserved.started;
      audio.music('m1');audio.play('tick');assert.equal(reserved.started,prior+2);
      assert.equal(audio.out.gain.value,0);
      host.document.hidden=child.document.hidden=true;reserved.stateTo('interrupted');
      assert.equal(reserved.state,'interrupted');
      host.document.hidden=child.document.hidden=false;
      host.document.dispatchEvent(new Event('visibilitychange'));
      assert.equal(reserved.state,'running');assert.equal(audio.out.gain.value,0);
      audio.mute(false);assert(audio.out.gain.value>0);
      for(const evt of ['focus','pageshow']){
        reserved.state='suspended';child.dispatchEvent(new Event(evt));assert.equal(reserved.state,'running');
      }
      reserved.stateTo('interrupted');assert.equal(reserved.state,'running');
      assert.equal(reserved.started,prior+2);
      child.dispatchEvent(Object.assign(new Event('pagehide'),{persisted:true}));
      assert.equal(reserved.state,'running');
      if(event==='touchend')audio.stop();
      child.frameElement.isConnected=false;host.observers.forEach(f=>f());
      assert.equal(reserved.state,'closed');assert.equal(host.observers.size,0);
    }
  });
}
test('shared lobby and Classic output resumes without unmuting',()=>{
  const host=world(null,false,false);
  const code=read('src/lib/sound.ts').split('/** Exposes the post-compressor')[0]
    .replace(/import type .*;/g,'').replaceAll('export function','function');
  host.active=true;
  const api=host.run(stripTypeScriptTypes(code)+';({getAudio,setMuted})');
  const {ctx,out}=api.getAudio();host.active=false;
  api.setMuted(true);host.document.hidden=true;ctx.stateTo('interrupted');
  host.document.hidden=false;host.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(ctx.state,'running');assert.equal(out.gain.value,0);
  api.setMuted(false);assert(out.gain.value>0);
});
test('a game already mounted before a gesture also wakes from the parent',async()=>{
  const parent=world(null);
  const child=world(parent);
  const audio=engine(child,'roulette');
  await audio.start();
  assert.equal(audio.ctx.state,'suspended');
  parent.gesture('keydown');
  assert.equal(audio.ctx.state,'running');
  assert.equal(parent.contexts.length,1);
});
test('a standalone game can recover when there is no host',async()=>{
  const child=world({document:{}});
  const audio=engine(child,'davy-back');
  await audio.start();
  child.gesture('touchend');
  assert.equal(audio.ctx.state,'running');
  child.dispatchEvent(Object.assign(new Event('pagehide'),{persisted:false}));
  assert.equal(audio.ctx.state,'closed');
});
test('unrelated pages and saved mute do not reserve audio, idle reservations expire',()=>{
  const host=world(null);
  host.location.pathname='/privacy';
  host.gesture();assert.equal(host.contexts.length,0);
  host.location.pathname='/adventure';
  host.run('localStorage.getItem=()=>"1"');
  host.gesture();assert.equal(host.contexts.length,0);
  host.run('localStorage.getItem=()=>{throw Error("disabled")}');
  host.gesture();host.gesture();
  assert.equal(host.contexts.length,1);
  host.expire();assert.equal(host.contexts[0].state,'closed');
  host.gesture();assert.equal(host.contexts.length,2);
  const child=world(host);
  const ctx=new child.AudioContext({latencyHint:'interactive'});
  assert.equal(host.expire,null);assert.equal(ctx.state,'running');
});
test('two overlapping frames cannot close each other or the lobby',()=>{
  const host=world(null);const lobby=new host.AudioContext();
  host.gesture();
  const a=world(host),b=world(host);
  const first=new a.AudioContext({latencyHint:'interactive'});
  const second=new b.AudioContext({latencyHint:'interactive'});
  assert.notEqual(first,second);
  a.frameElement.isConnected=false;host.observers.forEach(f=>f());
  assert.equal(first.state,'closed');assert.notEqual(second.state,'closed');
  host.gesture();assert.equal(second.state,'running');
  b.frameElement.isConnected=false;host.observers.forEach(f=>f());
  assert.equal(second.state,'closed');assert.notEqual(lobby.state,'closed');
  assert.equal(host.observers.size,0);
});
test('a rejected resume can retry on the next gesture without duplicate playback',async()=>{
  const host=world(null);host.gesture();
  const ctx=host.contexts[0],resume=ctx.resume;
  ctx.resume=async()=>{throw Error('temporarily blocked')};
  ctx.stateTo('interrupted');await Promise.resolve();
  assert.equal(ctx.state,'interrupted');
  ctx.resume=resume;host.gesture();
  assert.equal(ctx.state,'running');assert.equal(ctx.started,1);
});
