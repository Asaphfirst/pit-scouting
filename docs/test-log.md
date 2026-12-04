# Test log

## Sheet script (2026-12-03, node with a pretend Sheet, Drive and passcodes)
27 checks passed: the pit passcode only works for pit and the match passcode only for match, headings written on the first record, values and yes/no, a retry adds nothing, a repeat team keeps both rows (old Replaced, new Current), other teams untouched, bad drivetrain, bad team and long comment refused, formula-like text made safe, refused records write nothing, photo saved with the Drive folder made once, link in the right row, the same photo twice adds no second file or link, a second photo adds a second link, photo number 4 refused, non-JPEG refused, oversize refused, a photo before its record is told to retry, match actions still work, the script never sets sharing. The 17 existing match stats checks still pass.

## Pit app (2026-12-03, browser pane at phone size, pretend network, pretend passcode, nothing sent to the real Sheet)
| Check | Result |
| --- | --- |
| Passcode box, team list loads and fills the dropdown | Pass |
| Save with no internet: NOT SENT YET, form stays filled, record and photos saved on the phone | Pass |
| Clear anyway: everything cleared except the scouter name | Pass |
| Three records (two with photos) saved with no internet, internet returns: records sent oldest first, each exactly once, photos sent after their record, all JPEG, form cleared by itself | Pass |
| Photos from a 3000 by 2000 picture shrunk to under 300 KB before sending | Pass |
| Wrong passcode reply: passcode box returns with a message, record stays waiting, form kept | Pass |
| Sheet refuses a record: message shown, form kept, record marked rejected, others unaffected | Pass |
| Typed fields kept as a draft and saved records survive a reload | Pass |
| Type check and build | Pass |

Not tested: a real phone, the real Sheet and Drive, airplane mode with the installed app, a real camera, iPhone camera behaviour, the Drive permission screen.

## Photo reading fix after an iPhone report (2026-12-03)
Asaph tried a photo on an iPhone and saw "Could not use that picture". The cause is not known, because I cannot run an iPhone here. The picture reader now tries three ways in turn (image element, createImageBitmap with the rotate option, createImageBitmap with no options), keeps the photo even if the phone will not keep a draft copy, and the messages now say which step failed.
Tested in the browser pane: a 4032 by 3024 JPEG (iPhone size) shrinks to 1280 wide, a file with an empty type is accepted, and a broken file shows a message listing why each way failed, without a crash.
Not tested: the same picture on the iPhone.

## Save button fix after an iPhone report (2026-12-03)
Asaph pressed Save and send on an iPhone and "nothing happened". The screenshot afterwards showed the record as "Sent to the Sheet", so the save worked once the required fields were filled. The most likely cause is that the button was greyed out while team, name or drivetrain was missing, with no message. The button is now always tappable. With something missing it shows a red message, "Cannot save yet. Still needed: ...", and the message goes away once the fields are filled. The button also says "Saving..." or "Waiting for the Sheet..." while it works. Phone storage that hangs now gives up after 10 seconds with a message.
Tested in the browser pane with a pretend network and passcode: tap with an empty form lists all three missing items, tap with only the drivetrain missing lists just that, the message clears when it is chosen, and a complete form saves, sends and clears (name kept, photos still sending noted).
Not tested: the same on the iPhone.

## Real phone and real Sheet (2026-12-03, Asaph)
Photos first failed with "You do not have permission to call DriveApp.createFolder": the Sheet script had never been allowed to use Drive. After running authoriseDrive once and deploying a new version, Asaph confirmed on an iPhone that the pit app works: records and photos reach the Sheet and Drive. A photo that cannot send no longer blocks the records behind it.
Not yet tested: airplane mode with the installed Home Screen app, several scouts at once.

## Form changes, piece A (2026-12-03)
Sheet script, node with a pretend Sheet: 30 checks pass (new: launcher type refused if not listed, no launcher chosen allowed, Other description saved, flower intake saved as yes, removed questions gone from the columns). The 17 match stats checks still pass.
Browser pane, pretend network and passcode: no end park question, no old double flywheel or other launcher ticks, launcher dropdown shows the three types, Describe the launcher appears only for Other, flower intake is one tick (kept in the draft when tapped), a save sends launcher Other with its description and config version pit-2, and the record is confirmed. Type check and build pass.
Not tested: the real Sheet with the new script, a real phone.

