import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Fragment, type ComponentType } from "react";
import PhoneFrame from "./landing/PhoneFrame";
import { ALBUMS, coverStyle } from "./landing/albums";
import { DiaryScreen, FeedScreen, RateScreen, TrendingScreen } from "./landing/Screens";
import { useReveal } from "./landing/useReveal";

// Each word rises in on its own, a beat after the one before.
const Words = ({ text, start = 0, className = "" }: { text: string; start?: number; className?: string }) => (
  <span className={`landing-row ${className}`}>
    {text.split(" ").map((word, i) => (
      // The space between words stays real text, so the line can wrap on a narrow screen.
      <Fragment key={i}>
        {i > 0 && " "}
        <span className="landing-word">
          <span style={{ animationDelay: `${start + i * 70}ms` }}>{word}</span>
        </span>
      </Fragment>
    ))}
  </span>
);

const chapters: { label: string; title: string; quiet: string; Screen: ComponentType }[] = [
  { label: "Diary", title: "Every listen, on the record.", quiet: "A dated diary of everything you play.", Screen: DiaryScreen },
  { label: "Ratings", title: "Rate it. Say why.", quiet: "Half stars included. Reviews if you have something to say.", Screen: RateScreen },
  { label: "Friends", title: "Your friends, on repeat.", quiet: "See what they're listening to, rating and writing.", Screen: FeedScreen },
  { label: "Discover", title: "Find your next record.", quiet: "Browse what's trending and save it to Listen next.", Screen: TrendingScreen },
];

const ButtonLink = ({ to, children }: { to: string; children: string }) => (
  <Link
    to={to}
    className="group inline-flex h-12 items-center gap-2 rounded-xl bg-white pl-5 pr-4 text-[15px] font-semibold text-black transition hover:-translate-y-px hover:bg-emerald-100"
  >
    {children}
    <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
  </Link>
);

const About = () => {
  const page = useReveal<HTMLDivElement>();

  return (
    <div ref={page} className="landing overflow-x-clip bg-page text-white">
      {/* Hero */}
      <section className="landing-hero relative isolate flex h-[min(calc(100svh-73px),1000px)] min-h-[600px] flex-col items-center justify-end overflow-hidden px-6 pb-16 text-center sm:pb-24">
        <div className="landing-hero_art" aria-hidden="true">
          <div className="landing-record">
            <div className="landing-record_label" style={coverStyle(ALBUMS.alps.cell)} />
          </div>
          <div className="landing-hero_glow" />
          <div className="landing-dots" />
        </div>

        <h1 className="relative max-w-3xl text-[clamp(40px,6.4vw,68px)] font-bold leading-[1.04] tracking-[-0.035em]">
          <Words text="Music has a memory." />{" "}
          <Words text="Catalog yours." start={280} className="text-white/45" />
        </h1>
        <p className="landing-fade relative mt-5 max-w-md font-mono text-sm font-medium leading-relaxed text-white/60 sm:text-base" style={{ animationDelay: "520ms" }}>
          Log what you listen to. Rate it, review it, and see what your friends are playing.
        </p>
        <div className="landing-fade relative mt-8 flex flex-col items-center gap-4 sm:flex-row" style={{ animationDelay: "680ms" }}>
          <ButtonLink to="/sign-up">Start your diary, free</ButtonLink>
          <Link to="/trending" className="text-[15px] font-medium text-white/70 transition-colors hover:text-white">
            See what's trending
          </Link>
        </div>
      </section>

      {/* Features: one big two-tone line and a phone each */}
      <section id="features" aria-label="What Jukeboxd does" className="mx-auto max-w-6xl px-6">
        {chapters.map(({ label, title, quiet, Screen }, i) => (
          <div key={label} className="grid items-center gap-12 py-20 md:min-h-[min(85vh,820px)] md:grid-cols-2 md:gap-16 md:py-28">
            <div data-reveal className={i % 2 ? "md:order-2" : ""}>
              <p className="mb-4 font-mono text-sm font-medium text-accent-400">
                0{i + 1} · {label}
              </p>
              <h2 className="text-[clamp(34px,4.6vw,60px)] font-bold leading-[1.02] tracking-[-0.04em] [text-wrap:balance]">
                {title} <span className="block text-white/35">{quiet}</span>
              </h2>
            </div>
            <div data-reveal className="landing-media justify-self-center">
              <PhoneFrame>
                <Screen />
              </PhoneFrame>
            </div>
          </div>
        ))}
      </section>

      {/* Why it exists */}
      <section className="mx-auto max-w-4xl px-6 py-20 md:py-28">
        <blockquote data-reveal className="text-[clamp(24px,3.2vw,36px)] font-semibold leading-snug tracking-[-0.02em] [text-wrap:balance]">
          “I wanted a clean, focused alternative specifically built for music listening history,{" "}
          <span className="text-white/40">without social clutter or engagement bait.”</span>
        </blockquote>
        <p data-reveal className="mt-6 font-mono text-sm text-white/50">
          Finley · Creator & Developer
        </p>
      </section>

      {/* Closing call to action */}
      <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
        <div className="landing-panel relative isolate grid items-center gap-10 overflow-hidden rounded-[32px] border border-white/10 px-8 pt-14 sm:px-14 md:grid-cols-[1.1fr_1fr] md:py-0">
          <div data-reveal className="md:py-24">
            <h2 className="text-[clamp(38px,5.2vw,64px)] font-bold leading-[1.02] tracking-[-0.04em]">
              Start your
              <br />
              music diary.
            </h2>
            <p className="mt-5 max-w-sm font-mono text-sm leading-relaxed text-white/60">
              Free. No ads. Your data isn't sold, and you can delete it any time.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <ButtonLink to="/sign-up">Join free</ButtonLink>
              <Link to="/sign-in" className="text-[15px] font-medium text-white/70 transition-colors hover:text-white">
                I already have an account
              </Link>
            </div>
          </div>
          <div data-reveal className="landing-panel_stage relative h-[380px] md:h-[560px]">
            <img src="/assets/icons/icon-512.webp" alt="" aria-hidden="true" width={112} height={112} className="landing-panel_icon" />
            <PhoneFrame className="landing-panel_phone">
              <FeedScreen />
            </PhoneFrame>
          </div>
        </div>
      </section>

      {/* Oversized wordmark, fading out into the footer */}
      <div aria-hidden="true" className="landing-wordmark select-none px-4 text-center font-mono font-bold">
        jukeboxd
      </div>
    </div>
  );
};

export default About;
