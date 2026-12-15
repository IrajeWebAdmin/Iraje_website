# Downloads module: flow and build plan

Written 2026-12-10. This document explains **what** to build and **in what order**. It contains no code: you will write the code yourself.

**What you'll have at the end:**
- A public **/downloads** page. A visitor selects **up to 3** company PDFs, verifies their **company email** with a one-time code (OTP), and submits a request.
- In the existing **admin panel**, a **Download requests** section. The admin approves or rejects **each document separately**, and every rejection needs a reason.
- **One email** to the visitor with the decision. Approved PDFs are attached, or sent as 7-day secure links when they are too large to attach.
- PDFs are stored and managed **only in Sanity Studio**.

Reference designs: the mock-up artifact "Iraje Downloads Page" (https://claude.ai/artifact/RBYuoRj7MWJ7GKWZjvjHiF) and `Iraje_Downloads_Portal_Flow_and_ER.docx`. This plan differs from them in five ways:
- It adds an OTP step.
- It has a 3-document limit.
- Decisions are made per document.
- PDFs are stored in Sanity.
- There is no document management in the admin panel.

---

## Contents

1. [Decisions](#1-decisions)
2. [The whole journey on one page](#2-the-whole-journey-on-one-page)
3. [Two technical facts that shape the design](#3-two-technical-facts-that-shape-the-design)
4. [What you can reuse from the existing code](#4-what-you-can-reuse-from-the-existing-code)
5. [Part A: Sanity](#part-a-sanity)
6. [Part B: The visitor's flow](#part-b-the-visitors-flow)
7. [Part C: The admin's flow](#part-c-the-admins-flow)
8. [Part D: The decision email](#part-d-the-decision-email)
9. [Part E: What is stored where](#part-e-what-is-stored-where)
10. [Part F: Status life of a request](#part-f-status-life-of-a-request)
11. [Part G: Edge cases](#part-g-edge-cases)
12. [Build stages](#build-stages)
13. [Testing checklist](#testing-checklist)
14. [Timeline](#timeline)

---

## 1. Decisions

| # | Question | Decision |
|---|---|---|
| 1 | PDFs too large for one email | **Attach when they fit** (about 2.5 MB in total). Otherwise send a **secure link valid for 7 days** |
| 2 | Some documents approved, some rejected | **One combined email** |
| 3 | Gmail, Yahoo and similar | **Blocked at the form.** Only company addresses are allowed |
| 4 | Rejection reason | **Required for every rejected document** |
| 5 | Several requests from the same person | **One pending request per email at a time** |
| 6 | Who manages the document list | **Sanity Studio only** |

Example used throughout: **Priya Sharma (priya@infosys.com)** requests the *PAM Datasheet*, the *PAM Architecture Whitepaper* and the *ISO 27001 Mapping*.

---

## 2. The whole journey on one page

```
SANITY STUDIO (editor)        WEBSITE (visitor)                 ADMIN PANEL (Sharayu)
──────────────────────        ─────────────────                 ─────────────────────
Upload PDF, set Live  ───►  1. Browse /downloads
                            2. Select up to 3 documents
                            3. Fill in details (company email)
                            4. "Send code" ──► OTP email
                            5. Enter 6-digit code ✔ verified
                            6. Submit ──► saved as PENDING ──► team alert email
                                                                7. Open request
                                                                8. Approve/Reject each document
                                                                   (a reason for every rejection)
                                                                9. Save ──► ONE email to Priya:
                                                                   approved PDFs attached or linked,
                                                                   rejected ones with reasons
```

An analogy: **Sanity is the library shelf** that holds the PDFs. **MySQL is the request register** that records who asked for what and what was decided. **The admin panel is the librarian's desk.** **Email is the courier.**

---

## 3. Two technical facts that shape the design

### Fact 1: Sanity PDFs can be opened by anyone who has the exact link

Your Sanity dataset is private: reading the document list needs a token. But every uploaded file gets a direct address, such as `https://cdn.sanity.io/files/g6lrqpst/production/abc123….pdf`. Anyone who has that address can open it, token or not. This is why the certificate-template field in Studio says "Not secret".

**Rules that follow from this:**
- Only the **title, description, category and size** are ever sent to the browser.
- The file address is never sent to the browser or put in an email.
- At approval time, the **server** downloads the PDF from Sanity and attaches the file itself, or streams it through your own secure link.

### Fact 2: Microsoft limits each email to about 4 MB

The mailer sends through Microsoft Graph in one request of at most about 4 MB. Attachments grow by about a third when encoded for email, so **about 2.5 MB of PDFs in total** fit in one email. That is why decision 1 is "attach when it fits, otherwise send a link".

---

## 4. What you can reuse from the existing code

| Need | Already exists | How it helps |
|---|---|---|
| Sending email, including PDF attachments | `src/lib/mailer.js` (Microsoft Graph, sends from inquiry@) | The certificate email already attaches a PDF the same way |
| Testing email without sending | `MAIL_TRANSPORT=console` | The OTP and every email are printed in the terminal |
| Company-email check | `validateBusinessEmail()` in `src/lib/validation.js` | Already blocks Gmail, Yahoo, Outlook, Rediff, throwaway inboxes and more |
| "One pending request at a time" | `src/app/api/enroll/route.js` | The same check, written for enrollments |
| Admin approve/reject with a "claim" | `src/app/admin/(panel)/enrollments/actions.js` | Stops two admins (or a double click) from deciding twice |
| Admin login check | `requireAdmin()` in `src/lib/dal.js` | Protects the new admin pages and actions |
| Admin top menu with a count | `src/app/admin/(panel)/layout.js` | Add "Download requests" with the number pending |
| Admin list page (tabs, search, paging) | `src/app/admin/(panel)/enrollments/page.js` | Same layout for the download requests list |
| Reason form | `src/app/admin/(panel)/enrollments/[id]/reject/RejectForm.jsx` | Pattern for the reason boxes and the character counter |
| Resending an email | `ResendLogin.jsx` and `resendCredentials` | Pattern for "Resend email" |
| Signed, expiring tokens | `src/lib/passwordReset.js` (HMAC with `AUTH_SECRET`) | The same technique for the "email verified" pass and the 7-day links |
| Spam protection | `src/lib/rateLimit.js`, `src/lib/honeypot.js`, `HoneypotField.jsx` | Use them on the OTP and submit routes |
| Reading Sanity securely | `src/lib/sanity/client.js` (server only) | Lists the documents and fetches the PDF at approval time |
| Streaming a PDF to the browser | `src/app/api/materials/[moduleId]/route.js` | Pattern for the 7-day download-link route |
| A PDF field in Sanity | `certificateTemplate` in `sanity/schemaTypes/certification.js` | Shows a `file` field that accepts PDFs |
| Dates in India time | `formatDate()` in `src/lib/formatDate.js` | Dates in emails and in the admin panel |

---

## Part A: Sanity

Sanity is the **only** place where documents are added, changed or removed. The admin panel never uploads, edits or hides documents.

### A1. Fields of a "Download Document"

| Field | Example | Rule |
|---|---|---|
| Title | PAM Datasheet | Required |
| Slug | pam-datasheet | Made from the title |
| Solution | PAM | Picked from a fixed list (PAM, EPM, IAM, …) |
| Category | Datasheet | Picked from a fixed list (Datasheet, Whitepaper, Compliance, Presentation, …) |
| Description | Two-page overview of Iraje PAM | Optional, short |
| PDF file | pam-datasheet.pdf | Required, **PDF only** |
| Status | Live / Hidden | Only **Live** documents appear on the website |
| Order | 1, 2, 3… | Optional: the order within a category |

### A2. Enforcing "PDF only"

The file field's `accept: 'application/pdf'` setting only filters the file picker; someone can still drag in another file type. So add a **validation rule** as well. In Sanity, a file's reference ends with its file extension (for example `file-3f9a…-pdf`), and the rule refuses anything that doesn't end in `-pdf`.

### A3. What the editor's actions mean on the website

| Editor does | Website effect |
|---|---|
| Publishes a Live document | It appears on /downloads right away |
| Sets it to Hidden | It disappears from the page and can no longer be requested |
| Hides or deletes it while a request for it is pending | The admin panel shows ⚠ "No longer available" on that document; the admin can only reject it |
| Replaces the PDF | New requests and new links get the new file |

### A4. Two queries

| Query | Used by | Returns | Never returns |
|---|---|---|---|
| **Public list** | The /downloads page | ID, title, description, solution, category, file size | The file address |
| **Server-only file** | The approval action and the 7-day link route | The file address and original file name | (Never sent to the browser) |

Put a security comment above the server-only query, like the existing comment about exam answers in `queries.js`.

---

## Part B: The visitor's flow

### Step 1: Browse
Priya opens **iraje.com/downloads**. She sees Live documents grouped by solution, with filters (solution, category) and a search box.

### Step 2: Select (maximum 3)
- She clicks **Select** on 3 documents.
- A bar at the bottom shows **"3 of 3 selected · Request documents"**.
- All other Select buttons are disabled, with the note: *"You can request up to 3 documents at a time."*
- She can remove one and pick another.
- The selection lives only in the browser. **Nothing is saved yet.**

### Step 3: Fill in details
**Request documents** opens a form:

| Field | Required? |
|---|---|
| Full name | Yes |
| Company email | Yes |
| Company | Yes |
| Designation | Yes |
| Country | Yes |
| Phone | No |
| What are you evaluating? | No |
| Consent tick box | Yes |

### Step 4: Send the code
She clicks **Send code**. The server checks, **in this order**, before any email goes out:

| # | Check | Message if it fails |
|---|---|---|
| 1 | The email format is valid | "Enter a valid email address." |
| 2 | **It is a company email** | "Please use your work email address, not a personal one." |
| 3 | **There is no pending request for this email** | "You already have a request (DL-000118) waiting for review. You can make a new request once it has been reviewed." |
| 4 | Not too many codes: at most 1 per minute and 5 per hour for this email, and 10 per hour from one network | "Please wait 45 seconds before requesting another code." |

Examples:
- `priya@infosys.com` passes. `priya.sharma@gmail.com` is refused.
- If yesterday's request hasn't been decided, Priya is stopped **here**, before she wastes time on an OTP.

If everything passes, the server:
1. Creates a random 6-digit code (e.g. **482913**).
2. Saves **only a scrambled (hashed) version** of it, with a 10-minute expiry. Even someone reading the database can't see the real code.
3. Emails: *"Your Iraje verification code is 482913. It expires in 10 minutes."*

The form then shows a code input and **"Resend code (in 60s)"**.

> Keep the attempt counters **in the database**. The in-memory limiter in `rateLimit.js` doesn't work across several Cloud Run instances. It is fine as an extra layer, but the database is the real lock.

### Step 5: Verify the code

| Situation | Result |
|---|---|
| Correct, within 10 minutes | ✔ "Email verified". The **Submit** button becomes active |
| Wrong code | "Incorrect code. 4 tries left." |
| 5 wrong tries | The code is cancelled: "Too many attempts. Request a new code." |
| More than 10 minutes later | "This code has expired. Request a new code." |
| Email edited after verifying | The verification is cancelled. She must verify again |

A correct code gives the browser a **"verified" pass**: valid for 30 minutes, tied to *priya@infosys.com*, and usable **once**.

### Step 6: Submit
The server **re-checks everything**, because a browser can be tampered with:

1. The verified pass is genuine, not expired, not already used, and belongs to the same email.
2. All required fields are filled in, the email is still a company address, and consent is ticked.
3. There are **1 to 3** documents, with no duplicates.
4. Each document still exists in Sanity and is **Live**.
5. There is **still** no pending request for this email (in case of two browser tabs).
6. The hidden honeypot field is empty.

Then the server:
- Saves the request as **Pending**, with reference **DL-000123**, plus one line per document.
- Copies each document's **title** into its line, so the history still reads correctly if the document is renamed later.
- Marks the verified pass as **used**.
- Emails the **team inbox (contact@)**: *"New download request DL-000123 from Priya Sharma, Infosys"*. The email lists her details and the documents, plus a **"Review in admin panel"** button. The button only opens the panel; there are no approve/reject buttons in the email.

> **The "two tabs" problem:** if Priya clicks Submit in two tabs at the same moment, both can pass check 5 before either has saved. To make this impossible, give the requests table a column such as `pendingEmail` with a **unique** rule. Fill it with the email while the request is Pending, and clear it to empty when the request is decided. MySQL allows many empty values but only one copy of each email, so the second save fails, and you show "already pending".

### Step 7: Confirmation
> ✔ **Request received.** Reference **DL-000123**. Our team will review it and email **priya@infosys.com**.

The selection clears. A new request is blocked at Step 4 until this one is decided.

---

## Part C: The admin's flow

### Step 8: The queue
After signing in at `/admin/login`, the top menu shows:

**Certification requests (2) · Download requests (4) · Reports · Study materials**

`/admin/downloads`:
- Tabs: **Pending · Partially approved · Approved · Rejected · All**
- Columns: reference, name and company, email, documents, date, status
- Search by name, email or company, with paging (the same as certification requests)

### Step 9: Review one request
`/admin/downloads/123`:

```
DL-000123 · Pending · submitted 2 hours ago
Priya Sharma · Senior Security Architect · Infosys · India
priya@infosys.com ✔ verified by OTP · +91 98765 43210
Evaluating: "Replacing our current PAM tool for 4,000 servers"

┌───────────────────────────────────────────────────────────────────┐
│ PAM Datasheet               0.8 MB   (•) Approve  ( ) Reject      │
│ PAM Architecture Whitepaper 1.2 MB   (•) Approve  ( ) Reject      │
│ ISO 27001 Mapping           0.9 MB   ( ) Approve  (•) Reject      │
│     Reason*: [ Shared only with existing customers under NDA ]    │
└───────────────────────────────────────────────────────────────────┘
[ Approve all ]  [ Reject all ]          [ Save decision & send email ]
```

**Rules:**
- **Every** document needs a choice. Save is blocked while any is undecided.
- **Every rejected document needs its own reason**, e.g. *"Enter a reason for ISO 27001 Mapping."* The maximum is 500 characters.
- **Reject all** asks for one reason and fills it in for every document; each can still be edited.
- **Approve all** needs no reason.
- A document hidden or deleted in Sanity shows ⚠ *"No longer available"* and can only be rejected.
- The page shows the total size of the approved documents and how they will be sent: *"Will be attached (2.0 MB)"* or *"Too large to attach: secure links will be sent"*.

### Step 10: Save
When the admin clicks **Save decision & send email**:

1. The system checks they are a signed-in admin.
2. It **claims** the request, which works only while it is still Pending. If someone else decided first: *"This request has already been decided. Refresh the page."* So the visitor can never get two emails.
3. It saves each document's decision and reason, who decided, and when.
4. It sets the request status:

   | Decisions | Request status |
   |---|---|
   | All approved | **Approved** |
   | All rejected | **Rejected** |
   | A mix | **Partially approved** |

5. It clears the `pendingEmail` column, so Priya can request again.
6. **Then** it builds and sends the email (Part D), and records when it was sent.
7. If sending fails, the decision **stays saved**. The page says *"Decision saved, but the email could not be sent"* and shows **Resend email**.

**Decisions are final.** There is no "move back to pending", because the visitor has already been emailed. To change the outcome, they submit a new request.

---

## Part D: The decision email

### D1. One email, always
Every outcome sends **exactly one** email.

**Mixed example:**

> **Subject:** Your Iraje document request DL-000123
>
> Hi Priya,
>
> Thank you for your interest in Iraje. We have reviewed your request.
>
> **Approved: attached to this email**
> • PAM Datasheet
> • PAM Architecture Whitepaper
>
> **Not approved**
> • ISO 27001 Mapping. *Reason: Shared only with existing customers under NDA.*
>
> Questions? Reply to this email or write to contact@iraje.com.
> — Team Iraje

| Outcome | Subject | Body |
|---|---|---|
| All approved | Your Iraje documents are ready (DL-000123) | The Approved list only |
| Mixed | Your Iraje document request DL-000123 | Both lists |
| All rejected | Update on your Iraje document request DL-000123 | The Not approved list, a reason for each, and no attachments |

### D2. Attach or link?
At send time, add up the sizes of the **approved** PDFs:

| Approved total | Email contains |
|---|---|
| **2.5 MB or less** (e.g. 0.8 + 1.2 = 2.0 MB) | All approved PDFs **attached** |
| **Over 2.5 MB** (e.g. 0.8 + 1.2 + 4.5 = 6.5 MB) | **No attachments.** A **Download** button for each approved document, valid for **7 days** |

Send **all attached or all linked**, never a mixture, so the visitor never wonders why one file is attached and another isn't. The email says which: *"Your documents are attached"* or *"Download links below, valid until 17 Dec 2026."*

### D3. How the 7-day secure link works
- The link goes to **your own site**: `iraje.com/api/downloads/file/<signed code>`. It never points to Sanity.
- The signed code contains **which document line** and **the expiry date**, sealed with the server secret (`AUTH_SECRET`), the same technique as password-reset links. Nobody can forge it or change the date.
- When the link is clicked, the server checks:
  1. The seal is genuine.
  2. The link is not expired.
  3. The document line is still **approved**.

  If all pass, it fetches the PDF from Sanity **itself** and gives it to the visitor as `PAM-Datasheet.pdf`.
- Clicking the link several times within the 7 days is fine.

| Situation | Visitor sees |
|---|---|
| After 7 days | "This download link has expired. Please submit a new request at iraje.com/downloads." |
| PDF deleted in Sanity | "This document is no longer available." |
| Code tampered with | "This link is not valid." |

---

## Part E: What is stored where

| Where | What | Example |
|---|---|---|
| **Sanity** | The documents: title, solution, category, description, PDF, Live/Hidden | PAM Datasheet, pam-datasheet.pdf, Live |
| **MySQL: OTP codes** | Email, hashed code, expiry, wrong-try count, when verified, when used, IP | priya@infosys.com, (hash), expires 10:42, 1 wrong try |
| **MySQL: requests** | Reference, visitor details, consent time, verified time, status, `pendingEmail`, who decided, when, when the email was sent, attached or linked | DL-000123, Priya, Infosys, Partially approved, by Sharayu, 10 Dec 15:10 |
| **MySQL: request documents** | One line per document: Sanity ID, copied title, Pending/Approved/Rejected, reason | ISO 27001 Mapping, Rejected, "Shared only with existing customers under NDA" |
| **Nowhere** | The real OTP code, Sanity file addresses, copies of the PDFs | — |

Suggested status values (they fit the existing `VarChar(20)` style):
- Request: `pending`, `approved`, `partially_approved`, `rejected`
- Request document: `pending`, `approved`, `rejected`

---

## Part F: Status life of a request

```
                 ┌──────────► APPROVED            (all documents approved)
PENDING ── admin ┼──────────► PARTIALLY APPROVED  (some approved, some rejected)
   ▲   saves     └──────────► REJECTED            (all rejected, each with a reason)
   │
Only one PENDING per email at a time. After the decision, the visitor may request again.
Decisions are final: no going back to Pending.
```

---

## Part G: Edge cases

| Situation | What happens |
|---|---|
| Gmail, Yahoo or another personal address | Blocked at **Send code** |
| A pending request already exists | Blocked at **Send code**, and again on Submit |
| A 4th document selected | Button disabled; the server also refuses more than 3 |
| Same document sent twice in one request (tampering) | The server refuses it |
| Wrong OTP 5 times | The code is cancelled; she requests a new one |
| Code requested again within 60 seconds | "Please wait…" |
| Email changed after verifying | Must verify the new email |
| Verified pass reused for a second submit | Refused |
| Submit from two tabs at once | Only one is saved; the other gets "already pending" |
| Document hidden or deleted in Sanity after the request | The admin sees ⚠ and must reject it with a reason |
| Two admins save at once | One wins; the other sees "already decided" |
| A rejected document without a reason | Save is blocked |
| Email sending fails | The decision is kept; the admin uses **Resend email** |
| Approved PDFs total more than 2.5 MB | 7-day links instead of attachments |
| Link older than 7 days | "Link expired, submit a new request" |
| A bot fills the hidden honeypot field | Shown a fake "success"; nothing is saved or sent |

---

## Build stages

Build in this order: each stage relies on the one before it.

### Stage 0: Before you start (½ day)
- [ ] Decisions made (section 1). ✔ Done.
- [ ] List every PDF you will publish, with its size and its solution and category.
- [ ] Decide the fixed lists of solutions and categories.

### Stage 1: Sanity (1–1½ days)
- [ ] Create the "Download Document" type in `sanity/schemaTypes/` with the fields in A1.
- [ ] Add the PDF-only validation rule (A2).
- [ ] Register the type in `sanity/schemaTypes/index.js`. Optionally add a "Downloads" group in `sanity/structure.js`.
- [ ] Deploy the Studio and upload 3–4 test PDFs, including **one over 2.5 MB** to test links later.
- [ ] Add the two queries (A4) to `frontend/src/lib/sanity/queries.js`.

✅ **Check:** in Studio's Vision tab, the public query returns your test documents with their sizes and **no** URL.

### Stage 2: Database (½–1 day)
- [ ] Add 3 models to `frontend/prisma/schema.prisma`: OTP codes, download requests, download request documents (Part E). Include `pendingEmail` with a unique rule on requests.
- [ ] Run the migration.

✅ **Check:** the 3 new tables are visible in MySQL.

### Stage 3: OTP (2 days)
- [ ] A server-only helper file: create a code, hash it, verify it (count wrong tries, check expiry), issue and read the 30-minute verified pass.
- [ ] Route **Send code**: the 4 checks from Step 4, then the OTP email.
- [ ] Route **Verify code**: the outcomes table from Step 5.
- [ ] The OTP email in `mailer.js`.

✅ **Check:** with `MAIL_TRANSPORT=console`, the code prints in the terminal; a wrong code counts down; a Gmail address is refused.

### Stage 4: Public page (3–4 days)
- [ ] `/downloads` page: reads the public query on the server and passes only the safe fields to the browser.
- [ ] Components: the list grouped by solution, filters, search, Select buttons, the bottom bar (max 3).
- [ ] The request dialog: details, then the code, then submit, then the confirmation.
- [ ] Add **Downloads** to the navbar.

✅ **Check:** view the page source and search for `cdn.sanity.io`. It must not appear.

### Stage 5: Submit (1 day)
- [ ] Submit route: the 6 re-checks from Step 6, saving in one transaction, marking the pass used, the team alert.
- [ ] The team alert email in `mailer.js`.

✅ **Check:** a request appears in MySQL as pending with 3 document lines; a second request from the same email is refused.

### Stage 6: Admin pages (2 days)
- [ ] Add "Download requests" with the pending count to `admin/(panel)/layout.js`.
- [ ] List page `/admin/downloads`: tabs, search, paging.
- [ ] Detail page `/admin/downloads/[id]`: visitor details, the per-document Approve/Reject choices, reason boxes, the ⚠ warning, the attach-or-link preview.

✅ **Check:** the request from Stage 5 shows correctly; Save is blocked while a rejected document has no reason.

### Stage 7: Decision and email (2½–3½ days)
- [ ] Decision action: admin check, claim, save the decisions, set the status, clear `pendingEmail`.
- [ ] Fetch the approved PDFs from Sanity on the server. Attach them if the total is 2.5 MB or less, otherwise create 7-day links.
- [ ] The combined decision email in `mailer.js` (all approved / mixed / all rejected).
- [ ] The 7-day link route `/api/downloads/file/[token]`.
- [ ] **Resend email** action and button.

✅ **Check:** all three outcomes produce the right email in the terminal; a large PDF produces a link that downloads the file.

### Stage 8: Testing (2 days)
Work through the [Testing checklist](#testing-checklist).

### Stage 9: Go live (½–1 day)
- [ ] Run the migration on the production database.
- [ ] Deploy the Studio and upload the real PDFs, set to Live.
- [ ] Deploy the website. No new environment variables are needed: it uses the existing `AUTH_SECRET`, `MAIL_*`, `GRAPH_*` and `SANITY_*`.
- [ ] Make one real request with your own company email, from start to finish.

> On Windows, while the dev server is running, use `npx next build` rather than `npm run build` (the Prisma file lock).

---

## Testing checklist

**Visitor**
- [ ] Gmail address → refused at Send code
- [ ] A 4th document can't be selected
- [ ] Wrong code 5 times → code cancelled
- [ ] Code after 10 minutes → expired
- [ ] Second Send code within 60 seconds → "please wait"
- [ ] Email changed after verifying → must verify again
- [ ] Submit → confirmation with DL reference; team alert printed
- [ ] New request while one is pending → refused at Send code
- [ ] Submit in two tabs at once → only one saved
- [ ] Page source contains no `cdn.sanity.io`

**Admin**
- [ ] Not signed in → `/admin/downloads` redirects to login
- [ ] Rejected document without a reason → Save blocked
- [ ] Approve all → "Approved" email with attachments
- [ ] Mixed → one combined email, both lists
- [ ] Reject all → email with a reason for each, no attachments
- [ ] Approved total over 2.5 MB → links instead of attachments
- [ ] Two tabs saving the same request → second one sees "already decided"
- [ ] Email failure (stop the network or use a wrong Graph setting) → decision kept, Resend works
- [ ] Document hidden in Sanity after the request → ⚠ shown, only Reject allowed
- [ ] After the decision → the same visitor can make a new request

**Links**
- [ ] The link downloads the right file with a proper name
- [ ] A link with one character changed → "not valid"
- [ ] An expired link → "expired" (test by creating a link that expires in 1 minute)

---

## Timeline

Assumes about 6 focused hours a day, building it yourself.

| Stage | Days |
|---|---|
| 0. Before you start | 0.5 |
| 1. Sanity | 1–1.5 |
| 2. Database | 0.5–1 |
| 3. OTP | 2 |
| 4. Public page | 3–4 |
| 5. Submit | 1 |
| 6. Admin pages | 2 |
| 7. Decision and email | 2.5–3.5 |
| 8. Testing | 2 |
| 9. Go live | 0.5–1 |
| **Total** | **15–18.5 days** |
| **With a 20% learning buffer** | **about 18–22 days** |

**Full-time:** about **3½–4½ weeks**. **Half-days:** about **7–9 weeks**.

| Week | Goal | What works at the end |
|---|---|---|
| 1 | Stages 0–3 | PDFs in Sanity, tables in MySQL, OTP working |
| 2 | Stages 4–5 | A visitor can browse, select, verify and submit |
| 3 | Stages 6–7 | The admin decides per document; the visitor receives the right email |
| 4 | Stages 8–9 and buffer | Tested and live on iraje.com |

**What can stretch it:** design changes after Stage 2 (the tables need changing again), extra screens not in this plan, or other work in parallel.
