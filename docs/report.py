from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit,ImageReader
from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parent.parent)
Path('output/pdf').mkdir(parents=True,exist_ok=True)
for k,f in [('N','arial'),('B','arialbd')]:pdfmetrics.registerFont(TTFont(k,'C:/Windows/Fonts/'+f+'.ttf'))
c=canvas.Canvas('output/pdf/report.pdf',pagesize=(600,842))
c.setTitle('FirstGear | Project and implementation report')
c.setAuthor('FirstGear project team')
ink='#171B24';lime='#BCFF35';gray='#4C5867';paper='#F7F8F4';line='#D8DDD8';green='#326346'
def box(x,y,w,h,color,r=0):
 c.setFillColor(HexColor(color));c.roundRect(x,842-y-h,w,h,r,fill=1,stroke=0)
def text(x,y,s,size=11,font='N',color=ink):
 c.setFillColor(HexColor(color));c.setFont(font,size);c.drawString(x,842-y,s)
def para(x,y,s,width=508,size=11,font='N',color=gray):
 for l in simpleSplit(s,font,size,width):
  text(x,y,l,size,font,color);y+=size*1.43
 return y
def picture(file,y,h):
 im=ImageReader('docs/'+file+'.png');w,ih=im.getSize();scale=min(512/w,h/ih);w*=scale;ih*=scale
 c.drawImage(im,(600-w)/2,842-y-ih,w,ih);return y+ih+24
def start(k,title,lead):
 global y
 box(0,0,600,842,paper);box(0,0,600,7,lime)
 text(44,39,'FIRSTGEAR     /     '+k.upper(),10,'B',green)
 text(44,87,title,26,'B')
 y=para(44,117,lead,510,12)+18
 c.bookmarkPage(str(c.getPageNumber()));c.addOutlineEntry(title,str(c.getPageNumber()))
 box(44,791,512,1,line);text(44,812,'FIRSTGEAR    /    PUNE                                  IMPLEMENTATION REPORT     •     DEC 2026',9,'B',gray)
 text(535,812,'%02d'%c.getPageNumber(),10,'B')
def end():
 print(c.getPageNumber(),round(y));assert y<=789;c.showPage()
def section(t,p):
 global y
 text(44,y+8,t,14,'B');y=para(44,y+28,p)+12
def table(head,rows,w=135):
 global y
 box(44,y,512,27,ink,5);text(54,y+18,head[0],10,'B',lime);text(54+w,y+18,head[1],10,'B','#FFFFFF');y+=27
 for i,(a,b) in enumerate(rows):
  h=max(len(simpleSplit(a,'B',10,w-14)),len(simpleSplit(b,'N',10,491-w)))*14.3+(10 if w==90 else 16)
  box(44,y,512,h,'#E9EEE7' if i%2==0 else '#FFFFFF')
  para(54,y+17,a,w-14,10,'B',ink);para(54+w,y+17,b,491-w,10)
  y+=h
 y+=19
def page(k,title,lead,sections,img=None):
 global y
 start(k,title,lead)
 if img:y=picture(img,y,291)
 for t,p in sections:section(t,p)
 end()
