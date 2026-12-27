import { Suspense } from "react";
import { DashboardClient } from "@/components/DashboardClient";
import { DashboardSkeleton } from "@/components/Skeletons";
import { getTrendingCharacters } from "@/lib/anilist";
import { getTrendingAudios } from "@/lib/youtube";

async function WhatsTrendingData() {
  const [audioData, animeData] = await Promise.all([
    getTrendingAudios(),
    getTrendingCharacters(),
  ]);

  return <DashboardClient audioData={audioData} animeData={animeData} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <WhatsTrendingData />
    </Suspense>
  );
}
