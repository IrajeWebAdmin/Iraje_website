# Build guide: Downloads module

Written 2026-12-10, so you can build the Downloads module yourself, one stage at a time. Read it together with **`2026-12-10-downloads-module-flow.md`**, which explains *what* the module does and *why*. This guide covers *how*: every file, with its code.

**What you'll have at the end:**
- **iraje.com/downloads**: visitors pick up to 3 PDFs, verify their **company email** with a 6-digit code, and submit a request.
- **Admin panel → Download requests**: approve or reject **each document**, with a required reason for every rejection.
- **One email** to the visitor. Approved PDFs are attached when they total 2.5 MB or less, otherwise the email has **7-day secure links**. Rejected documents are listed with their reasons.
- PDFs live in **Sanity Studio** only, as the new **"Download document"** type.

### How this guide was checked: please read

| Checked | How |
|---|---|
| The rules (3-document limit, field checks, company email, per-document decisions, reasons, overall status, attach-or-link), the tokens (OTP hash, verified pass, 7-day link) and the 3 emails | **14 automated tests, all passing** |
| Every code file in this guide (20 files) | Parsed with **Next.js's own compiler (SWC)** from your `node_modules`: no syntax errors |
| The 3 new database tables | `prisma validate` on a copy of your schema with the new models: **valid**. The generated SQL creates `download_otps`, `download_requests` and `download_request_items` |
| The 3 new Sanity queries | Run **read-only against your real dataset**: they work. The file fields were tested on your existing certificate-design PDF |
| "Sanity file links open without a token" | **Confirmed** on your dataset: the certificate PDF downloaded without any token. This is why the design never shows those links |
| "A Sanity PDF reference ends in `-pdf`" | **Confirmed** on your dataset. Stage 1's PDF-only rule relies on it |

**Not run anywhere yet:**
- The pages in a browser.
- The API routes against MySQL.
- The Studio screen.
- A real Microsoft Graph email with attachments.
- The 7-day link download.

Each stage ends with a **✅ Check**. If a check fails, stop and paste the error to me. It is most likely a small fix.

> Testing found one thing worth knowing: the attach limit is **2.5 MB** of PDFs, not 3 MB. 2.8 MB was too close to Microsoft's 4 MB ceiling once the files are encoded, so the limit is 2.5 MB with a safety margin. Above 2.5 MB, the email uses links instead.

---

## Files at a glance

| Stage | File | New / Edit |
|---|---|---|
| 0 | `frontend/.env` and `frontend/cloudbuild.yaml` | Edit: add `AUTH_SECRET` |
| 1 | `sanity/schemaTypes/downloadDocument.js` | **New** |
| 1 | `sanity/schemaTypes/index.js` | Edit |
| 1 | `frontend/src/lib/sanity/queries.js` | Edit: add 3 queries |
| 2 | `frontend/prisma/schema.prisma` | Edit: 3 models and 1 line on `User` |
| 3 | `frontend/src/lib/downloads/rules.js` | **New** |
| 3 | `frontend/src/lib/downloads/tokens.js` | **New** |
| 3 | `frontend/src/lib/downloads/otp.js` | **New** |
| 3 | `frontend/src/lib/mailer.js` | Edit: add the Downloads emails |
| 3 | `frontend/src/app/api/downloads/otp/send/route.js` | **New** |
| 3 | `frontend/src/app/api/downloads/otp/verify/route.js` | **New** |
| 4 | `frontend/src/data/downloads.js` | **New** |
| 4 | `frontend/src/app/(main)/downloads/page.js` | **New** |
| 4 | `frontend/src/components/Downloads/DownloadsLibrary.jsx` | **New** |
| 4 | `frontend/src/components/Downloads/RequestDialog.jsx` | **New** |
| 4 | `frontend/src/components/Navbar/HomeNavbar.jsx` | Edit: 1 line |
| 5 | `frontend/src/app/api/downloads/request/route.js` | **New** |
| 6 | `frontend/src/components/Admin/StatusPill.jsx` | Edit: 1 line |
| 6 | `frontend/src/app/admin/(panel)/layout.js` | Edit: menu item |
| 6 | `frontend/src/app/admin/(panel)/downloads/page.js` | **New** |
| 7 | `frontend/src/lib/downloads/delivery.js` | **New** |
| 7 | `frontend/src/app/admin/(panel)/downloads/actions.js` | **New** |
| 7 | `frontend/src/app/admin/(panel)/downloads/[id]/page.js` | **New** |
| 7 | `frontend/src/app/admin/(panel)/downloads/[id]/DecisionForm.jsx` | **New** |
| 7 | `frontend/src/app/admin/(panel)/downloads/[id]/ResendEmail.jsx` | **New** |
| 7 | `frontend/src/app/api/downloads/file/[token]/route.js` | **New** |

That's 20 new files and 9 edits. Paths in square brackets, like `[id]` and `[token]`, are real folder names: create the folders with the brackets.

### How the pieces talk to each other

```
Browser (RequestDialog)                    Server
───────────────────────                    ──────
"Send code"   ── POST /api/downloads/otp/send ──► otp.js → download_otps row + OTP email
"Verify"      ── POST /api/downloads/otp/verify ─► otp.js → returns a "verified pass" (tokens.js)
"Submit"      ── POST /api/downloads/request ────► rules.js checks + pass + Sanity check
                                                   → download_requests + items rows → team email
Admin "Save"  ── Server Action decideDownloadRequest ─► saves decisions
                                                   → delivery.js: fetch PDFs from Sanity
                                                   → attach (≤ 2.5 MB) or 7-day links → ONE email
Visitor link  ── GET /api/downloads/file/<token> ─► tokens.js check → PDF streamed from Sanity
```

**`rules.js`** is shared by the browser and the server, so both always apply the same rules. **`tokens.js`, `otp.js` and `delivery.js`** are server-only: they hold the secret and the Sanity file addresses.

---

## Stage 0: Before you start

### 0a. Set `AUTH_SECRET` (needed. It is missing today)

`AUTH_SECRET` is the server's private key for sealing values: the OTP hash, the "verified" pass and the 7-day links. **It is not set in your `.env` or in production today.** Your password-reset links currently fall back to a built-in default, which is weaker than it should be.

The Downloads code **refuses to run in production without it**, on purpose: without it, anyone could forge a download link.

1. Make a random secret, in PowerShell inside `frontend`:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

2. **Local:** add a line to `frontend/.env`. Paste your own value, not this example:

   ```
   AUTH_SECRET=paste-the-64-character-value-here
   ```

3. **Production:** create a secret named `iraje-auth-secret` in **Google Cloud → Secret Manager**, with the same kind of value. Use a *different* value from your local one. Grant the Cloud Run runtime service account **Secret Manager Secret Accessor** on it, the same way as the Sanity tokens.

4. In `frontend/cloudbuild.yaml`, on the **deploy** step's `--set-secrets=` line (line 126 today), add `,AUTH_SECRET=iraje-auth-secret:latest` at the end. It then looks like:

   ```yaml
         - --set-secrets=DATABASE_URL=${_DB_SECRET}:latest,SMTP_USER=${_SMTP_USER_SECRET}:latest,SMTP_PASS=${_SMTP_PASS_SECRET}:latest,SANITY_API_READ_TOKEN=${_SANITY_READ_SECRET}:latest,SANITY_API_WRITE_TOKEN=${_SANITY_WRITE_SECRET}:latest,GRAPH_CLIENT_SECRET=${_GRAPH_SECRET}:latest,AUTH_SECRET=iraje-auth-secret:latest
   ```

> Side effect: any password-reset link sent in the last hour stops working once `AUTH_SECRET` is set. That is harmless, because people just request a new one.

### 0b. Development settings

In `frontend/.env`, make sure emails are printed in the terminal instead of being sent:

```
MAIL_TRANSPORT=console
```

(When it is not set, development already uses `console`.) The OTP codes and all the emails then appear in the terminal where `npm run dev` runs.

### 0c. Your PDFs
Write down every PDF you will publish, with its **solution**, **category** and **size**. If you need a solution or category that isn't in Stage 1's lists, add it in **both** places mentioned there.

---

## Stage 1: Sanity

### 1a. New file `sanity/schemaTypes/downloadDocument.js`

```js
import {defineType, defineField} from 'sanity'
import {DownloadIcon} from '@sanity/icons/Download'

/**
 * One PDF on the website's Downloads page (iraje.com/downloads).
 *
 * Visitors never get this file directly: they request it, an admin approves
 * the request, and the website emails the PDF (or a 7-day link to it).
 *
 * The `value`s in SOLUTIONS and CATEGORIES must match the lists in the
 * website's src/data/downloads.js, which holds the labels and the order the
 * page shows them in. Add a new one in BOTH places.
 */
const SOLUTIONS = [
  {title: 'Iraje PAM', value: 'pam'},
  {title: 'Iraje EPM', value: 'epm'},
  {title: 'Iraje IAM', value: 'iam'},
  {title: 'Company (general)', value: 'general'},
]

const CATEGORIES = [
  {title: 'Datasheet', value: 'datasheet'},
  {title: 'Whitepaper', value: 'whitepaper'},
  {title: 'Solution brief', value: 'solution-brief'},
  {title: 'Compliance mapping', value: 'compliance'},
  {title: 'Case study', value: 'case-study'},
  {title: 'Presentation (PDF)', value: 'presentation'},
]

const label = (list, value) => list.find((o) => o.value === value)?.title ?? value

export const downloadDocument = defineType({
  name: 'downloadDocument',
  title: 'Download document',
  type: 'document',
  icon: DownloadIcon,
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      description: 'Shown on the Downloads page and in the email. Keep it short.',
      validation: (rule) => rule.required().max(150),
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      options: {source: 'title', maxLength: 96},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'solution',
      type: 'string',
      options: {list: SOLUTIONS, layout: 'radio'},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'category',
      type: 'string',
      options: {list: CATEGORIES},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'description',
      type: 'text',
      rows: 3,
      description: 'One or two sentences. Optional.',
      validation: (rule) => rule.max(300),
    }),
    defineField({
      name: 'file',
      title: 'PDF file',
      type: 'file',
      description:
        'PDF only. Visitors never see this file directly: it is emailed only after an admin approves their request.',
      options: {accept: 'application/pdf'},
      // `accept` only filters the file picker; a file can still be dragged in.
      // Sanity names every uploaded file "file-<fingerprint>-<extension>", so
      // the reference tells us the real extension.
      validation: (rule) =>
        rule.custom((value) => {
          const ref = value?.asset?._ref
          if (!ref) return 'Upload the PDF.'
          return ref.endsWith('-pdf')
            ? true
            : 'Only PDF files are allowed. Save the document as PDF and upload it again.'
        }),
    }),
    defineField({
      name: 'status',
      type: 'string',
      description: 'Hidden documents disappear from the Downloads page and cannot be requested.',
      options: {
        list: [
          {title: 'Live', value: 'live'},
          {title: 'Hidden', value: 'hidden'},
        ],
        layout: 'radio',
      },
      initialValue: 'live',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'order',
      type: 'number',
      description: 'Optional. Lower numbers come first within their category.',
      validation: (rule) => rule.integer().min(0),
    }),
  ],
  preview: {
    select: {title: 'title', solution: 'solution', category: 'category', status: 'status'},
    prepare({title, solution, category, status}) {
      return {
        title,
        subtitle: [label(SOLUTIONS, solution), label(CATEGORIES, category), status === 'hidden' ? 'HIDDEN' : null]
          .filter(Boolean)
          .join(' · '),
      }
    },
  },
  orderings: [
    {
      title: 'Solution, then title',
      name: 'solutionTitle',
      by: [
        {field: 'solution', direction: 'asc'},
        {field: 'title', direction: 'asc'},
      ],
    },
  ],
})
```

**Why the PDF rule looks at `_ref`:** Sanity names every uploaded file `file-<fingerprint>-<extension>`, for example `file-3f9a…-pdf`. Checking that the name ends in `-pdf` catches a Word file dragged past the file picker's filter.

### 1b. Register it in `sanity/schemaTypes/index.js`

Add the import and the array entry:

```js
import {downloadDocument} from './downloadDocument.js'

export const schemaTypes = [certification, course, courseModule, lesson, questionCategory, question, downloadDocument]
```

### 1c. Deploy the Studio and upload test PDFs

In PowerShell inside `sanity`:

```powershell
npx sanity deploy
```

In Studio, open **Download document** → **Create**, and add **4 test documents**:
- 3 small PDFs (under 1 MB each), in different solutions or categories.
- 1 **large** PDF (over 2.5 MB), to test the 7-day links later.

Set them to **Live** and click **Publish**.

✅ **Check:**
- Try uploading a `.docx` into the PDF field: the red message *"Only PDF files are allowed…"* appears and Publish is blocked.
- In **Vision**, run `*[_type == "downloadDocument"]{title, status}`: you see your 4 documents.

### 1d. Add the queries to `frontend/src/lib/sanity/queries.js`

Paste this at the **end** of the file:

```js
// ---- Downloads -------------------------------------------------------------
//
// SECURITY: a Sanity file URL opens the file for ANYONE who has it, even
// though the dataset is private. So:
//   - DOWNLOAD_DOCUMENTS_QUERY and DOWNLOAD_DOCS_BY_ID_QUERY never select a URL.
//     Only these two may feed a page, a Client Component or an API response.
//   - DOWNLOAD_FILES_QUERY selects the URL. Use it ONLY on the server, to fetch
//     the PDF bytes (src/lib/downloads/delivery.js and the 7-day link route).
//     Its result must never be returned to a browser or put in an email.

/** Live documents for the public /downloads page. No file URL. */
export const DOWNLOAD_DOCUMENTS_QUERY = `*[_type == "downloadDocument" && status == "live" && defined(file.asset)] | order(order asc, title asc) {
  _id,
  title,
  description,
  solution,
  category,
  "sizeBytes": file.asset->size
}`;

/** The given documents' state, for checks on submit and in the admin panel. No file URL. */
export const DOWNLOAD_DOCS_BY_ID_QUERY = `*[_type == "downloadDocument" && _id in $ids] {
  _id,
  title,
  status,
  "hasFile": defined(file.asset),
  "sizeBytes": file.asset->size
}`;

/** SERVER ONLY: where each file lives. See the security note above. */
export const DOWNLOAD_FILES_QUERY = `*[_type == "downloadDocument" && _id in $ids] {
  _id,
  "url": file.asset->url,
  "sizeBytes": file.asset->size
}`;
```

Notice that only the third query selects the file address (`url`), and the comment marks it **server-only**.

---

## Stage 2: Database

### 2a. Add the models to `frontend/prisma/schema.prisma`

Paste at the **end** of the file:

```prisma
/// One emailed verification code for the Downloads form. Only a hash of the
/// code is kept, so even someone reading this table can't see the codes.
model DownloadOtp {
  id         Int       @id @default(autoincrement())
  email      String    @db.VarChar(255)
  codeHash   String    @map("code_hash") @db.Char(64)
  expiresAt  DateTime  @map("expires_at") @db.DateTime(0)
  /// Wrong (and right) guesses so far. The code dies at 5.
  attempts   Int       @default(0)
  verifiedAt DateTime? @map("verified_at") @db.DateTime(0)
  ip         String?   @db.VarChar(64)
  createdAt  DateTime  @default(now()) @map("created_at") @db.DateTime(0)

  /// The request this verification was used for (at most one).
  request DownloadRequest?

  @@index([email, createdAt])
  @@index([ip, createdAt])
  @@map("download_otps")
}

/// One Downloads request: who asked, for which documents, and the decision.
model DownloadRequest {
  id          Int     @id @default(autoincrement())
  name        String  @db.VarChar(120)
  /// Always stored lower-case.
  email       String  @db.VarChar(255)
  company     String  @db.VarChar(150)
  designation String  @db.VarChar(120)
  country     String  @db.VarChar(100)
  phone       String? @db.VarChar(30)
  message     String? @db.VarChar(1000)

  /// "pending" | "approved" | "partially_approved" | "rejected"
  status String @default("pending") @db.VarChar(20)

  /// Holds the email while the request is pending and is emptied (NULL) once
  /// it is decided. UNIQUE, so a second pending request for the same email
  /// can't be saved, even when two browser tabs submit at the same moment.
  /// MySQL allows any number of NULLs in a unique column.
  pendingEmail String? @unique @map("pending_email") @db.VarChar(255)

  /// The verification used to submit. UNIQUE, so one code = one request.
  otpId           Int?         @unique @map("otp_id")
  otp             DownloadOtp? @relation(fields: [otpId], references: [id], onDelete: SetNull)
  emailVerifiedAt DateTime     @map("email_verified_at") @db.DateTime(0)
  consentAt       DateTime     @map("consent_at") @db.DateTime(0)
  createdAt       DateTime     @default(now()) @map("created_at") @db.DateTime(0)

  // Filled in when an admin decides.
  reviewedAt   DateTime? @map("reviewed_at") @db.DateTime(0)
  reviewedById Int?      @map("reviewed_by")
  reviewedBy   User?     @relation("DownloadReviewer", fields: [reviewedById], references: [id], onDelete: SetNull)

  // Filled in when the decision email is built.
  /// "attachment" | "link" | null (nothing approved)
  deliveredBy   String?   @map("delivered_by") @db.VarChar(20)
  linksExpireAt DateTime? @map("links_expire_at") @db.DateTime(0)
  /// Null while the email has not (really) gone out.
  emailSentAt   DateTime? @map("email_sent_at") @db.DateTime(0)

  items DownloadRequestItem[]

  @@index([status, createdAt])
  @@index([email])
  @@map("download_requests")
}

/// One document inside a request, with its own decision.
model DownloadRequestItem {
  id              Int             @id @default(autoincrement())
  requestId       Int             @map("request_id")
  request         DownloadRequest @relation(fields: [requestId], references: [id], onDelete: Cascade)
  /// The document's Sanity _id.
  documentId      String          @map("document_id") @db.VarChar(100)
  /// A COPY of the title at request time, so history still reads correctly
  /// if the document is renamed or deleted in Sanity later.
  title           String          @db.VarChar(200)
  /// "pending" | "approved" | "rejected"
  status          String          @default("pending") @db.VarChar(20)
  rejectionReason String?         @map("rejection_reason") @db.VarChar(500)

  @@unique([requestId, documentId])
  @@map("download_request_items")
}
```

### 2b. One line on `User`

`DownloadRequest` records which admin decided, so `User` needs the other end of that link. In `model User`, under `certifications UserCertification[]`, add:

```prisma
  reviewedDownloads   DownloadRequest[]   @relation("DownloadReviewer")
```

### 2c. Migrate

Stop the dev server, then in PowerShell inside `frontend`:

```powershell
npx prisma migrate dev --name downloads_module
```

It should create **3 tables**: `download_otps`, `download_requests`, `download_request_items`. If it asks to **reset** the database, answer **N** and stop: paste me the message.

✅ **Check:** run `npx prisma studio`. You see **DownloadOtp**, **DownloadRequest** and **DownloadRequestItem**, all empty.

**Two unique columns doing important work:**
- `pendingEmail`: filled while a request is pending, emptied when it's decided. Two pending requests for one email are **impossible**, even if two tabs submit at the same instant.
- `otpId`: one verified code can create only **one** request.

---

## Stage 3: Rules, tokens, OTP and emails

### 3a. New file `frontend/src/lib/downloads/rules.js`

Pure rules with no database and no secrets, used by the browser **and** the server.

```js
// The Downloads module's rules, as plain functions with no database, no
// Sanity and no secrets. Both the browser (the request form, the admin's
// decision form) and the server import this file, so the two can never
// disagree about what is allowed.
//
// The relative import keeps this file runnable in plain Node tests too.
import { validateBusinessEmail, validatePhone } from "../validation.js";

export const MAX_DOCUMENTS = 3;

export const OTP_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_SECONDS = 60;
export const OTP_PER_EMAIL_PER_HOUR = 5;
export const OTP_PER_IP_PER_HOUR = 10;
export const VERIFIED_PASS_MINUTES = 30;

// Microsoft Graph accepts about 4 MB per email, and attachments grow by a
// third when encoded. 2.5 MB of PDFs (about 3.5 MB once encoded) leaves safe
// room for the email text itself.
export const ATTACH_LIMIT_BYTES = Math.floor(2.5 * 1024 * 1024);
export const LINK_DAYS = 7;
export const REASON_MAX = 500;

/** 123 -> "DL-000123". Computed from the id, never stored. */
export function downloadRef(id) {
  return `DL-${String(id).padStart(6, "0")}`;
}

/** Emails are compared and stored in lower case: Priya@Infosys.com = priya@infosys.com. */
export function normalizeEmail(raw) {
  return String(raw ?? "").trim().toLowerCase();
}

/** 2_100_000 -> "2.0 MB", 820_000 -> "801 KB". */
export function formatSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** "PAM Architecture Whitepaper" -> "PAM-Architecture-Whitepaper.pdf". */
export function pdfFileName(title) {
  const base = String(title ?? "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return `${base || "document"}.pdf`;
}

// A published Sanity document id: letters, digits, dot, dash, underscore.
// Draft ids ("drafts.…") are never requestable.
const SANITY_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

/**
 * Check the list of document ids a visitor sent.
 * Returns { ids } when it is acceptable, or { error } when not.
 */
export function cleanDocumentIds(raw) {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { error: "Select at least one document." };
  }
  const ids = raw.map((v) => String(v ?? "").trim());
  if (ids.some((id) => !SANITY_ID.test(id) || id.startsWith("drafts."))) {
    return { error: "One of the selected documents is not valid." };
  }
  if (new Set(ids).size !== ids.length) {
    return { error: "Each document can only be requested once." };
  }
  if (ids.length > MAX_DOCUMENTS) {
    return {
      error: `You can request up to ${MAX_DOCUMENTS} documents at a time.`,
    };
  }
  return { ids };
}

// Field limits, matching the database columns.
const LIMITS = {
  name: 120,
  company: 150,
  designation: 120,
  country: 100,
  message: 1000,
};

/**
 * Check the visitor's details. Used by the form before "Send code" and
 * "Submit", and by the server on submit.
 * Returns { values, errors }; `errors` is empty when everything is fine.
 */
export function validateDownloadDetails(input = {}) {
  const text = (key) => String(input[key] ?? "").trim().replace(/\s+/g, " ");
  const values = {
    name: text("name"),
    email: normalizeEmail(input.email),
    company: text("company"),
    designation: text("designation"),
    country: text("country"),
    phone: text("phone") || null,
    message: String(input.message ?? "").trim() || null,
    consent: input.consent === true,
  };

  const errors = {};
  const required = (key, label) => {
    if (!values[key]) errors[key] = `${label} is required.`;
    else if (values[key].length > LIMITS[key])
      errors[key] = `${label} is too long.`;
  };

  required("name", "Full name");
  if (!errors.name && values.name.length < 2)
    errors.name = "Enter your full name.";

  const emailError = validateBusinessEmail(values.email);
  if (emailError) errors.email = emailError;

  required("company", "Company");
  required("designation", "Designation");
  required("country", "Country");

  if (values.phone) {
    const phoneError = validatePhone(values.phone, { required: false });
    if (phoneError) errors.phone = phoneError;
  }
  if (values.message && values.message.length > LIMITS.message) {
    errors.message = `Please keep this under ${LIMITS.message} characters.`;
  }
  if (!values.consent) {
    errors.consent = "Tick the box to agree before submitting.";
  }

  return { values, errors };
}

/**
 * Read the admin's choice for every document of a request.
 *
 * `items` are the request's lines: [{ id, title, available }].
 * `get(name)` reads a form field: "decision-<id>" is "approved" or
 * "rejected", and "reason-<id>" is the reason for a rejection.
 *
 * Returns { decisions, errors }. `decisions` is
 * [{ id, status, reason }]; `errors` maps a line id to a message and is
 * empty when everything is fine.
 */
export function readDecisions(items, get) {
  const decisions = [];
  const errors = {};

  for (const item of items) {
    const status = String(get(`decision-${item.id}`) ?? "");
    const reason = String(get(`reason-${item.id}`) ?? "").trim();

    if (status !== "approved" && status !== "rejected") {
      errors[item.id] = `Choose Approve or Reject for "${item.title}".`;
      continue;
    }
    if (status === "approved" && !item.available) {
      errors[item.id] = `"${item.title}" is no longer available in Sanity, so it can only be rejected.`;
      continue;
    }
    if (status === "rejected" && !reason) {
      errors[item.id] = `Enter a reason for rejecting "${item.title}".`;
      continue;
    }
    if (reason.length > REASON_MAX) {
      errors[item.id] = `Keep the reason for "${item.title}" under ${REASON_MAX} characters.`;
      continue;
    }
    decisions.push({
      id: item.id,
      status,
      reason: status === "rejected" ? reason : null,
    });
  }

  return { decisions, errors };
}

/** ["approved", "rejected"] -> "partially_approved". */
export function overallStatus(statuses) {
  const approved = statuses.filter((s) => s === "approved").length;
  if (approved === statuses.length) return "approved";
  if (approved === 0) return "rejected";
  return "partially_approved";
}

/** Attach the PDFs when they fit in one email, otherwise send 7-day links. */
export function deliveryMode(totalBytes) {
  return totalBytes <= ATTACH_LIMIT_BYTES ? "attachment" : "link";
}
```

### 3b. New file `frontend/src/lib/downloads/tokens.js`

The three sealed values. The "seal" is an HMAC: a fingerprint that only someone holding `AUTH_SECRET` can produce. Changing even one character of a pass or a link breaks the seal.

