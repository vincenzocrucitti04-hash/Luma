import photos from "./catalog.json";
import { site } from "./site";

export default function sitemap() {
  return [{
    url: site.href,
    images: photos.map(({ src }) => new URL(src, site).href),
  }];
}
