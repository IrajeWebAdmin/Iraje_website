"use client";

import { useRef, useState } from "react";
import { FiYoutube, FiGrid, FiArrowRight, FiPlay } from "react-icons/fi";
import ShareButton from "@/components/Events/ShareButton";

// "Video podcast" section: heading + the current episode's tag + intro with
// Subscribe / All videos buttons; the current episode (YouTube player left,
// details right); then "More episodes" — a card for every other episode.
// Clicking a card swaps it into the player and scrolls back up to it.
// Content: src/data/events.js → podcast.
export default function PodcastSection({ podcast }) {
  const {
    heading,
    intro,
    subscribe,
    allVideos,
    episodes,
    latestLabel,
    moreHeading,
    watchLabel,
    shareLabel,
    playLabel,
  } = podcast;

  const [current, setCurrent] = useState(0);
  const playerRef = useRef(null);
  const ep = episodes[current];
  const others = episodes.map((e, i) => ({ ...e, index: i })).filter((e) => e.index !== current);

  function select(index) {
    setCurrent(index);
    playerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <section id="podcast" className="bg-white pt-6 pb-20">
      <div className="container-global">
        <div className="mx-auto max-w-6xl">
          {/* Header */}
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-bold text-ink sm:text-3xl">{heading}</h2>
                <span className="rounded-full bg-[#EAF1FF] px-2.5 py-1 text-[11px] font-semibold text-brand">
                  {ep.tag}
                </span>
              </div>
              <p className="mt-2 text-sm text-shuttle">{intro}</p>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={subscribe.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-ink/90"
              >
                <FiYoutube className="h-4 w-4" aria-hidden />
                {subscribe.label}
              </a>
              <a
                href={allVideos.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-mist bg-white px-5 py-2.5 text-xs font-semibold text-ink transition hover:border-slate-soft"
              >
                <FiGrid className="h-4 w-4" aria-hidden />
                {allVideos.label}
              </a>
            </div>
          </div>

          {/* Current episode */}
          <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1.6fr_1fr]">
            <div
              ref={playerRef}
              className="relative aspect-video overflow-hidden rounded-2xl bg-[#0A1F4D] shadow-[0px_10px_30px_0px_#0C1E3A26]"
            >
              {/* youtube-nocookie: YouTube's privacy-enhanced player (no
                  tracking cookies until the visitor presses play). Keyed by
                  video so switching episodes loads a fresh player. */}
              <iframe
                key={ep.youtubeId}
                src={`https://www.youtube-nocookie.com/embed/${ep.youtubeId}?rel=0`}
                title={ep.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                loading="lazy"
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>

            <div aria-live="polite">
              <p className="text-[11px] font-semibold tracking-[0.18em] text-brand uppercase">
                {current === 0 ? `${latestLabel} · ${ep.show}` : ep.show}
              </p>
              <h3 className="mt-3 text-2xl leading-tight font-bold text-ink">{ep.title}</h3>

              <div className="mt-4 flex items-center gap-3">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white"
                  aria-hidden
                >
                  {ep.speaker.initials}
                </span>
                <div>
                  <p className="text-sm leading-tight font-semibold text-ink">{ep.speaker.name}</p>
                  <p className="text-xs text-slate-soft">{ep.speaker.role}</p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-shuttle">{ep.description}</p>

              <ul className="mt-4 flex flex-wrap gap-2">
                {/* Missing values (e.g. an episode with no date) are skipped. */}
                {[ep.date, ep.duration, ep.place].filter(Boolean).map((chip) => (
                  <li
                    key={chip}
                    className="rounded-full border border-mist px-3 py-1 text-[11px] text-shuttle"
                  >
                    {chip}
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href={`https://www.youtube.com/watch?v=${ep.youtubeId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand/90"
                >
                  {watchLabel}
                  <FiArrowRight className="h-4 w-4" aria-hidden />
                </a>
                <ShareButton
                  label={shareLabel}
                  title={ep.title}
                  className="inline-flex items-center rounded-full border border-mist px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-slate-soft"
                />
              </div>
            </div>
          </div>

          {/* More episodes */}
          {others.length > 0 && (
            <div className="mt-12">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-base font-semibold text-ink">{moreHeading}</h3>
                <a
                  href={allVideos.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  {allVideos.label} →
                </a>
              </div>

              <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {others.map((e) => (
                  <li key={e.youtubeId}>
                    <button
                      type="button"
                      onClick={() => select(e.index)}
                      className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-mist bg-white text-left transition hover:shadow-[0px_10px_30px_0px_#0C1E3A1A]"
                    >
                      <span className="relative block aspect-video w-full overflow-hidden bg-[#0A1F4D]">
                        {/* YouTube's own thumbnail, dimmed to the navy of the design. */}
                        <img
                          src={`https://i.ytimg.com/vi/${e.youtubeId}/mqdefault.jpg`}
                          alt=""
                          loading="lazy"
                          className="absolute inset-0 h-full w-full object-cover opacity-60 transition duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="absolute inset-0 bg-[#0A1F4D]/40" aria-hidden />
                        <span className="absolute top-3 left-3 text-[10px] font-semibold tracking-[0.14em] text-white uppercase">
                          {e.show} · {e.badge}
                        </span>
                        <span
                          className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-brand shadow-md transition group-hover:scale-110"
                          aria-hidden
                        >
                          <FiPlay className="ml-0.5 h-4 w-4 fill-current" />
                        </span>
                        <span className="absolute right-3 bottom-3 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          {e.duration}
                        </span>
                      </span>

                      <span className="flex flex-1 flex-col p-4">
                        <span className="text-sm leading-snug font-semibold text-ink">{e.title}</span>
                        <span className="mt-1.5 text-xs text-slate-soft">
                          {e.speaker.name} · {e.show}
                        </span>
                        {e.date && <span className="mt-1 text-xs text-slate-soft">{e.date}</span>}
                        <span className="sr-only">
                          {playLabel}: {e.title}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