```js
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { VERIFIED_PASS_MINUTES } from "./rules.js";

// Three kinds of sealed values for the Downloads module, all made with an
// HMAC (a fingerprint that only someone holding AUTH_SECRET can produce):
//
//   1. the OTP hash      : the database keeps this, never the code itself
//   2. the verified pass : "this browser proved it owns priya@infosys.com",
//                          valid 30 minutes
//   3. the download link : "line 57 of a request may be downloaded until 17 Dec"
//
// Each kind uses its own key (derived from AUTH_SECRET and a purpose name),
// so a value made for one purpose can never be replayed as another.

function key(purpose) {
  const secret = process.env.AUTH_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    // Without the secret anyone could forge download links. Refuse to run.
    throw new Error("AUTH_SECRET is not set.");
  }
  return createHmac("sha256", secret || "iraje-dev-only-secret")
    .update(purpose)
    .digest();
}

function seal(purpose, parts) {
  return createHmac("sha256", key(purpose))
    .update(parts.join("."))
    .digest("base64url");
}

// Compares in constant time, so the response time can't reveal how many
// characters of a guess were right.
function same(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

// ---- 1. OTP hash ------------------------------------------------------------

/** What the database stores for a code: 64 hex characters. */
export function hashOtpCode(email, code) {
  return createHmac("sha256", key("download-otp"))
    .update(`${email}.${code}`)
    .digest("hex");
}

export function otpMatches(email, code, storedHash) {
  return same(hashOtpCode(email, code), storedHash);
}

// ---- 2. Verified pass -------------------------------------------------------
// Looks like "57.1765432100000.<seal>": the OTP row id, the expiry time in
// milliseconds, and the seal. The email is inside the seal but not in the
// pass, so a pass only works together with the email it was issued for.

export function issuePass({ otpId, email, now = Date.now() }) {
  const expiresAt = now + VERIFIED_PASS_MINUTES * 60 * 1000;
  return `${otpId}.${expiresAt}.${seal("download-pass", [otpId, email, expiresAt])}`;
}

/** { otpId } when the pass is genuine, unexpired and for `email`; otherwise null. */
export function readPass(pass, email, now = Date.now()) {
  const parts = String(pass ?? "").split(".");
  if (parts.length !== 3) return null;
  const otpId = Number(parts[0]);
  const expiresAt = Number(parts[1]);
  if (!Number.isInteger(otpId) || otpId <= 0) return null;
  if (!Number.isInteger(expiresAt) || expiresAt <= now) return null;
  if (!same(parts[2], seal("download-pass", [otpId, email, expiresAt])))
    return null;
  return { otpId };
}

// ---- 3. Download link token -------------------------------------------------
// Looks like "57.1765432100000.<seal>": the request LINE id (one document of
// one request), the expiry time, and the seal.

export function issueLinkToken({ itemId, expiresAt }) {
  const ms = new Date(expiresAt).getTime();
  return `${itemId}.${ms}.${seal("download-link", [itemId, ms])}`;
}

/**
 * { status: "ok", itemId } | { status: "expired" } | { status: "invalid" }.
 * The seal is checked BEFORE the date, so a forged link is always "invalid",
 * never "expired".
 */
export function readLinkToken(token, now = Date.now()) {
  const parts = String(token ?? "").split(".");
  if (parts.length !== 3) return { status: "invalid" };
  const itemId = Number(parts[0]);
  const expiresAt = Number(parts[1]);
  if (!Number.isInteger(itemId) || itemId <= 0) return { status: "invalid" };
  if (!Number.isInteger(expiresAt)) return { status: "invalid" };
  if (!same(parts[2], seal("download-link", [itemId, expiresAt])))
    return { status: "invalid" };
  if (expiresAt <= now) return { status: "expired" };
  return { status: "ok", itemId };
}
```

### 3c. New file `frontend/src/lib/downloads/otp.js`

```js
import "server-only";
import { randomInt } from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  OTP_MINUTES,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_SECONDS,
  OTP_PER_EMAIL_PER_HOUR,
  OTP_PER_IP_PER_HOUR,
} from "./rules.js";
import { hashOtpCode, otpMatches, issuePass } from "./tokens.js";

// Email verification codes for the Downloads form. The limits are counted in
// the DATABASE, not in memory: Cloud Run can run several copies of the site
// at once, and an in-memory counter would only see its own copy's traffic.

const HOUR_MS = 60 * 60 * 1000;

/** A random 6-digit code such as "048213". crypto.randomInt is unpredictable. */
export function newOtpCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** The pending request for this email, or null. */
export function findPendingRequest(email) {
  return prisma.downloadRequest.findUnique({
    where: { pendingEmail: email },
    select: { id: true },
  });
}

/**
 * Null when a new code may be sent now, otherwise { error, retryAfterSeconds }.
 * Rules: 1 code per minute per email, 5 per hour per email, 10 per hour per IP.
 */
export async function otpSendBlock(email, ip, now = new Date()) {
  const hourAgo = new Date(now.getTime() - HOUR_MS);
  const [latest, perEmail, perIp] = await Promise.all([
    prisma.downloadOtp.findFirst({
      where: { email },
      orderBy: { id: "desc" },
      select: { createdAt: true },
    }),
    prisma.downloadOtp.count({
      where: { email, createdAt: { gte: hourAgo } },
    }),
    prisma.downloadOtp.count({ where: { ip, createdAt: { gte: hourAgo } } }),
  ]);

  if (latest) {
    const waited = (now.getTime() - latest.createdAt.getTime()) / 1000;
    if (waited < OTP_RESEND_SECONDS) {
      const wait = Math.ceil(OTP_RESEND_SECONDS - waited);
      return {
        error: `Please wait ${wait} seconds before requesting another code.`,
        retryAfterSeconds: wait,
      };
    }
  }
  if (perEmail >= OTP_PER_EMAIL_PER_HOUR || perIp >= OTP_PER_IP_PER_HOUR) {
    return {
      error:
        "Too many codes have been requested. Please try again in an hour.",
      retryAfterSeconds: 3600,
    };
  }
  return null;
}

/** Save a new code (only its hash) and return the code to email. */
export async function createOtp(email, ip, now = new Date()) {
  const code = newOtpCode();
  await prisma.downloadOtp.create({
    data: {
      email,
      codeHash: hashOtpCode(email, code),
      expiresAt: new Date(now.getTime() + OTP_MINUTES * 60 * 1000),
      ip: String(ip).slice(0, 64),
    },
  });
  return code;
}

/**
 * Check a code against the LATEST code sent to this email.
 * Returns { pass } on success, or { error } with a message for the visitor.
 */
export async function verifyOtp(email, code, now = new Date()) {
  const row = await prisma.downloadOtp.findFirst({
    where: { email },
    orderBy: { id: "desc" },
  });
  if (!row) return { error: "Request a code first." };
  if (row.verifiedAt)
    return { error: "This code has already been used. Request a new code." };
  if (row.expiresAt <= now)
    return { error: "This code has expired. Request a new code." };

  // Count the attempt BEFORE comparing, and only while under the limit. Done
  // in one UPDATE, so ten guesses sent at the same moment still count as ten.
  const counted = await prisma.downloadOtp.updateMany({
    where: { id: row.id, verifiedAt: null, attempts: { lt: OTP_MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (counted.count === 0)
    return { error: "Too many attempts. Request a new code." };

  if (!otpMatches(email, code, row.codeHash)) {
    const left = OTP_MAX_ATTEMPTS - (row.attempts + 1);
    return {
      error:
        left > 0
          ? `Incorrect code. ${left} ${left === 1 ? "try" : "tries"} left.`
          : "Too many attempts. Request a new code.",
    };
  }

  await prisma.downloadOtp.update({
    where: { id: row.id },
    data: { verifiedAt: now },
  });
  return { pass: issuePass({ otpId: row.id, email, now: now.getTime() }) };
}
```

**How the 5-attempt limit can't be beaten:** the attempt is counted with *one* database update that only matches while `attempts < 5`. Even if a script sends 50 guesses at the same moment, only 5 of them get counted and checked.

### 3d. Add the Downloads emails to `frontend/src/lib/mailer.js`

Paste this at the **end** of `mailer.js`. It uses helpers already in that file (`sendMail`, `teamInbox`, `appUrl`, `escapeHtml`, `shown`, `button`, `formatEmailDate`), so it must go in the same file.

```js
// ---- Downloads ---------------------------------------------------------------

/** The 6-digit code for the Downloads form. */
export async function sendDownloadOtpEmail({ to, code, minutes }) {
  return sendMail({ to, ...buildDownloadOtpEmail({ code, minutes }) });
}

export function buildDownloadOtpEmail({ code, minutes }) {
  return {
    subject: `${code} is your Iraje verification code`,
    text: [
      `Your Iraje verification code is: ${code}`,
      ``,
      `Enter it on the Downloads page to verify your email address.`,
      `It expires in ${minutes} minutes.`,
      ``,
      `If you didn't ask for this code, you can ignore this email.`,
      ``,
      `— Team Iraje`,
    ].join("\n"),
    html: `
      <p style="font-family:sans-serif">Your Iraje verification code is:</p>
      <p style="font-family:monospace;font-size:28px;font-weight:700;letter-spacing:6px">${escapeHtml(code)}</p>
      <p style="font-family:sans-serif">Enter it on the Downloads page to verify your email address. It expires in <strong>${minutes} minutes</strong>.</p>
      <p style="font-family:sans-serif;color:#555">If you didn't ask for this code, you can ignore this email.</p>
      <hr />
      <p style="color:#888;font-family:sans-serif">— Team Iraje</p>
    `,
  };
}

/**
 * Tell the team about a new Downloads request. Same look as the contact and
 * enrolment notifications, with a button that opens the admin panel.
 */
export async function sendDownloadRequestNotification(request) {
  return sendMail({
    to: teamInbox(),
    replyTo: request.email,
    ...buildDownloadRequestEmail({
      ...request,
      reviewUrl: appUrl(`/admin/downloads/${request.id}`),
    }),
  });
}

export function buildDownloadRequestEmail({
  reference,
  name,
  email,
  company,
  designation,
  country,
  phone,
  message,
  items,
  reviewUrl,
  submittedAt = new Date().toISOString(),
}) {
  const rows = [
    ["Name", name],
    ["Email", `${email} (verified)`],
    ["Company", company],
    ["Designation", designation],
    ["Country", country],
    ["Phone", phone],
    ["Evaluating", message],
  ];
  const pad = Math.max(...rows.map(([label]) => label.length)) + 2;
  const titles = items.map((i) => i.title);

  return {
    subject: `Download request ${reference} from ${name}, ${company}`,
    text: [
      `New download request (${reference})`,
      ``,
      ...rows.map(
        ([label, value]) => `${(label + ":").padEnd(pad)}${shown(value)}`,
      ),
      ``,
      `Documents requested:`,
      ...titles.map((t) => `  • ${t}`),
      ``,
      `Review it in the admin panel: ${reviewUrl}`,
      ``,
      `Submitted: ${submittedAt}`,
    ].join("\n"),
    html: `
      <h2 style="font-family:sans-serif">New download request (${escapeHtml(reference)})</h2>
      <table cellpadding="6" style="border-collapse:collapse;font-family:sans-serif">
        ${rows
          .map(
            ([label, value]) =>
              `<tr><td><strong>${label}</strong></td><td style="white-space:pre-wrap">${escapeHtml(shown(value))}</td></tr>`,
          )
          .join("\n        ")}
      </table>
      <p style="font-family:sans-serif"><strong>Documents requested</strong></p>
      <ul style="font-family:sans-serif">${titles.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
      <p style="font-family:sans-serif">${button(reviewUrl, "Review in admin panel")}</p>
      <hr />
      <p style="color:#888;font-family:sans-serif">Submitted ${submittedAt}</p>
    `,
  };
}

/**
 * The ONE email a visitor gets after the decision.
 *   approved:  [{ title }]            documents that were approved
 *   rejected:  [{ title, reason }]    documents that were not
 *   mode:      "attachment" | "link" | null (nothing approved)
 *   links:     [{ title, path }]      only when mode is "link"
 *   attachments: [{ name, contentType, bytes }]  only when mode is "attachment"
 */
export async function sendDownloadDecisionEmail({ to, attachments = [], ...details }) {
  return sendMail({
    to,
    ...buildDownloadDecisionEmail(details),
    attachments,
  });
}

export function buildDownloadDecisionEmail({
  name,
  reference,
  approved = [],
  rejected = [],
  mode = null,
  links = [],
  linksExpireAt = null,
}) {
  const subject =
    rejected.length === 0
      ? `Your Iraje documents are ready (${reference})`
      : approved.length === 0
        ? `Update on your Iraje document request ${reference}`
        : `Your Iraje document request ${reference}`;

  const fullLinks = links.map((l) => ({ ...l, url: appUrl(l.path) }));
  const until = linksExpireAt ? formatEmailDate(linksExpireAt) : "";

  // ---- plain text
  const approvedText = !approved.length
    ? []
    : mode === "link"
      ? [
          `Approved: download links below, valid until ${until}`,
          ...fullLinks.flatMap((l) => [`  • ${l.title}`, `    ${l.url}`]),
          ``,
        ]
      : [
          `Approved: attached to this email`,
          ...approved.map((a) => `  • ${a.title}`),
          ``,
        ];
  const rejectedText = !rejected.length
    ? []
    : [
        approved.length ? `Not approved` : `We are unable to share the following at this time:`,
        ...rejected.map((r) => `  • ${r.title}. Reason: ${r.reason}`),
        ``,
      ];

  // ---- HTML
  const approvedHtml = !approved.length
    ? ""
    : mode === "link"
      ? `<p style="font-family:sans-serif"><strong>Approved</strong>: the files were too large to attach, so here are download links, valid until <strong>${escapeHtml(until)}</strong>.</p>
         ${fullLinks
           .map(
             (l) =>
               `<p style="font-family:sans-serif">${escapeHtml(l.title)}<br />${button(l.url, "Download PDF")}</p>`,
           )
           .join("")}`
      : `<p style="font-family:sans-serif"><strong>Approved</strong>: attached to this email</p>
         <ul style="font-family:sans-serif">${approved.map((a) => `<li>${escapeHtml(a.title)}</li>`).join("")}</ul>`;
  const rejectedHtml = !rejected.length
    ? ""
    : `<p style="font-family:sans-serif"><strong>${approved.length ? "Not approved" : "We are unable to share the following at this time"}</strong></p>
       <ul style="font-family:sans-serif">${rejected
         .map(
           (r) =>
             `<li>${escapeHtml(r.title)}<br /><span style="color:#555;white-space:pre-wrap">Reason: ${escapeHtml(r.reason)}</span></li>`,
         )
         .join("")}</ul>`;

  return {
    subject,
    text: [
      `Hi ${name},`,
      ``,
      `Thank you for your interest in Iraje. We have reviewed your document request ${reference}.`,
      ``,
      ...approvedText,
      ...rejectedText,
      `Questions? Reply to this email or write to contact@iraje.com.`,
      ``,
      `— Team Iraje`,
    ].join("\n"),
    html: `
      <p style="font-family:sans-serif">Hi ${escapeHtml(name)},</p>
      <p style="font-family:sans-serif">Thank you for your interest in Iraje. We have reviewed your document request <strong>${escapeHtml(reference)}</strong>.</p>
      ${approvedHtml}
      ${rejectedHtml}
      <p style="font-family:sans-serif">Questions? Reply to this email or write to contact@iraje.com.</p>
      <hr />
      <p style="color:#888;font-family:sans-serif">— Team Iraje</p>
    `,
  };
}
```

### 3e. New file `frontend/src/app/api/downloads/otp/send/route.js`

```js
import { NextResponse } from "next/server";
import { validateBusinessEmail } from "@/lib/validation";
import { createRateLimiter, clientIp } from "@/lib/rateLimit";
import { isHoneypotTripped } from "@/lib/honeypot";
import { sendDownloadOtpEmail } from "@/lib/mailer";
import {
  OTP_MINUTES,
  OTP_RESEND_SECONDS,
  downloadRef,
  normalizeEmail,
} from "@/lib/downloads/rules";
import {
  createOtp,
  findPendingRequest,
  otpSendBlock,
} from "@/lib/downloads/otp";