box(0,0,600,842,ink);box(42,46,40,8,lime);text(42,89,'FirstGear',23,'B','#FFFFFF')
text(42,173,'Driving school',48,'B','#FFFFFF');text(42,226,'management system',46,'B',lime)
text(44,269,'Project architecture, operations and implementation report',15,'N','#FFFFFF')
picture('site1366',318,345)
text(44,721,'PUNE     /     19 DECEMBER 2026',11,'B',lime)
text(44,750,'Local application with hosted Supabase authentication and data',12,'N','#FFFFFF')
text(44,775,'Client demonstration edition   •   Synthetic records   •   No passwords included',10,'N','#BAC4D0');c.showPage()
start('01   /   decision brief','What FirstGear delivers','The school can follow one learner from the first enquiry to test day. The office, instructor and learner share a schedule while the owner sees collections and operating costs.')
table(('Business question','Where to find the answer'),[
('Who needs a call?','Enquiries shows the source, preferred time, trial status, notes and follow-up date. Staff can reserve a trial before approving enrolment.'),
('Is this slot safe to offer?','Schedule checks people, equipment, working hours and pickup time together. The server checks again when the booking is submitted.'),
('What did the last instructor teach?','Progress records the topic, attendance, score, feedback and restricted teaching notes. A linked guardian sees only published results.'),
('Will the test go ahead?','Licence shows verified dates and external test references. A vehicle conflict is flagged without changing the official appointment.'),
('Who still owes money?','Billing shows the original fee, taxes, government fees, each payment and the remaining balance. Reports groups collections and costs.')])
section('Release position','The website runs on the presentation computer. Five demonstration users sign in through the live Supabase project. The hosted database holds synthetic examples. Public hosting, payment capture and external message delivery have not been verified.')
section('Reading guide','Pages 3–5 cover architecture, technology and permissions. Pages 6–8 document storage and data relationships. Pages 9–14 explain workflows. Pages 15–18 cover verification, demonstration, deployment and source locations.')
end()
start('02   /   system design','Application architecture','The browser sends authenticated school actions to one Node endpoint. Privileged data access stays on the server. The lower row shows integrations that still need provider setup.')
def node(x,t,w,h,a,b,dark=False):
 box(x,t,w,h,ink if dark else '#E3EAE0',10);text(x+12,t+22,a,11,'B',lime if dark else ink);para(x+12,t+41,b,w-24,9.5,'N','#FFFFFF' if dark else gray)
def arrow(x,t,u,v):
 import math
 a=math.atan2(v-t,u-x);c.setStrokeColor(HexColor(green));c.setLineWidth(1.5);c.line(x,842-t,u,842-v)
 for k in [-.5,.5]:c.line(u,842-v,u-7*math.cos(a+k),842-v+7*math.sin(a+k))
