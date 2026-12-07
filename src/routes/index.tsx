import { createFileRoute } from "@tanstack/react-router";
import Game from "@/components/game/Game";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Forest: Last Fortress — 3D Survival Strategy" },
      { name: "description", content: "Build your fortress, gather resources and defend against monster waves in a 3D forest survival strategy game." },
      { property: "og:title", content: "Forest: Last Fortress" },
      { property: "og:description", content: "Build your fortress. Defend your world. Survive the night." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Game,
});
