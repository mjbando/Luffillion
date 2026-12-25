import { answerFreeHint } from "@/lib/question-hint";
import { randomInt, randomUUID } from "node:crypto";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { accounts, achievementUnlocks, adventureAttempts, adventureClears, adventureProgress } from "@/db/schema";
import { ADVENTURE_POINTS, ADVENTURE_QUESTIONS, ADVENTURE_SECONDS, ADVENTURE_SAGAS, ARC_NAMES, adventureLevel } from "@/data/adventure/levels";
import { adventureFact, answerAdventure, levelQuestions, suggestAdventure } from "@/data/adventure/questions";
import { bossQuestionsForLevel, bossQuestion } from "@/data/adventure/boss-questions";
import { acceptGuess, suggestGuess } from "@/lib/daily";
import type { Question } from "@/data/questions";
import { RequestProblem } from "./account-server";
import { COINS_PER_ADVENTURE_LEVEL } from "./coins";
import { creditCoins } from "./currency-server";
import { LAUGH_TALE_BADGE, LAUGH_TALE_LEVEL } from "./laugh-tale";
import { creditXp, ensureBattlePassTables, invalidateCosmeticCache } from "./battle-pass-server";
import { rollMysteryBoxReward } from "./mystery-box-server";
import type { MysteryBoxRoll } from "@/data/battle-pass";
import { XP_ADVENTURE_CLEAR, XP_ADVENTURE_PLAYED } from "@/data/battle-pass";
import type { AdventureAttemptView, AdventureProfile, AdventureRecap, AdventureResponse, AdventureState } from "./adventure-types";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Attempt = typeof adventureAttempts.$inferSelect;
const duration = ADVENTURE_SECONDS * 1000;
const isUUID = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value);
const isBossRun = (state:AdventureState) => Boolean(bossQuestion(state.questionIds[0]));
const bossMatchQuestion = (id:string):Question => {
  const q=bossQuestion(id)!;
  return {id:q.id,prompt:q.prompt,hint:'',tiers:{common:q.entries,uncommon:[],rare:[],epic:[],luffillion:[]}};
};
const roundDeadline = (round:AdventureState['rounds'][number]) => round.startedAt+duration-(round.penaltyMs??0);
export function adventureScore(state: AdventureState) { return isBossRun(state) ? (state.rounds[0]?.bossAnswers?.length??0)*ADVENTURE_POINTS : Object.values(state.rounds).filter(r=>r.status==="solved").length * ADVENTURE_POINTS; }

