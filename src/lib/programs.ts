import {
  CardProgramId,
  LoyaltyProgramId,
  TransferBonus,
  TransferOption,
} from "./types";

export interface LoyaltyProgramInfo {
  id: LoyaltyProgramId;
  name: string;
  shortName: string;
  alliance: "Star Alliance" | "SkyTeam" | "oneworld" | "Independent";
  currency: string;
  color: string;
  bookingUrl: (origin: string, dest: string, date: string) => string;
}

export interface CardProgramInfo {
  id: CardProgramId;
  name: string;
  shortName: string;
  color: string;
  partners: Record<
    LoyaltyProgramId,
    { ratioFrom: number; ratioTo: number; transferTime: string } | undefined
  >;
}

export const LOYALTY_PROGRAMS: Record<LoyaltyProgramId, LoyaltyProgramInfo> = {
  aeroplan: {
    id: "aeroplan",
    name: "Air Canada Aeroplan",
    shortName: "Aeroplan",
    alliance: "Star Alliance",
    currency: "pts",
    color: "#ef4444",
    bookingUrl: (o, d, dt) =>
      `https://www.aircanada.com/aeroplan/redeem/availability/outbound?org0=${o}&dest0=${d}&departureDate0=${dt}&ADT=1&YTH=0&CHD=0&INF=0&INS=0&tripType=O`,
  },
  united: {
    id: "united",
    name: "United MileagePlus",
    shortName: "United",
    alliance: "Star Alliance",
    currency: "mi",
    color: "#2563eb",
    bookingUrl: (o, d, dt) =>
      `https://www.united.com/en/us/fsr/choose-flights?f=${o}&t=${d}&d=${dt}&tt=1&at=1&sc=7&px=1&taxng=1&newHP=True`,
  },
  virgin_atlantic: {
    id: "virgin_atlantic",
    name: "Virgin Atlantic Flying Club",
    shortName: "Virgin Atlantic",
    alliance: "SkyTeam",
    currency: "pts",
    color: "#e11d48",
    bookingUrl: (o, d, dt) =>
      `https://www.virginatlantic.com/flight-search/book-a-flight?origin=${o}&destination=${d}&departureDate=${dt}&awardSearch=true`,
  },
  flying_blue: {
    id: "flying_blue",
    name: "Air France / KLM Flying Blue",
    shortName: "Flying Blue",
    alliance: "SkyTeam",
    currency: "mi",
    color: "#0284c7",
    bookingUrl: (o, d, dt) =>
      `https://wwws.airfrance.us/search/open-dates?connections=${o}:A-${d}:A:${dt}&bookingFlow=REWARD`,
  },
  alaska: {
    id: "alaska",
    name: "Alaska Mileage Plan",
    shortName: "Alaska",
    alliance: "oneworld",
    currency: "mi",
    color: "#0d9488",
    bookingUrl: (o, d, dt) =>
      `https://www.alaskaair.com/search/results?O=${o}&D=${d}&OD=${dt}&A=1&RT=false&ShoppingMethod=onlineaward`,
  },
  american: {
    id: "american",
    name: "American AAdvantage",
    shortName: "AAdvantage",
    alliance: "oneworld",
    currency: "mi",
    color: "#dc2626",
    bookingUrl: (o, d, dt) =>
      `https://www.aa.com/booking/search?locale=en_US&pax=1&adult=1&type=OneWay&searchType=Award&slices=%5B%7B%22orig%22:%22${o}%22,%22dest%22:%22${d}%22,%22departureDate%22:%22${dt}%22%7D%5D`,
  },
  avios: {
    id: "avios",
    name: "British Airways / Qatar Avios",
    shortName: "Avios",
    alliance: "oneworld",
    currency: "Avios",
    color: "#4f46e5",
    bookingUrl: (o, d, dt) =>
      `https://www.britishairways.com/travel/redeem/execclub/_gf/en_us?eId=106019&tab_selected=redeem&origin=${o}&destination=${d}&depDate=${dt}`,
  },
  lifemiles: {
    id: "lifemiles",
    name: "Avianca LifeMiles",
    shortName: "LifeMiles",
    alliance: "Star Alliance",
    currency: "mi",
    color: "#f97316",
    bookingUrl: (o, d, dt) =>
      `https://www.lifemiles.com/fly/find?origin=${o}&destination=${d}&departureDate=${dt}`,
  },
  ana: {
    id: "ana",
    name: "ANA Mileage Club",
    shortName: "ANA",
    alliance: "Star Alliance",
    currency: "mi",
    color: "#1d4ed8",
    bookingUrl: () => `https://www.ana.co.jp/en/us/amc/international-flight-awards/`,
  },
  singapore: {
    id: "singapore",
    name: "Singapore KrisFlyer",
    shortName: "KrisFlyer",
    alliance: "Star Alliance",
    currency: "mi",
    color: "#ca8a04",
    bookingUrl: () => `https://www.singaporeair.com/en_UK/ppsclub-krisflyer/use-miles/redeem-miles/`,
  },
};

