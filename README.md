# Carrier Companion — website

Marketing site for Carrier Companion, a transportation management system built for fleets by 3PL Systems.

Static site: vanilla HTML, CSS and JS. No build step.

- `index.html` — homepage (hero, what goes away, product overview, a day from above, built for fleets, twenty years, making the switch, CTA, FAQ)
- `product.html`, `built-for-fleets.html`, `switch.html`, `about.html`, `demo.html`
- `watch.html` — the 95-second film with chapters, at `/watch`. Not linked from other pages yet
- `css/site.css`, `js/site.js`
- `assets/img` — photography and Model World placeholders (brand-generated stills)
- `assets/ui` — product UI exports from the Figma file

Run locally: `python3 serve.py 8080` and open http://localhost:8080 (clean URLs, and byte ranges so video can seek)

## Replacing the film on /watch

Overwrite `assets/video/hype-demo.mp4` with the new export, under the same name. Nothing else changes: the poster (`assets/video/hype-demo-poster.jpg`, the opening logo at 0:02) and the chapter times in `watch.html` stay valid as long as the picture is the same cut.

Web encode (the 37 MB master comes out at about 17 MB):

`ffmpeg -i CC_Hype_16x9_Vxx.mp4 -map 0:v:0 -map 0:a:0 -c:v libx264 -preset slow -crf 22 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 160k -map_metadata -1 assets/video/hype-demo.mp4`

Built by hand at Champion Digital Media.
