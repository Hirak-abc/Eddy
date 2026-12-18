# Eddy — API Documentation

All endpoints use the `/api` prefix and return the standard response shape:

```json
{"success":true,"data":{},"error":null}
```

Errors use `success: false`, `data: null`, and an `error` object with a
machine-readable `code` and user-facing `message`. Protected routes require a
Clerk bearer token. Flyer endpoints require an `OWNER`; coupon claim/list/use
endpoints require a `CUSTOMER`; coupon request-management endpoints require an
`OWNER`.

## Customer Usernames

Every customer picks a public username before using the app. Shops see it as
`@username` on reviews, coupon claims and coin redemption requests instead
of a Clerk id.

### Set or change the username

`PUT /api/identity/me/username` (signed in) with `{ "username": "hirak_n" }`
returns `{ username }`.

- 3–20 characters: lowercase letters, numbers, dots or underscores. Input is
  trimmed and lowercased.
- Usernames are unique: a taken one returns `409 USERNAME_TAKEN`; an invalid
  one returns `400 USERNAME_INVALID`.
- `GET /api/identity/me` includes `username` once it is set.
- `GET /api/redemptions/owner` adds `customerName` (`@username` or `null`) to
  each redemption.

## Shop Opening Hours

### Save the owner's opening hours

`PUT /api/businesses/me/hours` (owner)

```json
{"days":[1,2,3,4,5,6],"openTime":"10:00","closeTime":"18:00"}
```

- `days`: 0 = Sunday … 6 = Saturday, at least one. Duplicates are removed and the list is sorted.
- `openTime` and `closeTime`: 24-hour `HH:MM` in Indian time (Asia/Kolkata). They cannot be equal. A closing time earlier than the opening time means the shop stays open past midnight into the next day.
- Invalid input fails with `400 VALIDATION_ERROR`. An owner without a saved shop gets `404 BUSINESS_NOT_FOUND`.
- Returns the updated business, including `openingHours`. `GET /api/businesses/me` also returns `openingHours` once saved.

## Business Profile Images

Images are stored in Convex Storage. Convex stores the storage ID, owner, slot,
and upload timestamp.

### List saved images

`GET /api/business-profile/images`

Returns the owner's images in `data.images`. Each entry contains `slot`
(`shop`, `product`, or `item`), `storageKey`, `url`, and `uploadedAt`.

### Upload or replace an image

`PUT /api/business-profile/images/{slot}`

Send raw file bytes with `Content-Type: application/octet-stream` and an
`X-Image-Content-Type` header matching the file (`image/jpeg`, `image/png`, or
`image/webp`). Files are limited to 10 MB. The server checks the image
signature before saving and returns the stored image in `data.image`.

### Delete a saved image

`DELETE /api/business-profile/images/{slot}`

Removes the image from Convex Storage and deletes its slot reference. Saving
all three slots from the owner profile queues an automatic flyer; it no longer
publishes a raw photo.

## Social Accounts

### Eddy-managed accounts (new owners)

Owner accounts created after the managed-accounts change have
`users.socialMode = "EDDY_OFFICIAL"`, set by the server in `users:createUser`.
For these owners:

- `GET /api/social/accounts` returns only Eddy's official Facebook Page
  (`id: "eddy:facebook"`) and Instagram (`id: "eddy:instagram"`), each with
  `"managed": true`. Tokens are never returned.
- Flyers are posted and scheduled to both official accounts using the server's
  `META_PAGE_*` and `META_IG_*` credentials.
- These calls fail with `403 SOCIAL_ACCOUNTS_MANAGED`:
  `GET /api/social/meta/connect`, `PATCH /api/social/accounts/{id}` and
  `DELETE /api/social/accounts/{id}`. The OAuth callback also refuses to attach
  accounts.
- Publishing fails with `503 META_NOT_CONFIGURED` if the official Page or
  Instagram credentials are missing on the server.

Owners created before this change have no `socialMode`. They keep their own
Meta connections exactly as described below.

### Owner-connected accounts (existing owners)

Facebook and Instagram connections are owner-specific. Each owner connects
through Meta OAuth; server-wide page or Instagram tokens do not appear as
connected accounts for users.