export function emptyAdventureProfile(): AdventureProfile {
  return { completed:0,unlockedThrough:1,clears:[],
    badges:ADVENTURE_SAGAS.map(s=>({saga:s.number,name:`${s.name} Conqueror`,earned:false,emblem:s.emblem,atLevel:s.number*10})),
    ultimate:{id:"adventure-pirate-king",title:"Pirate King",earned:false} };
}
async function profileFor(tx: Tx, accountId: string): Promise<AdventureProfile> {
  const [saved] = await tx.select().from(adventureProgress).where(eq(adventureProgress.accountId, accountId)).limit(1);
  const clears = await tx.select().from(adventureClears).where(eq(adventureClears.accountId, accountId)).orderBy(asc(adventureClears.level));
  const completed = saved?.completed ?? 0;
  return { completed,unlockedThrough:Math.min(100,completed+1),
    clears:clears.map(c=>({level:c.level,bestScore:c.bestScore,completedAt:c.clearedAt.toISOString()})),
    badges:ADVENTURE_SAGAS.map(s=>({saga:s.number,name:`${s.name} Conqueror`,earned:completed>=s.number*10,emblem:s.emblem,atLevel:s.number*10})),
    ultimate:{id:"adventure-pirate-king",title:"Pirate King",earned:completed===100} };
}
function recap(attempt: Attempt, index: number): AdventureRecap {
  const fact=adventureFact(attempt.state.questionIds[index]);
  const r=attempt.state.rounds[index];
  return { depth:fact.depth,prompt:fact.prompt,answer:r?.answer??null,correct:r?.status==="solved",points:r?.status==="solved"?ADVENTURE_POINTS:0,attempts:r?.attempts??0,
    accepted:fact.answers.split('|').map(a=>a.trim()) };
}
function serialize(attempt: Attempt | undefined | null): AdventureAttemptView | null {
  if (!attempt) return null;
  const {state,status}=attempt;
  if(isBossRun(state)) {
    const q=bossQuestion(state.questionIds[0])!, r=state.rounds[0], answers=r?.bossAnswers??[];
    return {id:attempt.id,level:attempt.level,status,cursor:state.cursor,score:adventureScore(state),correct:answers.length,
      bossMode:true,bossAnswers:answers,deadline:status==='active'&&r?roundDeadline(r):null,
      question:status==='active'&&r?{id:q.id,prompt:q.prompt,hint:'Give three different answers.',depth:q.depth}:null,
      outcomes:Array.from({length:3},(_,i)=>i<answers.length?'solved':status==='failed'?'expired':null),lastResult:null,
      recap:status==='passed'||status==='failed'?[{depth:q.depth,prompt:q.prompt,answer:answers.join(', ')||null,accepted:q.entries.map(e=>e.split('|')[0]),correct:status==='passed',points:adventureScore(state),attempts:r?.attempts??0}]:null};
  }
  const r=state.rounds[state.cursor];
  const fact=status==="active" && r?.startedAt ? adventureFact(state.questionIds[state.cursor]) : null;
  const last=state.cursor>0 ? recap(attempt,state.cursor-1) : null;
  // Answers to future questions never leave the server before a completed attempt.
  return { id:attempt.id,level:attempt.level,status,cursor:state.cursor,score:adventureScore(state),correct:adventureScore(state)/ADVENTURE_POINTS,
    deadline:fact && r ? r.startedAt+duration : null,
    question:fact?{id:fact.id,prompt:fact.prompt,hint:answerFreeHint(`From ${ARC_NAMES[fact.arc]}. Full names and common aliases are accepted.`, fact.answers.split("|")),depth:fact.depth}:null,
    outcomes:Array.from({length:ADVENTURE_QUESTIONS},(_,i)=>state.rounds[i]?.status??null),
    lastResult:fact?null:last,
    recap:status==="passed"||status==="failed" ? state.questionIds.map((_,i)=>recap(attempt,i)) : null };
}
async function writeAttempt(tx: Tx, attempt: Attempt): Promise<Attempt> {
  const level=adventureLevel(attempt.level)!;
  if (attempt.status==="active" && attempt.state.cursor===(isBossRun(attempt.state)?1:ADVENTURE_QUESTIONS)) {
    // Existing seven-question boss attempts keep their original target.
    const target=level.boss&&!isBossRun(attempt.state)?Math.min(700,(level.number<=20?400:level.number<=60?500:600)+100):level.target;
    attempt.status=adventureScore(attempt.state)>=target?"passed":"failed";
    if (attempt.status==="passed") {
      const [profile]=await tx.select().from(adventureProgress).where(eq(adventureProgress.accountId,attempt.accountId)).limit(1);
      const completed=profile?.completed??0;
      if (attempt.level>completed+1) throw new RequestProblem(403,"Complete the earlier levels first.");
      await tx.insert(adventureClears).values({accountId:attempt.accountId,level:attempt.level,bestScore:adventureScore(attempt.state)})
        .onConflictDoUpdate({target:[adventureClears.accountId,adventureClears.level],set:{bestScore:sql`greatest(${adventureClears.bestScore}, ${adventureScore(attempt.state)})`}});
      // Award once per boss, inside the same transaction as progress and other rewards.
      if(attempt.level%10===0) await tx.execute(sql`INSERT INTO adventure_mystery_boxes (account_id,level) VALUES (${attempt.accountId},${attempt.level}) ON CONFLICT DO NOTHING`);
      // Keyed by level, so replaying a cleared level never pays out again.
      await creditCoins(tx, attempt.accountId, { source: "adventure", ref: String(attempt.level), amount: COINS_PER_ADVENTURE_LEVEL });
      await creditXp(tx, attempt.accountId, { source: "adventure", ref: String(attempt.level), amount: XP_ADVENTURE_CLEAR }, true);
      await tx.insert(adventureProgress).values({accountId:attempt.accountId,completed:Math.max(completed,attempt.level)})
        .onConflictDoUpdate({target:adventureProgress.accountId,set:{completed:Math.max(completed,attempt.level),updatedAt:new Date()}});
      // The last island: a badge next to their name, kept for good.
      if (attempt.level===LAUGH_TALE_LEVEL) {
        await tx.insert(achievementUnlocks).values({accountId:attempt.accountId,achievementId:LAUGH_TALE_BADGE}).onConflictDoNothing();
        invalidateCosmeticCache(attempt.accountId);
      }
    }
    // A completed, nonempty attempt earns play XP whether or not it was cleared;
    // the clear bonus above is still once per level.
    if (adventureScore(attempt.state) > 0) {
      await creditXp(tx, attempt.accountId, { source: "adventure_play", ref: attempt.id, amount: XP_ADVENTURE_PLAYED }, true);
    }
  }
  const [saved]=await tx.update(adventureAttempts).set({state:attempt.state,status:attempt.status,updatedAt:new Date()}).where(eq(adventureAttempts.id,attempt.id)).returning();
  return saved;
}
// An unfinished boss from the old seven-question format must not resume under
// rules that no longer exist. Completed attempts remain unchanged for history.
async function upgradeActiveBoss(tx:Tx, attempt:Attempt):Promise<Attempt> {
  if(attempt.status!=="active" || !adventureLevel(attempt.level)?.boss || isBossRun(attempt.state)) return attempt;
  const options=bossQuestionsForLevel(attempt.level);
  attempt.state={questionIds:[options[randomInt(options.length)].id],cursor:0,rounds:{}};
  return writeAttempt(tx,attempt);
}
async function expire(tx: Tx, attempt: Attempt): Promise<Attempt> {
  attempt=await upgradeActiveBoss(tx,attempt);
  const r=attempt.state.rounds[attempt.state.cursor];
  if (attempt.status!=="active" || !r || r.status || Date.now()<roundDeadline(r)) return attempt;
  r.status="expired";r.resolvedAt=Date.now();attempt.state.cursor++;
  return writeAttempt(tx,attempt);
}
async function lockedCaptain(tx: Tx, accountId: string) {
  const [account]=await tx.select({id:accounts.id}).from(accounts).where(eq(accounts.id,accountId)).for("update");
  if (!account) throw new RequestProblem(401,"Sign in again to continue your adventure.");
}
async function ownedAttempt(tx: Tx, accountId: string, id: unknown): Promise<Attempt> {
  if (!isUUID(id)) throw new RequestProblem(400,"Choose an active level attempt.");
  const [row]=await tx.select().from(adventureAttempts).where(and(eq(adventureAttempts.id,id),eq(adventureAttempts.accountId,accountId))).limit(1);
  if (!row) throw new RequestProblem(404,"This attempt is not in your Captain's Log.");
  return row;
}

