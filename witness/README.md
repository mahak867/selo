# selo-witness

A second pair of eyes on [Selo's seal log](https://selo-chi.vercel.app/check-log). Selo is a student concept prototype
that guards Goa's land records. Every page and seal in the log is synthetic, and no government uses it.

The log signs a new head every day: how many archive pages it holds, and one fingerprint of them all. Someone inside
with the signing key could change an old page and sign the whole log again, and every signature would still be valid.
This witness makes that visible. It keeps every head it has seen, and refuses to sign one that does not continue the last.

**How independent is it?** It has its own key, its own code and its own hosting. For now the same team runs the log and
this witness, so treat it as a working example. It becomes independent when another organisation runs a copy.

**What it cannot catch:** a page that was already false when first scanned, or a page added and changed between two visits.

## Use it to check the log

- **In a browser:** open an old file in `heads/`, copy all of it, and paste it into step 3 of the
  [checking page](https://selo-chi.vercel.app/check-log).
- **On your own computer**, with Node 20 or newer and no key: copy this repository and run `node witness.js --check`.

| Exit code | Meaning |
|---|---|
| 0 | The log still continues the last head stored here |
| 1 | **ALARM.** The log broke its promise. What it showed is in `evidence/` |
| 2 | Could not check, for example because the log is offline, will not answer, or has stopped signing |

Nothing is co-signed unless every check passes.

**Is the witness still awake?** Every visit rewrites `last-visit.txt` with the date and the result. If that date is more
than two days old, the witness has stopped and its silence means nothing. GitHub also switches off the schedule of a
public repository after 60 days without activity: open Actions > witness and press **Enable workflow**. The daily
commit normally prevents this.

## After an alarm

Do not delete anything. The file in `evidence/` holds the last head signed here, the head the log shows now, and the pages
it serves. If `pagesGiveNewHead` is true and `pagesGiveOldHead` is false, anyone can prove from that file that a sealed
page was changed, because both heads carry the log's own signature. The witness keeps refusing until the log's true
history is back.

- `rewritten`: the pages the log serves prove that a sealed page was changed or removed.
- `unproven`: the proof the log gave is wrong, and the pages do not settle why. Ask the people who run the log.
- `alarm` is `null`: the log signed a new head but would not prove it, or its proof was wrong while its pages were right.
  Nothing is shown to be changed, but the log can no longer deny that head. If this lasts, treat it as an alarm.

`bad-signature` can also mean that the log's key was replaced: confirm that with the people who run the
log, somewhere other than its website, before you change `logKeys`.

## Set it up (owner, once)

1. Make a new **public** repository called `selo-witness`. Copy in everything from this folder, including the hidden
   `.github` folder and `.gitattributes`.
2. In the Selo repository run `node tools/keys/make.js witness`. It saves the secret in a file and prints the public line.
3. Here, open Settings > Secrets and variables > Actions, add `WITNESS_PRIVATE_KEY`, and paste the line from the file.
4. In `config.json`, put the witness's public line in `witnessKeys` and the log's public line in `logKeys`. If you ever
   replace the witness's key, keep the old line in `witnessKeys`, because every stored head is checked at each visit.
5. Once the log has signed its first head, open Actions > witness > Run workflow and tick the first-run box. After that it runs every night.
6. Turn on a rule for `main` that blocks force pushes, so old heads cannot quietly disappear from the history.

The first run has nothing to compare with, so it trusts the head it is given. That is why it needs a separate tick.

### By hand, if Actions is not available

In PowerShell, from this folder. Add `--first` the first time only.

```
$env:WITNESS_PRIVATE_KEY = Get-Content ~/SECRET-selo-witness-key.txt
node witness.js
Remove-Item Env:WITNESS_PRIVATE_KEY
git add heads evidence last-visit.txt
git commit -m "Visit by hand"
git push
```

On Mac or Linux the first two lines are `WITNESS_PRIVATE_KEY="$(cat ~/SECRET-selo-witness-key.txt)" node witness.js`.
Once Actions works, delete that file. If you go on by hand, keep the key in a password manager.

The stored files are ordinary [C2SP checkpoints](https://c2sp.org/tlog-checkpoint) with
[cosignature/v1](https://c2sp.org/tlog-cosignature) signatures, so other tools can read them too.