export const CARD_PROGRAMS: Record<CardProgramId, CardProgramInfo> = {
  chase_ur: {
    id: "chase_ur",
    name: "Chase Ultimate Rewards",
    shortName: "Chase UR",
    color: "#2563eb",
    partners: {
      aeroplan: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      united: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      virgin_atlantic: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      flying_blue: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      alaska: undefined,
      american: undefined,
      avios: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      lifemiles: undefined,
      ana: undefined,
      singapore: { ratioFrom: 1, ratioTo: 1, transferTime: "1–2 days" },
    },
  },
  amex_mr: {
    id: "amex_mr",
    name: "Amex Membership Rewards",
    shortName: "Amex MR",
    color: "#0284c7",
    partners: {
      aeroplan: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      united: undefined,
      virgin_atlantic: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      flying_blue: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      alaska: undefined,
      american: undefined,
      avios: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      lifemiles: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      ana: { ratioFrom: 1, ratioTo: 1, transferTime: "2–3 days" },
      singapore: { ratioFrom: 1, ratioTo: 1, transferTime: "1–2 days" },
    },
  },
  capital_one: {
    id: "capital_one",
    name: "Capital One Miles",
    shortName: "Capital One",
    color: "#dc2626",
    partners: {
      aeroplan: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      united: undefined,
      virgin_atlantic: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      flying_blue: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      alaska: undefined,
      american: undefined,
      avios: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      lifemiles: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      ana: undefined,
      singapore: { ratioFrom: 1, ratioTo: 1, transferTime: "1–2 days" },
    },
  },
  citi_typ: {
    id: "citi_typ",
    name: "Citi ThankYou Points",
    shortName: "Citi TYP",
    color: "#7c3aed",
    partners: {
      aeroplan: undefined,
      united: undefined,
      virgin_atlantic: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      flying_blue: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      alaska: undefined,
      american: undefined,
      avios: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      lifemiles: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      ana: undefined,
      singapore: { ratioFrom: 1, ratioTo: 1, transferTime: "1–2 days" },
    },
  },
  bilt: {
    id: "bilt",
    name: "Bilt Rewards",
    shortName: "Bilt",
    color: "#111827",
    partners: {
      aeroplan: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      united: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      virgin_atlantic: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      flying_blue: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      alaska: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      american: undefined,
      avios: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      lifemiles: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      ana: undefined,
      singapore: undefined,
    },
  },
  wells_fargo: {
    id: "wells_fargo",
    name: "Wells Fargo Rewards",
    shortName: "Wells Fargo",
    color: "#b91c1c",
    partners: {
      aeroplan: undefined,
      united: undefined,
      virgin_atlantic: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      flying_blue: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      alaska: undefined,
      american: undefined,
      avios: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      lifemiles: { ratioFrom: 1, ratioTo: 1, transferTime: "Instant" },
      ana: undefined,
      singapore: undefined,
    },
  },
};

export function getProgramsForCard(cardProgram: CardProgramId): LoyaltyProgramId[] {
  const card = CARD_PROGRAMS[cardProgram];
  if (!card) return [];
  return (Object.keys(card.partners) as LoyaltyProgramId[]).filter(
    (pid) => Boolean(card.partners[pid])
  );
}

export function getTransferOptions(
  programId: LoyaltyProgramId,
  pointsRequired: number,
  bonuses: TransferBonus[] = []
): TransferOption[] {
  const results: TransferOption[] = [];
  for (const card of Object.values(CARD_PROGRAMS)) {
    const partner = card.partners[programId];
    if (!partner) continue;
    const bonus = bonuses.find(
      (b) => b.card_program === card.id && b.loyalty_program === programId
    );
    const bonusPercent = bonus?.bonus_percent ?? 0;
    const multiplier = (partner.ratioTo / partner.ratioFrom) * (1 + bonusPercent / 100);
    const effectiveCardPoints = Math.ceil(pointsRequired / multiplier / 1000) * 1000;
    results.push({
      cardProgram: card.id,
      cardName: card.name,
      shortName: card.shortName,
      color: card.color,
      ratioFrom: partner.ratioFrom,
      ratioTo: partner.ratioTo,
      bonusPercent,
      effectiveCardPoints,
      transferTime: partner.transferTime,
    });
  }
  return results.sort((a, b) => a.effectiveCardPoints - b.effectiveCardPoints);
}

export function calculateCpp(
  cashPriceUsd: number,
  pointsRequired: number,
  taxesUsd: number
): number {
  if (pointsRequired <= 0) return 0;
  const netValue = Math.max(0, cashPriceUsd - taxesUsd);
  return Number(((netValue / pointsRequired) * 100).toFixed(2));
}

export function getDealRating(cpp: number): {
  label: "Unicorn" | "Great" | "Good" | "Fair" | "Low";
  className: string;
} {
  if (cpp >= 4.0) return { label: "Unicorn", className: "bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/40" };
  if (cpp >= 2.5) return { label: "Great", className: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" };
  if (cpp >= 1.7) return { label: "Good", className: "bg-sky-500/20 text-sky-300 border-sky-500/40" };
  if (cpp >= 1.2) return { label: "Fair", className: "bg-amber-500/20 text-amber-300 border-amber-500/40" };
  return { label: "Low", className: "bg-slate-700/60 text-slate-300 border-slate-600" };
}

export const AIRLINE_NAMES: Record<string, string> = {
  NH: "ANA",
  JL: "Japan Airlines",
  AC: "Air Canada",
  UA: "United",
  VS: "Virgin Atlantic",
  AF: "Air France",
  KL: "KLM",
  QR: "Qatar Airways",
  SQ: "Singapore Airlines",
  LH: "Lufthansa",
  LX: "SWISS",
  BA: "British Airways",
  IB: "Iberia",
  AA: "American Airlines",
  AS: "Alaska Airlines",
  BR: "EVA Air",
  CX: "Cathay Pacific",
  TK: "Turkish Airlines",
  EK: "Emirates",
  EY: "Etihad Airways",
  TP: "TAP Air Portugal",
  EI: "Aer Lingus",
  SK: "SAS",
  OS: "Austrian",
  DL: "Delta",
  KE: "Korean Air",
  JX: "STARLUX",
  QF: "Qantas",
  NZ: "Air New Zealand",
  LA: "LATAM",
};
