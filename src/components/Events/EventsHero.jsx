import { FiCalendar, FiPlayCircle, FiMic } from "react-icons/fi";
import events from "@/data/events";

// Top of the Events page: eyebrow, two-line headline with "securing" in blue
// italics, intro, and four status tiles (Live now · Upcoming · Past · Podcast).
// All copy lives in src/data/events.js → hero.

// Each tile's icon and its tinted square.
const ICONS = {
  live: {
    tint: "bg-red-50",
    icon: <span className="h-2.5 w-2.5 rounded-full bg-[#e5252b]" />,
  },
  upcoming: {
    tint: "bg-[#EAF1FF]",
    icon: <FiCalendar className="h-4 w-4 text-brand" />,
  },
  past: {
    tint: "bg-[#EAF1FF]",
    icon: <FiPlayCircle className="h-4 w-4 text-brand" />,
  },
  podcast: {
    tint: "bg-[#EAF1FF]",
    icon: <FiMic className="h-4 w-4 text-brand" />,
  },
};

export default function EventsHero() {
  const { eyebrow, headingLine1, headingAccent, headingRest, intro, cards } =
    events.hero;

  return (
    <section className="border-b border-mist bg-[#F3F7FD] pt-28 pb-14">
      <div className="container-global">
        <div className="mx-auto max-w-6xl">
          <p className="inline-block border-b-2 border-brand pb-2 text-sm font-semibold text-brand">
            {eyebrow}
          </p>

          <h1 className="mt-6 text-4xl leading-[1.1] font-bold tracking-tight text-ink sm:text-5xl">
            <span className="block">{headingLine1}</span>
            <span className="block">
              <em className="font-normal text-brand">{headingAccent}</em>{" "}
              {headingRest}
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-shuttle">
            {intro}
          </p>

          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((card) => {
              const { tint, icon } = ICONS[card.icon] ?? ICONS.past;
              return (
                <li
                  key={card.label}
                  className="flex items-center gap-4 rounded-xl border border-mist bg-white px-5 py-4"
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tint}`}
                    aria-hidden
                  >
                    {icon}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      {card.label}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-soft">
                      {card.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
