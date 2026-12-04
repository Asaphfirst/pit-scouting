# Decisions

## D1. A separate app (Asaph, 2026-12-03)
Pit scouting is its own repository and web address, so a change to it can never break match scouting. It writes to the Pit Scouting tab of the same Sheet through the same Apps Script, using new actions.

## D2. Fields (Asaph, 2026-12-03)
Asaph approved the suggested list and added: shoots while moving, drive motors, drivetrain ratio, shooter motors, hooded shooter, adjustable hood, double flywheel, other launcher type, and can it over-possess. The list is in `src/config.ts` and in the Sheet script (`PIT_FIELDS`). They must stay in the same order.
- Can over-possess: Asaph wrote "can it overposes". I read it as "can the robot hold more elements than the limit". The screen says so under the question. To be confirmed with Asaph.
- Required to save: team, scouter name, drivetrain. Everything else defaults to 0 or No.

## D3. Repeat records: keep both (Asaph)
A team scouted again adds a new row marked Current. The older row stays, marked Replaced. The same record sent twice (a retry) adds nothing.

## D4. Passcode (Asaph)
A separate pit passcode, held in the Sheet's Script properties as PIT_PASSCODE and typed on each phone. It never appears in this repository. It cannot read or send match data. Risk: a short passcode on a public address could be guessed, which would allow junk rows and junk photos. Limits in the script: 3 photos per record, about 670 KB each, JPEG only, every field checked. The passcode can be changed in Script properties with no code change.

## D5. Photos (Asaph chose option A)
The phone shrinks each photo (longest side 1280 pixels, JPEG) and keeps it in IndexedDB until the Sheet confirms it. The Sheet script saves it in a private Drive folder "Pit photos" (never shared by the script) and puts the link in the Photos cell. Photos are sent after the record, one per request. File names are team number, first 8 characters of the record ID and photo number, so a retry never makes a second file.

## D6. Clearing the form (Asaph)
Same rule as the match app (D49 there): clear when the Sheet confirms the record, only if the form is unchanged since Save. With no internet the form stays filled and shows NOT SENT YET, with a Clear anyway button. Photos still sending do not hold the form.

## D7. Libraries
Only what the match app already uses: React, TypeScript, Vite, vite-plugin-pwa. No UI library, no photo library, no database library. Everything else is built into the browser.

## D8. Save button is never greyed out (Asaph's report, 2026-12-03)
A greyed button with no reason looks like a broken app. The button always works. If team, name or drivetrain is missing it says exactly what is needed.

## D9. Students' form changes, piece A (Asaph, 2026-12-03)
- Launcher is a dropdown (Single flywheel, Double flywheel, Other). "Describe the launcher" only appears for Other. Hooded and Adjustable hood stay as questions under it. The old Double flywheel and Other launcher ticks are gone, because the dropdown says the same thing.
- Intake from the FLOWER is one yes or no question. The four side ticks are gone.
- "Can park at the end" is removed.
- Awards: Asaph first asked for a question about this season's awards, then said to leave awards out completely. Not built.
- The Pit Scouting columns changed (config version pit-2). Asaph emptied the tab before real scouting, so the script writes new headings on the next save. The script must be deployed before the new app is used, or rows would land in the wrong columns.

## D10. Scouted teams shown in green, piece B (Asaph's students, 2026-12-03)
A phone dropdown cannot colour its rows, so the team chooser is the app's own list: tap to open, search by number or name, scouted teams in green with the word Scouted. "Scouted" means the Pit Scouting tab has a Current row for that team (from any phone, refreshed when the app opens, comes to the front and every minute) or this phone has saved a record for it. The Sheet script sends only team numbers for this. A team that is green can still be scouted again (D3).

## D11. Drivetrain is a dropdown with an Other box (Asaph, 2026-12-03)
Same pattern as the launcher: a dropdown (Mecanum, Tank, Swerve, Other) and a "Describe the drivetrain" box that only appears for Other. A new column, Other Drivetrain Description, sits after Drivetrain, so the Pit Scouting tab must be empty before the first save with this version (config version pit-3).

