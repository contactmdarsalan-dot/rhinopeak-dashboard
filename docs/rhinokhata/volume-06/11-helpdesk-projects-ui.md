# Chapter 11: Helpdesk & Projects UI

> **Volume 6:** UI/UX Design Specification  
> **Chapter:** 11 of 12  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. Projects Home (List)

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Projects                                                        [New]   │
├────────────────────────────────────────────────────────────────────────────┤
│  [Search projects...]  Status: All ▼  Owner: ▼  Priority: ▼  [Clear]      │
├────┬────────────────┬────────────────────┬──────────┬──────────┬─────────┤
│  # │ Project        │ Client/Dept        │ Due Date │ Status   │ Actions │
├────┼────────────────┼────────────────────┼──────────┼──────────┼─────────┤
│  1 │ PRJ-0042      │ Steel Works Pvt.  │ 18 Jul    │ ● Active │ [⋮]     │
│  2 │ PRJ-0041      │ Finance Dept       │ 20 Jul    │ ○ Planned│ [⋮]     │
│  3 │ PRJ-0040      │ Assembly Team      │ 12 Jul    │ ● Done    │ [⋮]     │
└────┴────────────────┴────────────────────┴──────────┴──────────┴─────────┘
```

---

## 2. Project Detail (Overview)

```
┌────────────────────────────────────────────────────────────────────────────┐
│  ← Projects / PRJ-0042                                   [Edit] [Close]   │
├────────────────────────────────────────────────────────────────────────────┤
│  Status: ● Active   Priority: High   Health: 🟢 On track                    │
│  Client/Dept: Steel Works Pvt. Ltd.                                       │
│  Responsible: Ram Sharma                                                    │
│  Due: 18 Jul 2026                                                           │
├────────────────────────────────────────────────────────────────────────────┤
│  Tabs: [Tasks] [Timeline] [Team] [Docs] [Chat]                           │
│                                                                            │
│  Timeline (Gantt-lite)
│  ─────────────────────────────────────────────────────────────────────────── │
│  • Cut materials ───────────────● 55%                                    │
│  • Welding phase   ───────────●     40%                                    │
│  • Assembly         ─────────●       20%                                    │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Task Creation (Modal)

```
┌────────────────────────────────────────────────────────────────────────────┐
│  New Task (PRJ-0042)                                     [Create]       │
├────────────────────────────────────────────────────────────────────────────┤
│  Title: [ Improve reporting latency ]                                    │
│  Assignee: [ Ram Sharma ▼ ]                                               │
│  Due: [ 18 Jul ▼ ]                                                        │
│  Priority: [ High ▼ ]                                                     │
│  Estimate: [ 6h ▼ ]                                                       │
│                                                                            │
│  Description (optional):                                                   │
│  [............................................................]           │
│                                                                            │
│  Dependencies: [ None ▼ ]                                                 │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Helpdesk Tickets (List)

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Helpdesk / Tickets                                       [New Ticket]    │
├────────────────────────────────────────────────────────────────────────────┤
│  [Search tickets...]  Queue: All ▼  Status: All ▼  SLA: Any ▼  [Clear]      │
├────┬──────────────┬──────────────┬────────────┬────────────┬───────────┤
│  # │ Ticket No     │ Customer      │ Priority   │ Updated    │ Actions    │
├────┼──────────────┼──────────────┼────────────┼────────────┼───────────┤
│  1 │ TCK-0092      │ Ram Steel     │ ● Critical  │ 2m ago      │ [⋮]        │
│  2 │ TCK-0091      │ Sita Con      │ ○ High       │ 1d ago      │ [⋮]        │
│  3 │ TCK-0090      │ Hari Engg    │ ○ Medium     │ 3d ago      │ [⋮]        │
└────┴──────────────┴──────────────┴────────────┴────────────┴───────────┘
```

---

## 5. Ticket Detail (Conversation + SLA)

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Ticket TCK-0092                                  [Assign] [Resolve] [✕] │
├────────────────────────────────────────────────────────────────────────────┤
│  Subject: “POS scanner intermittently fails”                               │
│  Customer: Ram Steel  | Agent: Sita Gurung                               │
│  SLA: ⏳ 2h 14m remaining  | Priority: Critical                           │
├────────────────────────────────────────────────────────────────────────────┤
│  Conversation                                                               │
│  • Sita: “Can you share last 10 scan logs?”                               │
│  • Ram: “Attaching screenshot…”                                           │
│  • System: “Status changed to Investigating”                              │
├────────────────────────────────────────────────────────────────────────────┤
│  Reply Box: [ Type message… ]  [Attach] [Send]                          │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Knowledge Base (Articles)

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Helpdesk / Knowledge Base                         [New Article] [Export] │
├────────────────────────────────────────────────────────────────────────────┤
│  [Search articles...]  Category: All ▼                                   │
├────────────────────────────────────────────────────────────────────────────┤
│  Article Cards
│  • Barcode setup guide  (8 min read)  [Read]                              │
│  • Offline sync troubleshooting  [Read]                                   │
│  • Refund policy templates  [Read]                                        │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. Empty/Error States

| State | Message | Action |
|-------|---------|--------|
| No projects | “No projects found.” | [Create Project] |
| No tickets | “Create your first support ticket.” | [New Ticket] |
| SLA expired | “SLA breached — escalate to senior agent.” | [Escalate] |
| Permission denied | “You don’t have access to this queue.” | [Switch Workspace] |
| Attach upload fail | “Attachment failed to upload.” | [Retry] |

---

*End of Chapter 11: Helpdesk & Projects UI*

