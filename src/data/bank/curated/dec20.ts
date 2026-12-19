import type { Question } from "../../questions";
import { D } from "./names";

// Date-specific snapshot. The prompts and bounded answer inventories are documented in
// docs/daily-voyage-dec20-answer-audit.md.
const characters = (names: string[]) => names.map((name) => D[name] ?? name);

export const DAILY_DEC_20: Question[] = [
  {
    id: "daily-dec20-01",
    prompt: "Name one of the seven captains who received a piece of Luffy's Vivre Card.",
    hint: "The Straw Hat Grand Fleet captains each received a piece after Dressrosa.",
    matchAs: "characters",
    tiers: {
      common: characters(["Bartolomeo"]),
      uncommon: characters(["Cavendish", "Sai"]),
      rare: characters(["Leo", "Ideo"]),
      epic: characters(["Hajrudin"]),
      luffillion: characters(["Orlumbus"]),
    },
  },
  {
    id: "daily-dec20-02",
    prompt: "Name a character who works or has worked as a shipwright.",
    hint: "Named shipbuilders count, including Galley-La's undercover CP9 members.",
    matchAs: "characters",
    tiers: {
      common: characters(["Franky", "Iceburg", "Tom"]),
      uncommon: characters(["Paulie", "Kaku", "Lucci", "Blueno", "Kalifa"]),
      rare: characters(["Den", "Tilestone", "PeepleyLulu", "Stansen"]),
      epic: characters(["Minatomo"]),
      luffillion: characters(["Gina"]),
    },
  },
  {
    id: "daily-dec20-03",
    prompt: "Name a character known as a musician or singer.",
    hint: "Recognized musicians and singers count; a character merely singing once does not.",
    matchAs: "characters",
    tiers: {
      common: characters(["Brook", "Uta"]),
      uncommon: characters(["Apoo", "Queen", "BigMom"]),
      rare: [],
      epic: characters(["Monster"]),
      luffillion: characters(["BonkPunch"]),
    },
  },
  {
    id: "daily-dec20-04",
    prompt: "Name a character known for gunfighting or long-range shooting.",
    hint: "Named firearm users, established marksmen, and the Straw Hat slingshot user or Tontatta sniper count.",
    matchAs: "characters",
    tiers: {
      common: characters(["Usopp", "Yasopp", "Beckman", "Augur"]),
      uncommon: characters(["Bege", "Krieg", "Lucky Roux|Lucky Roo|Roux", "Franky", "Kid", "Blackbeard", "Izou", "Doflamingo", "Apoo", "Queen", "Judge", "Tamago", "Pekoms"]),
      rare: characters(["Baby5", "Trebol", "Gladius", "Vito", "Gotti", "Pell", "Curiel", "Wapol", "Babanuki", "Pacifista", "Caribou", "Wyper", "Genbo", "Braham", "York", "Lilith", "Atlas", "Bian", "Bellmere", "Fullbody"]),
      epic: characters(["Mr5", "MissFathersDay", "Mr7", "Spandam", "Morgan", "Higuma", "Brannew", "Nezumi", "Bluejam"]),
      luffillion: characters(["DaddyMasterson"]),
    },
  },
  {
    id: "daily-dec20-05",
    prompt: "Name a character who is a cook, chef, or confectioner.",
    hint: "Named cooks, bakers, and confectioners across the story count.",
    matchAs: "characters",
    tiers: {
      common: characters(["Sanji", "Zeff", "Patty", "Carne"]),
      uncommon: characters(["Pudding", "Streusen", "Thatch", "Lucky Roux|Lucky Roo|Roux", "Hachi", "Chiffon"]),
      rare: characters(["Wanze", "Terracotta"]),
      epic: characters(["Cosette"]),
      luffillion: characters(["Goldberg"]),
    },
  },
  {
    id: "daily-dec20-06",
    prompt: "Name a character who is a hybrid of two One Piece races.",
    hint: "Confirmed hybrids count, including Buccaneer, Three-Eye, Longleg, Fish-Man, Giant, and mermaid ancestry.",
    matchAs: "characters",
    tiers: {
      common: characters(["Kuma", "Pudding", "Chimney"]),
      uncommon: characters(["Dellinger", "Smoothie", "Praline"]),
      rare: characters(["Wadatsumi"]),
      epic: characters(["BigPan", "Charlotte Citron|Citron"]),
      luffillion: characters(["Charlotte Cinnamon|Cinnamon"]),
    },
  },
  {
    id: "daily-dec20-07",
    prompt: "Name a character who is a scientist or inventor.",
    hint: "Named researchers and inventors count, including Vegapunk's satellites and MADS members.",
    matchAs: "characters",
    tiers: {
      common: characters(["Franky", "Usopp", "Chopper", "Vegapunk"]),
      uncommon: characters(["Caesar", "Judge", "Queen", "Hiriluk"]),
      rare: characters(["Lilith", "Edison", "Shaka", "Pythagoras", "Atlas", "York", "Wapol"]),
      epic: characters(["Lindbergh", "Hogback", "Bakkin", "Haredas"]),
      luffillion: characters(["Dr. Tsukimi|Tsukimi"]),
    },
  },
];
