import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";
import events from "@/data/events";
import ShareButton from "@/components/Events/ShareButton";

// "Live now" block: a blue panel with the YouTube video in a dark, dotted card
// on the left (LIVE + venue pills above, a day-progress bar below) and the
// event details on the right — tags, title, description, people, date ·
// location · day, then "Book a meeting" and "Share".
// All copy lives in src/data/events.js → featured.
export default function EventsFeatured() {
  const f = events.featured;

  return (
    <section id="live" className="bg-white pt-14 pb-6">
      <div className="container-global">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-6 rounded-2xl bg-[#0B4A9E] p-4 sm:p-5 lg:grid-cols-[1.05fr_1fr] lg:gap-8">
            {/* Left: video in the dark dotted card */}
            <div className="flex flex-col rounded-xl bg-[#0A1F4D] bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] bg-size-[14px_14px] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white">
                  {f.venue}
                </span>
              </div>

              <div className="relative mt-4 aspect-video overflow-hidden rounded-lg bg-black">
                {/* youtube-nocookie: YouTube's privacy-enhanced player (no
                    tracking cookies until the visitor presses play). */}
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${f.youtubeId}?rel=0`}
                  title={f.videoTitle}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  loading="lazy"
                  className="absolute inset-0 h-full w-full border-0"
                />
              </div>
            </div>

            {/* Right: details */}
            <div className="flex flex-col justify-center py-2 text-white lg:pr-4">
              <ul className="flex flex-wrap gap-2">
                {f.tags.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-full border border-white/40 bg-white/10 px-3 py-1 text-[11px] font-semibold"
                  >
                    {tag}
                  </li>
                ))}
              </ul>

              <h3 className="mt-4 text-2xl leading-tight font-bold sm:text-[1.7rem]">
                {f.title}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-white/85">
                {f.description}
              </p>

              <ul className="mt-5 space-y-3">
                {f.people.map((p) => (
                  <li key={p.name} className="flex items-center gap-3">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-brand"
                      aria-hidden
                    >
                      {p.initials}
                    </span>
                    <div>
                      <p className="text-sm font-semibold leading-tight">{p.name}</p>
                      <p className="text-xs text-white/75">{p.role}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={f.primaryCta.href}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand transition hover:bg-white/90"
                >
                  {f.primaryCta.label}
                  <FiArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <ShareButton
                  label={f.shareLabel}
                  title={f.title}
                  className="inline-flex items-center rounded-full border border-white/60 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
