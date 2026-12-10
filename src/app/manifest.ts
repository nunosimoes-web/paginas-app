import type { MetadataRoute } from "next";

// Servido em /manifest.webmanifest. Permite pôr o Mindwink no ecrã do telemóvel
// (quem escolheu «venho à app» não tinha ícone nem atalho).
// O nome é o mesmo que common.homeTitle em pt-PT (verificado em teste).

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mindwink — um minuto por dia, entre sessões de terapia",
    short_name: "Mindwink",
    description:
      "Uma leitura curta por dia, diário e registo de como estás. Grátis para ler, escrever e registar.",
    lang: "pt-PT",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    background_color: "#faf7f1",
    theme_color: "#6f7d5c",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
