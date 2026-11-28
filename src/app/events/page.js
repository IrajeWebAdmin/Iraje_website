import EventsHero from "@/components/Events/EventsHero";
import EventsFeatured from "@/components/Events/EventsFeatured";
import EventsArchive from "@/components/Events/EventsArchive";
import EventsPodcast from "@/components/Events/EventsPodcast";

// /events — hero with status tiles, the featured "Live now" event with its
// YouTube video, then the archive of past and upcoming events.
export default function EventsPage() {
  return (
    <>
      <EventsHero />
      <EventsFeatured />
      <EventsArchive />
      <EventsPodcast />
    </>
  );
}

export const metadata = {
  title: "Events | Iraje",
  description:
    "Talks, booths, roundtables and training — where Iraje has shown up and where we're headed next, from CIO Association conclaves to GISEC Dubai.",
};
