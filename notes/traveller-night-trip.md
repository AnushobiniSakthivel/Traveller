# Traveller: Night-trip redesign

Reviewed [United Carriers](https://unitedcarriers.com/) and [Jesko Jets](https://jeskojets.com/) in Chromium from their opening scenes through the lower sections. United Carriers uses the vehicle itself to connect story and service details. Jesko Jets moves from the window and the experience of travel into the fleet, cabin details, and destination reach. For local vehicle details, reviewed [Real Coach Karur's gallery](https://realcoach.in/gallery.php) and [RKV Chennai's gallery](https://rkvtempotravellerrentalchennai.in/gallery.html). No reference assets are used in the site.

The site follows a night departure, a stop with the working door, the lit cabin aisle, a roof-off cutaway, and an onward trip. The story continues into choosing the coach, choosing a route, and calculating the whole-vehicle INR estimate. Three original models share the same geometry system; dimensions and seating change with the chosen capacity. Each comes with exterior, aisle, and roof-off views. Both the seat plan and the 3D canvas can highlight a seat, but they do not reserve it.

Wheel rotation is tied to distance and the coach stays in its lane. WebGL-free visitors keep the accessible seat diagram. Reduced-motion visitors get a static scroll story and optional on-demand stationary 3D views. All visuals, seating and estimates are illustrative; availability and payment are not connected.

Local preview: http://127.0.0.1:5188/. With the server running, verify with `node tools/coach-story-check.mjs`.

## Follow-up preview
Added detailed driver controls, entry treads and an underbody spare. The optional Party lighting mode adds steady coloured cove lights and a ceiling dome; speakers are illustrated hardware only (no audio or flashing). All six destination cards use original blue-hour artwork. The seat counts and trip estimator are unchanged.

## Selectable fleet and date controls
Violet Studio, Forest Lounge and Amber Cruiser use separate configurations for body sizes and profiles, cabin upholstery, road and cabin lighting, and site palettes. Hero selection and cabin selection share one state with the estimate. Both date fields now use the same local calendar dialog, with keyboard navigation and valid return dates. Pickup and destination preserve their native dropdowns.

## Fixed site palette and vehicle bodies
The site keeps one palette regardless of the selected vehicle. Violet Weekender has a bonneted van cab; Forest Explorer has rooftop gear rails and an expedition bumper; Amber Grand Tourer has wraparound panoramic glass and a rounded touring nose. The departure and return calendars open beneath their fields, with direct month and year controls.
