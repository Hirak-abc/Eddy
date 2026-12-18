# Eddy — System Architecture

## 1. Overview

Eddy is a SaaS platform for small and medium-sized businesses that combines:

- AI-powered flyer generation
- Automatic trend-based marketing
- AI-generated hashtags
- Instagram/Facebook publishing
- Social media analytics
- Customer rewards and spin wheels
- QR-based shop interactions
- Customer wallets and coin redemption
- Flyer coupons
- Customer reviews
- Business subscriptions
- Owner analytics

The system follows a **modular monolith architecture**.

The frontend and backend are deployed independently, while the backend contains logically separated business domains.

---

## 2. Architecture Principles

1. **Modular Monolith First**
   - One Express.js backend.
   - Business functionality is separated into modules.
   - Modules communicate through services rather than directly manipulating each other's internals.

2. **API-First Backend**
   - React communicates with the backend through REST APIs.
   - Express.js is responsible for request handling, authorization, validation and business orchestration.

3. **Server-Side Business Rules**
   - Wallet balances, rewards, coupon validity, QR limits, streaks and transactions are controlled server-side.
   - The frontend must never be trusted to calculate or modify financial/reward state.

4. **External Services Behind Service Abstractions**
   - Clerk handles authentication.
   - Gemini handles AI generation, with xAI as fallback.
   - Meta Graph API handles social publishing and analytics.
   - Razorpay handles payments.
   - Cloudflare R2 handles flyer/image storage.

5. **Event/Job-Based Processing Where Appropriate**
   - Trend discovery, flyer generation, scheduled publishing and analytics synchronization should run asynchronously.
   - Long-running AI and social API operations should not block normal HTTP requests.

6. **Single Source of Truth**
   - Convex stores application state.
   - R2 stores binary flyer/image assets.
   - External platforms remain the source of truth for their respective social media metrics.

---

# 3. High-Level Architecture

```mermaid
flowchart TB

    Client["React + TypeScript<br/>Web Application"]

    subgraph Frontend["Frontend"]
        UI["UI Components"]
        OwnerUI["Owner Dashboard"]
        CustomerUI["Customer Experience"]
        AnalyticsUI["Analytics"]
    end

    Client --> UI
    UI --> OwnerUI
    UI --> CustomerUI
    UI --> AnalyticsUI

    UI --> API["Express.js + TypeScript<br/>REST API"]

    subgraph Backend["Backend — Modular Monolith"]

        API --> Auth["Authentication & Authorization"]

        API --> Identity["Identity Module"]
        API --> Business["Business Module"]
        API --> Flyer["Flyer Module"]
        API --> Reward["Rewards Module"]
        API --> Wallet["Wallet Module"]
        API --> Coupon["Coupon Module"]
        API --> Social["Social Module"]
        API --> Analytics["Analytics Module"]
        API --> Payment["Payment Module"]
        API --> Review["Review Module"]
        API --> QR["QR Module"]
        API --> Discovery["Shop Discovery Module"]

        Flyer --> AI["AI Service"]
        Flyer --> Storage["Storage Service"]

        Social --> Meta["Meta Graph API"]
        Analytics --> Meta

        Payment --> Razorpay["Razorpay"]

        Auth --> Clerk["Clerk"]

        AI --> GEMINI["Google Gemini API"]
        AI -.fallback.-> XAI["Grok / xAI API"]

        Storage --> R2["Cloudflare R2"]

        Identity --> DB["Convex"]
        Business --> DB
        Flyer --> DB
        Reward --> DB
        Wallet --> DB
        Coupon --> DB
        Social --> DB
        Analytics --> DB
        Payment --> DB
        Review --> DB
        QR --> DB
        Discovery --> DB
    end

    GA["Google Analytics 4"]

    Client --> GA
```

---

# 4. Technology Stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React + TypeScript | Web application and user interfaces |
| Styling | Tailwind CSS | UI styling |
| Backend | Express.js + TypeScript | REST API and business logic |
| Authentication | Clerk | Signup, login, sessions and identity |
| Database | Convex | Application data and transactional state |
| AI | Google Gemini API (primary), Grok / xAI API (fallback) | Flyer and hashtag generation |
| Social Publishing | Meta Graph API | Instagram/Facebook publishing |
| Social Analytics | Meta Graph API | Reach, engagement and comments |
| Payments | Razorpay | Business subscription payments |
| Object Storage | Cloudflare R2 | Flyer and image storage |
| QR Codes | `qrcode` npm package | Business QR generation |
| Validation | Zod | Request and response validation |
| Product Analytics | Google Analytics 4 | Product usage analytics |
| Frontend Deployment | Vercel | React application hosting |
| Backend Deployment | Render / Railway | Express API hosting |
| Version Control | Git + GitHub | Source control |
| CI/CD | GitHub Actions | Automated testing and deployment |

