"use client";
import ChestOpening, { type OpenedReward } from "../../../ChestOpening";

export type ShowReward = OpenedReward;

/** Opens a chest with the game's normal chest opening. */
export default function ChestShow({ chest, reward, coins = 0, price, free = false, onClose, onAgain }: { chest: string; reward: ShowReward | null; coins?: number; price?: number; free?: boolean; onClose: () => void; onAgain?: () => void }) {
  return <ChestOpening chest={chest as "common"} reward={reward} coins={coins} price={price} free={free} onClose={onClose} onAgain={onAgain} />;
}