Use `GET /api/social/meta/connect` to start OAuth, then manage the authenticated
owner's accounts with `GET /api/social/accounts`. Disconnect an account with
`DELETE /api/social/accounts/{id}`. After disconnecting, the owner can reconnect
through Meta OAuth. If configured, a server-managed Instagram account is also
shown to owners and used for Instagram publishing; it cannot be disconnected
from an individual owner session.

Meta OAuth requests `business_management` in addition to the Page permissions so
Eddy can find Pages assigned through a Business portfolio, not only Pages
returned by `/me/accounts`. That permission must be enabled for the Meta app and
granted during the owner's next Facebook reconnection.

When Meta OAuth returns multiple Facebook Pages, the Social Media Integrations
page lets the owner choose which Page Eddy uses for Facebook publishing. The
selection is saved per owner and does not change the Instagram publishing
account. Select a Page with `PATCH /api/social/accounts/{id}` and body
`{"isSelected":true}`; the same endpoint continues to accept
`{"autoPublish":true}` or `{"autoPublish":false}` for publishing preferences.

## Flyers

Flyer generation and publishing endpoints require an owner token. Flyer jobs
are persisted in Convex and processed by the backend publishing worker.

### List flyers

`GET /api/flyers`

Returns the authenticated owner's flyer records and generation/publication
status. Coupon code hashes are never returned.

### Queue an automatic flyer

`POST /api/flyers/automatic`

Request body:

```json
{
  "businessName": "Example Shop",
  "businessCategory": "Cafe",
  "businessLocation": "Lucknow",
  "language": "HINGLISH"
}
```

`language` is `HINDI`, `ENGLISH`, or `HINGLISH`. All three saved business image
slots must exist. The server picks one at random, asks the AI flyer service
(Gemini first, xAI as fallback) to research a current India-relevant trend
and generate flyer artwork/copy, then, if the
owner's auto-publish setting is on, schedules the generated flyer for Facebook
and Instagram 72 hours after generation.
The request returns `202 Accepted` with the queued flyer in `data.flyer`.

### Auto-publish setting

`GET /api/flyers/settings` and `PATCH /api/flyers/settings` (owner)

```json
{"autoPublish":false}
```

Returns `{ settings: { autoPublish } }`. The setting defaults to `true` for every
owner, including existing ones. The server reads it when a flyer finishes
generating:

- `true`: the flyer is scheduled to Facebook and Instagram 72 hours after
  generation.
- `false`: the flyer stays `READY`. The owner publishes it now or schedules it
  from Flyer Studio.

Changing the setting does not move flyers that are already scheduled. The
owner can reschedule or cancel those individually.

### Upload a source image for a custom flyer

`POST /api/flyers/images`

Send raw image bytes as `application/octet-stream` (maximum 10 MB). The server
validates and stores the image in Convex Storage. The response includes its
public URL in `data.image.url`.

### Queue a custom flyer

`POST /api/flyers/generate`

Request body:

```json
{
  "businessName": "Example Shop",
  "businessCategory": "Cafe",
  "businessLocation": "Lucknow",
  "topic": "Diwali Festival",
  "language": "HINDI",
  "imageUrl": "https://storage.example/source.jpg",
  "coupon": {"enabled": true, "offer": {"type": "PERCENT", "percent": 5}}
}
```

`coupon` is optional. If it is missing or `{"enabled":false}`, the flyer has no
coupon code. See Flyer Coupons for the offer types.

`imageUrl` must be HTTPS and publicly accessible to the AI providers and Meta. The topic can be
typed by the owner or selected from the frontend suggestions. The server enforces a single generation per owner in any rolling 72-hour
period across both automatic and custom flyers. Generation returns
`202 Accepted`; the owner can track status in Flyer Studio. When auto-publish is
on (the default), every generated flyer is scheduled to Facebook and Instagram
72 hours after generation. The owner can change the scheduled time in Flyer Studio, or publish a
custom flyer immediately.

### Publish a ready custom flyer immediately

`POST /api/flyers/{id}/publish`

Publishes the ready custom flyer to the owner's active Facebook Page and
Instagram professional account. Returns the social post in `data.post`.

### Edit a flyer's caption

`PATCH /api/flyers/:id/caption` (owner)

```json
{"caption":"Fresh chai and warm samosas — see you at the counter!","hashtags":["#chai","#Lucknow"]}
```

