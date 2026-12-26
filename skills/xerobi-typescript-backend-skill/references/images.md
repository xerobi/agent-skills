# Images: WebP, transformation, lazy loading

Docs: <https://developers.cloudflare.com/images/optimization/binding/>

Code: `modules/products/products.photo-job.ts`, `modules/images/`.

## Server

1. Upload checks permission and size, then decodes the bytes with `env.IMAGES.info`.
   Accept JPEG, PNG and WebP. The `content-type` header proves nothing; SVG is refused
   because it can carry script.
2. Store the original in R2, send a queue message, answer `202`.
3. The consumer converts to **WebP** (at most 1280 px), makes a 16 px placeholder as a
   data URL, saves width and height, then deletes the original.
4. `GET /images/:id?w=&v=` resizes with the Images binding, caches in `caches.default`
   and sends `immutable`. A new photo changes `v`, so URLs never need purging. An old
   `v` redirects without transforming, and only cache misses are rate limited.

- Allow only listed widths. Free-form sizes let anyone create billable transformations.
- Never store images in the database; store the R2 key and dimensions.
- Set `Cross-Origin-Resource-Policy: cross-origin` on image routes if the frontend is on
  another origin.
- Local emulation supports only basic transforms. Check quality and billing on a preview
  deployment.

For static images that are already public on a zone, `/cdn-cgi/image/width=640,format=webp/<path>`
needs no code, after transformations are enabled for the zone.

## Client: no layout shift

Always render `width` and `height` (they set the aspect ratio) and paint the placeholder
behind the image.

```tsx
<img
  src={`${API}${image.url}&w=640`}
  srcSet={[320, 640, 960, 1280].map((w) => `${API}${image.url}&w=${w} ${w}w`).join(', ')}
  sizes="(max-width: 640px) 100vw, 640px"
  width={image.width}
  height={image.height}
  loading="lazy"
  decoding="async"
  alt={name}
  style={{ width: '100%', height: 'auto', background: `url(${image.placeholder}) center / cover` }}
/>
```

Use `loading="eager"` and `fetchPriority="high"` for the one image visible first (the
largest contentful paint). React Native: use `expo-image` with `placeholder`, and give the
container `aspectRatio: image.width / image.height`.

A list without a photo still reserves the same box, so items do not jump.
