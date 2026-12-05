import type { Metadata } from "next";
import OnboardingSlider from "./_components/OnboardingSlider";

export const metadata: Metadata = {
  title: "Bienvenue — Homee'z",
  description:
    "Découvrez les fonctionnalités de Homee'z : calendrier familial, listes de courses, corvées, budget, rappels et messagerie.",
  robots: { index: false, follow: false },
};

export default function WelcomePage() {
  return (
    <div className="h-dvh overflow-hidden bg-background text-ink">
      <OnboardingSlider />
    </div>
  );
}