- Allowed while the flyer is `READY` or `SCHEDULED`. Otherwise it fails with `409 FLYER_CAPTION_LOCKED`; this also happens if scheduled publishing has already started.
- When the flyer is `SCHEDULED`, the pending social post's caption is updated in the same transaction, so the edited text is what gets posted.
- Validation: caption 1–2,200 characters after trimming. Up to 30 hashtags of letters, numbers and underscores, including Hindi; a missing `#` is added. Duplicates are removed.
- Caption + blank line + hashtags must fit Instagram's 2,200 characters (`400 CAPTION_TOO_LONG`).
- Returns `{ flyer }` with the saved caption and hashtags.

### Share a flyer to the Eddy feed

`PATCH /api/flyers/:id/eddy-feed` (owner)

```json
{"shared":true}
```

- Generating a flyer no longer puts it in the Eddy feed. New flyers start with `sharedToEddyFeed: false`, and customers see a flyer in their feed and on the shop page only after the owner shares it. Send `{"shared":false}` to take it out again.
- Flyers created before this option existed have no `sharedToEddyFeed` value and stay visible.
- This choice is separate from Facebook/Instagram publishing and scheduling.
- Allowed once the flyer is generated (`READY`, `SCHEDULED` or `PUBLISHED`); otherwise `409 FLYER_NOT_READY`. Another owner's flyer returns `404 FLYER_NOT_FOUND`.
- Returns `{ flyer }` with the updated `sharedToEddyFeed`.

### Delete a flyer

`DELETE /api/flyers/:id` (owner)

- The flyer is hidden at once from Flyer Studio, the Eddy feed and the shop page, and its coupon code stops working. A pending scheduled social post is cancelled in the same transaction. Posts already on Facebook or Instagram are not removed there.
- A background job (hourly) permanently deletes the flyer and its generated image from Convex 48 hours after deletion. A flyer is kept until its 72-hour generation cooldown has also passed, so deleting does not allow an earlier new flyer.
- Refused with `409` while the flyer is generating (`FLYER_GENERATING`), while a customer holds an unused, unexpired coupon from it (`FLYER_COUPON_IN_USE`), or while its post is being published (`FLYER_PUBLISHING`). Another owner's flyer returns `404 FLYER_NOT_FOUND`.
- Returns `{ id }`. Coupon ledger entries (`couponTransactions`) are kept.

### Schedule a ready custom flyer

`POST /api/flyers/{id}/schedule`

Request body:

```json
{"scheduledAt":"2030-10-15T10:30:00.000Z"}
```

The timestamp must be in the future. The ready custom flyer is queued for the
selected time on both connected platforms.

## Flyer Coupons

Coupons are optional and chosen by the owner when creating a custom flyer.
Automatic flyers never carry a coupon. When the owner turns the coupon on, they
pick one offer:

- `{"type":"PERCENT","percent":3|5|10}`
- `{"type":"FREE_ITEM","item":"Masala chai"}` (`item` is optional, up to 60 characters)
- `{"type":"CUSTOM","text":"Buy 1 get 1 on samosas"}` (2–80 characters)

The server then generates one unique eight-character code. The flyer image
shows only the code and "MYSTERY OFFER · REDEEM ON EDDY", so the offer stays a
surprise until the customer claims the code. The plaintext code is not stored
in Convex; only its hash is. Codes are one-time and expire 96 hours after
generation.

Responses describe the offer as `offer`:
`{"type":"PERCENT","percent":5}`, `{"type":"FREE_ITEM","text":"Masala chai"}` or
`{"type":"CUSTOM","text":"…"}`. Older coupons, which only stored a percentage,
are returned as `PERCENT`.

### Claim a flyer code

`POST /api/coupons/claim` (customer)

Request body: `{"code":"AB12CD34"}`. An atomic claim assigns the code to the
first customer to redeem it and returns the coupon, including its `offer`, in
`data.coupon`. The customer app reveals the offer with a gift-box animation.
Each code works once. Invalid or expired codes are rejected. If another
customer already claimed the code, the claim fails with
`409 COUPON_ALREADY_CLAIMED` ("This code has already been used."). If the same
customer enters it again, it fails with `409 COUPON_ALREADY_YOURS`.