export async function readAdventure(accountId: string | null, attemptId?: string | null) {
  if (!accountId) {
    if (attemptId) throw new RequestProblem(401,"Sign in to resume your level.");
    return {profile:emptyAdventureProfile(),attempt:null};
  }
  const attemptQuery = attemptId
    ? ownedAttempt(db as unknown as Tx, accountId, attemptId)
    : db.select().from(adventureAttempts)
        .where(and(eq(adventureAttempts.accountId, accountId), eq(adventureAttempts.status, "active")))
        .orderBy(desc(adventureAttempts.createdAt))
        .limit(1)
        .then((rows) => rows[0]);
  const [rawAttempt, [saved], clears] = await Promise.all([
    attemptQuery,
    db.select().from(adventureProgress).where(eq(adventureProgress.accountId, accountId)).limit(1),
    db.select().from(adventureClears).where(eq(adventureClears.accountId, accountId)).orderBy(asc(adventureClears.level)),
  ]);
  const r = rawAttempt?.state.rounds[rawAttempt.state.cursor];
  const needsExpire = Boolean(rawAttempt && rawAttempt.status === "active" && r && !r.status && Date.now() >= roundDeadline(r));
  const needsBossUpgrade=Boolean(rawAttempt && rawAttempt.status==='active' && adventureLevel(rawAttempt.level)?.boss && !isBossRun(rawAttempt.state));
  if (needsExpire || needsBossUpgrade) {
    await ensureBattlePassTables();
    return db.transaction(async tx=>{
      await lockedCaptain(tx,accountId);
      let attempt: Attempt | undefined;
      if (attemptId) attempt=await ownedAttempt(tx,accountId,attemptId);
      else [attempt]=await tx.select().from(adventureAttempts).where(and(eq(adventureAttempts.accountId,accountId),eq(adventureAttempts.status,"active"))).orderBy(desc(adventureAttempts.createdAt)).limit(1);
      if (attempt) attempt=await expire(tx,attempt);
      return {profile:await profileFor(tx,accountId),attempt:serialize(attempt)};
    });
  }
  const completed = saved?.completed ?? 0;
  const profile: AdventureProfile = {
    completed,
    unlockedThrough: Math.min(100, completed + 1),
    clears: clears.map(c => ({ level: c.level, bestScore: c.bestScore, completedAt: c.clearedAt.toISOString() })),
    badges: ADVENTURE_SAGAS.map(s => ({ saga: s.number, name: `${s.name} Conqueror`, earned: completed >= s.number * 10, emblem: s.emblem, atLevel: s.number * 10 })),
    ultimate: { id: "adventure-pirate-king", title: "Pirate King", earned: completed === 100 },
  };
  return { profile, attempt: serialize(rawAttempt) };
}

