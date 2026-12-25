# Wingcall: product brief

Queue entry: rank 222, Q26-A72, "Recital planner". Written 2026-12-25 before any code.
Status: **demand not validated**. Built by the scheduled launch-factory task; no field test was done first. "Wingcall" is a
working name. One web search on 2026-12-25 found no app of that name. It is not cleared and no trademark search was made.

## User and job

- **User:** an independent music teacher, or a studio of two or three, who puts on one to four student recitals a year
  and is stage manager, host and accompanist at the same time.
- **Job:** "Sequence performances and calculate stage change times." Before the day: a running order that ends when
  the hall has to be empty. On the day: know how late it is running and who should be standing in the wings.
- **Today's workaround:** a spreadsheet with a duration column, or paper. Stage changes are usually left out of the
  sum, which is our assumption about why programmes overrun. Nobody has confirmed it.
- **Search phrase (hypothesis, en-US):** `recital planner`. Search volume: unknown.

## Competitors, read on 2026-12-25

From search results and listings only. **None was installed or run**, so every comparison below is a hypothesis.
Versions, prices and ratings: unknown unless stated.

| Product                                             | Link                                                                                                   | What its page says                                                                                                                                                                    | What we did not find (not verified by install)   |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Otolog - Music Lesson Log                           | https://apps.apple.com/app/id6791038062                                                                | Student records for music teachers. Free recital mode collects performers, pieces and running order, reordered by dragging. No server, no account. The listing says designed for iPad | Clock times or stage changes. **Closest rival.** |
| Concert Timer                                       | https://apps.apple.com/app/id6779733292                                                                | Times each piece as it is performed and shares a PDF of the actual timings. Aimed at orchestra librarians                                                                             | Planning a teacher's recital                     |
| Class Manager, "Recital Manager"                    | https://help.classmanager.com/en/recital-manager                                                       | Part of a studio platform with an account and subscription. PDF play book with order, lengths and intervals between routines                                                          | Use without the platform                         |
| Jackrabbit Class recital tools                      | https://help.jackrabbitclass.com/                                                                      | Part of a studio platform with an account and subscription. Drag-and-drop order, gaps for costume changes, programs and cue sheets                                                    | Use without the platform                         |
| Taskade "Recital Running Order Planner"             | https://www.taskade.com/app/recital-running-order-planner-for-dance-and-music-studios-vnnu7i3fncelwg2y | Web template                                                                                                                                                                          | A phone app that works in a hall with no signal  |
| A spreadsheet or paper (strongest free alternative) | (none)                                                                                                 | Free, familiar, prints                                                                                                                                                                | Re-timing on the day without retyping            |

**Recurring complaint: unknown.** No reviews were read. Grossing rank: unknown.

## Our measurable advantage (hypothesis)

1. A predicted clock time for every act, with the stage changes calculated from the setups.
2. An order suggestion that says why: fewer changes, repeat performers kept apart, pinned acts left alone.
3. A run mode that shows drift ("6 min behind") and new call times after every tap.
4. On a phone, with no account, and working without a signal.

**Measures:** time to a trustworthy end time for a 20-act programme, against a spreadsheet; minutes of stage change saved by
the suggestion. Neither has been measured with a person.

Where we are weaker: Otolog already holds the teacher's students, so nobody retypes names there. The platforms share one
programme between several people; Wingcall lives on one phone. A spreadsheet can be edited on a laptop.

## Standalone or part of another app

Standalone. No Foundry app sequences a timed programme. The closest by structure are this task's other apps, Crateback and
Skeinlot, with other users, data and screens. Review the decision with the stop condition.

## Not in scope

Lesson records, invoices, tickets, seating, audio playback, sharing one programme between phones, costume tracking, ages or birth
dates of students, photos, recordings.

## Privacy position

The teacher types names of students, some of them minors. Names stay on the device and appear only in papers and files the
teacher makes. The app never asks for an age, a birth date or a picture. An optional level (1 to 12) exists for ordering. It is a
tool for teachers and is not directed to children.

## Stop condition

If five teachers shown the build see no advantage over Otolog's free recital mode or their spreadsheet, park it or fold it. Also
stop if a 20-act programme takes longer to enter than in a spreadsheet and the timing does not change anybody's order.

## Unknown

Search demand, willingness to switch, rival prices and ratings, rival behavior on a phone, whether our starting change times
match real halls, whether recitals are frequent enough for the app to be reopened between seasons.

## Decisions made without the owner (nobody was available)

- An act without a length is counted at a guess (3:00, editable) and marked, so the end time stays useful instead of too early.
- A welcome or an interval hides the stage change behind it. Awards and photos do not, because people are standing there.
- English only in this build. Open gap.
- Review-request event: a real recital run to its end, or a programme or call sheet of a real recital handed to the share sheet.