### List the customer's available coupons

`GET /api/coupons/mine` (customer)

Returns the authenticated customer's unexpired coupons that have not been
approved as redeemed.

### Request coupon use

`POST /api/coupons/{id}/request` (customer)

The customer requests use of a coupon at the issuing shop. The request appears
in that owner's coupon dashboard with the customer's name.

### List the owner's pending requests

`GET /api/coupons/owner/requests` (owner)

Returns only pending requests for coupons issued by the authenticated owner.

### Approve a request

`PATCH /api/coupons/owner/requests/{id}/approve` (owner)

For a `PERCENT` offer, the request body is `{"billAmount":100}`. Convex
atomically applies the percentage, marks the coupon used, and records the
discount amount in the owner's coupon-balance ledger. A `PERCENT` offer without
a bill amount fails with `400 INVALID_BILL_AMOUNT`.

For a `FREE_ITEM` or `CUSTOM` offer, send an empty body. The coupon is marked
used and a ledger entry is recorded with `offerType`, `offerText` and a
discount amount of 0.

The approved coupon is removed from the customer's available coupons. The
response is `{ redemption: { id, discountAmount, offer } }`.

### Reject a request

`PATCH /api/coupons/owner/requests/{id}/reject` (owner)

Rejects a pending request. The customer can submit a new request for the
coupon, provided it has not expired.

### Read the owner's coupon balance and ledger

`GET /api/coupons/owner/balance` (owner)

Returns the accumulated coupon balance and its immutable transaction history.

## QR Scans and Streaks

### Record a QR scan

`POST /api/qr/scan` (customer)

The response also has a `streak` object when the scan updated the customer's streak:

```json
{"currentStreak":5,"countedToday":true,"reset":false,"milestoneDay":5,"bonusCoinsAwarded":10,"bonusCoinsCredited":10}
```

`countedToday` is `false` for the second and later scans on the same day. `bonusCoinsCredited` can be lower than `bonusCoinsAwarded` when the 100-coin wallet limit applies. A credited bonus writes a `STREAK_BONUS` wallet transaction.

### Read the customer's streak

`GET /api/rewards/streak` (customer)

```json
{"currentStreak":7,"bonusCoinsEarned":10,"lastActiveDate":"2026-12-09","scannedToday":true,"cycleDay":7,"cycleLength":30,
 "nextMilestone":{"day":20,"coins":15,"daysLeft":13,"atStreak":20},
 "milestones":[{"day":5,"coins":10},{"day":20,"coins":15},{"day":30,"coins":20}],
 "resetAfterInactiveDays":1,"daysUntilNextBonus":13}
```

Rules, enforced only on the server:
- A streak day is an Asia/Kolkata calendar day with at least one valid scan.
- Only unbroken daily streaks count: missing a single day resets the streak.
- Milestones repeat every 30 days: day 5 = +10, day 20 = +15, day 30 = +20 (then day 35, 50, 60…).
- Each customer account can record at most 3 scans of the same shop's QR per Asia/Kolkata calendar day; a fourth scan at that shop fails with error code `DAILY_SCAN_LIMIT_REACHED`. There is no cap across different shops. In the scan response, `scansToday` and `scansLeft` count this shop only. `GET /api/qr/status` returns `{ scansToday }`, the total across all shops.

## Reviews

After a customer scans a shop's QR standee and spins, the app asks "Want to
leave a review?". Reviews are optional.

### Leave a review

`POST /api/reviews` (customer)

```json
{"scanId":"…","rating":5,"comment":"Great chai!"}
```

- `rating` is a whole number from 1 to 5. `comment` is optional, up to 500 characters, and trimmed.
- The scan must belong to the signed-in customer. The shop and owner are taken from the scan, never from the request.
- Each scan can be reviewed once. A second review fails with `409 REVIEW_ALREADY_SUBMITTED`.
- An unknown scan, or someone else's scan, fails with `404 REVIEW_SCAN_NOT_FOUND`.
- The customer's name is stored with the review: their Eddy `@username` when
  they have one, otherwise their Clerk name.

### Check whether a scan was reviewed

`GET /api/reviews/scan/{scanId}` (customer) returns `{ review: { id, rating } | null }`.

