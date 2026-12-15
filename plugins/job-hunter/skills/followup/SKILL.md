---
name: followup
description: Checks the user's Gmail/Outlook for replies to their job applications (interview invites, acceptances, rejections, document requests), updates the tracker, adds interviews to the calendar, drafts short replies, and can set itself up as a weekly scheduled task. Use when the user types /followup or asks whether any company replied.
---

# /followup — catch replies, then wait for the go-ahead

## 1. Gather
1. Load `job-hunter/tracker.xlsx` with `../apply/scripts/tracker.py` (relative to this skill's folder; `summary`, `keys`, `status`, `add`) — Applied + Replies sheets — for company names, roles, emails and the date of the last check (latest Replies row or `job-hunter/followup.md`).
2. Search every connected mailbox (Gmail, Outlook) since the last check (first time: last 30 days). Use several queries: each company name from the tracker; words like `interview`, `مقابلة`, `application`, `طلبك`, `shortlisted`, `ترشيح`, `offer`, `قبول`, `unfortunately`, `نعتذر`, `assessment`, `test`, `documents`, `خطاب`; and senders from ATS domains (`workablemail`, `greenhouse`, `lever`, `smartrecruiters`, `oraclecloud`, `myworkday`, `linkedin.com` "application").
3. Read each real match in full. Ignore newsletters and job alerts.
4. If no mail connector is connected, say so in one line, suggest connecting Gmail/Outlook, and stop.

## 2. Act on each reply
| Type | Do |
|---|---|
| Interview / call invite | Tracker status → `Interview`. With a calendar connector, create the event (title `Interview – <Company>`, meeting link, reminders 1 day / 1 hour / 15 min, note the assumed time zone). Draft a short confirmation reply. List 3–5 likely interview questions for that role. |
| Assessment / test | Status → `Assessment`; note the deadline; add a calendar reminder. |
| Documents requested (letter, transcript, ID) | Status → `Docs requested`; add to "Needs You" with deadline. Draft the reply with what can be attached. |
| Offer / acceptance | Status → `Offer`; note the confirm-by date; add a reminder. |
| Rejection | Status → `Rejected`. No reply needed. |
| No reply after 10+ days (email applications only) | Draft one short, polite follow-up (2–3 lines). |

All replies are **drafts** — short and natural — and the user sends them.

## 3. Report, then wait
Add each reply to the tracker's "Replies" sheet, then build the report page with `../apply/scripts/report.py` (`--since <last check date>`) — its 📬 Replies tab shows them — and send it (published page if the app supports it, else the HTML file). Add a short message in the user's language: new interviews (with times), offers, requests with deadlines, rejections count, drafts waiting to be sent.

Then ask: **"Start a new search and apply round now?"** Do not start `/apply` until the user says yes.

## Weekly schedule
When the user asks (or on first use, offer once): create a **weekly scheduled task** with the session's scheduling tool (e.g. Claude app scheduled tasks). Prompt to store:
"Run the job-hunter followup skill: check my mail for replies to job applications since the last check, update job-hunter/tracker.xlsx, add interviews to my calendar, draft replies, and send me a short summary. Do not start a new application round — ask me first."
Pick a day/time the user names (default: Sunday evening, user's time zone). Tell them which approval setting the task got. If no scheduling tool exists, say so and suggest running `/followup` manually each week.
