// Feature switches for flows whose backend doesn't exist yet. Both are off
// because the app-side implementations are simulations (invented data), and
// shipping those to real users would present fabricated information as real.
// Flip to true only once a real endpoint backs the flow.

// Instagram connect + import (creative onboarding). The app side is wired to
// the backend's real OAuth flow (services/api/instagramApiService.ts).
//
// Left OFF because the flow cannot finish yet: GET /instagram/connect hands
// Instagram the redirect_uri https://joinwami.com/instagram/callback, but that
// host currently serves an unrelated service (404). The working callback page
// is https://api.joinwami.com/instagram/callback. Flip to true once the
// backend's redirect_uri points at a page that really handles the callback
// (and is registered in the Meta app), and one Instagram account has been
// connected and imported end to end.
export const INSTAGRAM_IMPORT_ENABLED = false;

// Arranging a delivery for an order (app/delivery/*). The backend has no
// delivery endpoint; services/deliveryService.ts invents the drivers, their
// bids, avatars and the hand-over code.
export const DELIVERY_ENABLED = false;

// Price offers with Accept, Decline and Counter (services/api/offersService.ts,
// components/chat/OfferCard.tsx). The backend has no /offers endpoints yet
// (404), so "Offer price" still sends a plain chat message and the seller can
// only reply in text. Flip to true once POST /offers and PUT /offers/:id exist
// and an accepted offer sets the price in the cart (see the backend brief).
export const OFFERS_ENABLED = true;

// For reviewing the design: every launch starts splash -> slides, even when
// signed in (you stay signed in). Skip on the slides opens the welcome screen.
// Only ever on in development builds and Expo Go, never in a release.
// Set the right-hand side to false to launch straight to Home again.
export const PREVIEW_INTRO = __DEV__ && true;
