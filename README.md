# Pit scouting

A small web app for pit scouting at FTC events. It is separate from the match scouting app. Scouts fill in a form about each team's robot, add up to three photos, and it is sent to the Pit Scouting tab of the Google Sheet "FTC Scouting 2026". No QR code is used.

Live at https://asaphfirst.github.io/pit-scouting/ (after the first deploy).

## How it works

- The record is saved on the phone first. Then it is sent. With no internet it waits and is sent when internet returns (when the app is opened, when the phone comes back online, and every 30 seconds).
- The form clears by itself when the Sheet confirms the record. Only the scouter name stays. With no internet the form stays filled and shows NOT SENT YET. A button lets the scout clear it anyway, because the record is saved on the phone.
- Photos are shrunk on the phone (about 200 KB), kept on the phone until the Sheet confirms them, then saved in a private Drive folder called "Pit photos" by the Sheet's script. The Pit Scouting row holds the links.
- If a team is scouted again, a new row is added and the older row is marked Replaced. Nothing is deleted.
- It uses its own passcode (PIT_PASSCODE in the Sheet's Script properties). That passcode cannot read or send match data. The passcode is typed once on each phone and is never part of the code.

## The Sheet's script

The script is shared with the match app. Its code is in the match app repository: `docs/apps-script/Code.gs`. The pit part is the section "Pit scouting".

One-off set up (in the Sheet: Extensions, Apps Script):
1. Paste the new `Code.gs` over the old one and save.
2. Project Settings, Script properties, add `PIT_PASSCODE` with the passcode the pit scouts will use.
3. Deploy, Manage deployments, pencil on the existing deployment, Version: New version, Deploy. Google asks to allow access to Drive. Allow it. This is needed for photos.
4. Nothing else. The Pit Scouting headings are written on the first record, and the "Pit photos" folder is made on the first photo.

## Develop

```
npm install
npm run dev
npm run build
```

Nothing secret is in this repository. The script address in `src/config.ts` is public by design. The passcode is what protects the Sheet.

Licence: MIT.