### Read the customer's own reviews

`GET /api/reviews/mine` (customer) returns
`{ reviews: [{ id, businessId, businessName, rating, comment, createdAt }] }`,
newest first (the 200 most recent). `businessName` is the shop's current name.

### Read the shop's reviews

`GET /api/reviews/owner` (owner) returns
`{ reviews: [{ id, customerId, customerName, rating, comment, createdAt }] }`,
newest first (the 200 most recent). `customerName` is the reviewer's current
`@username` when they have one, so older reviews show it too.

## Follows, Feed and Shop Pages

Every shop has its own public page at `/shop/{businessId}`, where
`businessId` is the business record's id. Customers can follow a shop from
that page (source `LINK`) or straight after scanning its QR standee
(source `QR`). Flyers appear inside Eddy as soon as they are generated
(status `READY`, `SCHEDULED` or `PUBLISHED`), whether or not they have been
posted to Instagram or Facebook yet.

### Read a shop's public page

`GET /api/shops/{businessId}` (public, no sign-in) returns
`{ shop: { id, name, category, address, openingHours, openNow, photoUrl, followerCount, following, flyers } }`.
`photoUrl` is the owner's saved `shop` slot image (the shop page cover), or `null`.
`openingHours` is `{ days, openTime, closeTime }` or `null` before the owner saves timings.
`openNow` is worked out by the server in Indian time; it is `null` when no hours are saved.
`flyers` holds up to 6 recent flyers: `{ id, businessId, businessName, title, imageUrl, caption, hashtags, createdAt }`.
`following` is always `false` here. An unknown id fails with `404 SHOP_NOT_FOUND`.

### Follow state, follow and unfollow

```text
GET    /api/follows/{businessId}   (customer)  -> { following, followerCount }
PUT    /api/follows/{businessId}   (customer)  body {"source":"QR"|"LINK"}  -> { following: true, followerCount }
DELETE /api/follows/{businessId}   (customer)  -> { following: false, followerCount }
```

- Following is idempotent: following twice keeps one record. `source` defaults to `LINK`.
- The customer comes from the Clerk session; the shop's owner is looked up server-side.
- An owner cannot follow their own shop (`400 CANNOT_FOLLOW_OWN_SHOP`).

### Read the customer's feed

`GET /api/feed` (customer) returns `{ shops: [{ id, name, category }], flyers: [...] }`:
the shops they follow (by name) and up to 50 flyers from those shops, newest first.
Only flyers the owner has shared to the Eddy feed are included.

### Read the owner's follower count

`GET /api/followers/me` (owner) returns `{ followerCount }` (0 before the shop exists).

## Subscription and Billing

### Read the owner's plan and invoices

`GET /api/subscription` (owner)

```json
{"subscription":{"id":"…","planName":"Eddy Pro","status":"ACTIVE","amountPaise":29900,"currency":"INR","interval":"MONTHLY","currentPeriodEnd":"2027-01-01T00:00:00.000Z"},
 "invoices":[{"id":"…","amountPaise":29900,"currency":"INR","status":"PAID","periodStart":"…","periodEnd":"…","invoiceUrl":null,"createdAt":"…"}]}
```

- Read-only.
- `subscription` is `null` and `invoices` is empty until a subscription exists.
- Data lives in the Convex `subscriptions` and `subscriptionInvoices` tables.
- Only the backend writes these tables, and only after Razorpay verifies a payment or sends a webhook. Never write them from a frontend success message.
- Status values: `PENDING`, `ACTIVE`, `PAST_DUE`, `CANCELLED`, `EXPIRED`. Invoice status values: `PAID`, `FAILED`, `REFUNDED`.
- Amounts are in paise, as Razorpay reports them.
- The 12 most recent invoices are returned.

## Server Configuration

Set `GEMINI_API_KEY` (primary AI provider; `XAI_API_KEY` is the optional
fallback), `CONVEX_URL`, and `EDDY_CONVEX_SECRET` in the backend
environment. Set the same `EDDY_CONVEX_SECRET` value in the Convex deployment
environment so flyer and coupon functions accept calls from the backend. Do
not expose these values in frontend configuration. Meta publishing additionally
requires connected, active Facebook and Instagram accounts and valid Meta
publishing permissions.