node(44,172,314,74,'Browser   /   React + Vite','Public courses, session state, forms, charts and role-specific portal navigation.',True)
node(393,172,163,74,'Supabase Auth','Verifies credentials and returns a user session.')
arrow(358,209,393,209);arrow(200,246,200,292);text(211,272,'POST /api/school   +   bearer token',9,'B')
node(44,292,512,78,'Server   /   api/school.mjs','Recheck identity and membership, validate the action and filter the reply. The local Vite middleware and planned Vercel function share this handler.',True)
arrow(473,292,473,246);arrow(201,370,201,404);arrow(473,370,473,404)
node(44,404,314,89,'Supabase PostgreSQL','fg_snapshot reads one version. fg_commit checks that version, applies changed records and writes audit entries under a transaction lock.')
node(393,404,163,89,'Private Storage','The server authorises each upload and download. Metadata stays in PostgreSQL.')
arrow(65,370,29,388);arrow(29,388,29,552);arrow(29,552,44,552)
node(44,518,512,71,'Provider adapters   /   pending activation','Razorpay orders and signed webhooks     •     Resend email     •     Meta WhatsApp templates. A protected scheduled request processes pending notices.')
y=626
section('Read path','After sign-in, the app requests activation and then a role-filtered view. Open portals poll roughly every 20 seconds. Revocation is checked on the next server request.')
section('Write path','If another request changes the school first, the stale write is rejected. Refresh before trying again. This version check protects the database but cannot undo a provider call.')
end()
start('03   /   engineering','Technology stack','The stack keeps one browser application and one server entry point. Package versions below follow the project manifests. The lockfile pins the installed dependency tree.')
table(('Layer','Implementation and purpose'),[
('Interface','React 19, TypeScript 5 and Vite 7. The public catalogue loads first. Authenticated workspaces load as a separate module.'),
('Design','Tailwind CSS 4, custom CSS, Manrope and Lucide. Dark panels and lime accents distinguish primary actions. Framer Motion handles hover, entry and scroll effects.'),
('Reports','Recharts displays course collections. The browser exports summary CSV files and prints invoices.'),
('Identity','Supabase JS 2 manages sign-in and recovery. Server-side membership determines the role. The interface cannot choose its own permissions.'),
('Persistence','Supabase PostgreSQL stores operational records and audit history. The live connection uses server RPC. postgres.js supports a direct transaction when DATABASE_URL is supplied.'),
('Validation','Node and Zod validate actions. Business checks in server/school.mjs include time windows, credits, roles and vehicle availability.'),
('Files','Private Supabase Storage holds files. Tesseract.js 7 extracts English text from photos for staff review. A canvas captures signatures.'),
('Service adapters','Razorpay Checkout, Resend and Meta WhatsApp Business are implemented behind server configuration. They require separate provider accounts.'),
('Build and tests','pnpm, TypeScript, Vite, Playwright with Edge, Node assertions and PGlite. Vercel configuration exists for hosting and scheduled work.')])
section('Local execution','The presenter opens localhost:5173. Vite forwards /api/school to the Node handler. The browser uses a publishable key. The server credential lives outside the repository and is not included in this report.')
end()
start('04   /   identity','Five portals and their boundaries','Every user signs in through the same form. The server resolves the account ID against an active person record before returning navigation data.')
table(('Portal','Normal access'),[
('Owner','All office work plus staff activation, school settings, refund actions, collections reports, teaching-hour estimates and CSV exports.'),
('Admin','Enquiries, enrolment, invitations within delegated roles, scheduling, fleet, documents, progress, test records, invoicing and cash receipts.'),
('Instructor','Own timetable, assigned learner contact and progress, lesson completion, absence reporting and incident reports for assigned vehicles.'),
('Learner','Own lessons, credit count, move and cancellation requests, tests, progress, invoices and documents. Can approve or revoke guardian sharing.'),
('Guardian','Published notes and attendance for an approved learner. No lesson calendar, invoice list, private documents or instructor-only comments.'),
('Visitor','Course details and a trial enquiry. A visitor cannot fetch the school directory or confirm a booking.')])
section('Invitation sequence','Staff verify the intended recipient. The server sends an invitation and records a seven-day activation window. Activation checks the verified email and binds the identity. An inactive membership fails subsequent requests.')
section('Guardian example','The guardian accepts the link and the learner approves sharing. Both flags must be present and the link must remain active. A learner or staff member can revoke the link. Access already viewed or downloaded cannot be recalled.')
section('Presentation controls','A server-controlled account marker selects the demonstration partition. Demo users cannot invite, deactivate accounts, transfer funds online or upload and download personal documents. They can modify shared synthetic schedules.')
end()
start('05   /   data design','Physical database and storage','FirstGear uses two application tables. The 16 business collections are record types within a JSONB table. Supabase separately manages identities and file objects.')
table(('Database object','Actual fields or implementation'),[
('firstgear.records','seq bigint identity orders inserts. id UUID is the primary key. kind text selects the collection. body JSONB holds the record. updated_at is a timestamp with time zone.'),
('Record check','A database check compares the body ID with the primary key. The server generates IDs and creation timestamps and validates workflow-specific fields.'),
('firstgear.audit','id bigint identity primary key, actor text, action text, target UUID and created_at timestamp. Each changed row gets an entry. Full before-and-after payloads are not stored.'),
('Unique indexes','member_identity checks linked Auth IDs. member_email checks lower-case email. payment_ref checks payment references. test_ref checks RTO references. These indexes target ordinary collection names.'),
('Supabase Auth','Managed users have a UUID, verified email and authentication metadata. people.uid associates that UUID with a school membership. Passwords are never copied into school records.'),
('firstgear-private','Private file bucket. Limit 2 MiB per object. Accepts PNG, JPEG and PDF. File records contain an object path and metadata.'),
('Access boundary','Row-level security is enabled on both application tables. Public and signed-in browser roles cannot execute the server RPCs. User-level record filtering runs in server/school.mjs.')])
section('Separation and limitations','Synthetic rows use the demo: prefix. This is logical segregation in the same project. The production-only partial indexes do not cover prefixed records. References inside JSON are enforced by application code rather than foreign keys.')
end()

