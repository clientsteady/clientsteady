# ClientSteady property template

Serve the repository root over HTTP. Open `/property-template/?theme=lake`, `?theme=rustic`, or `?theme=coastal`. A missing or unknown theme selects lake. All three demos are fictional, use noindex, and disable external booking, tours, reviews, and analytics.

One HTML page, stylesheet, and JavaScript module serve all configurations in `properties/`. Update names, descriptive copy, amenities, capacities, and photos in JSON. Each photo has a full-size path, width, height, alternative text, and optional caption plus a small path and its actual width. The first photo is the hero. The gallery begins with the detail photos.

For a separately approved client site, choose the client's configuration as the default and set `demo: false` and `productionHost` to the exact HTTPS hostname only after verifying the facts and securing authorization. Only that hostname can enable optional HTTPS tour and Vrbo listing links. A valid HTTPS privacy URL and the client's GA4 ID are also required for the analytics controls. GA4 is opt-in. Review the stored choice, referral event, and data reception on the deployed client site. Use actual authorized images and genuine reviews.

Set a static title, description, canonical URL, and social image for the client deployment and remove noindex only after approval. In the shared demo, the initial HTML has preview metadata and each theme sets its title and description after loading. Keep this template's demonstration URLs out of search indexes. No direct reservation engine or availability feed is included.

See [demonstration image sources](IMAGE-SOURCES.md).
