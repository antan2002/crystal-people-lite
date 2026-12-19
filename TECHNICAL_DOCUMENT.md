# Crystal People (Lite): Technical Document

## 1. How it is built

Crystal People (Lite) is a web app for monthly performance check-ins of Crystal Group's 20-person team. 

**Stack:** React (JavaScript, Vite), Node.js with Express, and Supabase (Postgres).

**Frontend (`client/src/`)**
- A React single page app
- Managers score each person from 1 to 5 on Output Quality, Attendance, and Teamwork
- A month picker for choosing the review month
- Employees see a timeline of their reviews and a line chart of their scores

**Backend (`server/index.js`)**
- `GET /api/employees`: gets the employees and the manager from Supabase
- `GET /api/reviews` and `POST /api/reviews`: reads and saves monthly reviews. If a review already exists for that person and month, it returns a 409 error.
- `POST /api/coach`: AI comment coach
- `POST /api/summary`: AI growth summary
- `POST /api/team-report`: AI monthly team report and attention alerts

**Database (`supabase/schema.sql`)**
- `employees(id, name, email, role)`
- `reviews(id, employee_id, month, output_quality, attendance, teamwork, comment, created_at)`
- `unique(employee_id, month)`, so there is only one review per person per month

All AI calls run on the server, so the API keys never reach the browser. Gemini is the main model. Mistral is the backup if Gemini fails.

---

## 2. Why I used AI this way

Managers are busy, so their feedback is often short or does not match the score. For example, they give Attendance 2/5 but write "Great job". Employees also find it hard to turn a list of past scores into clear next steps.

**Comment Coach**
Before a manager submits, the AI checks the comment. It points out vague or biased words and warns if the tone does not match the scores. It also suggests a better version. If the AI is down, the manager can still submit the review.

**Growth Summary**
The AI reads the last 6 reviews of an employee. It tells them what is improving, what is dropping, and gives 2 simple goals for next month.

**Team Report and Alerts**
The AI writes a short monthly summary for the manager and flags people whose scores are going down.

I chose these because they solve real problems in the review process, instead of just adding a chatbot.

---

## 3. What I would improve with more time

1. **Real login and security:** Use Supabase Auth with strict row level security, so employees can only see their own reviews.
2. **Reminders:** Send automatic reminders at the end of the month for pending reviews.
3. **Goal tracking:** Save the 2 AI goals and show them in next month's review form, so the manager can check progress.
4. **Calibration view:** Let managers compare scores across teams to keep rating fair.