start('05   /   data design','Record dictionary','Each collection below is registered in server/db.mjs. The fields shown are representative, with links expressed using school record UUIDs.')
table(('Collection','Core data and responsibility'),[
('people','name, email, phone, role, uid, active, opt. Learners carry course, credits, pickup and licence dates. Instructors carry shifts and qualification expiry.'),
('links','student, guardian, consent, accepted, expires, revoked. Controls progress sharing independently of the login.'),
('leads','source, email, phone, requested, preference, course, pickup, stage, note, follow, trialStudent, student. Tracks trial conversion.'),
('lessons','student, teacher, car, type, start, minutes, buffer, state. RTO entries add location, reference and a vehicle-conflict indicator.'),
('fleet','name, kind, papers, insurance, service, offline. Supplies the eligibility checks for assignment.'),
('costs','car, type, amount, when, driver, note. Tracks operating expenses, incidents and fines.'),
('progress','student, lesson, skill, score, attendance, feedback, published, internal. Supports instructor handover and selective sharing.'),
('files','student, path, mime, label, notes, by. References a private document or signature.'),
('invoices','student, title, amount, gov, gst, gstin, rate. Preserves the amounts and settings used at issue.'),
('payments','invoice, student, amount, method, ref, parent. Refunds use negative amounts linked to the original payment.'),
('orders','order, invoice, amount, student, capture, conflict. Refund requests add parent, refund and status.'),
('alerts','to, key, text, lesson, email, whatsapp, obsolete, failed. Stores channel states and retry counters.'),
('quizzes','student and score. Retains a history of five-question practice attempts.'),
('config','extra, gst, gstin, rate, wait and months. Stores fee, pay and licence defaults.'),
('requests','actor and ref. Deduplicates selected operations when a request ID is reused.'),
('reviews','student and note. Stores learner feedback for the owner.')],90)
end()
start('05   /   data design','How records connect','Follow the UUID references from one enrolment. The same person record connects the booking, progress note, invoice and approved guardian.')
node(44,175,152,73,'Enquiry','leads.student or trialStudent')
node(223,175,152,73,'Learner','people.id linked to Auth',True)
node(402,175,154,73,'Guardian','links.student and links.guardian')
arrow(196,212,223,212);arrow(402,212,375,212)
for x,a,b,d,e in [(44,'Bookings','lessons.student','Resources','teacher → people.id   car → fleet.id'),(223,'Progress','progress.student','Lesson history','progress.lesson and quizzes.student'),(402,'Billing','invoices.student','Collections','payments.invoice and orders.invoice')]:
 arrow(299,248,x+76,301);node(x,301,152,66,a,b);arrow(x+76,367,x+76,399);node(x,399,152,78,d,e)
