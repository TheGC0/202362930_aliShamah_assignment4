import type { Metadata } from "next";

import { RemasOcean } from "./RemasOcean";

export const metadata: Metadata = {
  title: "لريماس 🌊💙",
  description: "بحر صغير، بس لريماس",
  robots: { index: false, follow: false },
};

export default function RemasPage() {
  return <RemasOcean />;
}