/** Backfill prior saga clears lazily; the unique key keeps retries and replays safe. */
export async function pendingAdventureMystery(accountId:string, completed:number) {
  await ensureBattlePassTables();
  await db.execute(sql`INSERT INTO adventure_mystery_boxes (account_id,level)
    SELECT account_id, level FROM adventure_clears
    WHERE account_id=${accountId}::uuid AND level BETWEEN 10 AND ${Math.min(completed,100)}
      AND level % 10 = 0
    ON CONFLICT DO NOTHING`);
  const result=await db.execute<{level:number;reward:MysteryBoxRoll|null}>(sql`
    SELECT level,reward FROM adventure_mystery_boxes WHERE account_id=${accountId} AND revealed_at IS NULL ORDER BY level LIMIT 1`);
  return result.rows[0]??null;
}

/** Roll and acknowledge separately so refreshes show the same reward without paying twice. */
export async function adventureMysteryAction(accountId:string, action:'open_mystery'|'ack_mystery', level:unknown) {
  if(!Number.isInteger(level)||Number(level)<10||Number(level)>100||Number(level)%10!==0) throw new RequestProblem(400,'Choose a valid saga reward.');
  await ensureBattlePassTables();
  return db.transaction(async tx=>{
    await lockedCaptain(tx,accountId);
    const rows=await tx.execute<{reward:MysteryBoxRoll|null;revealed_at:Date|null}>(sql`
      SELECT reward,revealed_at FROM adventure_mystery_boxes WHERE account_id=${accountId} AND level=${Number(level)} FOR UPDATE`);
    const box=rows.rows[0];
    if(!box) throw new RequestProblem(404,'This Mystery Box has not been earned.');
    if(box.revealed_at) return;
    if(action==='open_mystery' && !box.reward) {
      const reward=await rollMysteryBoxReward(tx,accountId,`adv:${Number(level)}`);
      await tx.execute(sql`UPDATE adventure_mystery_boxes SET reward=${JSON.stringify(reward)}::jsonb WHERE account_id=${accountId} AND level=${Number(level)}`);
    }
    if(action==='ack_mystery') {
      if(!box.reward) throw new RequestProblem(409,'Open the Mystery Box first.');
      await tx.execute(sql`UPDATE adventure_mystery_boxes SET revealed_at=now() WHERE account_id=${accountId} AND level=${Number(level)}`);
    }
  });
}

