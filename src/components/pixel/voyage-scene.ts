import { SAGA_SCENES, type Env } from "./sagas";
import { SAGA_FX } from "./saga-fx";

/** Draw one clipped saga strip behind the runner, leaving its landmarks room to breathe. */
export function drawVoyageScene(k: number, env: Env, x0: number, x1: number) {
  const { c } = env;
  // Give unique landmarks their actual saga bounds, rather than using a
  // repeating parallax tile that can slide into a neighboring strip.
  env = { ...env, sagaStart: x0, sagaEnd: x1 };
  const scene = SAGA_SCENES[k];
  const fx = SAGA_FX[k];
  if (fx.sky) fx.sky(env);
  else scene.sky(env);
  fx.back?.(env);
  scene.far(env);
  fx.mid?.(env);
  scene.near(env, x0, x1);

  // Ground texture and weather add character without competing with the scene.
  // Omit the extra foreground and detail layers, which crowd the running path.
  c.save();
  c.globalAlpha *= 0.35;
  fx.ground?.(env, x0, x1);
  fx.air?.(env);
  c.restore();
  fx.grade?.(env);
}