## Green scouted teams, piece B (2026-12-03)
Sheet script, node with a pretend Sheet: 32 checks pass (new: the team list reply includes the scouted team numbers, Current rows only and no repeats, and the match passcode is refused). 17 match stats checks still pass.
Browser pane, pretend team list and scouted list, no network used: the team button opens a full screen list, scouted teams are green with a Scouted label, search by name works, picking a team closes the list and fills the team, and a note says how many are scouted (2 of 4). Type check and build pass.
Not tested: the real Sheet and a real phone, several scouts saving at once and the list refreshing on another phone.

## Drivetrain dropdown (2026-12-03)
Sheet script, node with a pretend Sheet: 34 checks pass (new: Other drivetrain description saved, unlisted drivetrain still refused). 17 match stats checks still pass.
Browser pane, pretend network: the four buttons are gone, the dropdown lists the four types, Describe the drivetrain appears only for Other, a save sends drivetrain Other with its description and config version pit-3, and the record is confirmed. Type check and build pass.
Not tested: the real Sheet and a real phone.

## Possession section (2026-12-03)
Browser pane: the Launcher section no longer has Elements it can hold, the new Possession section has Elements it can hold and Can over-possess with its hint, and Teleop no longer has the over-possess tick. Type check and build pass. No Sheet change.
Not tested: a real phone.

## Auto paths (2026-12-03)
Sheet script, node with a pretend Sheet and Drive: 44 checks pass. New: a path is saved with its label in the Auto Paths cell, its file is named path1 and kept apart from photo 1, the same path sent twice adds no second link, path 5 is allowed and path 6 refused, a label over 60 characters is refused, a non-JPEG path is refused, a path before its record is told to retry, photos column untouched, a missing Auto Paths heading is filled in. 17 match stats checks still pass.
Browser pane, pretend network and passcode, nothing sent to the real Sheet: Add a path makes tabs Path 1 and Path 2, dragging the robot in Start spot mode moves it with no line, Draw path leaves a line with an arrow (50 points for a fast burst of moves), a second drag makes a second line, Shooting spot adds numbered markers and tapping one removes it, Undo and Clear are available. A save sends the record then two path pictures (JPEG, 902 by 911 pixels, about 70 KB, correct labels), marks both sent and clears the form (drawings gone). A path picture that cannot send stays pending with a message, the next team's record still sends, and the picture sends after internet returns. I looked at the picture: field, dashed line, arrow, start dot, numbered shooting spots, robot.
Found and fixed in testing: fast finger moves lost the lines and label, because each update built on an older copy.
Not tested: a real finger on an iPhone (does the thumb hide the robot, is the handle easy to grab), the real Sheet and Drive, the Home Screen app offline.

## Shooting positions (tiles) (2026-12-04)
Sheet script, node with a pretend Sheet and Drive: 74 checks pass. New: the tiles picture is saved with its tile list in a new last column Shooting Tiles, the same tiles sent twice add no second link, a bad tile name and a tile list with junk are refused, a non-JPEG is refused, tiles before the record arrives are told to retry, the pit passcode is needed, the coach view lists the tiles and says a picture exists, the tiles picture comes back exactly as saved, a second picture is refused, and a team with no tiles shows none.
Browser pane, pretend network and passcode, nothing sent to the real Sheet: the card shows 36 tappable tiles, tapping turns a tile yellow and again clears it, the chosen tiles are listed, Clear tiles works. Six tiles clicked in one burst all stayed (this was fixed after the first test lost five). A save sends the record then one tiles picture (JPEG, about 70 KB, tiles "A1,B3,C3,D3,C4,E5") and clears the form and the tiles. I looked at the picture: the field with the six tiles in yellow and the tile names on every tile.
Not tested: a real finger on an iPhone (are the tiles easy to hit, are the names readable), the real Sheet and Drive, the Home Screen app offline.

## Preferred tile (orange) (2026-12-04)
Sheet script, node with a pretend Sheet and Drive: 80 checks pass (6 new for preferred: saved in the cell, must be one of the tiles, bad names refused, coach view returns it, old cells without it still read).
Browser pane, pretend network and passcode, nothing sent to the real Sheet: shoot A1, switch to Preferred, tap A1 gives "Preferred: A1"; tapping D4 in Preferred mode adds D4 to the tiles and moves the orange; tapping D4 again clears the orange only; removing the preferred tile in Shooting mode removes it and clears the preference. A save sent tiles "B3" and preferred "B3", and the picture pixel on B3 was orange while other tiles were not.
Not tested: a real finger on an iPhone, the real Sheet and Drive.

## Typeable launch counts (2026-12-04)
Browser pane: both rows show the new label and a number box. Typing 12 into the Auto box saved autoLaunches 12 in the draft, and the + button on the Teleop row made teleLaunches 1. Type check and build pass. Not tested: the number keyboard on a real iPhone.