export async function adventureAction(accountId: string, body: Record<string,unknown>) {
  await ensureBattlePassTables();
  return db.transaction(async tx=>{
    await lockedCaptain(tx,accountId);
    if (body.action==="start") {
      const level=adventureLevel(body.level);
      if (!level) throw new RequestProblem(400,"Choose a level from 1 to 100.");
      let [active]=await tx.select().from(adventureAttempts).where(and(eq(adventureAttempts.accountId,accountId),eq(adventureAttempts.status,"active"))).limit(1);
      if (active) active=await expire(tx,active);
      const profile=await profileFor(tx,accountId);
      if (level.number>profile.unlockedThrough) throw new RequestProblem(403,`Clear level ${level.number-1} to unlock this island.`);
      if (active?.status==="active") {
        if (active.level!==level.number) throw new RequestProblem(409,`Resume or abandon level ${active.level} before starting another level.`);
        return {profile,attempt:serialize(active)};
      }
      const id=randomUUID();
      const priorAttempts=await tx.select().from(adventureAttempts).where(and(eq(adventureAttempts.accountId,accountId),eq(adventureAttempts.level,level.number))).orderBy(asc(adventureAttempts.createdAt));
      const seenOrder:string[]=[];
      for (const prior of priorAttempts) {
        prior.state.questionIds.forEach((qId,idx)=>{
          if (prior.status!=="abandoned" || prior.state.rounds[idx]?.startedAt) seenOrder.push(qId);
        });
      }
      const seenSet=new Set(seenOrder);
      let ids:string[];
      if(level.boss) {
        // Prefer unseen boss questions; if all have been seen, avoid the most recent one.
        const allBoss=bossQuestionsForLevel(level.number);
        const unseenBoss=allBoss.filter(q=>!seenSet.has(q.id));
        const lastBossId=seenOrder[seenOrder.length-1];
        const options=unseenBoss.length?unseenBoss:allBoss.filter(q=>q.id!==lastBossId);
        const pool=options.length?options:allBoss;
        ids=[pool[randomInt(pool.length)].id];
      } else {
        const selected=levelQuestions(level,id,seenSet,seenOrder);
        if (selected.length!==ADVENTURE_QUESTIONS) throw new RequestProblem(500,"This level's question chart is incomplete.");
        ids=selected.map(q=>q.id);
      }
      const [created]=await tx.insert(adventureAttempts).values({id,accountId,level:level.number,state:{questionIds:ids,cursor:0,rounds:{}}}).returning();
      return {profile,attempt:serialize(created)};
    }
    if (!["begin","guess","timeout","abandon"].includes(String(body.action))) throw new RequestProblem(400,"Unknown adventure action.");
    let attempt=await ownedAttempt(tx,accountId,body.attemptId);
    const previous=attempt.state.cursor;
    attempt=await expire(tx,attempt);
    let feedback: AdventureResponse["feedback"];
    if (body.action==="abandon" && attempt.status==="active") {
      attempt.status="abandoned";attempt=await writeAttempt(tx,attempt);
    } else if (attempt.status==="active" && previous===attempt.state.cursor && body.cursor===attempt.state.cursor) {
      const cursor=attempt.state.cursor;
      const round=attempt.state.rounds[cursor];
      if (body.action==="begin") {
        if (!round) { attempt.state.rounds[cursor]={startedAt:Date.now(),attempts:0};attempt=await writeAttempt(tx,attempt); }
      } else if (body.action==="guess") {
        if (!round) throw new RequestProblem(409,"Press Set Sail before answering.");
        if (typeof body.guess!=="string" || !body.guess.trim() || body.guess.length>256) throw new RequestProblem(400,"Type one answer (up to 256 characters).");
        round.attempts++;
        if(isBossRun(attempt.state)) {
          const q=bossMatchQuestion(attempt.state.questionIds[0]);
          const match=acceptGuess(q,body.guess.trim());
          const answers=round.bossAnswers??(round.bossAnswers=[]);
          if(match && answers.includes(match.name)) feedback={kind:"duplicate"};
          else if(match) {
            answers.push(match.name);feedback={kind:"correct"};
            if(answers.length===3) {round.status="solved";round.resolvedAt=Date.now();attempt.state.cursor++;}
          } else {
            round.penaltyMs=(round.penaltyMs??0)+3000;
            feedback={kind:"wrong",suggestion:suggestGuess(q,body.guess)};
          }
        } else {
          const fact=adventureFact(attempt.state.questionIds[cursor]);
          const match=answerAdventure(fact,body.guess.trim());
          if (match) {round.status="solved";round.answer=match.name;round.resolvedAt=Date.now();attempt.state.cursor++;feedback={kind:"correct"};}
          else feedback={kind:"wrong",suggestion:suggestAdventure(fact,body.guess)};
        }
        attempt=await writeAttempt(tx,attempt);
        attempt=await expire(tx,attempt);
      }
    }
    if (previous!==attempt.state.cursor && attempt.state.rounds[previous]?.status==="expired") feedback={kind:"expired"};
    return {profile:await profileFor(tx,accountId),attempt:serialize(attempt),feedback};
  });
}