---

# 5. Repository Architecture

```text
eddy/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── lib/
│   │   ├── types/
│   │   ├── routes/
│   │   └── App.tsx
│   │
│   ├── public/
│   ├── package.json
│   └── tsconfig.json
│
├── server/
│   ├── src/
│   │   ├── app.ts
│   │   ├── server.ts
│   │   │
│   │   ├── config/
│   │   │   ├── env.ts
│   │   │   └── constants.ts
│   │   │
│   │   ├── middleware/
│   │   │   ├── auth.middleware.ts
│   │   │   ├── error.middleware.ts
│   │   │   ├── validation.middleware.ts
│   │   │   └── rate-limit.middleware.ts
│   │   │
│   │   ├── modules/
│   │   │   ├── identity/
│   │   │   ├── business/
│   │   │   ├── flyer/
│   │   │   ├── rewards/
│   │   │   ├── wallet/
│   │   │   ├── coupons/
│   │   │   ├── social/
│   │   │   ├── analytics/
│   │   │   ├── payments/
│   │   │   ├── reviews/
│   │   │   ├── qr/
│   │   │   └── discovery/
│   │   │
│   │   ├── integrations/
│   │   │   ├── clerk/
│   │   │   ├── ai/          # FLYER_AI_CLIENT: provider selection + fallback
│   │   │   ├── gemini/
│   │   │   ├── xai/
│   │   │   ├── meta/
│   │   │   ├── razorpay/
│   │   │   └── r2/
│   │   │
│   │   ├── jobs/
│   │   │   ├── trend.job.ts
│   │   │   ├── flyer.job.ts
│   │   │   ├── publishing.job.ts
│   │   │   └── analytics.job.ts
│   │   │
│   │   ├── utils/
│   │   └── types/
│   │
│   ├── package.json
│   └── tsconfig.json
│
├── convex/
│   ├── schema.ts
│   ├── users.ts
│   ├── businesses.ts
│   ├── flyers.ts
│   ├── rewards.ts
│   ├── wallets.ts
│   ├── coupons.ts
│   ├── transactions.ts
│   ├── social.ts
│   ├── analytics.ts
│   └── ...
│
├── .github/
│   └── workflows/
│       ├── frontend.yml
│       └── backend.yml
│
├── docs/
│   ├── API.md
│   └── ARCHITECTURE.md
│
├── .env.example
├── .gitignore
├── README.md
└── package.json
```

---

# 6. Backend Module Architecture

Each module should follow the same internal structure.

```text
module/
├── module.routes.ts
├── module.controller.ts
├── module.service.ts
├── module.repository.ts
├── module.schema.ts
├── module.types.ts
└── module.utils.ts
```

### Responsibility of each layer

```text
Route
  ↓
Controller
  ↓
Service
  ↓
Repository / Convex
  ↓
Database
```

### Route

Defines HTTP endpoints.

Example:

```text
POST /api/flyers
GET  /api/flyers
GET  /api/flyers/:id
POST /api/flyers/:id/publish
```

### Controller

Responsible for:

- Reading HTTP request data
- Calling services
- Returning HTTP responses
- Mapping errors to HTTP status codes

Controllers should contain minimal business logic.

### Service

Contains business rules.

For example:

```text
FlyerService
    ↓
Generate flyer
    ↓
Generate hashtags
    ↓
Create coupon
    ↓
Store flyer metadata
    ↓
Return flyer
```

### Repository

Handles database operations.

The service should not contain raw database queries throughout the business logic.

---

# 7. Core Backend Modules

## 7.1 Identity Module

Responsible for:

- Owner/customer roles
- User profile
- Clerk user mapping
- Authorization
- Account status

Clerk remains responsible for authentication.

The application stores the required application-specific user information in Convex.
Convex validates Clerk JWTs using `CLERK_FRONTEND_API_URL`, which must match the
issuer configured for the Clerk application. The client sends Clerk's session
token; enable the Convex integration in Clerk so its session token includes the
`convex` audience required by Convex's `applicationID: 'convex'`. Express verifies
the Clerk token and loads the user's role from Convex; the browser's role metadata
is not an authorization source.

## 7.2 Business Module

Responsible for:

