import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SIGFAF — Gestión Financiera y Alimentaria · Familia Manca",
    short_name: "SIGFAF",
    description:
      "Administración mensual del hogar, alacena por unidades, modo supermercado y calendario familiar.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#07100e",
    theme_color: "#07100e",
    lang: "es-AR",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any"
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable"
      },
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml"
      }
    ]
  };
}
