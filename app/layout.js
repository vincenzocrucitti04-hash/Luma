import localFont from "next/font/local";
import { preview, site } from "./site";
const bodoni = localFont({
  src: "../node_modules/@fontsource/bodoni-moda/files/bodoni-moda-latin-400-normal.woff2",
  variable: "--bodoni",
  weight: "400",
});
const instrument = localFont({
  src: "../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2",
  variable: "--instrument",
  weight: "400",
  style: "italic",
});
import "./style.css";
export default function Layout({ children }) {
  return (
    <html lang="it" className={bodoni.variable + " " + instrument.variable}>
      <body>{children}</body>
    </html>
  );
}

const title = "Luma — Atlante fotografico italiano";
const description =
  "Esplora l’Italia attraverso una mappa interattiva di fotografie. Scopri paesaggi, architetture e scene di vita quotidiana da Bolzano alle Isole Eolie.";
const image = {
  url: "/luma-social.jpg",
  width: 1200,
  height: 630,
  alt: "Luma — Il borgo di Pentedattilo tra le rocce della Calabria",
};

export const metadata = {
  metadataBase: site,
  title,
  description,
  alternates: { canonical: "/" },
  robots: preview ? { index: false, follow: false } : { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: "Luma",
    locale: "it_IT",
    url: "/",
    title,
    description,
    images: [image],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};