- Business registration
- Business profile
- Business category
- Business location
- Contact information
- Verification status
- Business images
- Owner settings
- Automatic publishing preference

Business type and location are also consumed by the flyer and hashtag modules.

## 7.3 Flyer Module

Responsible for:

- Automatic trend flyers
- Manual flyer generation
- Flyer drafts
- Flyer selection
- Flyer scheduling
- Flyer publishing state
- Flyer metadata
- Flyer limits
- Flyer coupons

Automatic flow:

```text
Trend
  ↓
Select Business Image
  ↓
Generate Flyer
  ↓
Generate Hashtags
  ↓
Generate Coupon
  ↓
Save Draft
  ↓
Owner Review
  ↓
Publish / Schedule
```

---

# 8. AI Architecture

The AI integration should be isolated behind an internal service.

```text
Flyer Service
      │
      ▼
AI Service
      │
      ├── Trend Context
      ├── Business Context
      ├── Image Context
      └── Flyer Context
      │
      ▼
Google Gemini API (primary) / Grok / xAI API (fallback)
```

The AI service exposes application-level methods such as:

```typescript
generateFlyer()
generateHashtags()
```

The rest of the application should not directly call Gemini or xAI. The flyer module uses `FLYER_AI_CLIENT` (`server/src/integrations/ai/`), which tries Gemini first (Google Search grounded trend brief + Gemini image model poster that keeps the owner's photo as the hero) and falls back to xAI when Gemini is unconfigured or fails.

This allows the AI provider to be replaced later without rewriting the flyer module.

---

# 9. Hashtag Generation

Hashtag generation uses:

```text
Business Type
+
Business Location
+
Flyer Topic
+
Trend
```

Example:

```text
Business:
Food Stall

Location:
Hazratganj, Lucknow

Topic:
Food / Trending Content
```

Possible generated tags:

```text
#Hazratganj
#HazratGanjLucknow
#LucknowEats
#HazratganjEats
```

---

# 10. Social Media Module

The Social module abstracts Meta Graph API.

```text
Social Module
     │
     ├── Connect Account
     ├── Store Account Metadata
     ├── Publish Post
     ├── Publish Image
     ├── Fetch Post Status
     └── Fetch Social Metrics
             │
             ▼
       Meta Graph API
```

The module should handle:

- Instagram connection
- Facebook connection
- Access token handling
- Publishing
- Post IDs
- Publishing status
- API errors
- Social account metadata

## Social account modes

Each owner has a `users.socialMode`, which only the server sets:

- `EDDY_OFFICIAL`: given to every owner created after this change, in
  `users:createUser`. These owners publish to Eddy's official Facebook Page and
  Instagram account. The accounts are built from server env
  (`META_PAGE_*`, `META_IG_*`) in `social.env-accounts.ts` and use the ids
  `eddy:facebook` and `eddy:instagram`. Their tokens never leave the server. The
  service refuses connect, OAuth callback, select, auto-publish and disconnect
  for these owners with `403 SOCIAL_ACCOUNTS_MANAGED`, and the Social page shows
  the accounts as locked.
- `OWN` (or missing): owners created earlier. They keep connecting their own
  accounts through Meta OAuth. Owners in this mode cannot target the `eddy:*` ids.

---

# 11. Social Analytics Architecture

Social analytics should be synchronized from Meta rather than calculated by the application.

```text
Meta Graph API
      │
      ▼
Analytics Sync Job
      │
      ▼
Analytics Module
      │
      ▼
Convex
      │
      ▼
Owner Analytics Dashboard
```

Possible metrics include:

- Reach
- Reactions
- Engagement
- Comments
- Performance over time
- Flyer-level performance

Actual available metrics depend on what the connected Meta APIs expose.

---

# Engagement: follows, feed and shop pages

The engagement module (`server/src/modules/engagement`) owns shop follows,
the customer feed and each shop's public page.

```text
Customer scans QR ──► Follow (source QR) ─┐
Shop link /shop/:businessId ─► Follow (LINK) ┤
                                          ▼
                              Convex follows table
                                          │
          ┌───────────────────────────────┼──────────────────────┐
          ▼                               ▼                      ▼
Customer feed (GET /api/feed)   Public shop page        Owner dashboard
flyers of followed shops        (GET /api/shops/:id)    follower count
```

- A follow stores `customerId`, `businessId` (the business record id),
  `ownerId` and `source`. One record per customer and shop.
- Flyers are stored by owner, so the feed joins `follows.businessId` →
  `businesses.ownerId` → `flyers.by_owner_created`. Generated flyers are
  shown inside Eddy as soon as they are `READY`; Meta publishing is separate.
- The shop page is public and read-only; following needs a signed-in customer.

---

# 12. Wallet Architecture

Wallet operations are security-sensitive and must be server-controlled.

There are two wallet concepts:

```text
Customer Wallet
        │
        └── Coins

Owner Eddy Wallet
        │
        └── Internal rupee balance and credit ledger in paise
```

Customer rules:

```text
Minimum redemption = 50 coins
Maximum redemption per request = 100 coins and cannot exceed available balance
Maximum wallet capacity = 100 available + reserved Coins
Conversion = 1 Coin = ₹1
Owner approval credits the internal wallet; bank payout is separate
```

---

# 13. Wallet Transaction Flow

```mermaid
sequenceDiagram

    participant C as Customer
    participant API as Express API
    participant DB as Convex
    participant O as Owner

    C->>API: Choose a shop and Coins (minimum 50)
    API->>DB: Validate available balance; reserve selected Coins
    API-->>O: Show pending request in owner dashboard

    O->>API: Approve / Reject

    alt Approved
        API->>DB: Move reserved Coins to spent
        API->>DB: Credit owner internal wallet at 1 Coin = ₹1
        Note over DB: Wallet credit is not a bank transfer
    else Rejected
        API->>DB: Release reserved Coins
    end
```

Legacy owner receivables can still be submitted as a settlement batch. An administrator records
the outcome through `POST /api/settlements/batches/:batchId/outcome`; recording `PAID`
requires a payment reference. This records the operator's assertion only and does not
initiate a bank transfer or payment-provider transaction.

---

# 14. Transaction Ledger

Wallet balances should not be the only record.

Every financial/reward operation should create an immutable transaction record.

Example:

```text
Transaction
├── id
├── type
├── customerId
├── businessId
├── amount
├── coinAmount
├── status
├── createdAt
├── approvedAt
└── metadata
```

Possible transaction types:

```text
COIN_REWARD
COIN_REDEMPTION
DISCOUNT_REDEMPTION
STREAK_BONUS
FOLLOW_REWARD
COUPON_REDEMPTION
```

This provides an audit trail for fraud prevention and settlement.

---

# 15. Rewards Module

Responsible for:

- Spin wheel
- Reward configuration
- Coin rewards
- Discount rewards
- Free-item rewards
- Reward history
- Daily QR scan limits

Example:

```text
Customer
   ↓
Scan QR
   ↓
Shop Environment
   ↓
Spin Wheel
   ↓
Reward Engine
   ├── Coins
   ├── Discount
   └── Other Reward
```

---

# 16. QR Module

Every business receives a unique QR code.

```text
Business
    ↓
Generate QR
    ↓
Encode Opaque Random Token
    ↓
Customer Scans
    ↓
Shop Environment
```

Example URL:

```text
https://eddy.app/customer/scan?qrToken={opaqueToken}
```

New shop QRs are enabled immediately and can resolve or accept scans after creation.
Owners can disable a QR from the shop QR page.
Convex persists the shop's opaque QR token; the PNG/SVG is regenerated from that token
and the current app origin. Deployments must point the Express API at the intended Convex
deployment, and QR codes printed before deployment must be regenerated on the deployed
app origin.

---

# 17. QR Scan Protection

The backend tracks QR activity.

Current rule:

```text
Maximum QR scans = 100 / customer / UTC day
```

The scan date and timestamp are generated in Convex so clients cannot bypass the limit
by submitting a different date. A scan records eligibility only; it does not credit Coins.
Each accepted scan can be used for one server-authoritative spin.

```text
Request
   ↓
Authenticate Customer
   ↓
Identify Business
   ↓
Check Daily Scan Count
   ↓
If < 100
   → Record Scan
   → Continue
Else
   → Reject
```

Reward cycles contain exactly 100 shuffled coin outcomes per shop: 50 × 2 Coins, 30 × 3,
10 × 4, 7 × 5, and 3 × 10. A spin is tied to its scan and can only be credited once.
Legacy shop cycles are replaced with the current distribution on their next spin.
The customer's wallet is capped at 100 available plus reserved Coins; any overflow
is reported but not credited.

---

# 18. Streak Module

The streak system is calculated server-side.

Rules:

```text
Eligible QR activity
        ↓
Consecutive day
        ↓
Streak +1
```

Milestones (repeat every 30 days):

```text
5 days   → +10 coins
20 days  → +15 coins
30 days  → +20 coins
```

Only unbroken daily streaks count: missing a single day resets the streak.
Each customer account can record at most 3 scans of the same shop's QR per day (Asia/Kolkata); there is no cap across different shops.
Rules live in `convex/streakRules.ts` and are applied inside `qr:recordScan`.

---

# 19. Coupon Module

Each flyer may have a one-time coupon.

```text
Flyer
  ↓
Coupon Code
  ↓
Expiry
  ↓
Customer enters code
  ↓
Verify
  ├── Business
  ├── Expiry
  ├── Status
  └── Previous Usage
  ↓
Redeem
```

Current rule:

```text
Coupon validity = 96 hours
Coupon usage = one-time
```

---

# 20. Payments Module

Razorpay handles owner subscription payments.

```text
Owner
  ↓
Checkout
  ↓
Razorpay
  ↓
Payment Success
  ↓
Webhook
  ↓
Backend
  ↓
Verify Payment
  ↓
Activate Subscription
```

The backend should rely on Razorpay webhook/payment verification rather than trusting a frontend success message.

---

# 21. Storage Architecture

Cloudflare R2 stores binary assets.

```text
React
  ↓
Express API
  ↓
R2 Service
  ↓
Cloudflare R2
```

Store in R2:

```text
/businesses/{businessId}/images/
    shop.jpg
    product.jpg
    item.jpg

/flyers/{businessId}/{flyerId}/
    flyer.png
```

Convex should store metadata such as:

```text
flyerId
businessId
storageKey
status
createdAt
```

The database should not store large binary flyer files.

---

# 22. Validation Architecture

Zod is used at the API boundary.

```text
HTTP Request
     ↓
Zod Schema
     ↓
Valid?
   /    \
 No      Yes
 ↓        ↓
400     Controller
          ↓
        Service
```

Example:

```typescript
const createBusinessSchema = z.object({
  name: z.string().min(2),
  category: z.string(),
  location: z.string(),
});
```

Zod should validate:

- Request body
- Query parameters
- Route parameters
- External API responses where useful

---

# 23. Authentication and Authorization

Clerk handles authentication.

```text
React
  ↓
Clerk
  ↓
Authenticated Session
  ↓
Express Middleware
  ↓
Verify Identity
  ↓
Application Authorization
```

Authentication answers:

```text
Who is this user?
```

Authorization answers:

```text
What is this user allowed to do?
```

Example roles:

```text
OWNER
CUSTOMER
ADMIN
```

Authorization must be enforced on the backend.

A customer must never be able to call an owner-only endpoint simply by modifying frontend code.

---

# 24. Database Architecture

Convex stores application state.

Conceptual entities:

```text
users
businesses
businessImages

socialAccounts
flyers
flyerVersions
scheduledFlyers

coupons
couponRedemptions

rewards
rewardConfigurations
rewardClaims

customerWallets
ownerWallets
walletTransactions

qrScans
streaks
streakActivities

reviews

subscriptions
payments

socialPosts
socialMetrics
analyticsSnapshots
```

Relationships:

```text
User
 ├── Customer Wallet
 ├── Owner Businesses
 └── Reviews

Business
 ├── Flyers
 ├── Coupons
 ├── Social Accounts
 ├── QR Code
 ├── Rewards
 ├── Owner Wallet
 ├── Reviews
 └── Analytics

Flyer
 ├── Images
 ├── Hashtags
 ├── Coupon
 └── Social Posts

Customer
 ├── Wallet
 ├── QR Scans
 ├── Rewards
 ├── Coupons
 ├── Streak
 └── Transactions
```

---

# 25. Automatic Flyer Processing

Automatic flyer generation should be handled as a background workflow rather than inside a normal browser request.

```mermaid
flowchart LR

    Scheduler["Scheduler / Job Runner"]
        --> Trend["Fetch Trends"]

    Trend --> Select["Select Relevant Trend"]

    Select --> Image["Select Business Image"]

    Image --> AI["Grok / xAI"]

    AI --> Flyers["Generate 2 Flyers"]

    Flyers --> Tags["Generate Hashtags"]

    Tags --> Coupon["Generate Coupon"]

    Coupon --> DB["Convex"]

    DB --> Dashboard["Owner Dashboard"]

    Dashboard --> Decision{"Owner Decision"}

    Decision -->|Select| Publish["Publish"]

    Decision -->|72 hours after generation| Auto{"Both social accounts connected?"}

    Auto -->|Yes| Publish
    Auto -->|No| End["Publication needs account setup"]
```

---

# 26. Scheduled Publishing

Scheduled publishing should be processed by a background job.

```text
Scheduled Flyer
      ↓
Convex
      ↓
Publishing Job
      ↓
Check scheduled time
      ↓
Meta API
      ↓
Publish
      ↓
Update status
```

Possible states:

```text
DRAFT
GENERATING
READY
SCHEDULED
PUBLISHING
PUBLISHED
FAILED
EXPIRED
```

---

# 27. API Architecture

Base URL:

```text
/api
```

### Identity

```text
GET    /api/me
PATCH  /api/me
```

### Business

```text
POST   /api/businesses
GET    /api/businesses/:id
PATCH  /api/businesses/:id
```

### Flyers

```text
POST   /api/flyers
GET    /api/flyers
GET    /api/flyers/:id
POST   /api/flyers/:id/select
POST   /api/flyers/:id/publish
POST   /api/flyers/:id/schedule
```

### Rewards

```text
GET    /api/businesses/:id/rewards
POST   /api/businesses/:id/rewards/spin
```

### QR

```text
GET    /api/businesses/:id/qr
POST   /api/qr/:businessId/scan
```

### Wallet

```text
GET    /api/wallet
GET    /api/wallet/transactions
POST   /api/wallet/redemptions
POST   /api/wallet/redemptions/:id/approve
POST   /api/wallet/redemptions/:id/reject
```

### Coupons

```text
POST   /api/coupons/:code/redeem
GET    /api/coupons
```

### Social

```text
GET    /api/social/accounts
POST   /api/social/connect
DELETE /api/social/:accountId
POST   /api/social/posts/:id/publish
```

### Analytics

```text
GET    /api/analytics/overview
GET    /api/analytics/flyers/:id
GET    /api/analytics/timeline
```

### Engagement

```text
GET    /api/shops/:businessId
GET    /api/follows/:businessId
PUT    /api/follows/:businessId
DELETE /api/follows/:businessId
GET    /api/feed
GET    /api/followers/me
```

### Payments

```text
POST   /api/payments/create-order
POST   /api/payments/webhook
GET    /api/subscription
```

---

# 28. Request Flow

A standard request follows:

```text
React
  ↓
HTTP Request
  ↓
Express Router
  ↓
Authentication Middleware
  ↓
Authorization Middleware
  ↓
Zod Validation
  ↓
Controller
  ↓
Service
  ↓
Repository / Integration
  ↓
Convex / External API
  ↓
Service
  ↓
Controller
  ↓
HTTP Response
  ↓
React
```

---

# 29. External Integration Architecture

External APIs should not be called directly throughout the application.

Instead:

```text
Application Module
       ↓
Internal Integration Service
       ↓
External Provider
```

Examples:

```text
FlyerService
    ↓
FLYER_AI_CLIENT
    ↓
Gemini API (fallback: xAI API)
```

```text
SocialService
    ↓
MetaService
    ↓
Meta Graph API
```

```text
PaymentService
    ↓
RazorpayService
    ↓
Razorpay
```

```text
StorageService
    ↓
R2Service
    ↓
Cloudflare R2
```

This makes the system easier to test and replace.

---

# 30. Google Analytics 4

Google Analytics 4 is used for product-level analytics.

GA4 can track events such as:

```text
signup
business_created
flyer_created
flyer_selected
flyer_published
qr_scanned
spin_completed
reward_received
coupon_redeemed
wallet_redemption_requested
review_submitted
subscription_started
```

GA4 should not be treated as the authoritative source for financial transactions, wallet balances or reward state.

Those remain application data in Convex.

---

# 31. Error Handling

All backend errors should pass through centralized error handling.

```text
Controller
   ↓
Service
   ↓
Error
   ↓
Error Middleware
   ↓
Standard API Response
```

Example:

```json
{
  "success": false,
  "error": {
    "code": "COUPON_EXPIRED",
    "message": "This coupon has expired."
  }
}
```

Recommended error categories:

```text
VALIDATION_ERROR
UNAUTHORIZED
FORBIDDEN
NOT_FOUND
CONFLICT
RATE_LIMITED
EXTERNAL_API_ERROR
PAYMENT_ERROR
INTERNAL_ERROR
```

---

# 32. Security Architecture

Important security rules:

### Authentication

All protected APIs require authenticated Clerk users.

### Authorization

Every resource access must verify ownership.

Example:

```text
Owner A
  ↓
GET /businesses/B
  ↓
Backend checks ownership
  ↓
403 Forbidden
```

### Wallet Security

Never accept wallet balance or coin balance from the client.

Bad:

```json
{
  "balance": 50
}
```

Good:

```json
{
  "amount": 50
}
```

The backend calculates and validates the resulting balance.

### Coupon Security

Coupon redemption must be atomic.

The backend must verify:

```text
coupon exists
AND
coupon belongs to business
AND
coupon has not expired
AND
coupon has not been used
AND
customer is eligible
```

### QR Security

QR codes identify businesses but do not contain sensitive credentials.

### Secrets

Never expose:

```text
CLERK_SECRET_KEY
GEMINI_API_KEY
XAI_API_KEY
META_ACCESS_TOKEN
RAZORPAY_SECRET
R2_SECRET_ACCESS_KEY
```

to the React application.

---

# 33. Environment Variables

Example:

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173

CLERK_SECRET_KEY=
CLERK_PUBLISHABLE_KEY=

CONVEX_URL=

GEMINI_API_KEY=
XAI_API_KEY=

META_APP_ID=
META_APP_SECRET=
META_REDIRECT_URI=
META_GRAPH_API_VERSION=v26.0
META_IG_USER_ID=
META_IG_USERNAME=
META_IG_ACCESS_TOKEN=
META_PAGE_ID=
META_PAGE_NAME=
META_PAGE_ACCESS_TOKEN=

RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_URL=

VITE_GA_MEASUREMENT_ID=
```

Secrets belong only in server-side environment variables.

---

# 34. Background Jobs

The architecture requires asynchronous processing for operations such as:

```text
Trend discovery
Flyer generation
Hashtag generation
Automatic publishing
Scheduled publishing
Social analytics synchronization
Subscription checks
Coupon expiration processing
```

The initial system can keep these jobs within the modular monolith rather than introducing a separate microservice architecture.

A dedicated job/worker layer can be extracted later if traffic requires it.

---

# 35. Deployment Architecture

```mermaid
flowchart TB

    User["User Browser"]

    User --> Vercel["Vercel<br/>React Frontend"]

    Vercel --> Backend["Render / Railway<br/>Express + TypeScript"]

    Backend --> Clerk["Clerk"]
    Backend --> Convex["Convex"]
    Backend --> R2["Cloudflare R2"]
    Backend --> XAI["Grok / xAI"]
    Backend --> Meta["Meta Graph API"]
    Backend --> Razorpay["Razorpay"]

    User --> GA4["Google Analytics 4"]
```

---

# 36. Deployment Responsibilities

## Vercel

Responsible for:

- React application
- Frontend builds
- Static assets
- Frontend environment variables

## Render / Railway

Responsible for:

- Express API
- Background jobs
- External API integrations
- Server-side business logic

## Convex

Responsible for:

- Application data
- Queries
- Mutations
- Server-side persistent state

## Cloudflare R2

Responsible for:

- Business images
- Generated flyers
- Other large binary assets

---

# 37. CI/CD

GitHub Actions should run automatically when code is pushed or a pull request is opened.

```text
Developer
    ↓
Git Push / Pull Request
    ↓
GitHub
    ↓
GitHub Actions
    ├── Install dependencies
    ├── TypeScript check
    ├── Lint
    ├── Unit tests
    └── Build
    ↓
Deployment
```

Recommended checks:

```text
npm install
npm run lint
npm run typecheck
npm test
npm run build
```

Separate workflows can be used for frontend and backend.

---

# 38. Git Branching Strategy

Recommended structure:

```text
main
  │
  ├── feature/flyer-generation
  ├── feature/wallet
  ├── feature/social-publishing
  ├── feature/analytics
  └── fix/coupon-validation
```

Pull requests should be merged into `main` after required review and passing CI checks.

Production deployment should be connected to the protected `main` branch.

---

# 39. Module Dependency Rules

Modules should follow controlled dependencies.

```text
API Layer
   ↓
Business Modules
   ↓
Integration Layer
   ↓
External Services
```

A module should not directly access another module's internal repository.

For example:

```text
Flyer Module
     ↓
Social Service
```

rather than:

```text
Flyer Module
     ↓
Social Module Repository
```

This keeps module boundaries clear.

---

# 40. Core Domain Relationship

```mermaid
erDiagram

    USER ||--o{ BUSINESS : owns
    BUSINESS ||--o{ FLYER : creates
    BUSINESS ||--o{ SOCIAL_ACCOUNT : connects
    BUSINESS ||--|| QR_CODE : has

    FLYER ||--o| COUPON : generates
    FLYER ||--o{ SOCIAL_POST : published_as

    USER ||--|| CUSTOMER_WALLET : owns
    BUSINESS ||--|| OWNER_WALLET : owns

    CUSTOMER_WALLET ||--o{ WALLET_TRANSACTION : creates
    OWNER_WALLET ||--o{ WALLET_TRANSACTION : receives

    USER ||--o{ QR_SCAN : performs
    BUSINESS ||--o{ QR_SCAN : receives

    USER ||--o{ REWARD_CLAIM : receives
    BUSINESS ||--o{ REWARD_CLAIM : provides

    USER ||--o{ REVIEW : writes
    BUSINESS ||--o{ REVIEW : receives

    BUSINESS ||--o{ ANALYTICS : has
    FLYER ||--o{ ANALYTICS : generates
```

---

# 41. End-to-End Owner Flow

```text
Owner
  ↓
Clerk Authentication
  ↓
Business Registration
  ↓
Razorpay Subscription
  ↓
Business Activation
  ↓
Upload 3 Images
  ↓
Connect Instagram/Facebook
  ↓
Generate QR
  ↓
Dashboard
  ↓
Trend Detection
  ↓
AI Flyer Generation
  ↓
AI Hashtag Generation
  ↓
Coupon Generation
  ↓
Owner Review
  ↓
Publish / Schedule
  ↓
Meta
  ↓
Analytics Synchronization
  ↓
Owner Analytics Dashboard
```

---

# 42. End-to-End Customer Flow

```text
Customer
  ↓
Clerk Authentication
  ↓
Scan Business QR
  ↓
Shop Environment
  ↓
Check Daily Scan Limit
  ↓
Spin Wheel
  ↓
Reward
  ├── Coins
  ├── Discount
  └── Other Reward
  ↓
Customer Wallet
  ↓
Use Reward
  ↓
Owner Approval if Required
  ↓
Transaction
  ↓
Owner Wallet
  ↓
Customer Streak
  ↓
Review
```

---

# 43. Scalability Strategy

The initial architecture intentionally avoids unnecessary infrastructure.

```text
Phase 1
-------
React
Express
Convex
Clerk
R2
External APIs
        ↓
Modular Monolith
```

As usage increases, individual workloads can be extracted.

Potential future architecture:

```text
Frontend
    ↓
API Gateway
    ↓
Application Services
    ├── Flyer Service
    ├── Rewards Service
    ├── Wallet Service
    ├── Social Service
    └── Analytics Service
```

The initial implementation should remain a modular monolith until there is a measurable reason to introduce distributed services.

---

# 44. Recommended Separation of Responsibilities

| Responsibility | Owner |
|---|---|
| UI rendering | React |
| UI styling | Tailwind |
| Authentication | Clerk |
| Authorization | Express |
| API routing | Express |
| Business logic | Express services |
| Persistent application state | Convex |
| Flyer generation | Gemini (fallback: xAI) |
| Hashtag generation | Gemini (fallback: xAI) |
| Social publishing | Meta Graph API |
| Social metrics | Meta Graph API |
| Subscription payment | Razorpay |
| Binary storage | Cloudflare R2 |
| QR generation | `qrcode` |
| Request validation | Zod |
| Product usage analytics | GA4 |
| Frontend hosting | Vercel |
| Backend hosting | Render / Railway |
| CI/CD | GitHub Actions |

---

# 45. Architecture Summary

```text
                         ┌──────────────────────┐
                         │   React + TypeScript │
                         │       + Tailwind     │
                         └──────────┬───────────┘
                                    │
                                    ▼
                         ┌──────────────────────┐
                         │   Express.js API     │
                         │    Modular Monolith  │
                         └──────────┬───────────┘
                                    │
              ┌─────────────────────┼──────────────────────┐
              │                     │                      │
              ▼                     ▼                      ▼
        Business Modules       Reward Modules       Marketing Modules
              │                     │                      │
              └─────────────────────┼──────────────────────┘
                                    │
                    ┌───────────────┼───────────────┐
                    │               │               │
                    ▼               ▼               ▼
                 Convex           R2          External APIs
                                                  │
                         ┌────────────────────────┼───────────────┐
                         │                        │               │
                         ▼                        ▼               ▼
                       xAI                      Meta          Razorpay
```

The architecture is centered around a **React frontend + Express modular monolith + Convex data layer**, with Clerk, xAI, Meta, Razorpay and Cloudflare R2 isolated as external integrations.
