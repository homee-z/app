import type { MetadataRoute } from "next";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://home-ez.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/login",
          "/register",
          "/mentions-legales",
          "/cgu",
          "/politique-confidentialite",
          "/politique-cookies",
        ],
        disallow: [
          "/dashboard",
          "/foyer",
          "/corvees",
          "/courses",
          "/budget",
          "/chat",
          "/rappels",
          "/recettes",
          "/parametres/",
          "/auth/",
          "/logout",
          "/forgot-password",
          "/reset-password",
          "/welcome",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

