# Traveller: Tamil Nadu private-hire concept

The old scheduled-service and per-seat flow is no longer part of the current site. The planner estimates an entire vehicle for one party, accepts one-way or return dates, and validates vehicle capacity for 12-seat and 17-seat Travellers and a 26-seat Mini Coach. It shows Indian-rupee **demo estimates**, not live rates, real availability, bookings or payments. No backend or payment provider is called.

## Experience and implementation

- **Direction:** Warm ivory, deep evergreen and clay accents, route photography and a restrained editorial layout. Private group travel is the central action; route cards and cabin selection pass the relevant choices to the planner.
- **Journey:** Erode → Coonoor → Valparai → Mamallapuram. Each scene has an original AI-generated photographic landscape and a separate transparent coach layer. In `src/india-story.js`, scroll selects a frame on a continuous interpolated lane path. The coach changes position and size as it travels into the scene, and the camera reframes it; the motion reverses when scrolling back. There are up to 241 addressable motion states in each chapter. This is browser-rendered compositing, not recorded footage, a static slideshow, or a streamed video.
- **Fallback:** Without motion, canvas, or a scene asset, the route stays readable as four static chapters. The story uses local WebP files and does not rely on an animation or video service.
- **Routes:** Erode–Coonoor, Coimbatore–Valparai, Chennai–Mamallapuram, Salem–Yercaud, Madurai–Kodaikanal, and Coimbatore–Erode. Pictures are illustrative, not documentation of a particular roadway. The story is a montage, not a single recommended itinerary.
- **Cabins:** One illustrative interior photograph and three independently selectable sample seat maps. A cabin or route can prefill the same planner. They do not imply fleet availability or a guaranteed interior layout.
- **Files:** `index.html` owns the content and layout; `src/india.js` connects routes and cabins; `src/india-story.js` renders the road; `src/charter.js` owns the planner, with styles in `src/styles/`. Local art lives in `public/tamil-nadu/`.

## References

[Cloud Pass Motorcycle Ride](https://vibrant.design/feed/evubvhe-cloud-pass-motorcycle-ride) informed continuous vehicle motion. [Jesko Jets](https://jeskojets.com/) informed the private-hire positioning and cabin presentation. [United Carriers](https://unitedcarriers.com/) informed restrained navigation and layout. No source code, images, layouts, or wording were copied. Places were checked against [Incredible India](https://www.incredibleindia.gov.in/en/tamil-nadu) and the [Government of Tamil Nadu](https://www.tn.gov.in/about_tn.php).

## Run

```sh
npm run dev
npm run build
node tools/tamil-charter-check.mjs
```
