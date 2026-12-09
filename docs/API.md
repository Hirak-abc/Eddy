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
slots must exist. The server picks one at random, asks xAI to research a
current India-relevant trend and generate flyer artwork/copy, then, if the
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
  "imageUrl": "https://storage.example/source.jpg"
}
```

`imageUrl` must be HTTPS and publicly accessible to xAI. The topic can be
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

### Schedule a ready custom flyer

`POST /api/flyers/{id}/schedule`

Request body:

```json
{"scheduledAt":"2030-10-15T10:30:00.000Z"}
```

The timestamp must be in the future. The ready custom flyer is queued for the
selected time on both connected platforms.

## Flyer Coupons

Every successfully generated flyer receives one server-generated, unique
eight-character code and one discount chosen with these probabilities:

- 3% discount: 50%
- 5% discount: 45%
- 10% discount: 5%

The flyer image shows the code in a CAPTCHA-style overlay. The plaintext code
is not stored in Convex; only its hash is stored. Flyer codes are one-time and
expire 96 hours after generation.

### Claim a flyer code

`POST /api/coupons/claim` (customer)

Request body: `{"code":"AB12CD34"}`. An atomic claim assigns the code to the
first customer to redeem it and returns the coupon in `data.coupon`. Invalid,
expired, or already-claimed codes are rejected.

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

Request body: `{"billAmount":100}`. The owner supplies the purchase total;
Convex atomically applies the percentage discount, marks the coupon used, and
records the discount amount in the owner's coupon-balance ledger. The approved
coupon is removed from the customer's available coupons.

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
- Each customer account can record at most 3 QR scans per Asia/Kolkata calendar day; a fourth scan fails with error code `DAILY_SCAN_LIMIT_REACHED`.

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

Set `XAI_API_KEY`, `CONVEX_URL`, and `EDDY_CONVEX_SECRET` in the backend
environment. Set the same `EDDY_CONVEX_SECRET` value in the Convex deployment
environment so flyer and coupon functions accept calls from the backend. Do
not expose these values in frontend configuration. Meta publishing additionally
requires connected, active Facebook and Instagram accounts and valid Meta
publishing permissions.