## D12. Possession section (Asaph, 2026-12-03)
"Elements it can hold" and "Can over-possess" now sit together in their own Possession section, so a scout can compare the two. Only the screen changed. The Sheet columns and the script are the same, so no script paste is needed. The Teleop section is now just called Teleop, because it no longer has an end game question.

## D13. Auto paths (Asaph, 2026-12-03)
A scout can draw up to 5 auto paths per team on the field picture (the same diagram as the match app). One robot only, as the students and Asaph asked. Based on Asaph's field planner: an 18 inch square robot on the 144 inch field, dragged to draw a trail, with a round handle to turn it.
- Three things to draw: the start spot, the path (each drag is a line with an arrow at the end) and shooting spots (tap to add a numbered marker, tap again to remove it). Each path has a label of up to 60 characters.
- While drawing, the numbers are kept on the phone. When the record is saved each path becomes a small JPEG (about 900 pixels wide, about 70 KB) and goes to the Sheet like a photo: records first, then pictures, kept until the Sheet confirms, a stuck picture never holds up other records.
- In the Sheet: a new last column, Auto Paths, with one line per path ("Path 1: label" and the Drive link). It is after Source, so no existing column moves and the tab does not need emptying. The script fills in the heading only if that cell is empty.
- Not stored: the coordinates of the lines. Pictures are enough for the coach for now. Coordinates could be added later as another column on the end.
- Drag updates always build on the newest drawing. An early version lost lines when a finger moved quickly, because each move built on an older copy.

## D14. Shooting positions: tap the tiles the team shoots from (Asaph, 2026-12-04)
A new card, Shooting positions, under the Launcher questions. It shows the field with its 6 by 6 foam tiles. The pit scout taps each tile the team shoots from and it turns yellow. Tap again to clear. Asaph first asked for yellow dots and then changed it to highlighting tiles.
- Tile names: columns A to F from the left, rows 1 to 6 from the top, as the field picture is drawn (TOP, LEFT, RIGHT, BOTTOM are on the picture). A tile is named column then row, for example C4. The names are printed on the tiles.
- One map per team, no limit on how many tiles.
- Kept on the phone while it is being filled in (pit.tiles), cleared with the form. When the record is saved, the chosen tiles become one small JPEG (about 70 KB, tiles in yellow with their names) sent after the record like the paths. The tile list is also sent as text, for example "B3,F6".
- In the Sheet: a new last column, Shooting Tiles, holding "Tiles B3,F6: <Drive link>". It comes after Auto Paths so no column moves. The script fills in the heading only if that cell is empty.
- Tap handling builds on the newest list, so two quick taps never lose one.

## D15. One preferred shooting tile, in orange (Asaph, 2026-12-04)
The Shooting positions card now has two buttons: Shooting tiles (yellow) and Preferred tile (orange). In orange mode the scout taps the ONE tile the team prefers to shoot from. Tapping another tile moves the orange, tapping the orange tile clears it.
- The preferred tile is always also a shooting tile. Choosing it adds it to the yellow tiles if it was not there. Removing it from the yellow tiles clears the preference. Clear tiles clears both.
- Kept on the phone as pit.preferred, cleared with the form. The saved picture shows the tile in orange with a dark border, and a caption "Preferred: B3".
- Sent as an extra "preferred" value with the tiles. In the Sheet the Shooting Tiles cell reads "Tiles B3,F6 preferred B3: <Drive link>". Older cells without "preferred" still read fine. No new column.

## D16. Two label changes (Madeleine King, 2026-12-04)
Auto: "Launches it says it can make" is now "Number of pollen scored". Teleop: "Launches per match it expects" is now "Tips per match expected". Only the words on the form changed. The Sheet column headings (Auto Launches Claimed, Teleop Launches Claimed) and the saved keys are unchanged, so no column moves and old rows still match.

## D17. Launch counts are typeable and both say "Successful launches in a match" (Asaph, 2026-12-04)
The Auto and Teleop launch counters now both read "Successful launches in a match". This replaces the wording Madeleine King asked for earlier (D16). Between the - and + buttons there is now a number box, so a scout can type the number (for example 12) instead of tapping. The box opens the number keyboard on a phone, selects the old number when tapped, and keeps the number between 0 and the same maximum as before. Other counters (motors, elements it can hold) are unchanged. The saved keys and Sheet columns are unchanged.
