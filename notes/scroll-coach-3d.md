# Traveller: scroll through the coach

## Reference reading

- [Jesko Jets](https://jeskojets.com/) moves from its sense of flight and a window into the aircraft, specifications and cabin, then to destination reach and inquiries. [The creators' case study](https://thefirstthelast.agency/work/jesko-jets) describes the fly-throughs and restrained motion. The useful lesson is to move the viewer into the experience before showing the details.
- [United Carriers](https://unitedcarriers.com/) frames its services as one journey. It introduces the network, reveals freight equipment and services, explains capabilities and ends with a contact path. The useful lesson is to make the featured vehicle carry the message instead of putting motion behind unrelated text.
- This design uses original geometry, copy, and camera staging. It does not use reference imagery or footage.

## Tour and planning

1. Departure establishes that this is whole-vehicle hire.
2. The same coach rolls forward while the camera orbits. Its tires stay on the road, and spin is calculated from distance travelled.
3. The coach stops, the passenger door swings open, and the camera crosses the actual door opening.
4. The camera advances down the aisle between real 3D seats. Lighting stays attached to the cabin.
5. The camera rises while the roof slides aside for a cutaway, revealing four rows and 12 example passenger seats.
6. The roof returns, the door shuts, and the coach pulls away, leading into cabin comparison, routes, and the INR estimator.

The scroll timeline is reversible, has a chapter navigator, and does not intercept scrolling. Three.js is downloaded only when motion is enabled. With reduced motion, unavailable WebGL, lost graphics context, or JavaScript unavailable, the story stays readable without the 3D effects. The seat layouts are illustrative, and the planner does not check availability, accept payment, or place a booking.

Run `npm run dev` and open http://127.0.0.1:5188/. For checks with the server running: `node tools/coach-story-check.mjs`.
