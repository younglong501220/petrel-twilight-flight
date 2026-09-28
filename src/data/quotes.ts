export interface QuoteItem {
  quote: string;
  speaker: string;
  source: string;
}

export const PORCO_QUOTES: QuoteItem[] = [
  {
    quote: "『不能飛的豬，就只是普通的豬而已。』",
    speaker: "波爾哥·羅素 (Porco Rosso)",
    source: "《紅豬》經典名言",
  },
  {
    quote: "『好人通常都死光了，只有豬活了下來。』",
    speaker: "波爾哥·羅素 (Porco Rosso)",
    source: "致敬一戰戰友的回憶",
  },
  {
    quote: "『比起成為法西斯，我寧願當一隻自由的豬。』",
    speaker: "波爾哥·羅素 (Porco Rosso)",
    source: "亞德里海的孤高浪漫",
  },
  {
    quote: "『亞德里亞海的黃昏，不管看過幾千次，永遠都那麼令人屏息。』",
    speaker: "吉娜夫人 (Madame Gina)",
    source: "亞德里安諾酒店花園",
  },
  {
    quote: "『只要這顆心臟還在跳動，義大利的引擎就不會熄火！』",
    speaker: "菲奧·保可洛 (Fio Piccolo)",
    source: "保可洛飛機製造廠",
  },
  {
    quote: "『飛行員唯一的尊嚴，就是握緊操縱桿、將機首迎向落日的瞬間。』",
    speaker: "波爾哥·羅素 (Porco Rosso)",
    source: "黃昏的雲之平原",
  },
];

export function getRankTitle(distance: number): { title: string; badge: string; color: string } {
  if (distance >= 280) {
    return {
      title: "天空傳奇 · 孤高波爾哥",
      badge: "S級 傳奇飛行家",
      color: "text-amber-300 border-amber-400/40 bg-amber-950/30",
    };
  } else if (distance >= 180) {
    return {
      title: "空賊聞風喪膽的紅色王牌",
      badge: "A級 王牌獵人",
      color: "text-red-300 border-red-400/40 bg-red-950/30",
    };
  } else if (distance >= 100) {
    return {
      title: "孤高的亞德里海賞金獵人",
      badge: "B級 資深飛行員",
      color: "text-orange-300 border-orange-400/40 bg-orange-950/30",
    };
  } else if (distance >= 40) {
    return {
      title: "熟練掌握水上起降的艇長",
      badge: "C級 水上飛行家",
      color: "text-sky-300 border-sky-400/40 bg-sky-950/30",
    };
  }
  return {
    title: "初試啼聲的亞德里海水手",
    badge: "D級 見習學徒",
    color: "text-stone-300 border-stone-400/40 bg-stone-900/30",
  };
}

export interface FlightRecord {
  id: string;
  distance: number;
  bounties: number;
  date: string;
  title: string;
}