// A quick first gate per network. The real limits are counted in the
// database (otpSendBlock), which works across every Cloud Run instance.
const limiter = createRateLimiter({ limit: 20, windowMs: 60 * 60 * 1000 });

function fail(status, error, extra = {}) {
  return NextResponse.json({ ok: false, error, ...extra }, { status });
}

// POST /api/downloads/otp/send   body: { email, website }
export async function POST(request) {
  const ip = clientIp(request);
  if (!limiter.check(ip).allowed) {
    return fail(429, "Too many requests from your network. Please try again later.");
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Invalid request.");
  }

  // A bot filled the hidden field: answer like a success, send nothing.
  if (isHoneypotTripped(body)) {
    return NextResponse.json({ ok: true, resendAfterSeconds: OTP_RESEND_SECONDS });
  }

  // 1 + 2. A valid COMPANY email (Gmail, Yahoo, Outlook… are refused).
  const emailError = validateBusinessEmail(body.email);
  if (emailError) return fail(400, emailError, { field: "email" });
  const email = normalizeEmail(body.email);

  try {
    // 3. One pending request per email.
    const pending = await findPendingRequest(email);
    if (pending) {
      return fail(
        409,
        `You already have a request (${downloadRef(pending.id)}) waiting for review. You can make a new request once it has been reviewed.`,
        { field: "email" },
      );
    }

    // 4. Not too many codes.
    const block = await otpSendBlock(email, ip);
    if (block) {
      return fail(429, block.error, {
        retryAfterSeconds: block.retryAfterSeconds,
      });
    }

    const code = await createOtp(email, ip);
    await sendDownloadOtpEmail({ to: email, code, minutes: OTP_MINUTES });
  } catch (err) {
    console.error("[downloads] sending a code failed:", err);
    return fail(500, "We could not send the code. Please try again.");
  }

  return NextResponse.json({ ok: true, resendAfterSeconds: OTP_RESEND_SECONDS });
}
```

### 3f. New file `frontend/src/app/api/downloads/otp/verify/route.js`

```js
import { NextResponse } from "next/server";
import { createRateLimiter, clientIp } from "@/lib/rateLimit";
import { normalizeEmail } from "@/lib/downloads/rules";
import { verifyOtp } from "@/lib/downloads/otp";

// Each code allows only 5 guesses (counted in the database). This limiter
// stops one network from guessing across many codes.
const limiter = createRateLimiter({ limit: 30, windowMs: 60 * 60 * 1000 });

// POST /api/downloads/otp/verify   body: { email, code }
// Success: { ok: true, pass } — the "verified" pass the form sends on submit.
export async function POST(request) {
  if (!limiter.check(clientIp(request)).allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Please try again later." },
      { status: 429 },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const email = normalizeEmail(body.email);
  const code = String(body.code ?? "").trim();
  if (!email || !/^\d{6}$/.test(code)) {
    return NextResponse.json(
      { ok: false, error: "Enter the 6-digit code from the email." },
      { status: 400 },
    );
  }

  try {
    const result = await verifyOtp(email, code);
    if (result.error) {
      return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true, pass: result.pass });
  } catch (err) {
    console.error("[downloads] verifying a code failed:", err);
    return NextResponse.json(
      { ok: false, error: "We could not check the code. Please try again." },
      { status: 500 },
    );
  }
}
```

✅ **Check:** start `npm run dev`, then in a **second** PowerShell window run these four steps:

1. **Send a code** to a company address you own:

   ```powershell
   Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/downloads/otp/send -ContentType "application/json" -Body '{"email":"yourname@iraje.com"}'
   ```

   Expect `ok: True` in PowerShell. The **dev-server terminal** shows `----- EMAIL (not sent: MAIL_TRANSPORT=console) -----` with the 6-digit code.

2. **Verify a wrong code.** PowerShell shows a red error. That's expected: `Invoke-RestMethod` treats a "400" answer as an error, and the message contains *"Incorrect code. 4 tries left."*

   ```powershell
   Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/downloads/otp/verify -ContentType "application/json" -Body '{"email":"yourname@iraje.com","code":"000000"}'
   ```

3. **Verify the right code** (replace `123456` with the code from the terminal). Expect `ok: True` and a long `pass`.

4. **Send to a personal address:** `{"email":"someone@gmail.com"}` must answer *"Please use your work email address, not a personal one."*

> While testing you will hit the "1 code per minute, 5 per hour" limits. To reset them, delete the rows in **DownloadOtp** with `npx prisma studio`.

---

## Stage 4: The public page

### 4a. New file `frontend/src/data/downloads.js`

```js
// Words and lists for the Downloads page. The documents themselves live in
// Sanity ("Download document"). The `value`s below MUST match the lists in
// sanity/schemaTypes/downloadDocument.js; this file adds the labels and the
// order the page shows them in. Add a new solution or category in BOTH places.

const downloads = {
  hero: {
    eyebrow: "Resources",
    title: "Downloads",
    lede: "Datasheets, whitepapers and compliance mappings for every Iraje solution. Choose up to 3 documents, verify your work email, and we'll email them to you once your request is approved.",
  },
  steps: [
    {
      title: "Choose documents",
      text: "Select up to 3 documents from the library.",
    },
    {
      title: "Verify your work email",
      text: "We send a 6-digit code to your company email address.",
    },
    {
      title: "Receive them by email",
      text: "Our team reviews the request and emails the documents.",
    },
  ],
  solutions: [
    { value: "pam", label: "Iraje PAM", blurb: "Privileged Access Management" },
    { value: "epm", label: "Iraje EPM", blurb: "Endpoint Privilege Management" },
    { value: "iam", label: "Iraje IAM", blurb: "Identity and Access Management" },
    { value: "general", label: "Company", blurb: "About Iraje" },
  ],
  categories: [
    { value: "datasheet", label: "Datasheet" },
    { value: "whitepaper", label: "Whitepaper" },
    { value: "solution-brief", label: "Solution brief" },
    { value: "compliance", label: "Compliance mapping" },
    { value: "case-study", label: "Case study" },
    { value: "presentation", label: "Presentation" },
  ],
};

export default downloads;
```

### 4b. New file `frontend/src/app/(main)/downloads/page.js`

The `(main)` folder already exists. Its layout adds the home navbar and footer, and the brackets keep it out of the address, so the page is **/downloads**.

```js
import { connection } from "next/server";
import { getSanityClient } from "@/lib/sanity/client";
import { DOWNLOAD_DOCUMENTS_QUERY } from "@/lib/sanity/queries";
import DownloadsLibrary from "@/components/Downloads/DownloadsLibrary";
import downloads from "@/data/downloads";

export const metadata = {
  title: "Downloads | Iraje",
  description:
    "Request Iraje datasheets, whitepapers and compliance mappings. Verify your work email and we'll send the documents once your request is approved.",
};

// /downloads. Lives in the (main) route group, so it gets the home navbar
// and footer. Reads Sanity on every visit (connection()), so a document set
// Live or Hidden in Studio shows up straight away.
export default async function DownloadsPage() {
  await connection();

  let documents = [];
  let loadError = false;
  try {
    // DOWNLOAD_DOCUMENTS_QUERY has no file URL, so this is safe to pass to
    // the browser component below.
    documents = await getSanityClient().fetch(DOWNLOAD_DOCUMENTS_QUERY);
  } catch (err) {
    console.error("[downloads] could not load the library:", err);
    loadError = true;
  }

  const { hero, steps } = downloads;

  return (
    <>
      <section className="bg-navy pt-32 pb-14 text-white md:pt-40">
        <div className="container-global">
          <p className="text-gold text-xs font-semibold tracking-widest uppercase">
            {hero.eyebrow}
          </p>
          <h1 className="mt-3 text-4xl font-bold md:text-5xl">{hero.title}</h1>
          <p className="text-periwinkle mt-4 max-w-2xl">{hero.lede}</p>
        </div>
      </section>

      <section className="container-global -mt-8">
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map((step, i) => (
            <li
              key={step.title}
              className="border-mist flex gap-3 rounded-2xl border bg-white p-4 shadow-sm"
            >
              <span className="bg-periwinkle text-brand flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
                {i + 1}
              </span>
              <span>
                <span className="text-ink block text-sm font-semibold">
                  {step.title}
                </span>
                <span className="text-shuttle block text-sm">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-global pt-10 pb-32">
        <DownloadsLibrary
          documents={documents}
          solutions={downloads.solutions}
          categories={downloads.categories}
          loadError={loadError}
        />
      </section>
    </>
  );
}
```

### 4c. New file `frontend/src/components/Downloads/DownloadsLibrary.jsx`

```jsx
"use client";

import { useState } from "react";
import { FiCheck, FiFileText, FiSearch } from "react-icons/fi";
import { MAX_DOCUMENTS, formatSize } from "@/lib/downloads/rules";
import RequestDialog from "./RequestDialog";

// The library on /downloads: filters, search, the document list grouped by
// solution and category, and the "x of 3 selected" bar. The selection lives
// only in this browser until the visitor submits the request.

const OTHER = { value: "__other", label: "Other resources", blurb: "" };

function FilterButton({ active, count, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm transition ${
        active
          ? "border-brand/30 bg-periwinkle text-brand font-semibold"
          : "text-ink hover:bg-catskill border-transparent"
      }`}
    >
      <span>{children}</span>
      <span className="text-slate-soft text-xs tabular-nums">{count}</span>
    </button>
  );
}

export default function DownloadsLibrary({
  documents,
  solutions,
  categories,
  loadError,
}) {
  const [solution, setSolution] = useState("all");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState([]); // Sanity ids, in click order
  const [open, setOpen] = useState(false);

  const solutionOf = (value) =>
    solutions.find((s) => s.value === value) ?? OTHER;
  const categoryLabel = (value) =>
    categories.find((c) => c.value === value)?.label ?? "Other";

  const q = query.trim().toLowerCase();
  const matches = (doc, skip) =>
    (skip === "solution" || solution === "all" || doc.solution === solution) &&
    (skip === "category" || category === "all" || doc.category === category) &&
    (!q ||
      `${doc.title} ${doc.description ?? ""} ${categoryLabel(doc.category)} ${solutionOf(doc.solution).label}`
        .toLowerCase()
        .includes(q));

  const shown = documents.filter((d) => matches(d));
  const full = selected.length >= MAX_DOCUMENTS;
  const selectedDocs = selected
    .map((id) => documents.find((d) => d._id === id))
    .filter(Boolean);

  const toggle = (id) =>
    setSelected((current) =>
      current.includes(id)
        ? current.filter((x) => x !== id)
        : current.length < MAX_DOCUMENTS
          ? [...current, id]
          : current,
    );

  if (loadError) {
    return (
      <p className="border-mist bg-catskill text-shuttle rounded-2xl border border-dashed p-8 text-center">
        The document library could not be loaded. Please reload the page in a
        minute.
      </p>
    );
  }
  if (documents.length === 0) {
    return (
      <p className="border-mist bg-catskill text-shuttle rounded-2xl border border-dashed p-8 text-center">
        No documents have been published yet.
      </p>
    );
  }

  // Group what is shown: solution (in the data file's order), then category.
  const groups = [...solutions, OTHER]
    .map((s) => ({
      ...s,
      docs: shown.filter((d) =>
        s === OTHER
          ? !solutions.some((x) => x.value === d.solution)
          : d.solution === s.value,
      ),
    }))
    .filter((g) => g.docs.length);

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside aria-label="Filters" className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <div>
          <h2 className="text-shuttle mb-2 text-xs font-semibold tracking-wider uppercase">
            Solution
          </h2>
          <FilterButton
            active={solution === "all"}
            count={documents.filter((d) => matches(d, "solution")).length}
            onClick={() => setSolution("all")}
          >
            All solutions
          </FilterButton>
          {solutions.map((s) => (
            <FilterButton
              key={s.value}
              active={solution === s.value}
              count={
                documents.filter(
                  (d) => d.solution === s.value && matches(d, "solution"),
                ).length
              }
              onClick={() => setSolution(s.value)}
            >
              {s.label}
            </FilterButton>
          ))}
        </div>
        <div>
          <h2 className="text-shuttle mb-2 text-xs font-semibold tracking-wider uppercase">
            Category
          </h2>
          <FilterButton
            active={category === "all"}
            count={documents.filter((d) => matches(d, "category")).length}
            onClick={() => setCategory("all")}
          >
            All categories
          </FilterButton>
          {categories.map((c) => (
            <FilterButton
              key={c.value}
              active={category === c.value}
              count={
                documents.filter(
                  (d) => d.category === c.value && matches(d, "category"),
                ).length
              }
              onClick={() => setCategory(c.value)}
            >
              {c.label}
            </FilterButton>
          ))}
        </div>
      </aside>

      <div>
        <label className="border-mist focus-within:border-brand mb-6 flex items-center gap-2 rounded-xl border bg-white px-3.5">
          <FiSearch className="text-slate-soft h-4 w-4" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title or topic"
            aria-label="Search documents"
            className="text-ink w-full bg-transparent py-3 text-sm outline-none"
          />
        </label>

        {groups.length === 0 ? (
          <p className="border-mist bg-catskill text-shuttle rounded-2xl border border-dashed p-8 text-center">
            Nothing matches these filters.{" "}
            <button
              type="button"
              className="text-brand underline"
              onClick={() => {
                setSolution("all");
                setCategory("all");
                setQuery("");
              }}
            >
              Clear filters
            </button>
          </p>
        ) : (
          groups.map((g) => (
            <section key={g.value} className="mb-10">
              <div className="border-brand mb-4 border-l-4 pl-3">
                <h2 className="text-navy text-xl font-semibold">{g.label}</h2>
                {g.blurb ? (
                  <p className="text-shuttle text-sm">{g.blurb}</p>
                ) : null}
              </div>
              {[...categories.map((c) => c.value), "__other"].map((cat) => {
                const docs = g.docs.filter((d) =>
                  cat === "__other"
                    ? !categories.some((c) => c.value === d.category)
                    : d.category === cat,
                );
                if (!docs.length) return null;
                return (
                  <div key={cat} className="mb-4">
                    <h3 className="text-denim mb-2 text-xs font-semibold tracking-wider uppercase">
                      {cat === "__other" ? "Other" : categoryLabel(cat)}
                    </h3>
                    <ul className="space-y-2">
                      {docs.map((doc) => {
                        const on = selected.includes(doc._id);
                        return (
                          <li
                            key={doc._id}
                            className={`flex flex-wrap items-center gap-4 rounded-xl border p-4 sm:flex-nowrap ${
                              on ? "border-brand/40 bg-periwinkle/40" : "border-mist bg-white"
                            }`}
                          >
                            <span className="bg-periwinkle text-brand flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                              <FiFileText className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="text-ink block font-semibold">
                                {doc.title}
                              </span>
                              {doc.description ? (
                                <span className="text-shuttle block text-sm">
                                  {doc.description}
                                </span>
                              ) : null}
                              <span className="text-slate-soft block text-xs">
                                {categoryLabel(doc.category)} · PDF
                                {doc.sizeBytes ? ` · ${formatSize(doc.sizeBytes)}` : ""}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => toggle(doc._id)}
                              disabled={!on && full}
                              aria-pressed={on}
                              title={
                                !on && full
                                  ? `You can request up to ${MAX_DOCUMENTS} documents at a time.`
                                  : undefined
                              }
                              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                on
                                  ? "bg-brand hover:bg-navy text-white"
                                  : "border-brand text-brand hover:bg-catskill border bg-white"
                              }`}
                            >
                              {on ? (
                                <>
                                  <FiCheck className="h-4 w-4" aria-hidden="true" />
                                  Selected
                                </>
                              ) : (
                                "Select"
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </section>
          ))
        )}
      </div>

      {selected.length ? (
        <div className="bg-navy fixed inset-x-0 bottom-0 z-40 text-white shadow-[0_-6px_20px_rgba(0,0,0,0.18)]">
          <div className="container-global flex flex-wrap items-center justify-between gap-3 py-3">
            <p className="text-sm">
              <strong className="tabular-nums">
                {selected.length} of {MAX_DOCUMENTS}
              </strong>{" "}
              selected
              {full ? (
                <span className="text-periwinkle">
                  {" "}
                  · You can request up to {MAX_DOCUMENTS} documents at a time.
                </span>
              ) : null}
            </p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setSelected([])}
                className="text-periwinkle text-sm underline"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="text-navy hover:bg-periwinkle rounded-full bg-white px-5 py-2 text-sm font-semibold"
              >
                Request documents
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {open ? (
        <RequestDialog
          documents={selectedDocs}
          onRemove={(id) => setSelected((c) => c.filter((x) => x !== id))}
          onClose={() => setOpen(false)}
          onSubmitted={() => setSelected([])}
        />
      ) : null}
    </div>
  );
}
```

### 4d. New file `frontend/src/components/Downloads/RequestDialog.jsx`

```jsx
"use client";

