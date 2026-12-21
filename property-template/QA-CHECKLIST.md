# Property template release checks

- Review lake, rustic, and coastal URLs at 1440, 768, and 390 pixels.
- Check theme and section links, keyboard skip navigation, image decoding, and gallery next, previous, and wraparound behavior.
- Confirm the fictional demos have no destination booking link and issue no analytics requests.
- Use an isolated client fixture to verify the HTTPS host gate, the eligible Vrbo link, opt-in, opt-out, persisted choices, and the referral event.
- Verify noindex and review the image-source register.
- For a live client deployment, verify authorized assets, privacy wording, indexable static metadata, booking destination, and GA4 receipt with that client's account.
