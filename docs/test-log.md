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
