import type { ReactNode } from "react";
import { Bookmark, Disc3, House, Library, Plus, Search } from "lucide-react";
import StarIcon from "@/components/shared/StarIcon";

import { ALBUMS, coverStyle, type AlbumKey } from "./albums";

const Cover = ({ album, className }: { album: AlbumKey; className: string }) => (
  <div className={`shrink-0 bg-gray-800 shadow-md shadow-black/30 ${className}`} style={coverStyle(ALBUMS[album].cell)} />
);

const Chip = ({ rating }: { rating: number }) => (
  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/5 px-2 py-0.5 text-xs font-semibold text-gray-200">
    <StarIcon fillLevel={1} sizeClass="w-3.5 h-3.5" />
    {rating}
  </span>
);

const Initial = ({ name, tone }: { name: string; tone: string }) => (
  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-on-dark ${tone}`}>
    {name[0].toUpperCase()}
  </div>
);

const TabBar = ({ active }: { active: "Home" | "Search" | "Trending" | "Library" }) => {
  const tab = (label: typeof active, Icon: typeof House) => (
    <div className={`flex flex-1 flex-col items-center gap-0.5 text-xs font-medium ${label === active ? "text-accent-400" : "text-gray-500"}`}>
      <Icon size={22} strokeWidth={label === active ? 2.25 : 1.75} />
      {label}
    </div>
  );
  return (
    <div className="absolute inset-x-0 bottom-0 flex items-center border-t border-white/10 bg-black/90 px-4 pb-7 pt-2">
      {tab("Home", House)}
      {tab("Search", Search)}
      <div className="relative flex flex-1 justify-center">
        <div className="absolute -top-9 flex h-14 w-14 items-center justify-center rounded-full border-4 border-dark-2 bg-emerald-500">
          <Plus size={26} strokeWidth={2.5} className="text-on-accent" />
        </div>
      </div>
      {tab("Trending", Disc3)}
      {tab("Library", Library)}
    </div>
  );
};

const Screen = ({ children, tab }: { children: ReactNode; tab: Parameters<typeof TabBar>[0]["active"] }) => (
  <div className="relative h-full w-full overflow-hidden bg-page px-5 pt-16 text-white">
    {children}
    <TabBar active={tab} />
  </div>
);

export const DiaryScreen = () => {
  const rows: [string, AlbumKey, number | null][] = [
    ["18", "alps", 4.5],
    ["17", "okComputer", 5],
    ["17", "vampires", 4],
    ["15", "carrie", 5],
    ["12", "oldDog", null],
    ["09", "boygenius", 4.5],
  ];
  return (
    <Screen tab="Library">
      <h3 className="text-3xl font-bold tracking-tight">Diary</h3>
      <div className="mt-4 flex gap-2 text-sm font-semibold">
        <span className="rounded-full bg-emerald-500 px-3.5 py-1.5 text-on-accent">Albums</span>
        <span className="rounded-full bg-white/5 px-3.5 py-1.5 text-gray-300">Songs</span>
      </div>
      <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-gray-500">December</p>
      <div className="mt-2 divide-y divide-gray-800/70">
        {rows.map(([day, album, rating], i) => (
          <div key={i} className="flex items-center gap-3 py-3">
            <span className="w-6 text-center font-mono text-sm text-gray-500">{day}</span>
            <Cover album={album} className="h-12 w-12 rounded-md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold">{ALBUMS[album].title}</p>
              <p className="truncate text-sm text-gray-400">{ALBUMS[album].artist}</p>
            </div>
            {rating ? <Chip rating={rating} /> : <span className="text-xs text-gray-500">Listened</span>}
          </div>
        ))}
      </div>
    </Screen>
  );
};

export const RateScreen = () => (
  <Screen tab="Search">
    <div
      className="absolute inset-x-0 top-0 h-[460px] opacity-40 blur-3xl"
      style={{ ...coverStyle(ALBUMS.alps.cell), maskImage: "linear-gradient(#000 35%, transparent)" }}
    />
    <div className="relative flex flex-col items-center text-center">
      <Cover album="alps" className="mt-4 h-52 w-52 rounded-xl shadow-2xl" />
      <p className="mt-5 text-xs font-bold uppercase tracking-widest text-accent-400">Album</p>
      <h3 className="mt-1 text-2xl font-bold tracking-tight">Stranger in the Alps</h3>
      <p className="text-sm text-gray-400">Phoebe Bridgers · 2017</p>
      <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-gray-500">Your rating</p>
      <div className="mt-2 flex gap-1.5">
        {[1, 1, 1, 1, 0.5].map((fill, i) => (
          <StarIcon key={i} fillLevel={fill} sizeClass="w-9 h-9" />
        ))}
      </div>
    </div>
    <div className="relative mt-6 rounded-xl border border-gray-800 bg-gray-900/40 p-4">
      <p className="text-[15px] leading-relaxed text-gray-200">
        Quiet, strange and gorgeous. The kind of record you finish in one sitting.<span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-emerald-400" />
      </p>
      <div className="mt-3 flex justify-end">
        <span className="rounded-lg bg-emerald-500 px-4 py-1.5 text-sm font-bold text-on-accent">Post review</span>
      </div>
    </div>
  </Screen>
);

export const FeedScreen = () => {
  const items: { user: string; tone: string; action: string; when: string; album: AlbumKey; rating?: number; text?: string }[] = [
    { user: "maya", tone: "bg-teal-600", action: "reviewed", when: "12m", album: "carrie", rating: 5, text: "Every song feels like a letter. I had to sit with this one for a while." },
    { user: "jonah", tone: "bg-indigo-600", action: "rated", when: "1h", album: "okComputer", rating: 4.5 },
    { user: "priya", tone: "bg-rose-600", action: "listened to", when: "3h", album: "vampires" },
    { user: "sam", tone: "bg-amber-600", action: "reviewed", when: "5h", album: "batOutOfHell", rating: 4, text: "Absurd, enormous and completely sincere." },
  ];
  return (
    <Screen tab="Home">
      <h3 className="text-2xl font-semibold">Welcome back, Alex</h3>
      <p className="mt-1 text-sm text-gray-400">See what your friends have been up to lately.</p>
      <div className="mt-3 divide-y divide-gray-800/70">
        {items.map((item) => (
          <div key={item.user} className="py-4">
            <div className="mb-3 flex items-center gap-2.5 text-sm">
              <Initial name={item.user} tone={item.tone} />
              <span className="font-bold text-gray-200">{item.user}</span>
              <span className="text-gray-500">{item.action}</span>
              <span className="text-gray-600">•</span>
              <span className="text-gray-500">{item.when}</span>
            </div>
            <div className="flex items-center gap-3.5">
              <Cover album={item.album} className="h-20 w-20 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-base font-bold">{ALBUMS[item.album].title}</p>
                  {item.rating && <Chip rating={item.rating} />}
                </div>
                {item.text && <p className="line-clamp-2 text-sm leading-relaxed text-gray-300">&ldquo;{item.text}&rdquo;</p>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Screen>
  );
};

export const TrendingScreen = () => {
  const week: AlbumKey[] = ["boygenius", "arcane", "oldDog", "alps"];
  const top: [AlbumKey, number, number][] = [
    ["vampires", 4.4, 128],
    ["carrie", 4.6, 97],
    ["okComputer", 4.7, 85],
    ["batOutOfHell", 3.9, 61],
  ];
  return (
    <Screen tab="Trending">
      <h3 className="text-3xl font-bold tracking-tight">Trending</h3>
      <p className="mt-1 text-sm text-gray-400">What people are playing this week.</p>
      <div className="-mx-5 mt-5 flex gap-3 overflow-hidden px-5">
        {week.map((album) => (
          <div key={album} className="w-28 shrink-0">
            <Cover album={album} className="aspect-square w-full rounded-lg" />
            <p className="mt-1.5 truncate text-xs font-medium text-gray-300">{ALBUMS[album].title}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-baseline justify-between">
        <p className="text-lg font-semibold">Top albums</p>
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">See all</p>
      </div>
      <div className="mt-2 divide-y divide-gray-800/70">
        {top.map(([album, rating, logs], i) => (
          <div key={album} className="flex items-center gap-3 py-3">
            <span className="w-4 text-center text-sm font-bold text-accent-400">{i + 1}</span>
            <Cover album={album} className="h-12 w-12 rounded-md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold">{ALBUMS[album].title}</p>
              <p className="text-sm text-gray-400">{logs} logs this week</p>
            </div>
            {i === 0 ? (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/15 text-accent-400">
                <Bookmark size={16} strokeWidth={2.25} />
              </span>
            ) : (
              <Chip rating={rating} />
            )}
          </div>
        ))}
      </div>
    </Screen>
  );
};