y=500
section('Example transaction','A lesson is booked for 11 AM. The server checks the learner, car and teacher, then prepares a lesson and notification records. A single commit checks the expected version, takes the database lock and writes the rows with their audit entries.')
section('Where failure is visible','If another action has already written a newer version, the commit returns false. The app asks the user to refresh. RTO conflicts stay visible in Licence. A payment above the remaining balance goes to reconciliation.')
section('Scaling boundary','The current API reads a whole school snapshot per operation. The global revision also couples otherwise unrelated writes. Before expanding to multiple schools, partition by school ID, index common lookups and load-test concurrent bookings.')
end()
start('06   /   operations','From enquiry to enrolment','Visitors can compare courses and submit their details. Staff can also record enquiries from the phone, walk-ins or WhatsApp. A request is not a confirmed reservation.')
table(('Course and price','Package defined in src/catalog.mjs'),[
('Two-Wheeler · INR 3,500','Ten 30-minute scooter lessons and a road signs class.'),
('Car Learner · INR 7,500','Twenty 45-minute driving lessons, pickup, theory and four simulator sessions.'),
('Car + Licence · INR 10,500','The Car Learner package plus paperwork, test booking support and a school vehicle on test day.'),
('Refresher · INR 700','One hour per lesson for licence holders.')],176)
section('1   Capture the request','The visitor chooses a course and provides a name, email, phone, pickup area, timing preference, instructor preference and licence status. WhatsApp opt-in is a separate choice. The server validates fields and checks recent duplicate requests.')
section('2   Reserve the trial','In Enquiries, staff choose a date and time. A provisional learner is created when necessary. The same availability rules used for ordinary lessons select an instructor and vehicle. Staff can record follow-up dates and outcomes.')
section('3   Convert the record','Approval reuses the provisional learner, assigns package credits and issues the course invoice. Staff send an invitation. The learner can then complete documents, review credits and open the booking calendar.')
section('Implementation location','src/main.tsx contains the public form. src/Portal.tsx contains Enquiries and People. The lead, trialSlot, follow and createPerson paths live in server/school.mjs. The invitation handler is in api/school.mjs.')
end()
page('06   /   operations','Scheduling and disruption recovery','Office staff and learners use the same booking rules. The office screenshot shows synthetic records retrieved from the connected project.',[
('Find and reserve','Schedule → New lesson → Check availability. The server checks 15-minute candidates from 6 AM to 8 PM IST. It filters by vehicle class, insurance, service date, qualification, shift, preferred instructor and pickup buffer. Submission repeats the check.'),
('Recover a booking','In Fleet, report Car 7 unavailable. A compatible free car keeps the original time. With no match, a lesson becomes Pending. The learner chooses an alternative. An official test retains its appointment and flags the missing car.'),
('Credit boundary','A learner cancellation under three hours consumes a credit. At exactly three hours it does not. The school can mark its own cancellation to preserve the credit. Extra sessions create separate invoice items.')],'Admin')
page('06   /   operations','Teaching and guardian access','After a session begins, the assigned instructor or office can record attendance and evaluate a topic. The image shows the instructor view.',[
('Instructor workflow','Open Schedule → Finish lesson. Enter the actual driver, the skill, a rating out of five and learner feedback. Private teaching notes stay with authorised staff. Mark feedback for sharing only when appropriate.'),
('Learner and guardian workflow','Progress displays history and course completion indicators. An approved guardian sees only shared progress. The learner and school can revoke the link. The current quiz has five starter questions. Four correct answers indicate readiness for review.'),
('Teaching limits','Free-text skills support handover, but the school still needs a validated question bank, a mandatory-topic checklist and readiness criteria. A quiz score is an internal practice result.')],'Instructor')
start('06   /   operations','Documents, tests and fleet','Office staff coordinate with the transport office externally. FirstGear tracks evidence, dates and resources inside the school.')
section('Documents and OCR','In Documents, choose a learner, label and file. Read photo runs Tesseract.js in the browser for image files. Correct the extracted text before uploading. PDFs can be stored with manual notes. The server checks the learner relationship and file size.')
section('Enrolment signature','The learner draws on a canvas and submits a PNG. The private object is associated with the learner and course. This is a signature image and metadata, not a certified electronic signature or a sealed version of a contract.')
section('Licence eligibility','Licence → Verify licence dates records issue and expiry. The client defaults are a 30-day wait and six months of validity. Enter verified document dates when available. The school must confirm current regional requirements before relying on defaults.')
section('Test appointment','Staff enter the external location, official reference, date and time. The system attempts to reserve a practice vehicle for a two-hour test. If the car is unavailable, staff arrange an alternative without changing the official test date. The result is recorded as Passed or Failed.')
section('After the test','A failed test remains in the history. Staff can arrange extra lessons and a new booking. A pass triggers a review request and a refresher suggestion. Test history supports first-attempt reporting.')
section('Fleet and incident records','Fleet stores registration, class, service and insurance dates, document references and downtime. Expenses cover fuel, repairs, service, insurance and fines. A timestamp match can suggest a recorded driver. Unclear matches need review. A schedule match alone does not prove responsibility.')
end()
page('07   /   finance','Billing and reconciliation','The learner can see invoice components, payment references and the remaining amount. The screenshot uses a synthetic INR 7,500 package.',[
('Worked example','A cash receipt for INR 3,000 reduces the amount due to INR 4,500. A pending checkout does not settle the balance. A verified INR 4,500 capture clears it. Replaying that payment reference must leave exactly two receipts.'),
('Online route','The server creates an INR order. Razorpay Checkout returns a signature. A verified capture webhook matches amount, currency and order before posting a payment. Capture mismatches and overpayments require investigation. Live checkout is pending provider access.'),
('Refunds and invoices','Cash and online refunds link to the original receipt. Negative amounts reopen the balance. Government fees are separated from the school charge. The school must approve GST, credit-note and refund treatment before real billing.')],'Learner')
page('07   /   finance','Owner reporting','Reports combines receipts, refunds and operational activity. The screenshot contains sample transactions and must not be interpreted as actual school performance.',[
('Read the numbers','Select today, seven days or thirty days. Net collections sum payments and refunds. Fleet costs sum recorded expenses. Instructor pay multiplies completed teaching hours by the configured rate. These are operating summaries, not audited accounts.'),
('Check the denominator','Conversion compares newly created enquiries with those converted from that group. First-attempt reporting uses the earliest recorded completed test for each learner. The chart groups net payments by the learner’s course.'),
('Share results','Download report exports summary metrics as CSV. Billing prints individual invoices. Validate reporting periods, the tax split and the single hourly pay rate before sharing results with a client.')],'Owner')


