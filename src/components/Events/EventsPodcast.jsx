import events from "@/data/events";
import PodcastSection from "@/components/Events/PodcastSection";

// Server wrapper: hands only the podcast slice of src/data/events.js to the
// interactive section, so the rest of the events data stays off the client.
export default function EventsPodcast() {
  return <PodcastSection podcast={events.podcast} />;
}
