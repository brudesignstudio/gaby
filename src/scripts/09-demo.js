/* ---------- The sample desk: what signing in as Demo opens. A made-up person with 10 years in one industry and a job search well under way (her jobs are in 09-demo-jobs.js). Nothing here is saved ---------- */
const DEMO_CV = `Maya Torres
Tampa, FL | (813) 555-0142 | maya.torres@example.com | linkedin.com/in/mayatorres-example

SUMMARY
Construction project manager with 10 years in commercial interiors and healthcare renovations.

EXPERIENCE
Project Manager, Bayline Builders, Tampa, FL, 2021 - Present
- Manage 6 to 8 active projects worth up to $12M each
- Delivered a 42,000 sq ft outpatient clinic renovation 3 weeks early while the clinic stayed open
- Cut change order costs 18% by running design reviews before bid
- Lead a team of 4 assistant project managers and superintendents

Assistant Project Manager, Corrigan & Lowe, Orlando, FL, 2018 - 2021
- Ran submittals, RFIs and schedules in Procore for 11 commercial interiors projects
- Negotiated subcontracts for drywall, MEP and flooring

Project Engineer, Delmar Building Company, Jacksonville, FL, 2016 - 2018
- Tracked RFIs, submittals and punch lists on 5 medical office buildouts
- Set up the document control process the company still uses

EDUCATION
B.S. Construction Management, University of North Florida, 2016

SKILLS
Procore, Primavera P6, Bluebeam, Microsoft Project, ICRA Class IV, OSHA 30`;
const DEMO_RESUME = `HEADLINE: Healthcare Construction Project Manager | Occupied Renovations
SUMMARY: Construction project manager with 10 years in commercial interiors and healthcare renovations. Delivers occupied clinic projects early, controls change orders and leads teams from design review to closeout.
SECTION: Experience
ROLE: Project Manager | Bayline Builders | Tampa, FL | 2021 - Present
- Delivered a 42,000 sq ft outpatient clinic renovation 3 weeks early while the clinic stayed open to patients
- Manage 6 to 8 active projects worth up to $12M each, from preconstruction through closeout
- Cut change order costs 18% by running design reviews before bid
- Lead a team of 4 assistant project managers and superintendents
ROLE: Assistant Project Manager | Corrigan & Lowe | Orlando, FL | 2018 - 2021
- Ran submittals, RFIs and schedules in Procore for 11 commercial interiors projects
- Negotiated subcontracts for drywall, MEP and flooring
ROLE: Project Engineer | Delmar Building Company | Jacksonville, FL | 2016 - 2018
- Tracked RFIs, submittals and punch lists on 5 medical office buildouts
SECTION: Skills
Healthcare construction: ICRA Class IV, occupied renovations, outpatient clinics
Tools: Procore, Primavera P6, Bluebeam, Microsoft Project
Safety: OSHA 30
SECTION: Education
ROLE: B.S. Construction Management | University of North Florida | | 2016`;
const DEMO_LETTER = `LETTER START
Dear Hiring Manager,

Last year I renovated a 42,000 square foot outpatient clinic in Tampa while it stayed open to patients, and we finished three weeks early. That's the work your Healthcare Project Manager job describes, and it's the work I want to keep doing.

At Bayline Builders I run 6 to 8 projects at a time, some as large as $12M, from preconstruction through closeout. I hold design reviews before bid, and that cut our change order costs by 18%. I know ICRA Class IV work, and I've used Procore since 2018.

Harborlight builds and renovates outpatient clinics across Florida. I'd like to be somewhere that does this every day instead of once in a while.

Could we talk for 20 minutes this week or next?
LETTER END

CHECK THESE:
- "Last year" for the clinic project. Your resume doesn't give the year.`;
const DEMO_CHECKS = "\"From preconstruction through closeout\" is my wording. Your resume doesn't say it.\n\"Healthcare Construction Project Manager\" is a headline, not a title you've held.";
function seedDemo(){
  const ago = n => shift(today(), -n);
  S.user = "Maya"; S.cv = { file:"Maya Torres Resume.docx", text:DEMO_CV, extra:"Volunteer site lead, 3 home builds. Fluent in Spanish.", ...guessContact(DEMO_CV), auth:"US Citizen", showAuth:true };
  S.rig = { role:"Project Manager", industry:"Healthcare construction", location:"Tampa, FL", bool:'("Construction Project Manager" OR "Project Manager" OR "Senior Project Manager" OR "Owner\'s Representative") AND ("healthcare construction" OR "medical facilities" OR "ICRA" OR "tenant improvement") AND ("Tampa" OR "St. Petersburg" OR "Clearwater" OR "Florida")' }; S.rig.answer = S.rig.bool;
  const about = "Harborlight builds and renovates outpatient clinics across Florida.", jd = "Healthcare Project Manager, Tampa, FL\n\nLead occupied renovations of outpatient clinics from preconstruction through closeout.\n\nRequirements\n- 7+ years in construction project management\n- Healthcare renovation experience, including ICRA\n- Procore\n- Bachelor's degree in construction or engineering";
  S.job = { ...structuredClone(SHAPES.job), company:"Harborlight Construction", title:"Healthcare Project Manager", url:"https://example.com/jobs/harborlight", about, jd, resume:DEMO_RESUME, checks:DEMO_CHECKS, reply:DEMO_REPLY() };
  S.job.result = { fit:92, niche:86, hard:95, avg:91, worth:true, verdict:"You've already done this exact work.", why:{ fit:"Same work, same size of project", niche:"Occupied clinic renovations with ICRA", hard:"Meets the years, degree and Procore" }, strengths:["Finished an occupied clinic renovation 3 weeks early", "ICRA Class IV and Procore, both named in the posting", "Already runs projects of this size in Tampa"], gaps:["Only one named healthcare project", "No hospital inpatient work shown"], key:jobKey() };
  S.apps = demoApps();
}
function demoApps(){
  const ago = n => shift(today(), -n);
  // Appointments don't land on weekends
  const workday = n => { let d = shift(today(), n); while ([0, 6].includes(fromISO(d).getDay())) d = shift(d, n < 0 ? -1 : 1); return d; };
  const payOf = p => Array.isArray(p) ? { kind:"range", low:p[0], high:p[1] } : p.upto ? { kind:"upto", amount:p.upto } : { kind:"fixed", amount:p };
  const payWords = p => Array.isArray(p) ? `$${p[0]} to $${p[1]} a year` : p.upto ? `Up to $${p.upto} a year` : `$${p} a year`, bullets = xs => xs.map(x => "- " + x).join("\n");
  const letter = j => `Dear Hiring Manager,\n\nLast year I renovated a 42,000 square foot outpatient clinic in Tampa while it stayed open to patients, and we finished three weeks early. I'd like to bring that to your ${j.title} job.\n\nAt Bayline Builders I run 6 to 8 projects at a time, some as large as $12M. I hold design reviews before bid, and that cut our change order costs by 18%.\n\nCould we talk for 20 minutes this week or next?`;
  return DEMO_JOBS.map((j, i) => {
    const [fit, niche, hard] = j.scores, log = j.path.map(([stage, n]) => ({ stage, date:ago(n) }));
    return cleanApp({ id:"demo" + i, company:j.company, title:j.title, url:`https://example.com/jobs/${j.company.toLowerCase().replace(/[^a-z]+/g, "-")}`, date:log[0].date, stage:log.at(-1).stage, log,
      scores:{ fit, niche, hard, avg:Math.round((fit + niche + hard) / 3 * 10) / 10 }, salary:payOf(j.pay), about:j.about,
      jd:`${j.title}, ${j.city}\n\n${j.lead}\n\nWhat you'll do\n${bullets(j.duties)}\n\nRequirements\n${bullets(j.needs)}\n\nPay\n${payWords(j.pay)}`,
      resume:DEMO_RESUME.replace(/^HEADLINE:.*/, `HEADLINE: ${j.title} | Occupied Renovations`), letter:j.letter ? letter(j) : "", notes:j.notes || "", next:j.next === undefined ? "" : shift(today(), j.next),
      contacts:j.people.map(([name, title, mail, tel]) => ({ name, title, email:`${mail}@example.com`, phone:`(813) 555-${tel}`, saved:true })),
      meets:(j.meets || []).map(([kind, n, time, mins, where, id]) => cleanMeet({ id:id || "", kind, date:workday(n), time, mins, where })) });
  }).reverse();
}