start('08   /   verification','What has been verified','Results distinguish live Supabase checks from local database tests, simulated browser sessions and provider work that remains pending.')
table(('Evidence','Observed outcome'),[
('Hosted project','The project dashboard showed a healthy database in eu-west-1. Before setup the application schema, target bucket and Auth users were absent.'),
('Schema and access','The SQL check returned two RLS-enabled application tables and a non-public bucket. The server read a snapshot. Browser keys without a session and signed-in demo users were denied direct snapshot access.'),
('Live sign-ins','Owner and Admin each saw six lessons. Instructor and Learner each saw four. Guardian saw zero lessons, zero invoices and two published notes. These counts describe the initial synthetic dataset.'),
('Browser workflow','Five separate browser contexts signed in from /portal, opened a role-specific page and signed out. Captured Reports, Schedule, Progress, Billing and guardian Overview.'),
('Local database tests','PGlite checked conflicting resources, automatic replacement, pending approval, revocation, split payments, replayed capture, trial conversion, RTO conflict and cancellation timing.'),
('Frontend and build','TypeScript and the Vite production build were checked. Public catalogue and dialog checks ran at desktop and mobile widths. Additional mocked tests covered portal navigation.'),
('Still pending','Live checkout and refunds, production invitations, real document access, delivery callbacks, provider limits, backup restoration, concurrency at load and public hosting.')])
section('What these tests establish','The application can authenticate real Supabase identities and serve role-filtered sample records locally. Local rule tests do not certify external payment settlement, legal compliance, delivery guarantees or production-scale behaviour.')
end()
page('08   /   demonstration','A five-minute presentation','Open http://localhost:5173/portal on the presenter’s computer. The separate login sheet expires on 26 December 2026 at 2:37 PM IST. Use synthetic data only.',[
('1   Show the shared calendar','Sign in as Admin and open Schedule. Locate the Car 7 entries for 20 December 2026. Under Fleet choose Report breakdown. At 9 AM Car 4 can substitute. At 11 AM the other car is occupied, so Neha’s lesson needs approval.'),
('2   Show learner control','Sign out and use Learner. Open Schedule, choose the pending lesson and check another time. Confirm one available slot. A change persists in the shared demo records. Restore Car 7 in the office before another presentation. Restoration does not rewind bookings.'),
('3   Show the privacy boundary','Compare Instructor → Progress with Guardian → Overview, pictured above. Finish with Owner → Reports. Avoid sharing the password sheet on screen. Times in the original example are relative to the seed date.')],'Guardian')
start('09   /   rollout','Service boundaries','The local website is connected to hosted Supabase. Payment activation and public deployment were skipped for this presentation. The entries below describe future requirements.')
table(('Service','Configuration and release check'),[
('Supabase','VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY identify the browser project. SUPABASE_SERVICE_ROLE_KEY is private. For a new real school, provision a verified owner and set OWNER_UID. Confirm APP_URL and redirect policies.'),
('Storage','Use firstgear-private with authenticated server downloads. Review all Storage policies, file scanning, identity-document retention and recovery before real uploads.'),
('Razorpay','Configure key ID, secret and webhook secret. Validate payment.captured, refund.processed and refund.failed against the deployed POST /api/school route using test credentials.'),
('Resend','Verify a sending domain and sender, then configure RESEND_API_KEY and RESEND_FROM. Supabase Auth invitation delivery has separate email settings.'),
('WhatsApp Business','Provide the Meta sender ID, token, API version, approved template and language. Verify consent and opt-out handling. The browser certificate warning must be resolved before using that dashboard.'),
('Hosting and jobs','Vercel configuration schedules a protected GET /api/school every ten minutes. Set CRON_SECRET and check plan limits. The worker processes up to eight submissions per invocation.')])
section('Notification lifecycle','A booking change creates an inbox event and per-channel work. Opted-in contacts can receive WhatsApp. Submission failures are flagged and retried. A submitted request does not prove delivery. Confirm urgent changes directly until final delivery callbacks and timing have been tested.')
section('Release decision','Separate staging from production. Test restore and rollback, check real service credentials, reconcile payment events and confirm owner access before collecting live client records.')
end()
start('09   /   rollout','Source map and handover','Paths below are relative to the FirstGear repository. Use this page to find the implementation behind a screen or test.')
table(('Location','Responsibility'),[
('src/main.tsx','Public catalogue, trial form, sign-in, recovery, session state, API client and portal loading.'),
('src/Portal.tsx','Role menus, dashboards, schedule, learner records, OCR review, signature canvas, billing and report export.'),
('src/style.css and public/route.svg','Responsive layout, colours, motion preferences, print rules and the original road illustration.'),
('src/catalog.mjs','Course details, quiz questions, IST helpers, credit and invoice calculations.'),
('api/school.mjs','Request validation, token verification, account activation, demo safeguards, private file access and action routing.'),
('server/school.mjs','Role filtering, enrolment, availability, disruption, progress, RTO eligibility, billing and reminders.'),
('server/db.mjs','Record collections, demo partition, change detection, Supabase RPC and optional direct PostgreSQL transactions.'),
('server/providers.mjs','Signed gateway events, refunds, email and WhatsApp submission, retry status and job processing.'),
('supabase/migrations/','First migration creates the private records and audit tables. Second defines restricted snapshot and commit functions. supabase/storage.sql defines the bucket.'),
('tests/ and check.mjs','Core rule tests, mocked navigation, local presentation provisioning, live account checks and browser verification.'),
('vite.config.ts and vercel.json','Local API middleware, production build settings, portal rewrite, response headers and scheduled job.'),
('DEPLOYMENT.md and report.md','Setup, environment variables, verification evidence, operating limitations and launch prerequisites.')],152)
end()
c.save()
