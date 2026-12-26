/* ---------- Sample data for index.html?demo. A made-up person; nothing here is saved. ---------- */
const DEMO_CV = `Maya Torres
Tampa, FL | (813) 555-0142 | maya.torres@example.com | linkedin.com/in/mayatorres-example

SUMMARY
Construction project manager with 8 years running commercial interiors and healthcare renovations.

EXPERIENCE
Project Manager, Bayline Builders, Tampa, FL, 2021 - Present
- Manage 6 to 8 active projects worth up to $12M each
- Delivered a 42,000 sq ft outpatient clinic renovation 3 weeks early while the clinic stayed open
- Cut change order costs 18% by running design reviews before bid
- Lead a team of 4 assistant project managers and superintendents

Assistant Project Manager, Corrigan & Lowe, Orlando, FL, 2018 - 2021
- Ran submittals, RFIs and schedules in Procore for 11 commercial interiors projects
- Negotiated subcontracts for drywall, MEP and flooring

EDUCATION
B.S. Construction Management, University of North Florida, 2018

SKILLS
Procore, Primavera P6, Bluebeam, Microsoft Project, ICRA Class IV, OSHA 30`;
const DEMO_RESUME = `HEADLINE: Healthcare Construction Project Manager | Occupied Renovations
SUMMARY: Construction project manager with 8 years in commercial interiors and healthcare renovations. Delivers occupied clinic projects early, controls change orders and leads teams from design review to closeout.
SECTION: Experience
ROLE: Project Manager | Bayline Builders | Tampa, FL | 2021 - Present
- Delivered a 42,000 sq ft outpatient clinic renovation 3 weeks early while the clinic stayed open to patients
- Manage 6 to 8 active projects worth up to $12M each, from preconstruction through closeout
- Cut change order costs 18% by running design reviews before bid
- Lead a team of 4 assistant project managers and superintendents
ROLE: Assistant Project Manager | Corrigan & Lowe | Orlando, FL | 2018 - 2021
- Ran submittals, RFIs and schedules in Procore for 11 commercial interiors projects
- Negotiated subcontracts for drywall, MEP and flooring
SECTION: Skills
Healthcare construction: ICRA Class IV, occupied renovations, outpatient clinics
Tools: Procore, Primavera P6, Bluebeam, Microsoft Project
Safety: OSHA 30
SECTION: Education
ROLE: B.S. Construction Management | University of North Florida | | 2018`;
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
  S.user = "Maya"; S.cv = { file:"Maya Torres Resume.docx", text:DEMO_CV, extra:"Volunteer site lead, 3 home builds. Fluent in Spanish.", ...guessContact(DEMO_CV), auth:"US Citizen" };
  S.rig = { role:"Project Manager", industry:"Healthcare construction", location:"Tampa, FL", bool:'("Construction Project Manager" OR "Project Manager" OR "Senior Project Manager" OR "Owner\'s Representative") AND ("healthcare construction" OR "medical facilities" OR "ICRA" OR "tenant improvement") AND ("Tampa" OR "St. Petersburg" OR "Clearwater" OR "Florida")' }; S.rig.answer = S.rig.bool;
  const about = "Harborlight builds and renovates outpatient clinics across Florida.", jd = "Healthcare Project Manager, Tampa, FL\n\nLead occupied renovations of outpatient clinics from preconstruction through closeout.\n\nRequirements\n- 7+ years in construction project management\n- Healthcare renovation experience, including ICRA\n- Procore\n- Bachelor's degree in construction or engineering";
  S.job = { ...structuredClone(SHAPES.job), company:"Harborlight Construction", title:"Healthcare Project Manager", about, jd, resume:DEMO_RESUME, checks:DEMO_CHECKS, reply:DEMO_REPLY() };
  S.job.result = { fit:92, niche:86, hard:95, avg:91, worth:true, verdict:"You've already done this exact work.", why:{ fit:"Same work, same size of project", niche:"Occupied clinic renovations with ICRA", hard:"Meets the years, degree and Procore" }, strengths:["Finished an occupied clinic renovation 3 weeks early", "ICRA Class IV and Procore, both named in the posting", "Already runs projects of this size in Tampa"], gaps:["Only one named healthcare project", "No hospital inpatient work shown"], key:jobKey() };
  const rows = [["Healthcare Project Manager", "Ridgeway Medical Builders", 1, "applied", 91, 84, 88, 87.6], ["Senior Project Manager", "Keystone Interiors", 1, "applied", 86, 71, 90, 82.3], ["Project Manager, Clinics", "Sunpath Development", 4, "screen", 90, 88, 85, 87.6], ["Construction Manager", "Gulfbridge Partners", 9, "applied", 84, 77, 82, 81], ["Project Manager", "Alder & Finch Construction", 11, "interview", 93, 85, 95, 91], ["Owner's Representative", "Palmera Health System", 16, "rejected", 80, 82, 78, 80], ["Project Manager II", "Trellis Build Group", 18, "withdrew", 82, 74, 88, 81.3], ["Senior Project Manager", "Northcove Contractors", 25, "offer", 89, 83, 92, 88], ["Project Manager", "Mariner Commercial", 33, "rejected", 81, 76, 84, 80.3]];
  S.apps = rows.reverse().map(([title, company, n, stage, fit, niche, hard, avg], i) => cleanApp({ id:"demo" + i, title, company, date:ago(n), stage, log:[{ stage:"applied", date:ago(n) }, ...(stage === "applied" ? [] : [{ stage, date:ago(Math.max(0, n - 3)) }])], scores:{ fit, niche, hard, avg }, resume:DEMO_RESUME, next:company.startsWith("Alder") ? today() : "", notes:company.startsWith("Alder") ? "Panel interview went well. Send Dana the clinic schedule." : "" }));
  Object.assign(S.apps.find(a => a.company.startsWith("Alder")), { about:"Alder & Finch builds medical offices and outpatient centers across the Southeast.", jd:"Project Manager, Tampa, FL\n\nRun medical office projects from preconstruction through closeout.\n\nRequirements\n- 5+ years in commercial construction\n- Healthcare or occupied renovation experience\n- Procore",
    contacts:[{ name:"Dana Whitfield", title:"Talent Partner", email:"dana.whitfield@example.com", phone:"(813) 555-0119", saved:true }, { name:"Luis Ortega", title:"Director of Construction", email:"luis.ortega@example.com", phone:"(813) 555-0164", saved:true }],
    meets:[cleanMeet({ id:"demomeet", kind:"video", date:shift(today(), 4), time:"14:00", mins:60, where:"https://meet.example.com/alder-finch" })] });
}
