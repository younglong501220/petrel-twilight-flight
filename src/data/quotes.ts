export interface QuoteItem {
  quote: string;
  speaker: string;
  source: string;
}

export const PILOT_QUOTES: QuoteItem[] = [
  {
    quote: "『風往哪裡吹不重要，重要的是你願不願意張開翅膀。』",
    speaker: "海獺飛行員 奧托 (Otto)",
    source: "珊瑚灣碼頭的閒聊",
  },
  {
    quote: "『老飛機會嘎吱作響，那是它在告訴你：我還想再飛一次。』",
    speaker: "海獺飛行員 奧托 (Otto)",
    source: "海燕號的維修日誌",
  },
  {
    quote: "『賞金是其次，能在雲上看一次日落，這趟就值了。』",
    speaker: "海獺飛行員 奧托 (Otto)",
    source: "黃昏巡航",
  },
  {
    quote: "『燈塔的光會一直亮著，等你從雲的另一邊回來。』",
    speaker: "燈塔守護人 米蕾 (Mire)",
    source: "珊瑚灣燈塔",
  },
  {
    quote: "『螺絲我都鎖緊了，剩下的就交給你的膽量吧！』",
    speaker: "少女技師 小荳 (Dou)",
    source: "浮標船塢工坊",
  },
  {
    quote: "『飛得慢一點也沒關係，海會等你，天空也會。』",
    speaker: "海獺飛行員 奧托 (Otto)",
    source: "雲海上的午睡",
  },
];

export function getRankTitle(distance: number): { title: string; badge: string; color: string } {
  if (distance >= 280) {
    return {
      title: "天空傳奇 · 雲海之獺",
      badge: "S級 傳奇飛行家",
      color: "text-amber-300 border-amber-400/40 bg-amber-950/30",
    };
  } else if (distance >= 180) {
    return {
      title: "海盜聞風喪膽的綠色王牌",
      badge: "A級 王牌獵人",
      color: "text-red-300 border-red-400/40 bg-red-950/30",
    };
  } else if (distance >= 100) {
    return {
      title: "珊瑚灣的獨行賞金獵人",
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
    title: "初試啼聲的珊瑚灣水手",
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