import { useEffect, useId, useState } from "react";
import { FiAlertCircle, FiCheck, FiCheckCircle, FiX } from "react-icons/fi";
import HoneypotField from "@/components/HoneypotField";
import { HONEYPOT_FIELD } from "@/lib/honeypot";
import { validateBusinessEmail } from "@/lib/validation";
import { validateDownloadDetails } from "@/lib/downloads/rules";

// The request form: details, then "Send code", then the 6-digit code, then
// Submit. Every check here is repeated on the server; these only give the
// visitor quick feedback.

const EMPTY = {
  name: "",
  email: "",
  company: "",
  designation: "",
  country: "",
  phone: "",
  message: "",
  consent: false,
  [HONEYPOT_FIELD]: "",
};

const INPUT =
  "border-mist text-ink focus:border-brand focus:ring-brand/20 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none focus:ring-2";

function Field({ id, label, optional, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="text-ink mb-1 block text-sm font-medium">
        {label}
        {optional ? <span className="text-shuttle font-normal"> (optional)</span> : null}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

async function post(url, body) {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, ...data };
  } catch {
    return { ok: false, error: "Check your internet connection and try again." };
  }
}

export default function RequestDialog({ documents, onRemove, onClose, onSubmitted }) {
  const id = useId();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(null); // "send" | "verify" | "submit" | null
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [codeMessage, setCodeMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [pass, setPass] = useState(null); // the "verified" pass from the server
  const [done, setDone] = useState(null); // { reference, email } after submit

  // Count the "Resend code" wait down once a second.
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // Escape closes the dialog.
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = (key) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
    // A different email must be verified again.
    if (key === "email") {
      setPass(null);
      setCodeSent(false);
      setCode("");
      setCodeMessage("");
    }
  };

  async function sendCode() {
    setFormError("");
    const emailError = validateBusinessEmail(form.email);
    if (emailError) return setErrors((er) => ({ ...er, email: emailError }));

    setBusy("send");
    const res = await post("/api/downloads/otp/send", {
      email: form.email,
      [HONEYPOT_FIELD]: form[HONEYPOT_FIELD],
    });
    setBusy(null);

    if (!res.ok) {
      if (res.field === "email") setErrors((er) => ({ ...er, email: res.error }));
      else setCodeMessage(res.error ?? "We could not send the code.");
      if (res.retryAfterSeconds && res.retryAfterSeconds <= 120) setCooldown(res.retryAfterSeconds);
      return;
    }
    setCodeSent(true);
    setCode("");
    setCodeMessage(`We sent a 6-digit code to ${form.email.trim()}. It expires in 10 minutes.`);
    setCooldown(res.resendAfterSeconds ?? 60);
  }

  async function verifyCode() {
    if (!/^\d{6}$/.test(code)) return setCodeMessage("Enter the 6-digit code from the email.");
    setBusy("verify");
    const res = await post("/api/downloads/otp/verify", { email: form.email, code });
    setBusy(null);
    if (!res.ok) return setCodeMessage(res.error ?? "We could not check the code.");
    setPass(res.pass);
    setCodeMessage("");
  }

  async function submit(e) {
    e.preventDefault();
    setFormError("");
    const { errors: found } = validateDownloadDetails(form);
    setErrors(found);
    if (Object.keys(found).length) return setFormError("Please check the highlighted fields.");
    if (!pass) return setFormError("Verify your email address first.");

    setBusy("submit");
    const res = await post("/api/downloads/request", {
      ...form,
      documents: documents.map((d) => d._id),
      pass,
    });
    setBusy(null);

    if (!res.ok) {
      if (res.errors) setErrors(res.errors);
      if (res.field === "code") {
        // The pass expired or was used: start the verification again.
        setPass(null);
        setCodeSent(false);
      }
      return setFormError(
        res.errors?.documents ?? res.error ?? "We could not submit your request.",
      );
    }
    setDone({ reference: res.reference, email: res.email });
    onSubmitted();
  }

  return (
    <div
      className="bg-ink/55 fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:p-8"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl"
      >
        <header className="border-mist flex items-start justify-between gap-4 border-b px-6 py-4">
          <div>
            <h2 id={`${id}-title`} className="text-navy text-lg font-semibold">
              {done ? "Request received" : "Request documents"}
            </h2>
            {!done ? (
              <p className="text-shuttle text-sm">
                Verify your work email. We email the documents once our team approves the request.
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-shuttle hover:bg-catskill rounded-lg p-1"
          >
            <FiX className="h-5 w-5" />
          </button>
        </header>

        {done ? (
          <div className="px-6 py-8 text-center">
            <FiCheckCircle className="mx-auto h-12 w-12 text-green-600" aria-hidden="true" />
            <p className="text-ink mt-4">
              Our team will review it and email <strong>{done.email}</strong>.
            </p>
            <p className="bg-periwinkle text-navy mt-4 inline-block rounded-lg px-3 py-1.5 font-semibold tabular-nums">
              Reference {done.reference}
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={onClose}
                className="bg-brand hover:bg-navy rounded-full px-5 py-2 text-sm font-semibold text-white"
              >
                Back to downloads
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="relative space-y-5 px-6 py-5">
            <HoneypotField value={form[HONEYPOT_FIELD]} onChange={set(HONEYPOT_FIELD)} />

            <div>
              <p className="text-shuttle mb-2 text-xs font-semibold tracking-wider uppercase">
                Documents requested
              </p>
              <ul className="border-mist divide-mist divide-y rounded-xl border">
                {documents.map((d) => (
                  <li key={d._id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                    <span className="text-ink">{d.title}</span>
                    {documents.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => onRemove(d._id)}
                        className="text-brand text-xs underline"
                      >
                        Remove
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id={`${id}-name`} label="Full name" error={errors.name}>
                <input id={`${id}-name`} className={INPUT} autoComplete="name" value={form.name} onChange={set("name")} />
              </Field>
              <Field id={`${id}-company`} label="Company" error={errors.company}>
                <input id={`${id}-company`} className={INPUT} autoComplete="organization" value={form.company} onChange={set("company")} />
              </Field>
              <Field id={`${id}-designation`} label="Designation" error={errors.designation}>
                <input id={`${id}-designation`} className={INPUT} autoComplete="organization-title" value={form.designation} onChange={set("designation")} />
              </Field>
              <Field id={`${id}-country`} label="Country" error={errors.country}>
                <input id={`${id}-country`} className={INPUT} autoComplete="country-name" value={form.country} onChange={set("country")} />
              </Field>
              <Field id={`${id}-phone`} label="Phone" optional error={errors.phone}>
                <input id={`${id}-phone`} type="tel" className={INPUT} autoComplete="tel" value={form.phone} onChange={set("phone")} />
              </Field>
            </div>

            <Field id={`${id}-message`} label="What are you evaluating?" optional error={errors.message}>
              <textarea id={`${id}-message`} rows={3} className={INPUT} value={form.message} onChange={set("message")} />
            </Field>

            {/* Email + verification */}
            <div className="bg-catskill border-mist space-y-3 rounded-xl border p-4">
              <Field id={`${id}-email`} label="Work email" error={errors.email}>
                <div className="flex flex-wrap gap-2">
                  <input
                    id={`${id}-email`}
                    type="email"
                    autoComplete="email"
                    className={`${INPUT} min-w-0 flex-1`}
                    value={form.email}
                    onChange={set("email")}
                    placeholder="name@yourcompany.com"
                  />
                  {pass ? (
                    <span className="inline-flex items-center gap-1.5 px-2 text-sm font-semibold text-green-700">
                      <FiCheck className="h-4 w-4" aria-hidden="true" /> Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={sendCode}
                      disabled={busy === "send" || cooldown > 0}
                      className="border-brand text-brand hover:bg-white rounded-xl border px-4 text-sm font-semibold disabled:opacity-60"
                    >
                      {busy === "send"
                        ? "Sending…"
                        : cooldown > 0
                          ? `Resend in ${cooldown}s`
                          : codeSent
                            ? "Resend code"
                            : "Send code"}
                    </button>
                  )}
                </div>
              </Field>

              {codeSent && !pass ? (
                <div className="flex flex-wrap items-end gap-2">
                  <Field id={`${id}-code`} label="6-digit code">
                    <input
                      id={`${id}-code`}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      className={`${INPUT} w-40 text-center font-mono tracking-[0.4em]`}
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    />
                  </Field>
                  <button
                    type="button"
                    onClick={verifyCode}
                    disabled={busy === "verify"}
                    className="bg-brand hover:bg-navy h-[42px] rounded-xl px-4 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {busy === "verify" ? "Checking…" : "Verify"}
                  </button>
                </div>
              ) : null}

              {codeMessage ? (
                <p className="text-shuttle text-sm" role="status">
                  {codeMessage}
                </p>
              ) : null}
            </div>

            <div>
              <label className="text-ink flex items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={form.consent}
                  onChange={set("consent")}
                  className="accent-brand mt-0.5 h-4 w-4"
                />
                I agree that Iraje may use these details to process this request and contact me about it.
              </label>
              {errors.consent ? (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {errors.consent}
                </p>
              ) : null}
            </div>

            {formError ? (
              <p role="alert" className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                <FiAlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {formError}
              </p>
            ) : null}

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="border-mist text-ink hover:border-brand rounded-full border bg-white px-5 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!pass || busy === "submit"}
                className="bg-brand hover:bg-navy rounded-full px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy === "submit" ? "Submitting…" : "Submit request"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
```

### 4e. Navbar link in `frontend/src/components/Navbar/HomeNavbar.jsx`

In the `navLinks` list, add a line after Events:

```js
  { name: "Events", href: "/events" },
  { name: "Downloads", href: "/downloads" },
```

(The other navbars, such as `PamNavbar` and `EpmNavbar`, can get the same line later if you want it there.)

✅ **Check:** open http://localhost:3000/downloads.
- [ ] Your Live documents appear, grouped by solution, with sizes. The filters and search work.
- [ ] After selecting 3 documents, the other Select buttons are greyed out and the bar shows "3 of 3 selected".
- [ ] Press **Ctrl+U** (view source) and search for `cdn.sanity.io`: **no results**.
- [ ] **Request documents** opens the form. Send code and Verify work (the code is in the terminal), and "✓ Verified" appears.

Submit won't work until Stage 5.

---

## Stage 5: Submit the request

### 5a. New file `frontend/src/app/api/downloads/request/route.js`

```js
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createRateLimiter, clientIp } from "@/lib/rateLimit";
import { isHoneypotTripped } from "@/lib/honeypot";
import { getSanityClient } from "@/lib/sanity/client";
import { DOWNLOAD_DOCS_BY_ID_QUERY } from "@/lib/sanity/queries";
import { sendDownloadRequestNotification } from "@/lib/mailer";
import {
  cleanDocumentIds,
  downloadRef,
  validateDownloadDetails,
} from "@/lib/downloads/rules";
import { readPass } from "@/lib/downloads/tokens";

const limiter = createRateLimiter({ limit: 10, windowMs: 60 * 60 * 1000 });

// Thrown inside the transaction to stop it with a message for the visitor.
class SubmitError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

function fail(status, error, extra = {}) {
  return NextResponse.json({ ok: false, error, ...extra }, { status });
}

const VERIFY_AGAIN =
  "Your email verification has expired or was already used. Please verify your email again.";

// POST /api/downloads/request
// body: { name, email, company, designation, country, phone, message,
//         consent, documents: [sanityId…], pass, website }
export async function POST(request) {
  if (!limiter.check(clientIp(request)).allowed) {
    return fail(429, "Too many requests from your network. Please try again later.");
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Invalid request.");
  }

  if (isHoneypotTripped(body)) {
    console.warn("[downloads] honeypot tripped: request discarded");
    return NextResponse.json({ ok: true, reference: downloadRef(0) }, { status: 201 });
  }

  // 2. Every field again: the browser's checks can be bypassed.
  const { values, errors } = validateDownloadDetails(body);
  // 3. 1 to 3 documents, no duplicates.
  const docs = cleanDocumentIds(body.documents);
  if (docs.error) errors.documents = docs.error;
  if (Object.keys(errors).length) {
    return fail(400, "Please check the highlighted fields.", { errors });
  }

  // 1. The verified pass: genuine, unexpired, for this email.
  const pass = readPass(body.pass, values.email);
  if (!pass) return fail(401, VERIFY_AGAIN, { field: "code" });

  // 4. Every document still exists in Sanity, is Live and has its PDF.
  let found;
  try {
    found = await getSanityClient().fetch(DOWNLOAD_DOCS_BY_ID_QUERY, {
      ids: docs.ids,
    });
  } catch (err) {
    console.error("[downloads] Sanity check failed:", err);
    return fail(503, "We could not check the documents right now. Please try again.");
  }
  const live = new Map(
    found.filter((d) => d.status === "live" && d.hasFile).map((d) => [d._id, d]),
  );
  if (docs.ids.some((id) => !live.has(id))) {
    return fail(
      409,
      "One of the documents you selected is no longer available. Refresh the page and select again.",
      { field: "documents" },
    );
  }

  let saved;
  try {
    saved = await prisma.$transaction(async (tx) => {
      const otp = await tx.downloadOtp.findUnique({ where: { id: pass.otpId } });
      if (!otp || otp.email !== values.email || !otp.verifiedAt) {
        throw new SubmitError(401, VERIFY_AGAIN, "code");
      }
      return tx.downloadRequest.create({
        data: {
          name: values.name,
          email: values.email,
          company: values.company,
          designation: values.designation,
          country: values.country,
          phone: values.phone,
          message: values.message,
          // 5. The UNIQUE pendingEmail column refuses a second pending request.
          pendingEmail: values.email,
          // The UNIQUE otpId column refuses a second request with the same pass.
          otpId: otp.id,
          emailVerifiedAt: otp.verifiedAt,
          consentAt: new Date(),
          items: {
            create: docs.ids.map((id) => ({
              documentId: id,
              title: live.get(id).title.slice(0, 200),
            })),
          },
        },
        include: { items: { orderBy: { id: "asc" } } },
      });
    });
  } catch (err) {
    if (err instanceof SubmitError) {
      return fail(err.status, err.message, { field: err.field });
    }
    // P2002 = a UNIQUE column refused the row.
    if (err?.code === "P2002") {
      const target = String(err.meta?.target ?? "");
      if (target.includes("otp")) return fail(409, VERIFY_AGAIN, { field: "code" });
      return fail(
        409,
        "You already have a request waiting for review. You can make a new request once it has been reviewed.",
      );
    }
    console.error("[downloads] saving a request failed:", err);
    return fail(500, "We could not submit your request. Please try again.");
  }

  const reference = downloadRef(saved.id);

  // The team alert is best-effort: a mail problem must never lose a request.
  try {
    await sendDownloadRequestNotification({ ...saved, reference });
  } catch (err) {
    console.error("[downloads] team notification failed:", err);
  }

  return NextResponse.json(
    { ok: true, reference, email: saved.email },
    { status: 201 },
  );
}
```

✅ **Check:**
- [ ] Fill the form, verify, and press **Submit request**: you see "Request received · Reference DL-000001".
- [ ] The terminal shows the **team alert** email, with a "Review in admin panel" link.
- [ ] In Prisma Studio: one **DownloadRequest** (status `pending`, `pendingEmail` filled) and one **DownloadRequestItem** per document.
- [ ] Try again with the same email: **Send code** answers *"You already have a request (DL-000001) waiting for review…"*.

---

## Stage 6: Admin list

### 6a. `frontend/src/components/Admin/StatusPill.jsx`: one new colour

In the `STYLES` list, add:

```js
  partially_approved: "bg-periwinkle text-brand",
```

(The label "Partially approved" is made automatically from the status name.)

### 6b. Menu item in `frontend/src/app/admin/(panel)/layout.js`

Count the pending download requests next to the enrollments:

```js
  const [user, pending, pendingDownloads] = await Promise.all([
    getCurrentUser(),
    prisma.enrollment.count({ where: { status: "new" } }),
    prisma.downloadRequest.count({ where: { status: "pending" } }),
  ]);
```

and add the item to `items`, after Certification requests:

```js
    {
      href: "/admin/downloads",
      label: "Download requests",
      count: pendingDownloads,
    },
```

### 6c. New file `frontend/src/app/admin/(panel)/downloads/page.js`

```js
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { formatDate } from "@/lib/formatDate";
import { downloadRef } from "@/lib/downloads/rules";
import StatusPill from "@/components/Admin/StatusPill";
import SearchBox from "@/components/Admin/SearchBox";
import Pagination from "@/components/Admin/Pagination";
import { pageWindow } from "@/lib/reports/paginate";
import { PAGE_SIZES, DEFAULT_PAGE_SIZE } from "@/lib/reports/filters";

export const metadata = {
  title: "Download requests | Iraje Admin",
};

const TABS = [
  { key: "pending", label: "Pending" },
  { key: "partially_approved", label: "Partially approved" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];
const PATH = "/admin/downloads";

function pageHref({ status, q = "", page = 1, pageSize = DEFAULT_PAGE_SIZE }) {
  const params = new URLSearchParams({ status });
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  if (pageSize !== DEFAULT_PAGE_SIZE) params.set("pageSize", String(pageSize));
  return `${PATH}?${params}`;
}

// /admin/downloads?status=pending: the queue of Downloads requests.
export default async function DownloadRequestsPage({ searchParams }) {
  await requireAdmin();

  const sp = await searchParams;
  const str = (v) => (typeof v === "string" ? v : "");
  const active = TABS.some((t) => t.key === sp.status) ? sp.status : "pending";
  const q = str(sp.q).trim().slice(0, 80);
  const wantedSize = Number.parseInt(str(sp.pageSize), 10);
  const pageSize = PAGE_SIZES.includes(wantedSize) ? wantedSize : DEFAULT_PAGE_SIZE;

  const where = {
    ...(active === "all" ? {} : { status: active }),
    ...(q
      ? {
          OR: [
            { name: { contains: q } },
            { email: { contains: q } },
            { company: { contains: q } },
          ],
        }
      : {}),
  };

  const [matching, grouped] = await Promise.all([
    prisma.downloadRequest.count({ where }),
    prisma.downloadRequest.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const counts = Object.fromEntries(grouped.map((g) => [g.status, g._count._all]));
  counts.all = grouped.reduce((sum, g) => sum + g._count._all, 0);

  const window = pageWindow({ page: str(sp.page), pageSize, total: matching });
  const requests = await prisma.downloadRequest.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: window.skip,
    take: window.take,
    select: {
      id: true,
      name: true,
      email: true,
      company: true,
      designation: true,
      status: true,
      createdAt: true,
      items: { select: { id: true, title: true, status: true }, orderBy: { id: "asc" } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-ink text-2xl font-semibold">Download requests</h1>
        <p className="text-shuttle mt-1 text-sm">
          Visitors who asked for documents on /downloads. Open a request to approve or reject each document.
        </p>
      </div>

      <nav aria-label="Status" className="border-mist flex gap-1 overflow-x-auto border-b">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={pageHref({ status: t.key, q, pageSize })}
            aria-current={t.key === active ? "page" : undefined}
            className={`border-b-2 px-4 py-2.5 text-sm whitespace-nowrap ${
              t.key === active
                ? "border-brand text-brand font-semibold"
                : "text-shuttle hover:text-ink border-transparent"
            }`}
          >
            {t.label}{" "}
            <span className="text-slate-soft tabular-nums">({counts[t.key] ?? 0})</span>
          </Link>
        ))}
      </nav>

      <SearchBox placeholder="Search name, email or company" label="Search requests" className="max-w-md" />

      <div className="border-mist overflow-hidden rounded-2xl border bg-white">
        {requests.length === 0 ? (
          <p className="text-shuttle p-8 text-center text-sm">
            {active === "pending" ? "No requests are waiting for review." : "No requests in this view."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-catskill text-shuttle text-left text-xs tracking-wide uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Reference</th>
                  <th className="px-4 py-3 font-semibold">Requester</th>
                  <th className="px-4 py-3 font-semibold">Documents</th>
                  <th className="px-4 py-3 font-semibold">Requested</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-mist divide-y">
                {requests.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="text-ink px-4 py-3 font-medium tabular-nums">{downloadRef(r.id)}</td>
                    <td className="px-4 py-3">
                      <span className="text-ink block font-medium">{r.name}</span>
                      <span className="text-shuttle block text-xs">
                        {r.designation}, {r.company}
                      </span>
                      <span className="text-slate-soft block text-xs">{r.email}</span>
                    </td>
                    <td className="text-ink px-4 py-3">
                      {r.items.map((i) => (
                        <span key={i.id} className="block">
                          {i.title}
                          {r.status !== "pending" ? (
                            <span className={i.status === "approved" ? "text-green-700" : "text-red-600"}>
                              {" "}
                              {i.status === "approved" ? "✓" : "✗"}
                            </span>
                          ) : null}
                        </span>
                      ))}
                    </td>
                    <td className="text-shuttle px-4 py-3 whitespace-nowrap">{formatDate(r.createdAt)}</td>
                    <td className="px-4 py-3">
                      <StatusPill status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`${PATH}/${r.id}`}
                        className={`inline-flex h-8 items-center rounded-full px-4 text-xs font-semibold ${
                          r.status === "pending"
                            ? "bg-brand hover:bg-navy text-white"
                            : "border-mist text-ink hover:border-brand border bg-white"
                        }`}
                      >
                        {r.status === "pending" ? "Review" : "View"}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          window={window}
          hrefFor={(patch) =>
            pageHref({
              status: active,
              q,
              page: patch.page ?? window.page,
              pageSize: patch.pageSize ?? pageSize,
            })
          }
        />
      </div>
    </div>
  );
}
```

✅ **Check:** sign in at http://localhost:3000/admin/login.
- [ ] The top menu shows **Download requests (1)**.
- [ ] The list shows DL-000001 under **Pending**.
- [ ] Search by company works.

**Review** shows a "404" until Stage 7.

---

## Stage 7: The decision, the email and the 7-day links

### 7a. New file `frontend/src/lib/downloads/delivery.js`

```js
import "server-only";
import { prisma } from "@/lib/prisma";
import { getSanityClient } from "@/lib/sanity/client";
import {
  DOWNLOAD_DOCS_BY_ID_QUERY,
  DOWNLOAD_FILES_QUERY,
} from "@/lib/sanity/queries";
import { sendDownloadDecisionEmail } from "@/lib/mailer";
import {
  LINK_DAYS,
  deliveryMode,
  downloadRef,
  pdfFileName,
} from "./rules.js";
import { issueLinkToken } from "./tokens.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Download one PDF from Sanity's file address. Server only: the address
 * itself never leaves this server.
 */
export async function fetchPdf(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Sanity file download failed (HTTP ${res.status})`);
  const bytes = Buffer.from(await res.arrayBuffer());
  // Every PDF starts with "%PDF". Anything else means something is wrong.
  if (bytes.subarray(0, 4).toString("latin1") !== "%PDF") {
    throw new Error("The file from Sanity is not a PDF.");
  }
  return bytes;
}

/** { _id: { url, sizeBytes } } for the given Sanity document ids. */
export async function loadFiles(documentIds) {
  const files = await getSanityClient().fetch(DOWNLOAD_FILES_QUERY, {
    ids: documentIds,
  });
  return new Map(files.map((f) => [f._id, f]));
}

/** The ids of the documents that still exist in Sanity, are Live and have a PDF. */
export async function availableDocumentIds(documentIds) {
  const docs = await getSanityClient().fetch(DOWNLOAD_DOCS_BY_ID_QUERY, {
    ids: documentIds,
  });
  return new Set(
    docs.filter((d) => d.status === "live" && d.hasFile).map((d) => d._id),
  );
}

/**
 * Build and send the ONE decision email for a decided request, then record
 * how it was delivered. Used after the decision and by "Resend email".
 *
 * Returns { mail, mode }. Throws when something stops the email (a file
 * missing in Sanity, Microsoft refusing it); the caller shows the message.
 */
export async function deliverDecision(requestId, now = new Date()) {
  const request = await prisma.downloadRequest.findUniqueOrThrow({
    where: { id: requestId },
    include: { items: { orderBy: { id: "asc" } } },
  });
  if (request.status === "pending") {
    throw new Error("This request has not been decided yet.");
  }

  const approved = request.items.filter((i) => i.status === "approved");
  const rejected = request.items
    .filter((i) => i.status === "rejected")
    .map((i) => ({ title: i.title, reason: i.rejectionReason }));

  let mode = null;
  let attachments = [];
  let links = [];
  let linksExpireAt = null;

  if (approved.length) {
    const files = await loadFiles(approved.map((i) => i.documentId));
    const missing = approved.filter((i) => !files.get(i.documentId)?.url);
    if (missing.length) {
      throw new Error(
        `No PDF in Sanity for: ${missing.map((i) => i.title).join(", ")}. Restore the file in Studio, then use "Resend email".`,
      );
    }

    const total = approved.reduce(
      (sum, i) => sum + (files.get(i.documentId).sizeBytes || 0),
      0,
    );
    mode = deliveryMode(total);

    if (mode === "attachment") {
      attachments = await Promise.all(
        approved.map(async (i) => ({
          name: pdfFileName(i.title),
          contentType: "application/pdf",
          bytes: await fetchPdf(files.get(i.documentId).url),
        })),
      );
    } else {
      linksExpireAt = new Date(now.getTime() + LINK_DAYS * DAY_MS);
      links = approved.map((i) => ({
        title: i.title,
        path: `/api/downloads/file/${issueLinkToken({ itemId: i.id, expiresAt: linksExpireAt })}`,
      }));
    }
  }

  const mail = await sendDownloadDecisionEmail({
    to: request.email,
    name: request.name,
    reference: downloadRef(request.id),
    approved: approved.map((i) => ({ title: i.title })),
    rejected,
    mode,
    links,
    linksExpireAt,
    attachments,
  });

  await prisma.downloadRequest.update({
    where: { id: requestId },
    data: {
      deliveredBy: mode,
      linksExpireAt,
      // Only a real send counts. In console mode the email was only printed.
      emailSentAt: mail.sent ? new Date() : null,
    },
  });

  return { mail, mode };
}
```

**Why the `%PDF` check:** every real PDF starts with those 4 characters. If Sanity ever returned an error page instead of the file, the visitor gets no broken attachment. The admin sees an error and can use "Resend email".

### 7b. New file `frontend/src/app/admin/(panel)/downloads/actions.js`

```js
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { overallStatus, readDecisions } from "@/lib/downloads/rules";
import {
  availableDocumentIds,
  deliverDecision,
} from "@/lib/downloads/delivery";

// Every export of a "use server" file can be called from a browser, so
// each one checks requireAdmin() first, and helpers live in src/lib instead.

// Thrown inside the transaction to cancel it with a message for the admin.
class DecisionError extends Error {}

function refresh(requestId) {
  revalidatePath("/admin/downloads");
  revalidatePath(`/admin/downloads/${requestId}`);
}

// How the result describes the email: only say "emailed" if it really was.
function delivery(mail, to) {
  return mail?.sent
    ? `emailed to ${to}`
    : `printed in the server terminal for ${to}. NOT sent, because email is in console mode (MAIL_TRANSPORT=console)`;
}

/**
 * Save the admin's per-document decision, then send the ONE email.
 * `requestId` is bound by the detail page. Used with useActionState: a
 * problem comes back as { error, errors }; success redirects to the page
 * with a banner. redirect() works by throwing, so it stays outside try/catch.
 */
export async function decideDownloadRequest(requestId, _previousState, formData) {
  const admin = await requireAdmin();

  const request = await prisma.downloadRequest.findUnique({
    where: { id: requestId },
    include: { items: { orderBy: { id: "asc" } } },
  });
  if (!request) return { error: "This request no longer exists." };
  if (request.status !== "pending") {
    return { error: "This request has already been decided. Refresh the page to see the result." };
  }

  let available;
  try {
    available = await availableDocumentIds(request.items.map((i) => i.documentId));
  } catch (err) {
    console.error("[admin] Sanity check failed:", err);
    return { error: "Could not reach Sanity to check the documents. Please try again." };
  }

  const { decisions, errors } = readDecisions(
    request.items.map((i) => ({
      id: i.id,
      title: i.title,
      available: available.has(i.documentId),
    })),
    (name) => formData.get(name),
  );
  if (Object.keys(errors).length) {
    return { error: "Please check the highlighted documents.", errors };
  }

  const status = overallStatus(decisions.map((d) => d.status));
  try {
    await prisma.$transaction(async (tx) => {
      // "Claim" the request: this matches only while it is still pending, so
      // if two admins save at once, exactly one of them wins.
      const claimed = await tx.downloadRequest.updateMany({
        where: { id: requestId, status: "pending" },
        data: {
          status,
          pendingEmail: null, // the visitor may request again
          reviewedAt: new Date(),
          reviewedById: admin.id,
        },
      });
      if (claimed.count === 0) {
        throw new DecisionError(
          "This request has already been decided. Refresh the page to see the result.",
        );
      }
      for (const d of decisions) {
        await tx.downloadRequestItem.update({
          where: { id: d.id },
          data: { status: d.status, rejectionReason: d.reason },
        });
      }
    });
  } catch (err) {
    if (err instanceof DecisionError) return { error: err.message };
    console.error("[admin] download decision failed:", err);
    return { error: "Could not save the decision. Nothing was changed. Please try again." };
  }

  refresh(requestId);

  // The decision is saved. The email comes after; a failure doesn't undo it.
  let outcome;
  try {
    const { mail, mode } = await deliverDecision(requestId);
    const how =
      mode === "attachment" ? " with the PDFs attached" : mode === "link" ? " with 7-day download links" : "";
    outcome = { notice: `Decision saved. The email${how} was ${delivery(mail, request.email)}.` };
  } catch (err) {
    console.error("[admin] download decision email failed:", err);
    outcome = {
      error: `Decision saved, but the email could not be sent: ${err.message} Use "Resend email" once this is fixed.`,
    };
  }

  refresh(requestId);
  const params = new URLSearchParams(outcome);
  redirect(`/admin/downloads/${requestId}?${params}`);
}

/** Build and send the decision email again (new 7-day links if links are used). */
export async function resendDownloadEmail(requestId) {
  await requireAdmin();

  const request = await prisma.downloadRequest.findUnique({
    where: { id: requestId },
    select: { status: true, email: true },
  });
  if (!request || request.status === "pending") {
    return { error: "Only decided requests have an email to resend." };
  }

  try {
    const { mail } = await deliverDecision(requestId);
    refresh(requestId);
    return { message: `Email ${delivery(mail, request.email)}.` };
  } catch (err) {
    console.error("[admin] resend download email failed:", err);
    return { error: `The email could not be sent: ${err.message}` };
  }
}
```

> Every export of a `"use server"` file can be called from a browser. That's why both actions start with `requireAdmin()`, and why helpers such as `availableDocumentIds` live in `delivery.js` instead of here.

### 7c. New file `frontend/src/app/admin/(panel)/downloads/[id]/page.js`

```js
import Link from "next/link";
import { notFound } from "next/navigation";
import { FiAlertCircle, FiArrowLeft, FiCheck } from "react-icons/fi";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { formatDate, formatRelative } from "@/lib/formatDate";
import { getSanityClient } from "@/lib/sanity/client";
import { DOWNLOAD_DOCS_BY_ID_QUERY } from "@/lib/sanity/queries";
import { downloadRef } from "@/lib/downloads/rules";
import StatusPill from "@/components/Admin/StatusPill";
import { decideDownloadRequest, resendDownloadEmail } from "../actions";
import DecisionForm from "./DecisionForm";
import ResendEmail from "./ResendEmail";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Download request ${downloadRef(id)} | Iraje Admin` };
}

function Row({ label, children }) {
  return (
    <div className="grid gap-1 px-5 py-3 text-sm sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="text-shuttle">{label}</dt>
      <dd className="text-ink font-medium wrap-break-word">
        {children || <span className="text-slate-soft font-normal">—</span>}
      </dd>
    </div>
  );
}

// /admin/downloads/123: one request. Pending: the per-document decision
// form. Decided: the outcome of each document and the email status.
export default async function DownloadRequestPage({ params, searchParams }) {
  await requireAdmin();

  const { id } = await params;
  const requestId = Number(id);
  if (!Number.isInteger(requestId) || requestId <= 0) notFound();

  const r = await prisma.downloadRequest.findUnique({
    where: { id: requestId },
    include: {
      items: { orderBy: { id: "asc" } },
      reviewedBy: { select: { name: true, email: true } },
    },
  });
  if (!r) notFound();

  const sp = await searchParams;
  const notice = typeof sp.notice === "string" ? sp.notice : "";
  const error = typeof sp.error === "string" ? sp.error : "";
  const pending = r.status === "pending";

  // For a pending request: is each document still available, and how big?
  let sanityById = new Map();
  let sanityError = false;
  if (pending) {
    try {
      const docs = await getSanityClient().fetch(DOWNLOAD_DOCS_BY_ID_QUERY, {
        ids: r.items.map((i) => i.documentId),
      });
      sanityById = new Map(docs.map((d) => [d._id, d]));
    } catch (err) {
      console.error("[admin] Sanity check failed:", err);
      sanityError = true;
    }
  }

  return (
    <div className="space-y-6">
      <Link href="/admin/downloads" className="text-brand inline-flex items-center gap-1.5 text-sm">
        <FiArrowLeft className="h-4 w-4" aria-hidden="true" /> Download requests
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-ink text-2xl font-semibold tabular-nums">{downloadRef(r.id)}</h1>
        <StatusPill status={r.status} />
        <span className="text-shuttle text-sm">
          {pending
            ? `submitted ${formatRelative(r.createdAt)}`
            : `decided ${formatDate(r.reviewedAt, { withTime: true })} by ${r.reviewedBy?.email ?? r.reviewedBy?.name ?? "—"}`}
        </span>
      </div>

      {notice ? (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <FiCheck className="h-4 w-4 shrink-0" aria-hidden="true" /> {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <FiAlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" /> {error}
        </p>
      ) : null}

      <section aria-label="Requester" className="border-mist overflow-hidden rounded-2xl border bg-white">
        <dl className="divide-mist divide-y">
          <Row label="Name">{r.name}</Row>
          <Row label="Designation">{r.designation}</Row>
          <Row label="Company">{r.company}</Row>
          <Row label="Email">
            {r.email}{" "}
            <span className="text-xs font-semibold text-green-700">
              ✓ verified {formatDate(r.emailVerifiedAt, { withTime: true })}
            </span>
          </Row>
          <Row label="Phone">{r.phone}</Row>
          <Row label="Country">{r.country}</Row>
          <Row label="Evaluating">
            {r.message ? <span className="whitespace-pre-wrap">{r.message}</span> : null}
          </Row>
          <Row label="Submitted">{formatDate(r.createdAt, { withTime: true })}</Row>
        </dl>
      </section>

      {pending ? (
        sanityError ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            Could not reach Sanity to check the documents. Reload the page to try again.
          </p>
        ) : (
          <DecisionForm
            items={r.items.map((i) => {
              const doc = sanityById.get(i.documentId);
              return {
                id: i.id,
                title: i.title,
                available: Boolean(doc && doc.status === "live" && doc.hasFile),
                sizeBytes: doc?.sizeBytes ?? 0,
              };
            })}
            action={decideDownloadRequest.bind(null, r.id)}
          />
        )
      ) : (
        <>
          <section aria-label="Decision" className="border-mist overflow-hidden rounded-2xl border bg-white">
            <h2 className="text-brand border-mist border-b px-5 py-3.5 text-[11px] font-semibold tracking-wide uppercase">
              Decision per document
            </h2>
            <ul className="divide-mist divide-y">
              {r.items.map((i) => (
                <li key={i.id} className="px-5 py-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-ink font-medium">{i.title}</span>
                    <StatusPill status={i.status} />
                  </div>
                  {i.rejectionReason ? (
                    <p className="text-shuttle mt-1 whitespace-pre-wrap">Reason: {i.rejectionReason}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>

          <ResendEmail
            sentLabel={r.emailSentAt ? formatDate(r.emailSentAt, { withTime: true }) : null}
            deliveredBy={r.deliveredBy}
            linksUntil={r.linksExpireAt ? formatDate(r.linksExpireAt) : null}
            action={resendDownloadEmail.bind(null, r.id)}
          />
        </>
      )}
    </div>
  );
}
```

### 7d. New file `frontend/src/app/admin/(panel)/downloads/[id]/DecisionForm.jsx`

```jsx
"use client";

import { useActionState, useState } from "react";
import { FiAlertCircle, FiAlertTriangle } from "react-icons/fi";
import {
  ATTACH_LIMIT_BYTES,
  REASON_MAX,
  formatSize,
} from "@/lib/downloads/rules";

// Approve / Reject for every document of a pending request, with a reason
// box under each rejected one. `action` is decideDownloadRequest with the
// request id bound. The server checks everything again (readDecisions).

export default function DecisionForm({ items, action }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  // { [lineId]: "approved" | "rejected" }. A document no longer in Sanity
  // starts as rejected, because it can't be approved.
  const [choice, setChoice] = useState(() =>
    Object.fromEntries(items.filter((i) => !i.available).map((i) => [i.id, "rejected"])),
  );
  const [reason, setReason] = useState({});
  const [localError, setLocalError] = useState("");

  const approvedItems = items.filter((i) => choice[i.id] === "approved");
  const approvedBytes = approvedItems.reduce((s, i) => s + i.sizeBytes, 0);
  const serverErrors = state?.errors ?? {};

  const setAll = (value) => {
    if (value === "rejected") {
      const text = window.prompt("Reason for rejecting all documents:");
      if (text === null) return;
      setReason(Object.fromEntries(items.map((i) => [i.id, text.trim().slice(0, REASON_MAX)])));
    }
    setChoice(
      Object.fromEntries(
        items.map((i) => [i.id, i.available ? value : "rejected"]),
      ),
    );
  };

  // Quick checks before the form is sent; the server repeats them.
  const onSubmit = (event) => {
    const missing = items.find((i) => !choice[i.id]);
    const noReason = items.find(
      (i) => choice[i.id] === "rejected" && !String(reason[i.id] ?? "").trim(),
    );
    const problem = missing
      ? `Choose Approve or Reject for "${missing.title}".`
      : noReason
        ? `Enter a reason for rejecting "${noReason.title}".`
        : "";
    setLocalError(problem);
    if (problem) {
      event.preventDefault();
      return;
    }
    if (!window.confirm("Save this decision and email the requester? This can't be undone.")) {
      event.preventDefault();
    }
  };

  return (
    <form action={formAction} onSubmit={onSubmit} className="border-mist rounded-2xl border bg-white">
      <div className="border-mist flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5">
        <h2 className="text-brand text-[11px] font-semibold tracking-wide uppercase">
          Decide each document
        </h2>
        <div className="flex gap-2">
          <button type="button" onClick={() => setAll("approved")} className="border-mist text-ink hover:border-brand rounded-full border px-3.5 py-1.5 text-xs font-semibold">
            Approve all
          </button>
          <button type="button" onClick={() => setAll("rejected")} className="rounded-full border border-red-200 px-3.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">
            Reject all
          </button>
        </div>
      </div>

      <ul className="divide-mist divide-y">
        {items.map((item) => {
          const value = choice[item.id] ?? "";
          const error = serverErrors[item.id];
          return (
            <li key={item.id} className="space-y-3 px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-ink font-medium">{item.title}</p>
                  <p className="text-slate-soft text-xs">
                    {item.available ? (
                      formatSize(item.sizeBytes)
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <FiAlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        No longer available in Sanity: it can only be rejected
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex gap-4 text-sm" role="radiogroup" aria-label={`Decision for ${item.title}`}>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="radio"
                      name={`decision-${item.id}`}
                      value="approved"
                      checked={value === "approved"}
                      disabled={!item.available}
                      onChange={() => setChoice((c) => ({ ...c, [item.id]: "approved" }))}
                      className="accent-brand"
                    />
                    Approve
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="radio"
                      name={`decision-${item.id}`}
                      value="rejected"
                      checked={value === "rejected"}
                      onChange={() => setChoice((c) => ({ ...c, [item.id]: "rejected" }))}
                      className="accent-red-600"
                    />
                    Reject
                  </label>
                </div>
              </div>

              {value === "rejected" ? (
                <div>
                  <label htmlFor={`reason-${item.id}`} className="text-ink text-sm font-medium">
                    Reason <span className="text-red-600">*</span>{" "}
                    <span className="text-shuttle font-normal">(goes in the email)</span>
                  </label>
                  <textarea
                    id={`reason-${item.id}`}
                    name={`reason-${item.id}`}
                    rows={2}
                    maxLength={REASON_MAX}
                    value={reason[item.id] ?? ""}
                    onChange={(e) => setReason((r) => ({ ...r, [item.id]: e.target.value }))}
                    placeholder="For example: Shared only with existing customers under NDA."
                    className="border-mist text-ink focus:border-brand mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  />
                </div>
              ) : null}

              {error ? (
                <p role="alert" className="text-xs text-red-600">
                  {error}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>

      <div className="border-mist bg-catskill space-y-3 rounded-b-2xl border-t px-5 py-4">
        {approvedItems.length ? (
          <p className="text-shuttle text-sm">
            {approvedBytes <= ATTACH_LIMIT_BYTES
              ? `The approved PDFs will be attached (${formatSize(approvedBytes)} in total).`
              : `The approved PDFs are too large to attach (${formatSize(approvedBytes)}), so the email will carry 7-day download links.`}
          </p>
        ) : null}

        {localError || state?.error ? (
          <p role="alert" className="flex items-center gap-2 text-sm text-red-700">
            <FiAlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {localError || state.error}
          </p>
        ) : null}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="bg-brand hover:bg-navy rounded-full px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {pending ? "Saving and sending…" : "Save decision & send email"}
          </button>
        </div>
      </div>
    </form>
  );
}
```

### 7e. New file `frontend/src/app/admin/(panel)/downloads/[id]/ResendEmail.jsx`

```jsx
"use client";

import { useActionState } from "react";
import { FiAlertCircle, FiCheck, FiMail, FiSend } from "react-icons/fi";

// Under a decided request: when the decision email went out, how, and a
// button to send it again. `action` is resendDownloadEmail with the id bound.
export default function ResendEmail({ sentLabel, deliveredBy, linksUntil, action }) {
  const [state, formAction, pending] = useActionState(action, undefined);

  const how =
    deliveredBy === "attachment"
      ? "PDFs attached"
      : deliveredBy === "link"
        ? `download links, valid until ${linksUntil}`
        : "no documents approved";

  return (
    <section aria-label="Decision email" className="border-mist rounded-2xl border bg-white p-5">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
            sentLabel ? "bg-green-50 text-green-600" : "bg-amber-50 text-amber-600"
          }`}
        >
          <FiMail className="h-4 w-4" />
        </span>
        <div className="text-sm">
          <p className="text-ink font-medium">
            {sentLabel ? `Decision email sent ${sentLabel}` : "The decision email has not been sent."}
          </p>
          <p className="text-slate-soft text-xs">{how}</p>
        </div>
      </div>

      <form
        action={formAction}
        onSubmit={(e) => {
          if (!window.confirm("Send the decision email again?")) e.preventDefault();
        }}
        className="mt-4 flex flex-wrap items-center gap-4"
      >
        <button
          type="submit"
          disabled={pending}
          className="border-brand text-brand hover:bg-catskill inline-flex h-9 items-center gap-2 rounded-full border bg-white px-4 text-sm font-semibold disabled:opacity-60"
        >
          <FiSend className="h-3.5 w-3.5" aria-hidden="true" />
          {pending ? "Sending…" : "Resend email"}
        </button>
        {state ? (
          <p
            role="status"
            className={`inline-flex items-center gap-1.5 text-xs ${state.error ? "text-red-600" : "text-green-700"}`}
          >
            {state.error ? (
              <FiAlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <FiCheck className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {state.error ?? state.message}
          </p>
        ) : null}
      </form>
    </section>
  );
}
```

### 7f. New file `frontend/src/app/api/downloads/file/[token]/route.js`

```js
import { prisma } from "@/lib/prisma";
import { readLinkToken } from "@/lib/downloads/tokens";
import { pdfFileName } from "@/lib/downloads/rules";
import { fetchPdf, loadFiles } from "@/lib/downloads/delivery";

// GET /api/downloads/file/<token>: the 7-day link in a decision email.
// The token says which request line may be downloaded and until when, sealed
// with AUTH_SECRET. The PDF is fetched from Sanity HERE, so the visitor never
// sees Sanity's own file address.

// A small page for the "can't download" cases, with a way back.
function notice(status, message) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Iraje downloads</title></head>
<body style="font-family:sans-serif;max-width:560px;margin:80px auto;padding:0 20px;color:#0c1e3a">
<h1 style="font-size:22px">${message}</h1>
<p><a href="/downloads" style="color:#0451cc">Go to Iraje Downloads</a></p>
</body></html>`;
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(_request, { params }) {
  const { token } = await params;
  const link = readLinkToken(token);

  if (link.status === "invalid") {
    return notice(400, "This download link is not valid.");
  }
  if (link.status === "expired") {
    return notice(
      410,
      "This download link has expired. Please submit a new request on the Downloads page.",
    );
  }

  const item = await prisma.downloadRequestItem.findUnique({
    where: { id: link.itemId },
    select: { status: true, title: true, documentId: true },
  });
  if (!item || item.status !== "approved") {
    return notice(404, "This document is no longer available.");
  }

  let bytes;
  try {
    const file = (await loadFiles([item.documentId])).get(item.documentId);
    if (!file?.url) return notice(404, "This document is no longer available.");
    bytes = await fetchPdf(file.url);
  } catch (err) {
    console.error(`[downloads] link for line ${link.itemId}:`, err);
    return notice(502, "The document is temporarily unavailable. Please try again later.");
  }

  return new Response(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${pdfFileName(item.title)}"`,
      // Personal download: never keep it in a shared cache (Firebase Hosting).
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}
```

> **Resend email** creates **new** 7-day links. Links sent earlier keep working until their own expiry date: a link carries its own date inside the seal, and nothing is stored for it.

✅ **Check:** make 3 test requests from 3 different company addresses you can use. With `MAIL_TRANSPORT=console`, any company-domain address works, because the email is only printed.

| Test | Do | Expect |
|---|---|---|
| Mixed | Approve 2, reject 1 with a reason | Banner "Decision saved. The email with the PDFs attached was printed in the server terminal…". The terminal email shows "Attached: …pdf" lines, an Approved list and a Not approved list with the reason. Status **Partially approved** |
| No reason | Reject one and leave the reason empty | Save is blocked: *"Enter a reason for rejecting …"* |
| All rejected | Reject all | Subject "Update on your Iraje document request …", reasons listed, no attachments |
| Large file | Approve the large (over 2.5 MB) PDF | The email has a **Download PDF** link to `http://localhost:3000/api/downloads/file/…`. Open it: the PDF downloads with a proper name |
| Tampered link | Change one character of that link | Page: "This download link is not valid." |
| Two tabs | Open one pending request in 2 tabs and save in both | The second shows "This request has already been decided…" |
| Request again | Submit a new request with an email whose request was decided | Allowed |

---

## Stage 8: Full testing

Work through the **Testing checklist** in `2026-12-10-downloads-module-flow.md`. Two extra tests:

1. **Real email.** Set `MAIL_TRANSPORT=graph` in `.env`, restart, and run one request end to end with **your own** company address. Check that:
   - The OTP arrives.
   - The approval email arrives with the PDFs attached, and they open.
   - A copy is in inquiry@'s **Sent Items**.

   Then set it back to `console`.

2. **Build.** With the dev server stopped, run `npx next build` (not `npm run build`; see the Windows Prisma lock note). It must finish without errors.

---

## Stage 9: Go live

1. Make sure Stage 0a is done in production: the `iraje-auth-secret` secret exists and is on the `--set-secrets` line.
2. Studio: `npx sanity deploy` (from `sanity`) if it changed since Stage 1. Upload the **real** PDFs and set them to **Live**.
3. Deploy the website: `gcloud builds submit --config cloudbuild.yaml`, as before. The **migrate** step creates the 3 new tables on the production database before the new version starts.
4. On iraje.com:
   - Make one real request with your own company address and approve it.
   - Open the large-file link from the email.
   - Check the page source has no `cdn.sanity.io`.

---

## If something goes wrong

| Symptom | Likely cause | Fix |
|---|---|---|
| `AUTH_SECRET is not set.` in production logs | Stage 0a not done in production | Add the secret and the `--set-secrets` entry, then redeploy |
| `Cannot read properties of undefined (reading 'findUnique')` for `downloadRequest` | Prisma client not regenerated | Stop the dev server, run `npx prisma generate`, start again |
| `EPERM … query_engine` on Windows | The dev server holds the Prisma file | Stop the dev server first |
| The page says "could not be loaded" | Sanity env vars or token | Check `SANITY_*` in `.env`, then the terminal error |
| A document doesn't appear on /downloads | Not Live, not published, or no PDF | In Studio: status Live, a PDF uploaded, and **Publish** clicked (a draft doesn't count) |
| `Graph sendMail failed (413)` | The email was too large | Lower `ATTACH_LIMIT_BYTES` in `rules.js` (e.g. to 2 MB) |
| "Incorrect code" though it's right | You requested a newer code; only the latest works | Use the code from the newest email |
| Admin decision saved but "email could not be sent" | Mail problem or PDF missing in Sanity | Fix the cause shown in the red banner, then click **Resend email** |
