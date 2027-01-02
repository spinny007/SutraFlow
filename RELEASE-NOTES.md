# SutraFlow 2.4.1 release notes

Prepared 2027-01-02. Copyright (c) 2026-27 Surya Partap Singh, MixAgile.com. AGPL-3.0-only; a commercial licence is available.

| Download | For |
|---|---|
| `sutraflow-2.4.1-windows.zip` | Windows 10, 11 and Windows Server 2019 or later |
| `sutraflow-2.4.1-windows-x64-offline.zip` | The same with the runtime packages inside, for servers without the npm registry |
| `sutraflow-2.4.1-linux.tar.gz` | Linux (x64 or arm64); also macOS |
| `sutraflow-2.4.1-linux-x64-offline.tar.gz` | Linux x64 with the runtime packages inside |
| `sutra-sample-shop-2.4.1.zip` | The website of the chat sample |

The Docker image is `ghcr.io/spinny007/sutraflow:2.4.1`, for amd64 and arm64, signed with cosign.

Each download comes with a `.sha256` file to check it: `sha256sum -c <archive>.sha256`, or on Windows `Get-FileHash <archive> -Algorithm SHA256`.

SutraFlow 2.4.1 lets the owners of accounts connect them on a page of their own, starts Sutras when files change in Dropbox, and makes Wix carts and payments easier and safer.

## In short

- **Connection links.** An account often belongs to somebody else: a customer, or another department. The administrator makes a page with a password in the Admin Console, and the owners sign in there at the service itself. Nobody passes on a password. One page can hold connections of several projects, each with a name, a description and a link, and it shows who signs in where and what is still open.
- **Your page, your look.** Logo, organisation, colour, purpose, help contact, privacy and terms links, closing message and a *Continue* link. The key can be made for you or be your own.
- **Under control.** The list shows each page with its projects, when it was made, and how many accounts are connected and left. Pages can be disabled and enabled, get a new address, and end by themselves. An *Expected account* keeps a wrong account out before anything is saved. Everything is in the audit log, and `sutra connect-link` does the same from the command line.
- **Dropbox trigger.** Starts a Sutra when a file is added, changed or removed, with sub-folders and name patterns. It keeps its place in the database, so nothing is missed or started twice after a restart.
- **Wix, abandoned carts.** Link, name, phone number and products directly in the output, and a filter for open or recovered carts.
- No new npm packages were needed.

## Where the limits are

- **Connection links** work for connections with *Connect account* (OAuth). Services with a key, such as WooCommerce or Telegram, are not part of them yet.
- **Expected account** needs a provider that tells whose account it is: Google (with a scope that shows it, such as `userinfo.email`), Dropbox, Microsoft, Facebook, LinkedIn, X and Twitch. For other providers the field must stay empty.
- **The fixed texts of the page** are in English. The title, purpose, descriptions and closing message are yours, in any language.
- **Dropbox trigger** checks at intervals, 10 seconds or more. A file that changes twice between two checks starts the Sutra once.
- **Wix, phone number of a cart**: Wix does not give it with the cart. It comes from the contact, and the key needs the permission to read contacts.

## Install and upgrade

Upgrade from 2.1.0 or later: unpack 2.4.1 in a folder of its own and run `bin/sutraflow upgrade` from there. Stop all engines of a cluster first. Two tables are added by themselves. If you come from a version before 2.4.0, read *Upgrading to 2.4.0* in the Administration Guide too.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`.

## Fixes in 2.4.1

| Seen | Cause | Now |
|---|---|---|
| Wix, *record payment*: if the database was away just when Wix confirmed a payment, and the engine stopped after that, the next engine did not know the id of the payment (SF-240-32A). No payment was made twice | Saving the id failed without a message, and the step went on | Only the saving is tried again, a limited number of times. If it stays impossible, the step stops and names the confirmed id. The payment is never sent again |
| Wix, *find abandoned carts*: the link, the name and the products were only inside `data`, and the phone number was nowhere | The output took only a few fields of the cart | They are fields of the output. The phone number comes from the contact |
| A newly connected account could be replaced by the old one without a message (SF-241-01). It took a renewal of the old sign-in that was on its way just when another account was connected. The steps then went on with the old account | The renewal saved its answer without looking whether the sign-in was still the same | It is saved only in the place of the sign-in it began with. Otherwise the new account counts, and a disconnected one stays disconnected. The same holds for the token of a Facebook Page: when the account changes while the step asks for it, the step stops and sends nothing (SF-241-01A). It also holds for a refresh token from a secret that two engines use for the first time |
| With engines on several machines, a sign-in could end too early or too late, and a token could be renewed too late, when their clocks differed (SF-241-04) | These times went by the clock of each machine | They go by the time that all engines share, as the rest since 2.4.0 |
| A session cookie or a token with letters such as é in its signature gave a server error (500). Nobody got in with it | The comparison needs texts of the same size in bytes, and the number of letters was compared | It is refused like every other wrong one (401) |

## 2.4.1 release gate

- Full suite with PostgreSQL and MySQL: 1632 results, 1612 passed, 17 skipped (they need servers of their own), 3 failed. It includes the suites again on PGlite and the tests with a real browser. Each of the three was looked into, and its file passed when it was run again as in the suite: the list of reviewed addresses did not name the five new ones yet, which ask for the Connections permission on every project of a page; the test of the Dropbox trigger did not end its triggers; and one test of the connection limits with a deadline of 0.4 seconds was late while other tests ran on the same computer.
- **Sign-ins with real accounts:** calls with Google and Dropbox, a renewal, five calls at once during a renewal, and a newer sign-in that stays when an old renewal comes late.
- **Facebook, with a real Page:** reading posts, and an account that changed just while the step asked for the Page token. The step stopped and sent nothing.
- **Wix, with a real shop:** an abandoned cart with its name, phone number, products and link. The shop had no recovered cart.
- **Connection links, with real accounts:** a person opened a page with its password and connected a real Google account and a real Dropbox account, and a Facebook account on a page of its own. All three sign-ins answered at the service afterwards.
- **Dropbox trigger, with a real account:** new, changed, moved and removed files, sub-folders, names in Hindi and with an emoji, and changes made while the Sutra was not deployed. This showed that Dropbox answers 400, and not 409, to a position it does not know. The folder is now compared again in this case too.
- **A security review of the connection links** led to the last row of the fixes.
- **An audit before the release** found four weak points (SF-241-01 to SF-241-04). Two are in the table above. The other two were in the new Dropbox trigger: a wrong *removed* after a break, when a file was removed and came back in one answer, and a file that was taken for known because the first listing was broken off. All are corrected, and each new test was seen to fail with the old code.

## Previous release: 2.4.0

### In short

- **One file, one writer, on every engine.** Steps that write the same file or sheet wait for each other across all engines. New in these steps: *If the file is in use* (wait, wait at most, fail).
- **Timers** keep their next time in the database. Deployments, restarts and a change of leader no longer move it. New: *Missed start* (run once, skip), and `scheduledFor` in the output.
- **One clock.** Engines go by the time of the database. The Admin Console warns when the clock of a machine is 2 seconds or more off.
- **Admin Console, Engines**: *Active file locks* shows which file is being written, by which step, and who waits. *Storage names* join paths that lead to one folder.
- **Connections** to SFTP, FTP, Google and Dropbox have an optional *Storage name*.
- **Dropbox** has 16 operations instead of four: also details, search, folders, move, copy, versions, shared links and storage space. Large files go in parts, and go on after a break.
- **File names** with any letters and signs pass through every file step unchanged.
- **Append** to CSV files writes the column names once, and puts each value under its name.
- No new npm packages were needed.
- **Guides for large files.** The user guide shows how to send and fetch files of any size, the Administration Guide how to prepare a server for many or large transfers, and the Sutra Design Guide how to design such a Sutra. The three chapters are linked to each other.
- **Wix does more, and was tried with a real shop.** The step now creates, changes and deletes products, creates, changes and cancels orders, records payments, reads abandoned carts, works with coupons, labels and images, deletes contacts, and calls any other part of the Wix API. Each has all its fields, and *More fields* for the rest. When an answer is lost, the step looks for what it made. If it cannot find it, it sends a product or a coupon again, because Wix refuses a second one. For an order or a payment it stops and tells you.

### Where the limits are

- **Missed start, skip** still makes a start that is up to 60 seconds late. Only after that is a start missed.
- **Sutras that run in memory** can lose a run. The due time is moved on when the run begins. If the engine stops after that, the run is gone and is not made again. Durable Sutras go on.
- **A request that is already on its way** to Google, Dropbox or a file server may still be carried out after the lock was lost, for example when the engine loses its database in that moment. Nothing new is sent after that. On the disk of the server, a workbook, PDF or copied file is written beside the old one, and takes its place only while the step still holds the lock.
- **Storage names of connections** count from the next step on. Change them while no step writes there: for a moment, steps with the old and the new name may not wait for each other.
- **SQLite** keeps the locks in the memory of the engine. That is enough for one engine. Several engines on one SQLite file need `SUTRA_FILE_LOCKS=shared`. With PostgreSQL the locks are shared by themselves.
- **Other programs** do not know these locks. *Overwrite* and *delete* take what is there at that moment, unless you fill in *Only if the version is*. After an unclear answer, only the version from before is touched again. Dropbox checks this itself. Google Drive, and *Restore version* in Dropbox, cannot, so there a moment remains between the look and the second request; the older versions stay in the history of the file.
- **Loops and a crash of the engine**: items finished since the last save are done again, which is up to about a second of work, or more when the results are large. With *Save finished rounds: After every round* it is at most the item that was running. Nothing can rule out this one item, because the other system and the database cannot save in the same moment. If it must not happen twice, let the other system recognise it, or set *If the engine stops during this step* to *Fail*.
- **Retries and lost answers**: retries are off unless you set them, and nothing changes that for services that answer a caller. If a service did its work and only the answer was lost, a further try can still do that one item twice. The design check now names steps with *Retries* that send an HTTP POST, an email or a Teams message, or add rows to a Google sheet.
- **A caller that tries again after an error 500**: a failed run frees its key, so the next call starts a new run from the first step. Steps that had already worked do so again. Use a *Duplicate key*, an own number or an `Idempotency-Key` in the steps that must not happen twice.
- **Wix, external order number and payment reference**: Wix itself does not refuse a second order or payment with the same one. SutraFlow therefore keeps a receipt in its database for 400 days, and no later run of any engine on that database makes it again. When a run ended unclear, later runs stop too, until you choose *Send again*. What Wix confirmed once is never sent again in this time: when Wix does not show it any more, or another order or payment has the same number, the step stops and names the id. Other programs, other SutraFlow installations, and orders without a number of your own are not covered.
- **Wix**: the older generation of the shop was tested with stand-ins only, because the real site has the newer one. Data collections need the CMS on the site, and the Wix plan limits how many items they hold. Blog articles were created, changed, planned and published on a real site; every article needs an *Author* there. Money is never taken or paid back: a payment is only recorded.

### Install and upgrade

Upgrade from 2.1.0 or later: unpack 2.4.0 in a folder of its own and run `bin/sutraflow upgrade` from there. Stop all engines of a cluster first. Four tables and two columns are added by themselves. If you come from 2.3.7 or earlier, read *Upgrading to 2.3.8* in the Administration Guide first, because of Google Drive uploads without a folder. If you come from a version before 2.3.6, also read *Upgrading to 2.3.6*.

**Look at your timers.** A start that is missed while all servers are off is now made once, when they are back. Set *Missed start* to *skip* where you do not want this. The first start of 2.4.0 itself misses nothing: intervals count from there.

**Look at steps that append CSV rows** with *Write a header row*. They used to repeat the column names with every write. Now they do not, and they fail when a row has a column that the file does not have. Files that already have repeated names are not cleaned.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

### Fixes in 2.4.0

| Seen | Cause | Now |
|---|---|---|
| With several engines, two runs that added to the same file, workbook or sheet at the same moment could lose a line, and two uploads could make two Google Drive files of one name | The lock of a file was in the memory of one engine | The engines share it through the database. Two engines wrote 100 rows into one workbook at once, and all arrived |
| Two connections to one SFTP server, FTP server or Dropbox account did not wait for each other | The lock went by the connection | It goes by the server or account and the path |
| Moving, copying or deleting a file did not wait for a step that was writing it | These steps had no lock | They lock both files, always in the same order |
| An engine whose clock was 20 seconds ahead took the lead from a healthy engine, and a running step could run twice | Each engine compared with the clock of its own machine | All use the time of the database. Tested with clocks 50 seconds apart |
| A timer that was due while the lead moved to another engine was skipped without a message | The due time was only in the memory of the leader | It is in the database, and the new leader makes the start |
| An interval began anew after every deployment and every restart | As above | It keeps its rhythm |
| A leader that stood still for a while could start a timer that the new leader had started already, or start an older version of the Sutra | It did not know that it was replaced | The start and the next due time are written together, and only by the engine that leads now, with the version that is deployed now |
| A timer whose start failed for a moment, for example because the database was busy, lost that start | The next time was set first | The start stays due and is tried again. When it lasts, the Admin Console shows it under *Engines* |
| A new value of a project variable in the schedule of a timer counted only after the next deployment | Timers were worked out again only then | They are worked out again when the project is saved |
| The check of a Sutra could warn about text that was typed for an operation no longer chosen (SF-239-01) | Five checks read all settings of a step | They read the settings that are shown |
| Dropbox: a file with Hindi, é, an emoji or another special letter in its name could not be uploaded or read | The name goes in a header, and a header takes only ASCII | It is written in the way Dropbox asks for, and arrives unchanged |
| Dropbox, *Append*: after any refusal of Dropbox the step made a new file, which could take the place of the old one | Every refusal counted as "no file yet" | Only "not found" does. The file is written only over the version that was read |
| Dropbox, *Overwrite* off: uploading the same content again counted as done | Dropbox sees no conflict in the same content unless it is asked to | The step says that the file is there |
| *Append* with *CSV from rows* (Write file, SFTP, FTP) wrote the column names again each time, and a row with another order of fields landed in the wrong columns | The new rows were made like a file of their own | The names are written once, and the values go under the names of the file |
| *Append* with UTF-16, or UTF-8 with BOM, put a second mark into the middle of the file, and broke UTF-16 text | The line break and the mark did not follow the encoding | One mark at the beginning, and a line break in the encoding of the file |
| Google Drive could overwrite `Report.csv` when `report.csv` was uploaded | The search of Google may also find names that are only alike | Only the file with exactly this name is overwritten |
| A download could replace a workbook at the moment another step added rows to it, and the rows were lost (SF-240-07) | Downloads did not take the lock of the file | Every step that saves a file on the server takes it: Google Drive, Dropbox, S3, Firebase, Telegram, WhatsApp, Jira, monday.com, Web page, urlscan, archives and release packages. New in these steps: *If the file is in use* |
| Dropbox: a large upload could be made twice when the line broke just as Dropbox stored the file (SF-240-08) | The step asked again, and Dropbox then stores the file a second time; or Dropbox refused, and the step uploaded anew | The step looks for the file before it asks again. If it cannot know, it fails and uploads nothing again, also in the next try. An *Append* is never added twice |
| Dropbox: a file, copy or folder could be made twice when a 503 came after Dropbox had done the work, and a move or delete that had worked could be reported as failed (SF-240-08A) | A 503 was taken for "nothing was done", and the request was sent again at once | The step looks first. If nothing is there, it asks again without a number in the name, so a late first request cannot leave a second file. If it cannot know, it says so and does nothing more |
| Google Drive: when the answer to an upload from content was lost and the step was tried again, *Append* could add the same text twice, and without *Overwrite* there could be two files | The next try did not know that the first had arrived | A new file gets its id from Google beforehand, and the step compares the checksum before it sends anything again, also in the next try. For a Google Doc or Sheet Google gives no id beforehand: there the step says that it is not clear, and sends nothing again |
| Dropbox: *delete* could remove, and *move* could take, a new file that another program had put at the same path after a request without a clear answer (SF-240-13). The same could happen in the next try of the step | The step asked again for whatever was at the path | The step notes before which file and version it means. If the answer stays away, it looks: when the file is gone, it is done; when the same version is still there, it asks again for that one only; when another one is there, it fails and touches nothing. *Restore version* looks in the same way |
| Dropbox and Google Drive: *Overwrite* (Google: also *Append*) could replace what another program had written after a request without a clear answer (SF-240-08B) | "The same content once more does no harm" was true only as long as nobody else wrote | The version from before is noted, and only that one is replaced again. Otherwise the step says that another content is there now |
| A step with *Retries* ran again although it had said that trying again could do harm, for example that another file is there now (SF-240-14). The next try then deleted or replaced that file | The engine lost this mark of the step on the way, so it counted the failure like any other | The engine keeps the mark: such a step fails at once, whatever *Retries* says, and the error output or the error handler takes over. A download that was given up for now is still tried again |
| Dropbox *delete* with *Only if the version is*: after a 503, the next request named the version that was there, and not the one you had entered (SF-240-15) | The careful second request was built from what the step had seen | When the file has another version than yours, the step fails before it sends anything |
| *Unpack archive* could replace a file that another step had just made, with *skip*, *fail* or *keep both* (SF-240-12) | Whether the file exists was looked at before the lock was held | It is decided while the lock is held, for every file and for every new name |
| Dropbox: a large upload could begin again without end (SF-240-09) | One counter served for everything, and each part that arrived set it back | Three uploads from the beginning at most, and only real progress sets the counter of faults back |
| *Append* with *CSV from rows* could put one value under two columns whose names differ only by spaces (SF-240-10) | The names were compared without these spaces | The step fails, names the column, and adds nothing |
| Dropbox: a version of another file could be saved when the connection may not read file details (SF-240-11) | The check needed these details | The answer of the download is checked before anything is kept |
| A picture with a Hindi or Japanese name became `image` in WordPress and `picture` in Shopify | Only English letters were kept | Letters of every language are kept |
| A step that runs for each item of a list failed at the fourth item, and *Retries* was on. The next try sent the first three items again, so a file, a sheet or another system had them twice (SF-240-22) | A further try began the loop at its first item | The finished items are kept with their results. A further try and *Resubmit* go on at the item that failed. After a crash of the engine, the loop goes on after the last save: the finished items are saved about once a second, or after each one with the new setting *Save finished rounds*. If the list is another one by then, the step stops and says so |
| With engines whose clocks differ, *Wait for callback* could end too early, and an approval could expire, be reminded or be passed on too early or too late (SF-240-23, SF-240-24) | These times were compared with the clock of one machine | They use the time of all engines. An address ends only when its time in the database is over, so more time given at the last moment counts |
| When a service asked to wait, an engine with a wrong clock waited too long or not at all (SF-240-25) | The wait was counted with the clock of that machine | Waits that a service asks for, and *Wait at most* of urlscan.io, Textract and YouTube, use the time of all engines. The day of LinkedIn and monday.com ends by their own clock |
| `sutra engines storage-names` without the names removed all storage names (SF-240-26) | A missing list was read as an empty one | The command asks for the list. `'[]'` removes all names |
| The measured time of a run could be negative or too long (SF-240-27) | Its end was read from another clock than its start | Both use the time of all engines |
| On Windows, a step that replaces a file failed now and then with *cannot be replaced*, above all with many runs on one file | A virus scanner or the search index has a new file open for a moment, and Windows refuses to replace it then | The step tries again for about two and a half seconds, and asks for its lock before every try |
| Sample *Try and catch with logs*: *Log stock problem* was sometimes cancelled | Two branches ran side by side, and the error handler stops the others when one fails | The steps run one after the other |
| Wix, an image from a web address: the step often failed with *image status failed (404)*, also for the main image of an article | Wix needs some seconds before it knows an image that it fetches | The step waits for it, for up to a minute |
| Wix, *Create article*: when the answer was lost, a retry could make the same article twice | Wix lists a new article only after some seconds, and the step looked once, among the last 50 | The step looks for it for about 20 seconds and never sends it a second time; it stops and tells what it has found (SF-240-28) |
| Wix, *Record a payment*: after a lost answer, a payment with the same reference but another amount was accepted | The amount was checked only at the start | The amount is checked each time Wix gives back a payment, also in its direct answer; a different one stops the step. What was sent first stays the expected amount (SF-240-31, 31A) |
| Wix, *Record a payment*: another payment with the same reference and amount could be taken for the own one when Wix confirmed a payment but did not show it yet | The search went by the reference, although Wix had named the id | The id is kept at once. From then on only that payment counts, and it is never sent again; when Wix does not show it, the step stops and names the id (SF-240-32) |
| Wix, images: a retry could upload the same image twice | The image of the earlier try counted as deleted at the first *404* | The step waits for it for up to a minute first (SF-240-29) |
| Wix, *Create article* with *publish now*: the article was published, but the output said `UNPUBLISHED` | Wix answers with the state before publishing | The step reads the article again. When Wix does not confirm it, the status is `PUBLISH_REQUESTED` and never *Published* (SF-240-30) |
| Wix, *Publish article* reported an article as published that does not exist | Wix answers such a request with yes | The step looks for the article first and fails when it is not there |
| Wix, *Find products*: a SKU that did not exist returned products all the same, and the right one could be the last | Wix finds every product that has one of the words | The product with exactly this SKU comes first, and the others must have all the words |

### 2.4.0 release gate

- Full suite in one run, with PostgreSQL and MySQL: 1529 results, 1512 passed, none failed, 17 skipped (they need servers of their own). The run includes the suites again on PGlite and the tests with a real browser.
- **Two and three engine processes on one PostgreSQL** with clocks 50 seconds apart: one leader, 100 rows into one workbook, the leader killed, and the next one frozen for 14 seconds. Every due time of a 5-second timer was started exactly once. A new version was deployed while the old leader was frozen, and only the new version started.
- **Pages** checked in a browser: the lock list, the storage names with a wrong entry, and the new settings in the designer.
- **An audit before the release** found six weak points in the new code (SF-240-01 to SF-240-06): an old leader and old versions of a Sutra, a lock that is lost during a write, a busy database, the account behind a Dropbox connection, the top folder of Google Drive, and *wait at most*. All six are corrected, with tests. A second audit found a rest in three of them: the plan of an old leader that stands still while it writes, a Dropbox answer without an account, and a slow note about waiting. These are corrected too. A third audit looked at the new Dropbox step and at appending, and found five more points (SF-240-07 to SF-240-11), also corrected with tests. A last look found two more (SF-240-08A and SF-240-12): a 503 after the work was done, and a file that comes while an archive is unpacked. Both are corrected, with tests. The last one looked at other programs that change a file in the moment of a lost answer (SF-240-13 and SF-240-08B). Both are corrected for Dropbox, and the second one also for Google Drive, where the audit had not looked. After that, the audit found that the engine did not listen to a step that forbids another try (SF-240-14), and that *delete* could forget the version you entered (SF-240-15). Both are corrected, and tested with whole Sutras that may try three more times.
- **Google, with a real account:** eight uploads of one name at once made one file, twelve added rows all arrived, and 23 names with letters of many languages, quotes, `\`, `/` and spaces at the ends came back unchanged.
- **Dropbox, with a real account:** about 100 checks of all 16 operations, twice. Dropbox took 19 of 21 unusual names. It refuses `\` and a space at the end, and changing only the capital letters of a name.
- **Lost answers, with the real Dropbox and the real Google Drive:** a relay let the service store the file, and then dropped the answer or gave a 503 instead. This showed that Dropbox stores a finished upload again when it is asked twice. Now there is one file in every way of writing, small or large, and added text comes once. The same holds for copy, move, new folder and delete in Dropbox.
- **Large files, with the real Google Drive and Dropbox:** a file of 200 MB and six files of 40 MB at once went up and came back byte for byte, with at most 100 MB more memory. Four uploads to one name made one file. A video of 1.8 GB was stopped after one minute, and continued at 423 MB in Google Drive and at 280 MB in Dropbox. It came back byte for byte from both. So did a zip of 1.8 GB (Google Drive) and a zip of 61 videos (Dropbox).
- The 24-hour soak is still to come.

## Earlier release: 2.3.9

SutraFlow 2.3.9 is a small release. New steps start clean, without example rules or variables that nobody asked for. Checks read only the settings that a step shows. And dates in Joomla work in every usual form.

### In short

- **Map data** starts empty.
- **No variable is chosen for you.** *Server file* (Telegram, WhatsApp, Google Drive) and *Queue / topic name* (message brokers) start empty, are marked *Required*, and show an example in grey. Once you use a variable, the check tells you when it is not defined.
- **Fewer false warnings.** A setting that the chosen operation does not show is no longer checked. Before, this could keep a deployed Sutra stopped.
- **Joomla**: *Publish from* and *Publish until* take a date with or without a time, and with a time zone.
- **Mailchimp**: the result says whether a contact is a VIP.
- No new npm packages were needed.

### Install and upgrade

Upgrade from 2.1.0 or later: unpack 2.3.9 in a folder of its own and run `bin/sutraflow upgrade` from there. Tables do not change after 2.3.6. If you come from 2.3.7 or earlier, read *Upgrading to 2.3.8* in the Administration Guide first, because of Google Drive uploads without a folder. If you come from a version before 2.3.6, also read *Upgrading to 2.3.6*.

Your steps stay as they are. A *Map data* step made before 2.3.9 may still hold the example rule `orderId`: remove it in the *Input* tab if you do not need it.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

### Fixes in 2.3.9

| Seen | Cause | Now |
|---|---|---|
| A Telegram, WhatsApp or Google Drive step warned "project variable DOWNLOADS is not defined" although it saved no file. A deployed release with such a step stayed stopped until the variable was added | A step keeps a value for every setting, and the checks also read those that its operation hides | The check of the Sutra, the mark in the designer and the check before a start read only the settings that are shown |
| A new step for files or messages asked for the variable `DOWNLOADS` or `ORDERS_QUEUE`, which nobody had chosen | The example was the starting value | The setting starts empty and is marked *Required*. The example is shown in grey |
| The check of a new *Map data* step warned about `input.orderId`, and the result had an `orderId` when the input had one | The step started with an example rule | It starts empty |
| A Joomla step with *Publish from* or *Publish until* failed with "Internal server error" when the date was written like `2027-01-05T10:00:00Z` | Joomla takes only `2027-01-05 10:00:00` | Every usual form is turned into that one, in UTC. What is no date is refused with the name of the setting, and nothing is changed |
| The result of a Mailchimp step did not say whether a contact is a VIP | The field was missing | The result has `vip` |

### 2.3.9 release gate

- Full suite, with PostgreSQL and MySQL: 1501 results, 1484 passed, 17 skipped (they need servers of their own), none failed.
- **Joomla**: 19 checks on a real site, with eight ways to write a date, updates and wrong dates.
- **The settings that were new in 2.3.8** were tried with the real services: Google Calendar, GitHub, WooCommerce, YouTube (search), Amazon S3, email, Mailchimp, urlscan, WordPress, Shopify, Telegram and Slack. Not tried for want of an account or an approval: Discord, Dropbox, Microsoft, Twitch, Wix, LinkedIn, X and ntfy.
- **Google Drive**: the correction of 2.3.8 was tried with a real account. An upload without a folder left the file of the same name in another folder alone.
- The 24-hour soak is still to come.

## Earlier release: 2.3.8

SutraFlow 2.3.8 shows every setting and every result field of the connectors in the designer, and marks what has to be filled. It also corrects a Google Drive upload that could change a file in the wrong folder.

**Do you upload to Google Drive with an empty *Folder id*? Then upgrade soon**, or enter the folder in those steps now.

### In short

- **Google Drive**: an upload without a folder goes to the top of My Drive, and never touches a file of the same name in another folder.
- **Required**: a setting that must be filled has the word *Required*, in steps and in connections. An empty one stops the step before anything is sent, and the message names it.
- **About 60 new settings** in the connectors, such as storage class and caching for cloud storage, or repeats and reminders for calendars.
- **More fields (JSON)** takes any other field of a service. It only adds: it cannot replace what the step sets itself.
- **Results**: the output of every connector lists the fields that the service gives, so you can drag them into the next step.
- **Shopify**: *Mark as paid* for an order that waits for its payment. `paidNow`, `paidBefore` and `unclear` say how it went.
- **AI**: *Automatic* with Ollama takes the first model that can answer.
- No new npm packages were needed.

### Install and upgrade

Upgrade from 2.1.0 or later: unpack 2.3.8 in a folder of its own and run `bin/sutraflow upgrade` from there. Tables do not change after 2.3.6. If you come from a version before 2.3.6, read *Upgrading to 2.3.6* in the Administration Guide first, because formulas became strict there.

Look at two kinds of steps:

- **Google Drive uploads without a *Folder id*.** If such a step updated a file in some folder until now, it makes a new file at the top of My Drive after the upgrade. Enter the id of the folder in the step.
- **WooCommerce, *Update an order*.** A step that already holds an address or a customer note in its settings now sends it to the shop.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

### Fixes in 2.3.8

| Seen | Cause | Now |
|---|---|---|
| An upload to Google Drive without a *Folder id* could overwrite, or add to, a file of the same name in another folder (also in 2.3.7) | Without a folder, the step looked for the file everywhere the account can look, although a new file goes to the top of My Drive | It looks only at the top of My Drive, and writes there. Uploads with a folder were never affected |
| Google Sheets *clear* without a range emptied the first sheet | An empty range counted as the whole sheet | The step stops and says that the range is not set |
| An empty file id, path, title, branch, emoji, date or chat message was sent to Google Drive, Dropbox, GitHub, SharePoint, YouTube, Slack or Twitch, and the answer was hard to understand | The step did not check the setting | It stops before it sends anything and names the setting |
| Dropbox listed only the first part of a long folder | The step did not ask for the rest | It reads to the end, up to *At most*, and `more` says whether there is more |
| The Ollama samples failed on a new server | They named a model that was not there | They take the first model that can answer |
| *Automatic* could choose a model that only makes embeddings | The first model of the list was taken | Such models are left out |
| A broker, server or database that cannot be reached gave only `AggregateError` | Node.js puts the reasons inside the error | The message gives the address and the reason |
| WooCommerce ignored `set_paid` for an order on hold | The shop does so for bank transfers | The help and the guide say to change the status to *processing* |
| The designer said that a setting is required although the step did not show it, such as *Video file* of YouTube | It looked only at the nearest condition of a setting | A setting counts only while it is shown |
| Two uploads of one server file to Google Drive at the same moment could make two files of one name | Only uploads from content waited for each other | Both wait, for each folder and name, within one engine, also with two connections to the same folder |
| With *Automatic*, a renamed embedding model of Ollama could be chosen | Only the name was looked at | What Ollama says about the model counts; the name only with an older Ollama |

### 2.3.8 release gate

- Full suite, with PostgreSQL and MySQL: 1491 results, 1474 passed, 17 skipped (they need servers of their own), none failed.
- **Google Drive**: a test showed the wrong file being changed before the correction. It is left alone now: from content, from a server file and with *Append*, with full and with restricted access. Four uploads at the same moment through two connections made one file.
- **Settings and results of the connectors**: tested with stand-ins that record what is sent. The new settings were not yet tried with the real services.
- **Several engines**: a limit of 1 on a connection was tested with two engines. The lock for files works within one engine; the guide says what to do with several.
- The 24-hour soak is still to come.

## Earlier release: 2.3.7

SutraFlow 2.3.7 updates the WebSocket library `ws` from 8.23.1 to 8.23.4, addressing four high-severity denial-of-service vulnerabilities. **Administrators should upgrade all exposed gateways and engines promptly.** 2.3.7 also lets people write conditions in words.

### In short

- **Security**: the libraries for WebSockets and for serving files are updated. `npm audit` finds no known weakness.
- **`if ... then ... else ...`** in formulas, also with `else if`. It is the same as `if()` and `when()`, and every existing formula stays as it is.
- **Expression Builder**: *If then else* in the group *Conditions*. *Else if* works in all three forms.
- *Sample: Functions* shows the new form.
- No new npm packages were needed.

### Install and upgrade

Upgrade from 2.1.0 or later: unpack 2.3.7 in a folder of its own and run `bin/sutraflow upgrade` from there. Tables and settings do not change after 2.3.6. If you come from a version before 2.3.6, read *Upgrading to 2.3.6* in the Administration Guide first, because formulas became strict there.

**In a cluster, upgrade all engines before anyone uses `if ... then ... else`.** An older version cannot read it.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

### Fixes in 2.3.7

| Seen | Cause | Now |
|---|---|---|
| The other side of a WebSocket connection could fill the memory of an engine, or crash its process | Two weaknesses in the library `ws`, fixed in 8.23.2: GHSA-rx28-c24h-x234 (CVE-2026-162253) and GHSA-w7p6-25gg-jppr (CVE-2026-162252). SutraFlow 2.3.6 has `ws` 8.23.1, and earlier versions have it or an older one | `ws` 8.23.4 |
| The other side of a WebSocket connection could block an engine for seconds with many tiny pieces, or overload it with compressed messages | Two more weaknesses in `ws`, fixed only in 8.23.4: GHSA-25qv-j4h4-x525 (CVE-2026-162251) and GHSA-8862-65x6-997w (CVE-2026-162250) | `ws` 8.23.4 |
| `npm audit` named four moderate weaknesses in the libraries that find the files of the web pages | `glob` 14.0.7, `minimatch` 11.0.10 and a part of it | `glob` 15.0.20 and `minimatch` 11.0.31 |
| `if (...) then 'a' else 'b'` ended with *Unexpected "then"* | Only the form with brackets and commas was known | Both forms work |

### 2.3.7 release gate

- Full suite, with PostgreSQL and MySQL: 1461 results, 1444 passed, 17 skipped (they need servers of their own), none failed.
- **Conditions**: `when()`, `if()`, `if ... then ... else`, *else if* and nested conditions gave the same value or the same message in 27,931 formulas, with 31 kinds of values as condition and as result. Mapping, For-Each, connections, step fields and real runs, durable and in memory, were tested with all forms, and the Expression Builder in a real browser.
- **Libraries**: all 496 installed packages have the version that is recorded, and `npm audit` finds nothing.
- **Real servers** were tested with 2.3.6. Their steps did not change.
- The 24-hour soak is still to come.

## Earlier release: 2.3.6

2.3.6 lets people build formulas by clicking and dragging, adds up columns, and stops with a clear message where a formula used to give a wrong number. It also keeps the database small.

### In short

- **Expression Builder**: a window for every formula, with the data, the functions, the formula in readable words, its live result with your test data, and checks. Nothing changes before *Apply*.
- **Column functions** for rows of Excel, CSV, JSON and databases: Sum, Average, Count, Count all, Count empty, Count different, Max and Min, also with a condition, as SUMIF and COUNTIF do in Excel.
- **`when()`**: if, else if and else in one formula.
- **Check data**: `is-integer`, `is-date`, `is-null`, `parse-number` for amounts such as `1.234,50`, and `try-number`.
- **Strict numbers**: a text that is not a number, a misspelled column, a division by zero and two currencies in one total are errors that name the row.
- **Exact decimals**: `0.1 + 0.2` is 0.3.
- **Fast on a small server**: totals of the same column share one reading. On a server with one processor and 1 GB, eight totals of 100,000 rows took about 10 ms, and four with a condition about 60 ms.
- **Clean up runs** and **Database size** in the Admin Console under Engines, and as `sutra runs cleanup` and `sutra engines database`.
- **Samples**: new *Order totals* and *Delivery dates*; *Sample: Functions* also shows the new functions.
- No new npm packages were needed.

### Install and upgrade

Upgrade from 2.1.0 or later: unpack 2.3.6 in a folder of its own and run `bin/sutraflow upgrade` from there. **Tables change**: one column and one index are added.

**Test your most important Sutras after the upgrade.** The strict rules hold for existing Sutras too. A formula that gave a wrong number without a word may now stop with an error. The Administration Guide lists what changes under *Upgrading to 2.3.6*.

**In a cluster, upgrade all engines together.**

**Step data in history** with *none* or *errors only* now also clears older runs. Such runs cannot run again.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

### Fixes in 2.3.6

| Seen | Cause | Now |
|---|---|---|
| `sum(rows, 'Amount')` gave a total that was too small when a cell held a word, and 0 for a misspelled column | Values that are not numbers were left out silently | An error with the row, the column and the value, or with the names of the columns |
| `min(rows, 'Amount')` and `max(rows, 'Amount')` never gave a number, and with 200,000 values the step failed | They did not know columns, and took all values at once | They take a column, and read one value after the other |
| `number('1.234,50')` gave 1.2345 | Every comma was taken away | An error that names `parse-number` |
| `round('abc')`, `'abc' + 1` and `1 / 0` gave *not a number* or *Infinity* | Nothing checked the values | An error |
| `0.1 + 0.2` was 0.30000000000000004, and `round(1.005, 2)` was 1 | The computer stores decimals in binary form | 0.3 and 1.01 |
| `null < 5` was true, and an average of no values was 0 | Null counted as 0 | False, and null |
| `₹100` and `$5` in one column added up to 105 | The signs were ignored | An error; make one total for each currency |
| `sum(rows, 'Unit.Price')` was 0 | The dot was read as a path | The name is tried as it is written first |
| `format-number` wrote `125,450.00` for the pattern `#,##,##0.00` | Only groups of three were known | `1,25,450.00` |
| An order could go the way of *Otherwise* although a condition on another line had failed with an error | A condition with an error counted as "not true" | The run stops and names the step and the line |
| A number field of a step, filled from data or a property: a word, or an amount such as `1,200`, was silently replaced by the default or by 0. *Counter* did not count | The text was turned into *not a number* before the step saw it | `1,200` is read, a word is an error that names the field, and an empty value takes the default as before |
| Charts showed `₹1,200` as 0, and left wrong cells out without a word. With very many rows, the smallest and largest value failed | Only plain digits were read, and all values were taken at once | Amounts are read as in formulas. The step warns how many cells could not be read, and where the first one is |
| An open alert was closed when its check failed | A failed check counted as "all clear" | The alert stays open and says that it could not be checked |
| *Step data in history* on *none* or *errors only*: the data of the steps was still in the database | Only one of several copies was cleared | All copies are cleared when the run has ended, also of older runs |
| *Run again from the failed step* started the step with an empty input when the data had not been kept | Nothing checked for it | It is refused, with the reason |
| *Step data in history* on *none*: the message and details of an approval, the answer to *Ask a person*, the answer of a callback of a failed run, and what an upload kept while it waited were still in the database | They are stored apart from the data of the steps | They are cleared too. Who decided an approval, when, and the comment stay |
| `round(1234567890123456, 0)` gave 1234567890123460, and `format-number` wrote the same wrong digits | Every number was first cut to 15 digits | Whole numbers stay exact, up to 9,007,199,254,740,991 |
| `{input.date} > current-date()` gave a wrong answer for 31/12/2026, for a word, and for a date value from a database or Excel | Dates were compared letter by letter, as texts | Dates are compared as dates, also with different time zones. A text that is no date is an error that names `parse-date` |
| `date('01/02/2026')` gave 2026-01-01 in India, and `date('Feb 1, 2026')` the day before | The month was read first, and the day began at midnight of the server but was written in UTC | 01/02/2026 is an error that names `parse-date`. A day without a time stays the day it is, in every time zone. The same holds for the `date` pipe, *Wait until* and dates in charts |
| `date('Feb 30, 2026')` gave 2 March, and 2026/02/30 too | Only days written like 2026-02-30 were checked. For other forms the day ran over into the next month | An error in every form |
| A time zone such as +99:00 was accepted when dates were compared, and by `parse-date` and `is-date` with a format | The time zone was not checked | An error |
| `flatten(rows, 'Order.Lines')` gave an empty list | The lines were looked for only under a column with exactly that name | Lines inside an object are found, and so is a column with a dot in its name |
| `sum(rows, 'Order.Nr')` with a misspelled name gave 0 when one row had an empty *Order* | The empty value counted as proof that the column exists | An error that names the columns inside *Order*. Only when *Order* is empty in every row is there no error, because nothing shows what it holds |
| *Step data in history*: when the database was away for a moment, a part of the data could stay for good, a calling Sutra got no answer, and waiting runs did not start | The data was cleared in several parts, and the run was marked as cleared after the first | All parts are cleared together or not at all, and tried again. The end of the run no longer depends on it. One run that cannot be cleared does not stop the others |
| Deleting a run left the decisions of its approvals in the database | They are stored apart from the run | They are deleted with it, also the ones left by older versions. The audit log keeps who decided and when |
| A message passed the check of its schema although a required date, number or yes/no was empty | An empty value was not checked | An error. An optional field may be empty, and so may a required text |
| A date field of a schema accepted 2026-02-30, and an Excel file turned the time 10:75 into 11:15 and month 13 into January | Only the form of the text was checked | The schema check reports the date, and Excel keeps such a value as text |
| One month after 31 January was 3 March | The day was kept and ran over into the next month | 28 February, or 29 in a leap year, as in Excel and SQL. **Check your formulas with `add-to-date` if you relied on it** |
| A time in seconds, or a quantity, became a day in January 1970 | Every number was taken as milliseconds | An error. For seconds it names `from-timestamp` |
| `'Asha' = true` and `'no' = true` were true | Every text that is not empty counted as true | Only true, yes, y and 1 are true; false, no, n, 0 and an empty text are false |
| `flatten(rows, 'Lnies')` gave an empty list, `merge` left texts and lists out, and `count-filled(rows, name)` with an empty name counted the rows | The wrong value was passed over | An error that says what is wrong |
| `concat('On ', date)` wrote a date value with quotes around it | It was written the way JSON does | It is written without them |
| After a failed run was deleted, the saved progress of its AI agent stayed in the database | The table was forgotten | It is deleted too |
| XML: a list with an empty value in the middle was written with the empty one first | The XML writer groups them | The order stays |
| SQLite and MySQL: a query with a parameter whose field was missing failed, but not with PostgreSQL | The drivers treat a missing value differently | It is NULL with every database |
| Designer: a quick drag of a field or function was refused now and then | The drop was allowed only after the mouse had rested on the field | It is accepted at once |
| Designer: Ctrl+Z after inserting a function could leave a broken formula | The text was set past the browser's own undo | It takes back the insertion |

### 2.3.6 release gate

- Full suite, with PostgreSQL and MySQL: 1440 results, 1423 passed, 17 skipped (they need servers of their own), none failed. The count of samples in the README was corrected after the run, and its test repeated with the documentation tests.
- **Compatibility check** before the release: 1,729 formulas of 316 Sutras on three servers were read, and nothing was changed there. Of these, 348 had data of recorded runs. The old and the new rules gave the same result for all of them. For the other 1,381 there was no complete data, so their result is not known.
- **Browser**: the Expression Builder with mouse, drag, keyboard, light and dark, and at 420 pixels; undo and redo; both sample Sutras; *Clean up runs* and *Database size*.
- **All 183 Sutras of the samples** were run by 2.3.6, and those of 2.3.5 by both versions, with the same data and without outside accounts. 177 of the 179 that could be compared gave the same result in every step; 77 of all stop at a step that needs an outside account or server, in both versions. *Functions* differs because it has new lines, and one sample shows another row number.
- **Every function** was called with odd values in every place (18,000 calls): each gives a value, null or a clear message.
- **Real servers**, tests that the full suite skips: RabbitMQ (15), ActiveMQ (15), Kafka (11), MQTT (6), MongoDB Atlas (10), remote PostgreSQL and MySQL (6), message fields and selectors (14), and RabbitMQ and ActiveMQ over REST (3): all passed. Kafka over REST was not run.
- **Small server** (1 processor, 1 GB): the total of 100,000 database rows took 0.02 seconds in the query and 1.3 seconds with all rows in memory.
- **Not tested with the real service** in this release: online services such as Shopify, WooCommerce and Google. Their steps did not change.
- The 24-hour soak is still to come.

## Earlier release: 2.3.5

2.3.5 looks after the pictures of your products in Shopify and WooCommerce: it adds only what is missing, replaces a whole gallery, gives a size or colour its own picture, and never guesses after a lost answer.

### In short

- **WooCommerce, pictures**: *create product* and *update product* have a field *Pictures*, with the same list as the Shopify step.
- **When it has pictures**: leave them, add the missing ones, or replace all. A picture that is there is known by its address or its file name. Replacing needs a tick of its own, because it removes pictures.
- **Pictures for sizes and colours**: a row with `sku` also gives that variation its picture.
- **Up to 250 pictures** for one product, instead of 20. When the step breaks off, the next try goes on with the picture that is missing.
- **One step at a time** changes the pictures of a product, also when several engines run.
- **Web page, wait with a limit**: `wait .price 5000`, or `=browser-wait({trigger.waitFor}, 5000)`, waits for any element, but at most so long.
- No new npm packages were needed.

### Install and upgrade

Upgrade from 2.1.0 or later: unpack 2.3.5 in a folder of its own and run `bin/sutraflow upgrade` from there. No table changes since 2.3.4.

**In a cluster, upgrade all engines** before you deploy a Sutra that uses the new fields.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

**Changed names**: in the Shopify step, *Add pictures* is now *When it has pictures*. *Only when it has none yet* is now *Leave them*, and *Always* is *Add all again*. Your Sutras keep their choice.

### Fixes in 2.3.5

| Seen | Cause | Now |
|---|---|---|
| Shopify, *update product*: when the answer to a picture was lost and somebody else added one with the same text at the same moment, the step could report on the wrong picture | It chose the picture nearest in time | Only a new picture with the right name counts. When two fit, the step stops, sends nothing again and says what to look at |
| Shopify, *update product* with *Always*: a picture could be there twice when its mark and the answer were both lost | The step took the missing mark for a picture that never arrived | When a new picture could be its own, it stops instead of sending again |
| Shopify: a product with 3 of its 5 pictures stayed without the other two, or got all five again | There were only the choices none and all | *Add the missing ones* |
| Shopify: more than 20 pictures stopped the step | The limit was 20 for one product | The limit is 250 |
| Release packages built on a developer's computer contained the file `deploy/laragon/sutraflow.env` with the settings of that computer. The packages on GitHub never had it | The builder took every file of the folder | It is left out |
| *Web page*, *Before reading*: the list showed two kinds of `wait` without saying how they differ, and only with a price | The help was too short | The list and the guide say what each one does, and that any element works |
| *Web page*, *Before reading*: `wait {{trigger.waitFor}` with a brace too few looked right in the designer, and failed only in the run | Nothing checked the braces of a line | The preview and the step show what is missing |
| *Publish message* to a RabbitMQ queue that does not exist: of two messages sent at the same moment with the same message ID, one could be reported as done although it was lost | Returned messages were told apart only by their ID | Each returned message is counted, and its content is compared too. Every one of them gives an error |

### 2.3.5 release gate

- Full suite, with PostgreSQL and MySQL: 1355 results, 1338 passed, 17 skipped (they need servers of their own), none failed.
- **Real servers**, tests that the full suite skips: RabbitMQ (15), ActiveMQ (15), Kafka (11), MQTT (6), MongoDB Atlas (10), remote PostgreSQL and MySQL (6), message fields and selectors (14), and RabbitMQ and ActiveMQ over REST (3): all passed. Kafka over REST was not run.
- **Shopify** was tried with a real shop: adding the missing ones, by what was kept and by file name; replacing with the same picture staying the same one, and variations and prices untouched; a picture for a variation; 25 pictures in one step; and answers that were cut off before and after the shop had the request.
- **WooCommerce** was tried with a real shop (11.4.1): creating with pictures, adding the missing ones, replacing, pictures for a variation in both ways, and an address without a picture.
- **Not tested with the real service**: two pictures that fit after a lost answer (stand-in only), and the lock with two engines (two steps on one engine only).
- **Known limit**: *Replace all* in Shopify, and every change of pictures in WooCommerce, sends the whole list. A picture that another app or a person adds in the same second can be lost.
- The 24-hour soak is still to come.

## Earlier release: 2.3.4

2.3.4 makes loops, retries and lost answers safe: each item keeps its own values, and a step that is tried again continues where it stopped. It also lets you change single rows in Google Sheets.

- **Loops keep their items apart.** In a *For each* with several items at once, each item now sees its own values in every step, also after a *Merge* or an *If*. Orders, refunds, events, posts and documents made in a loop are no longer taken for repetitions of each other.
- **A repeated step continues its work.** The steps named here remember what they have done. When one is tried again after a failure or a lost answer, it completes what it had begun, instead of making it a second time. When it cannot know whether a change was made, it stops and says what to check. This holds for products and pictures in Shopify, orders and products in WooCommerce, articles, pictures, data and stock in Wix, and uploaded videos in YouTube.
- **Google Sheets, single rows**: find, update, add or update, insert and delete rows, delete all rows, and list, add, rename or delete tabs. The guide has an example with pictures.
- **YouTube, complete**: replies, held comments, listing, replacing, reading and translating captions, changing and deleting playlists, deleting own comments, and reports by city, operating system, playback location, age, gender, sharing service and audience retention. Lists go on over all pages, up to 1000 entries.
- **Product descriptions**: products from WooCommerce and Shopify now come with their description and short description.
- No new npm packages were needed.

### Install and upgrade, 2.3.4

Upgrade from 2.1.0 or later: unpack 2.3.4 in a folder of its own and run `bin/sutraflow upgrade` from there. **Tables change**: the upgrade adds columns and one table.

**In a cluster, upgrade all engines together.** An engine of an older version does not keep the items of a loop apart.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

### Fixes in 2.3.4

| Seen | Cause | Now |
|---|---|---|
| For each with several items at once: a step used values of another item | The results of the steps were kept once for the run, not for each item | They are kept for each item. After *done*, the values of the last item are there, as before |
| Merge, or a branch that an *If* did not take, inside a For each: items were mixed or waited for the wrong ones | Both were counted for the whole run | They are counted for each item. The same holds for a file that is read in batches |
| In a loop, only the first item made an order, a refund, a stock change, a document, an event or a post (Shopify, Firestore, Google Calendar, X), and Textract could give the result of another item | The key that prevents a second one did not contain the item | Each item has a key of its own. A repeated batch keeps the key of its content |
| A line that leads back to an earlier step: the second round counted as a repetition of the first | The key did not contain the round | Each round counts for itself |
| For each inside For each, many levels deep: items could share values without a message | The name of the item became too long and was dropped | There is room for about twice as many levels. After that, the run stops and says why |
| *Wait for callback* in a loop: an answer could reach another item | The waiting step was found by the run only | Each item has its own |
| AI agent in a loop: the items shared one conversation | The state was kept for the run | Each item has its own |
| Shopify, *create product*: a second product when the step was tried again after a failure in the middle or a lost answer | The step did not remember what it had made | It remembers, and completes that product |
| Shopify, pictures: two updates of one product at the same time counted each other's pictures | The step counted all new pictures of the product | Each step follows only the pictures it sent |
| WooCommerce: a second order or product after a lost answer | The step could not know whether the first had arrived | Each new one has a mark. The next try looks for it |
| Shopify, *update product*: when the answer to a picture was lost while something else added pictures to the same product, the step could take those for its own, or never send its own | It counted every picture that had come since | The step adds a mark of its own to the product in the same request as its pictures, and looks for it afterwards. Then it removes the mark. Customers never see it |
| Shopify, *update product* with *Add pictures: always*: a picture could be added twice when its mark failed and the answer was lost as well | The mark went only with the pictures, so nobody noticed that it was missing | The mark is made first. When the shop does not take it, no picture is sent |
| Shopify, *update product*: after a lost answer, the step could report the state of a picture with the same text that something else had added | It took the first one with this text | It takes the one that came at the moment of its mark |
| *AI agent*: with a slow model, the agent ran much longer than *Maximum time* | The time was checked only between two calls to the model | A call that is still running when the time is over is ended, and the agent leaves through *limit reached*. This also holds for the knowledge base, the tools of an MCP server and the summary of the memory. A Sutra used as a tool still runs to its end |
| Chat page of an agent: earlier messages vanished, and the agent had forgotten them | A second message sent with Enter before the first answer started a conversation of its own | The next message waits in the box until the answer is there |
| YouTube and Google Drive: a large upload began again from zero after a broken connection, and a broken download failed | The file was sent in one piece, and the step did not ask how much had arrived | After a broken connection, in the next try and after a restart, large files go on where they stopped. *Part size* sets the most that one request carries; 0 is automatic. A download gets its name when it is complete. The Drive step may take 6 hours instead of 30 minutes |
| Google Drive, *download* to a server file: when somebody replaced the file with one of the same size while a broken download went on, the result could be a mixture of both | The version was checked at the start of a try, but not again before going on | Google Drive is asked again before each going on, and a new version is fetched from its beginning. The complete file has to fit the checksum of Google Drive |
| YouTube and Google Drive: a 1.9 GB video went at 0.2 MB a second on a line that could do over 2 | The file was handed to the connection in pieces of 64 KB, and each waited for the one before | Pieces of 4 MB, sent so that memory stays small (3 GB with a peak of 368 MB for the whole server). The project log says every half minute how far the upload is |
| YouTube: the next step began before the video could be watched | The step ended with the upload | New setting *Wait until processed*. The run waits as saved state |
| Ollama: AI steps with models that think, such as qwen3, took minutes, or gave an empty answer | The model thought before every answer, and could use all its output tokens for that | New setting *Thinking* on the AI provider. Steps with the effort *low* no longer think. When the tokens were used up by thinking, the step says so |
| Wix: a scheduled article, its picture, new data or an added stock could be made twice when the step was tried again | The step began from the start | It continues where it stopped. When it cannot know whether Wix made a change, it stops and says what to check |
| YouTube, *upload video*: the video was uploaded again when only adding it to the playlist had failed | The step began from the start | The video is uploaded once |
| YouTube, *update video*: changing the title also switched off embedding and the public numbers, and set back the licence | YouTube sets back what a change leaves out | They stay as they are |
| YouTube, *analytics report* by month failed: "Date range … does not align" | Google takes only the first day of a month there | The step asks for whole months |
| YouTube, *analytics report* by device or traffic source always failed with "not supported" | The suggested metrics include some that Google does not allow there | The step leaves those out and names them |
| YouTube: lists ended after 50 entries without saying so | Only one page was read | All pages are read, and `more` says when there are further entries |
| YouTube, *my videos*: private and new videos could be missing | The step used the search, which is late and limited to 100 a day | It reads the list of uploads |
| YouTube, *search*: titles contained codes such as `&#39;` instead of an apostrophe | Only the search answers with web code | The titles have their real signs |
| YouTube: a title such as "SutraFlow 2.2.10" lost its last number | It was taken for the ending of a file | Only endings of video files are removed |
| YouTube: a long description in Hindi or another script was refused | YouTube counts bytes, the step counted letters | The text is cut at the limit of YouTube |
| YouTube: error messages contained web code, and did not name the video that a playlist refused | The text was passed on as it came | Only the words are shown, with the video and what was done before it |
| Append in Write file, SFTP, FTP, Google Drive and Dropbox: lines were lost when several items wrote at once | Each read the file, added its line and wrote it back | On one engine they write one after the other |
| Google Sheets: the column names were written more than once when several items wrote to an empty tab | Each item found the tab empty | One after the other, on one engine |
| Set Local Variable with a *Record ID*: fields were lost when several lanes wrote the same record | Each wrote the whole record | Only the given fields change |
| Counter: two engines could give the same number | Reading and adding were two steps | Each call gets a number of its own |
| WooCommerce with plain links: a change that was the first call failed with 405 | The step tried the other form of the address with the change itself | It finds the right address with a read. A change is never sent twice |
| Web page: *Before reading* understands words such as `wait` and `click`, but neither the designer nor the guide listed them | They were only in the short help under the field | The panel beside the field begins with *Actions*. A click adds one as a line, and a value dropped on an empty line becomes `wait {{…}}` (before, a formula that the step refused). When the step finds nothing and was not told to wait, its log says so. The guide has a table of all of them, explains the functions with examples, and shows the difference to the activity *Wait* |
| Web page: a formula in *Before reading* always failed | The step read the formula itself as if it were an action | Formulas work. New functions under *Web page*: `browser-wait`, `browser-click`, `browser-type`, `browser-choose`, `browser-press` and `browser-scroll`. They work only in this field; the designer shows an error elsewhere. A text in quotes that only names one of them is allowed |
| Wait: a variable in *Wait (milliseconds)*, such as `{{gv.PAUSE}}`, did not wait at all | The step read the text of the variable instead of its value | The value is used |
| WooCommerce and Shopify: products came without a description | The step did not pass it on | `description` and `shortDescription` are there |
| RabbitMQ, *Publish message* to a queue that does not exist reported success, and the message was lost | The broker drops such a message without an error | The step fails and names the queue. For an exchange of your own without a matching queue, the log has a warning |

### 2.3.4 release gate

- Full suite, with PostgreSQL and MySQL: 1345 results, 1328 passed, 17 skipped (they need servers of their own), none failed. One of them runs every example of the function reference for *Web page* in a real browser.
- **Shopify** was tried with a real shop: a product whose creation failed in the middle and was tried again (one product), two updates with pictures at the same time, and orders made in a loop. An answer to a picture was cut off after the shop had it: the picture is there once. That the picture never reached the shop was tried only against a stand-in. **WooCommerce** was tried with a real local shop; a lost answer was tried against a stand-in.
- **AI steps** were run with real models. With Gemini: prompt, classify, router, extract, summarize, translate, sentiment, knowledge, and an agent with knowledge and memory. With `qwen3.5:4b` and `phi4-mini` on Ollama: agents in a loop, an agent with a tool, and the time limit. A published agent was used through its chat page, an MCP client, the OpenAI-compatible API and A2A. It handed over to two other agents and to a person, and one of them used a public MCP server.
- **Google Sheets**: every new operation was run with a real sheet. Firestore and MongoDB were run in loops with real databases.
- **Brokers**: ActiveMQ, RabbitMQ, Kafka and MQTT were tested with real brokers.
- **YouTube** was tried with a real channel for the first time: every operation, all 17 kinds of report, and the trigger, which a real comment and a new public video started once each. Comments of other people held for review were not tried. A video of 1.9 GB was uploaded to it at about 10 MB a second; the server was restarted in the middle, and the upload went on at 46%.
- **Not tested with the real service**: Wix (stand-ins only); several items appending at once over SFTP, Drive or Dropbox; Counter with two engines; Kafka with several partitions.
- **Known limit**: chat messages, email, Jira, GitHub, monday.com, LinkedIn, Facebook, WordPress and Joomla have no such protection yet. They can send twice when *Retries on failure* is on and an answer is lost.
- The 24-hour soak is still to come.

## Earlier release: 2.3.3

2.3.3 brings pictures into your Shopify products, and it reaches WooCommerce, WordPress and Joomla sites with and without https.

- **Shopify, pictures**: *create product* and *update product* add up to 20 pictures: from a web address, from a file on the server, or from a shop that Shopify cannot reach. When a product is changed, pictures are added only if it has none yet, so a Sutra can run twice without making copies. The step waits until Shopify has read the pictures, and `pictureResult` tells how many are ready, still being processed or failed, with the reason.
- **WooCommerce, all pictures**: a product now has `images` with the address and the alt text of each picture. They go into the Shopify step as they are. The guide shows how to move products from one shop to the other.
- **Clearer answers**: *Test connection* for Firebase tries the database, Firestore and the bucket. A table over several web pages loses no rows when a page is slow.
- **Google Sheets and Drive**: tried with real Google data and corrected. Rows go into the right columns wherever the table stands, JSON text becomes rows, and an empty tab gets its column names. Drive lists every file, also in shared drives. The guide has an example with pictures, from the Google Cloud page to the finished sheet.
- **With and without https**: the connections for WooCommerce, WordPress and Joomla have a *CA certificate*, for a site with a certificate of its own. The certificate is still checked. On the internet, https stays required.
- No new npm packages were needed.

### Install and upgrade, 2.3.3

Upgrade from 2.1.0 or later: unpack 2.3.3 in a folder of its own and run `bin/sutraflow upgrade` from there. No table changes.

**In a cluster, upgrade all engines** before you deploy a Sutra that sends pictures to Shopify.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

### Fixes in 2.3.3

| Seen | Cause | Now |
|---|---|---|
| WooCommerce: a shop without https and with plain links refused every call with "Invalid signature" | SutraFlow signed the address with a slash at the end. WooCommerce checks it without one. The stand-in of our tests did not check that part | The address is signed as WooCommerce expects it, and the stand-in now checks as the shop does |
| WooCommerce, WordPress and Joomla: a site with a certificate of its own could not be reached ("self-signed certificate") | These connections had no field for the certificate, although the guide promised one for every connection with TLS | They have a *CA certificate* |
| Web page, *rows* over several pages: rows of a later page could be missing without an error when that page was slow | Only the first page was given time until its rows appeared | Each following page is waited for too, for up to 5 seconds. The log says when a page has none |
| Firebase: *Test connection* succeeded with a wrong database address, a Firestore database that does not exist or a wrong bucket | The test only signed in | It tries each part that is set, reading only, and names what is wrong |
| Firestore: "has no Firestore database (default)", although the project has one with another name | The message did not say which names there are | It names them |
| Writing a file (server, S3, Firebase, SFTP and others) failed with "The first argument must be of type string…" | The mapping found no value, and that was not checked | The message says so: "Content is empty: {{input.text}} found no value" |
| WooCommerce: only the first picture of a product arrived | The step passed on only one | `images` has all of them; `image` is still the first |
| Google Sheets: rows given as JSON text ended up in one cell, and the step reported success | The text was taken as one value | JSON text is read as rows. Broken JSON stops the step with the place of the mistake |
| Google Sheets: the first row appended to an empty tab was missing when the tab was read | No column names were written, so the first row counted as the names | The names are written first |
| Google Sheets: values were lost or stood in the wrong column when the table did not begin in column A | The names were always read from column A | They are read from the first column of the range |
| Google Sheets: a range without a tab name, a nested value, or an update with fewer columns than the sheet failed | The step built a range that does not exist, or sent what Google does not accept | All three work. Nested values are written as JSON text |
| Google Sheets: writing back what was read failed, or replaced the column names | The rows were written from the first row on | With *First row is a header*, they start below the names |
| Google Sheets: *Rows* without a value reported success | It was not checked | "Rows is empty: {{input.items}} found no value" |
| Google Drive: *list* gave 200 files at most without saying so, and a trigger on a folder with more than 1000 files could report changes that were none | Only the first page was read | All pages are read. *Files at most* sets the limit of the list, and `more` says whether there are further files |
| Google Drive: the text of an exported Google Doc began with an invisible character, so comparing it failed | Google puts a mark at the start | It is removed |
| Guides: in a narrow window the list of contents covered the text, and pages could be wider than the window | The list stayed on top, and long code did not break | The list scrolls away with the page, code breaks, and small pictures are no longer stretched |
| Google Drive: files in shared drives were not found | Google leaves them out unless asked | They are included when a folder is given, also in the trigger and in the knowledge base source |

### 2.3.3 release gate

- Full suite, with PostgreSQL and MySQL: 1290 results, 1273 passed, 17 skipped (they need servers of their own), none failed.
- **WooCommerce and Joomla** were read on real local sites over http, over https with the certificate, and over https without it, which is refused. WordPress was tried this way against a stand-in.
- **Shopify pictures** were tried with a real shop: a draft with one picture downloaded from WooCommerce and one from a file, an update that added no copies, broken addresses that Shopify refused with its reason, and another run that added the right picture. The products were deleted afterwards. The larger product query was measured there too: a page of 50 products counts as 261 points instead of 142.
- **Google Sheets, Drive and the Drive trigger** were tried with a real account: rows read, appended, updated and cleared; files listed, uploaded, downloaded, overwritten and appended to, with one of 12 MB there and back unchanged; a CSV file made into a sheet and a text into a document; exports; and the renewal of the sign-in. Every operation was then run with *Test* in the designer, including values as `RAW`, a picture as base64, and a Google Doc as text, HTML, PDF and Word. A trigger was deployed there and started once each for a file added, changed and removed. It also started for a sheet whose edit Google reported about three minutes late; the guide says so.
- **Firebase**: the new *Test connection* was tried with a real project, with right and with wrong settings.
- **Not tested with the real service**: files in shared drives of Google; a whole move of a WooCommerce shop to Shopify, a product with only a video or a 3D model (tried against a stand-in), and Firebase Storage.
- The 24-hour soak is still to come.

## Earlier release: 2.3.2

2.3.2 makes PDF files, and it tells you sooner when a token of Facebook or WhatsApp is not allowed to do what you need.

- **Create PDF**, a new step: a text with a title, line breaks and page numbers, or pictures (JPEG, PNG) with one on each page. No browser or other program is needed on the server. The sample *Order confirmation as PDF* shows it.
- **Facebook, Test connection** lists what the token may do: read and publish posts, read and answer comments, read statistics. It names each permission that is missing.
- **WhatsApp, Test connection** also asks whether the token may use your account, and the error message names both accounts that Meta wants to see.
- **Under development**: signed messages for the Facebook trigger. Meta sends them only for a published app, so they are not tested with Meta itself. The designer and the guide say so. *Check at intervals* is tested and stays the default.
- **Guides**: a lasting WhatsApp token step by step with a picture, and in the Sutra Design Guide what to do when the bank says no to a payment.
- No new npm packages were needed.

### Install and upgrade, 2.3.2

Upgrade from 2.1.0 or later: unpack 2.3.2 in a folder of its own and run `bin/sutraflow upgrade` from there. No table changes.

**In a cluster, upgrade all engines** before you deploy a Sutra with *Create PDF*.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

### Fixes in 2.3.2

| Seen | Cause | Now |
|---|---|---|
| WhatsApp: *Test connection* succeeded, but sending failed with "cannot access" or "does not exist" | The test did not ask whether the token has access to the account behind the number | With a *Business account ID*, the test asks the account too, and fails when the token may not use it |
| WhatsApp: the error of Meta did not say what to do | A number belongs to two accounts in the Meta settings, the WhatsApp account and the Messaging account, and the system user needs both | The message names both. The same token then works; a new one is not needed |
| Facebook: *Test connection* succeeded, although the token could not publish or read statistics | The test did not look at the permissions | It lists each one as allowed or missing, or says when Meta does not tell |

### 2.3.2 release gate

- Full suite, with PostgreSQL and MySQL: 1272 results, 1255 passed, none failed, 17 skipped (they need servers of their own).
- Files of *Create PDF* were read again with PDF.js and looked at as drawn pages: long texts, the sign of the rupee, Polish, Greek and Russian, all eight ways in which a phone can be held, transparent pictures and pictures in print colours.
- WhatsApp was tried with the real service and a lasting token.
- **Not tested with the real service**: the list of permissions in the Facebook test (tried against a stand-in), signed messages sent by Facebook itself, video and audio in WhatsApp, PayPal's message about a payment refused later, and Firebase Storage.
- The 24-hour soak is still to come.

## Earlier release: 2.3.1

2.3.1 repairs WhatsApp and Facebook. In 2.3.0 and earlier, what SutraFlow read from Meta could stay empty without an error. **Does a Sutra of yours use WhatsApp or a Facebook Page? Then upgrade.**

- **WhatsApp and Facebook** read the answers of Meta again: ids of sent messages, templates, posts, comments and figures.
- **WhatsApp trigger**: SutraFlow links your WhatsApp account to your app by itself when the Sutra starts. Until now, this had to be done by hand, and without it no real message arrived.
- **Tried with the real services over a public https address**: Shopify, GitHub, monday.com, Mailchimp, Razorpay, PayPal, WhatsApp and Facebook. The user guide says what is still open.
- **Clearer answers**: PayPal says when the bank refused, Mailchimp names fields that were not saved, and Facebook statistics name the missing permission.
- **Guides**: tokens and permissions of Facebook and WhatsApp step by step, how to open the designer of a server on the internet, WhatsApp step by step, and new pictures of real payments, a real chat and a Facebook comment.
- No new npm packages were needed.

### Install and upgrade, 2.3.1

Upgrade from 2.1.0 or later: unpack 2.3.1 in a folder of its own and run `bin/sutraflow upgrade` from there. No table changes.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

**WhatsApp trigger**: enter the *Business account ID* on the WhatsApp connection, so that SutraFlow can link the account. The state of the listener says when it is missing or when Meta refuses the link.

### Fixes in 2.3.1

| Seen | Cause | Now |
|---|---|---|
| WhatsApp and Facebook: a step ended well, but its output was empty, such as the id of a sent message or the list of templates. An error of Meta could also go unnoticed | Without being asked for JSON, Meta labels its answers as a script, and they were read as plain text | The step asks for JSON, and reads an answer as JSON also under another label |
| WhatsApp trigger: the check of the address at Meta succeeded, but messages from customers never arrived | Meta sends messages only to apps that are linked to the WhatsApp account, and nothing made this link | The link is made each time the listener starts. When Meta refuses it, the state of the listener says so, and the trigger still runs |
| PayPal, *Take the money of an order*: when the bank refused, the output said only `approved` and `paid: false` | The reason that PayPal gives was dropped | `refused` is true and `error` says it in words, so the Sutra can ask for another way to pay |
| Mailchimp: a changed name was not saved, and the step reported success | Mailchimp answers with success and keeps the old values when another field of the contact is not valid | The step compares the answer with what was sent, warns, and lists the fields in `notSaved` |
| Facebook statistics: empty figures, with the hint that the Page has too few followers, although it had more than a thousand | Without the permission `read_insights`, Meta sends an empty answer and no error | The step names the permission first. The statistics of a post say it too |
| Upgrade on Linux, and on Windows without the offline package: SutraFlow no longer started after the unpacked download was deleted ("Cannot find package 'acme-client'") | npm links one package, and the upgrade copied the link, which went on pointing into the download | The package itself is copied, so the download can be deleted. This upgrade also repairs an installation with such a link |
| Applications and the server page: every trigger that worked said only "Listening", also when it had a hint to give | The general word replaced what the trigger itself had said | The message of the trigger stays, such as its address, or why WhatsApp could not be linked |
| Installer: the ports 80 and 443 were called "in use" although nothing used them | Every failed try counted as taken | A port that the account may not open is named as such |
| Shopify trigger: an error line in the log after an order was deleted | The last message about the order arrived when it was gone already | It is a plain line that says so |

### 2.3.1 release gate

- Full suite, with PostgreSQL and MySQL: 1264 results, 1247 passed, none failed, 17 skipped (they need servers of their own).
- **Tried with the real services** on a public server with https: new, changed and cancelled orders of Shopify; GitHub; monday.com; Mailchimp; Razorpay and PayPal with payments, refunds and refused payments; WhatsApp with templates, buttons, lists, files and delivery reports; and Facebook with posts, comments, an answer and statistics.
- **Not tested with the real service**: signed messages sent by Facebook itself (Meta sends them only for a published app; messages we signed ourselves were tried), video and audio in WhatsApp, PayPal's message about a payment refused later, and Firebase Storage.
- The 24-hour soak is still to come.

## Earlier release: 2.3.0

2.3.0 connects a Shopify shop and the boards of monday.com, and completes Firebase: a Sutra can now start when your app changes something, and look after its users and files.

- **Shopify**: orders (find, create, change, mark as sent, cancel), refunds with a highest amount, products and prices, stock at each location, customers and abandoned checkouts. The trigger starts for new, paid, sent, cancelled and changed orders, for money given back, new customers, changed products, low stock and carts that were left. It checks at intervals or takes signed webhook messages, and registers their address with Shopify itself.
- **Nothing twice**: an order or a refund with a reference is made once, also when an answer was lost or the Sutra runs again.
- **monday.com**: items, sub-items, updates and files of a board, with columns by their title; a trigger; and ready reports: open and closed, by category, time to close, work by person, forecast, and what needs attention.
- **Firebase**: triggers for Firestore and the Realtime Database; collections inside a document; searches with pages; counts and sums; numbers and lists changed safely; many documents at once; messages to all devices of a customer, with an output for devices that are gone; users and their roles; and files in Firebase Storage.
- **Samples**: *Orders on a monday.com board*, *Firebase: order status in the app* (with a web page that receives the messages on your own phone), *Shopify: orders to a table and the team, and a reminder*, and *One stock for a Shopify and a WooCommerce shop*.
- **What is still in test**: the user guide now says on each activity whether it was tried with the real service, and lists what is open.
- No new npm packages were needed.

### Install and upgrade, 2.3.0

Upgrade from 2.1.0 or later: unpack 2.3.0 in a folder of its own and run `bin/sutraflow upgrade` from there. No table changes.

**In a cluster, upgrade all engines** before you deploy a Sutra that uses the new steps.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

**Firestore conditions**: a value typed as `500` or `true` is now compared as a number or a yes, not as text. Does a field hold such a value as text? Then put it in quotes: `"500"`.

### Fixes in 2.3.0

| Seen | Cause | Now |
|---|---|---|
| Firestore: a search in a collection inside a document, such as `customers/7/orders`, always failed | The whole path was sent as the name of the collection | The search is sent to the document that holds the collection |
| Firestore: saving with *Merge* failed for fields with a space, a dot or a hyphen in their name | The names were sent without the quotes that Google needs | They are quoted |
| Firestore: a condition such as `total >` and `20` found nothing | A value typed into the condition was compared as text | Typed numbers and true or false count as what they are. In quotes, they stay text |
| Realtime Database: *Only where it is* did not find numbers | A typed value was compared as text here as well | Typed numbers and true or false count as what they are |
| Firestore: whole numbers with more than 15 digits came back with other last digits | JavaScript cannot hold them exactly | They come back as text with all their digits |
| Firestore: *Add* made a second document when the step was repeated | Each try had a new id | The id comes from the run, so a repeated step finds its own document |
| Firebase: after the key in the Secret property was replaced, the old sign-in was used for up to an hour | The sign-in was kept under the name of the property | It is kept for the key itself |
| Designer: some outputs never appeared, so nothing could be connected to them: *batch* of the steps that read files in batches, *expired* of *Human approval*, *started* of the archive steps | The designer knew outputs that depend on a list, but not those that depend on a choice or a switch | The server tells the designer the outputs for each choice, and a test compares all steps |
| A call sometimes ended with another message than "timed out" when its time limit was reached | The connection was cut at the same moment, and the first message won | The clock of the call decides. When the time is over, the message says so |

### 2.3.0 release gate

- Full suite, with PostgreSQL and MySQL: 1262 results, 1245 passed, none failed, 17 skipped (they need servers of their own).
- New tests: `monday230` (13), `mondayreports230`, `firebase230` (11), `shopify230` (7), `samples230` (3) and `ports230`, which compares the outputs of every step in the designer with those of the engine.
- **Shopify** was tested with a real shop: orders, sending in parts, refunds, cancelling, products, stock, customers, and the trigger with eight kinds of events. The queries were also checked against the schema that Shopify publishes. **Not tested with the real service**: the webhook, and a list with real abandoned checkouts.
- **monday.com** was tested with a real account: all operations, the trigger, the reports, and almost every type of column, written, read, cleared and searched. For several types, monday.com itself gives wrong hits or none without an error, so the step compares them itself. **Not tested with the real service**: the webhook, and columns that connect to another board.
- **Firebase** was tested with a real project: Firestore, the Realtime Database, both triggers, users with roles, links and the check of a sign-in, and messages to a topic and to an Android phone. **Not tested with the real service**: Firebase Storage.
- The 24-hour soak is still to come.

## Earlier release: 2.2.10

2.2.10 reads web pages with a real browser on your own server, connects Mailchimp, and lets a Sutra look at the balance before it gives money back.

- **Web page**: opens a page in Chrome, Edge or Chromium and gives its text, a table, its links, a picture or a PDF, also when scripts write the content. It can wait, click and type first, and follow *next* over several pages. It follows robots.txt and waits between pages.
- **Your own network stays closed** to the browser. Every address is checked when it is connected, also those of redirects, frames, scripts and WebSockets. A connection can allow single hosts.
- **Mailchimp**: contacts, tags and audiences, and a trigger for people who join, leave or change, and for sent campaigns. It checks at intervals or takes signed webhook messages. A new contact is asked to confirm, and who has unsubscribed stays so. SutraFlow sends no campaign and deletes no contact.
- **Razorpay and PayPal**: read the balance, and choose what a refund does when it is too low.
- **Samples**: *Prices from a web page*, with a Sutra that keeps a page as text, PDF and picture, and *New subscriber to the team*, with a Sutra for the sign-up form of a website.
- No new npm packages were needed.

### Fixes in 2.2.10

| Seen | Cause | Now |
|---|---|---|
| Razorpay and PayPal: when two runs gave the same money back at the same moment, one of them failed | The service answers with a conflict (409) while the first refund is still under way | The second run waits a moment and then finds the refund that was made. The money goes back once |
| Razorpay: a payment link that was only just made was sometimes not found by its reference | The search of Razorpay can miss a link that is less than a second old | When nothing is found, the step looks again after a moment |
| Razorpay: a refund with too little money in the account ended with "invalid request sent" | Razorpay does not name the reason | The step reads the balance and says both amounts. You can also go on through *balanceLow* |
| urlscan.io: after the limit for private scans was used up, reading results and searching stopped as well | A limit was taken for the whole connection, although the service counts each kind on its own | Only that kind waits. A scan waits for its place, and a limit for the whole day is an error at once |
| PostgreSQL through PgBouncer: with a time limit on the connection, every query failed with "unsupported startup parameter" | A pooler refuses this setting at the start of a connection | The time limit is then set by a statement |
| WooCommerce: a coupon had no end date, although one was given | The date was sent under a name that the shop does not know, and the shop ignored it without an error | The end date is sent as the shop expects it, as a day or with a time |
| WooCommerce: creating a customer failed in shops that do not make passwords themselves | The shop then needs a password in the request | The step makes a long random one and does not show it. The customer sets their own through *Lost password* |
| Amazon Textract: when a rule above the AWS account forbade it, the message said to add a right in IAM, where nothing can be done | Every refused right had the same advice | The message says that the rule is above the account, and whom to ask |
| Amazon S3: for some missing files, the message was only "failed: NotFound" | AWS gives no text for such a question | The message says that it was not found, and what to check |
| Telegram: changing a message to the text it already has was an error, so a repeated step failed | Telegram refuses a change that changes nothing | The step goes on, and its note says that the message was like this already |
| The sample *Check a link from an email* sent a warning in which the dangerous address could be pressed | Telegram makes a link out of every address | The address is written so that it cannot be pressed |
| Web page: on a busy computer, the step sometimes failed with "The browser did not start in time" | Starting the browser had only as long as loading a page | The browser has at least 30 seconds to start. *Timeout (ms)* of the connection can give it more |
| Web page: when a page hung in an endless script, or crashed the browser on Linux, the step waited until its own time limit of five minutes | Nobody limited how long an open page may stay silent, and Chrome on Linux does not always report a crash | The step ends with "The page stopped answering" after *Timeout (ms)* of the connection. Pictures and PDFs have at least a minute |
| Web page on Linux: after a page crashed the browser, a crash report stayed in the home folder of the engine's user | Chrome writes these reports outside its profile folder | They are written into the temporary folder of the step and deleted with it |
| Ollama: a call that was stopped was sometimes reported as "could not use the selected model", although the model was there | The step looked for 404 anywhere in the message, also in a port such as 40412 | Only the status of the answer counts. The schedule of the Twitch step had the same check and is corrected too |

## Earlier release: 2.2.9

2.2.9 lets a Sutra wait for an answer from another system or from a person outside, takes payments through Razorpay and PayPal, keeps files in Amazon S3, reads scanned papers with Amazon Textract, and checks doubtful links with urlscan.io.

### In short in 2.2.9

- **Wait for a callback**: *Callback address* makes a secret address for this run, and *Wait for callback* pauses the run until the answer is there. The answer may come from another system, from a browser that comes back, or from a person who presses a button on a small page. Every wait has an end, and administrators set the longest one (30 days as delivered). A wait survives a restart.
- **Razorpay and PayPal**: payment links, reading and taking payments, and refunds. The same reference never makes a second payment or a second refund. Triggers start a Sutra when money arrives, after the message was checked and the payment was read from the service.
- **Amazon S3**: list, read, write, copy, move and delete files, make links that end, and start a Sutra for each new file. Other storage that speaks the language of S3 works through its own address.
- **Amazon Textract**: text, forms, tables, answers to questions, invoices and identity documents from scans and pictures. Doubtful results leave through an output of their own.
- **urlscan.io**: opens a web address in a browser elsewhere and tells whether it looks malicious. Scans are private as delivered.
- **Jira**: the step reads comments, attached files and the fields of your company, saves files, links issues and books time. The trigger can start for each new comment.
- **Samples**: *Payment link for an order*, *Ask a person by link*, *Answer a Jira comment*, *Scanned invoices to a table*, *Daily report in S3*, *Check a link from an email*.
- No new npm packages were needed.

### Install and upgrade to 2.2.9

Upgrade from 2.1.0 or later: unpack 2.2.9 in a folder of its own and run `bin/sutraflow upgrade` from there. The first engine that starts makes the new table `callbacks`.

**In a cluster, upgrade all engines** before you deploy a Sutra that uses the new steps.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

**Callbacks need a public address** when the answers come from outside your network. Enter it in the Admin Console under *Gateway, APIs*, in the *Gateway options*.

### Fixes in 2.2.9

| Seen | Cause | Now |
|---|---|---|
| Since 2.2.8, *Pack files* and *Unpack archive* with a password, and the release steps with an *Admin token*, failed with "not behind a Secret property", although a Secret property was chosen | A new check looked at the value after the property had been filled in, and saw a plain text | The check looks at what the designer has chosen. A test runs a step with such a field |
| The Jira report *Velocity* showed 190 % for finished against planned | A sprint whose start date was set back counted as finished work without any plan. On the earlier date, the sprint was still empty | Such a sprint is left out of this total, and a note names it |
| *Issues by category*, by priority, had a row without a name | Issues without a priority were counted under an empty name | The row is called *None* |
| *Velocity* could miss sprints, and a board could be missed, when Jira answered with fewer than 50 entries a page | The next page was asked for 50 entries further on, not after the last one received. Found by a test; not seen with a real site | The next page begins after the last entry |

### 2.2.9 release gate

- New tests: `callback229` (14), `callback-restart229` (2), `jiramore229` (4), `aws229` (9), `payments229` (6) and `samples229` (3), and one in `files-feeds224`.
- Full suite on the final code, with PostgreSQL and MySQL: 1185 results, 1168 passed, none failed, 17 skipped. In a first round, eight checks failed: the new samples were missing from the list that files samples into folders, three new tests used a query that only SQLite knows, and lists, counts and version numbers had to name what is new. All were corrected.
- The new tests ran on SQLite and on PostgreSQL.
- Callbacks: the engine was killed while two runs waited. Two other engines took over on the same database. Of four answers at the same moment, exactly one counted, and the wait whose time ended meanwhile went on through *expired*. This was tested on SQLite and on PostgreSQL.
- The page for a person, the list of waits, *Give more time* and the gateway options were checked in a real browser.
- The signature of AWS requests was checked against the examples that Amazon publishes.
- Jira Cloud was tested with a real site: comments, files, own fields, links, booked time and the trigger for comments.
- **Not tested with the real service**: Amazon S3, Amazon Textract, Razorpay, PayPal, urlscan.io and Microsoft Teams. They were tested against stand-ins that behave as the documents of the services say.
- The brokers (RabbitMQ, ActiveMQ, Kafka, MQTT) and MongoDB Atlas were not tested again on real servers. Their connectors have not changed since 2.2.8.
- Not tested: a connection pooler such as PgBouncer, and a cluster of several computers.
- The 24-hour soak is still to come.

## Earlier release: 2.2.8

2.2.8 lets Slack messages and shop orders start a Sutra at once, connects Jira Cloud and Microsoft Teams, keeps a repeated request from starting a second run, and makes the engine about two and a half times as fast on PostgreSQL.

### In short in 2.2.8

- **Slack at once**: *How messages arrive: At once* needs no public address. Answers in threads, buttons such as *Approve*, and slash commands start a Sutra, too.
- **WooCommerce at once**: the shop sends a signed message for each order. The check at intervals goes on and finds what a message missed; both together start one run.
- **Jira Cloud**: a connection, a step for issues, comments, status, files and searches, a trigger, and *Jira report* with nine ready reports for Scrum masters, project managers and product owners.
- **Microsoft Teams**: a step that sends a card to a channel.
- **Protection against double starts** for REST and SOAP services, *Call Sutra* and the Run API, also for equal calls at the same moment on different engines.
- **Requests per minute** for every connection that calls a service, for all engines together. When a service asks to wait, every engine waits.
- **Speed**: on PostgreSQL, one engine does about 650 small steps a second (2.2.7: 265 on the same day and computer), and four do about 1,300 (525).
- **Settings in memory**: properties are read once and again only after a change. The Engines page shows what each engine has in memory, since when, how much each project takes, and which properties are new; `sutra engines settings` shows the same. Values are never shown.
- **MongoDB with a client ID and secret**: a connection can sign in through Microsoft Entra ID, Okta or a similar service. Atlas needs a dedicated cluster (M10 or larger) for it. The service account of Atlas is not meant for this and does not work.
- **Database connections**: the Engines page shows how many the engines need, how many PostgreSQL allows, and how many more engines have room, with an alert rule.
- **Deployments** disturb other applications less: only what changed is read.
- **Samples**: *Appointment booking with Slack and Google Calendar*, *WooCommerce: order at once, packed from Slack*, *Error to Jira*, *Jira: the week in figures, and the sprint each morning*, *MongoDB: shop stock in one request*.

### Install and upgrade 2.2.8

Upgrade from 2.1.0 or later: unpack 2.2.8 in a folder of its own and run `bin/sutraflow upgrade` from there. The first engine that starts makes the new tables `start_keys`, `rate_use`, `rate_waits`, `engine_settings` and `property_added`, and the column `db_connections` in `engines`.

**In a cluster, the limit per minute of an API security policy becomes stricter**: it now counts for all engines together. With three engines, 2.2.7 let through three times the number. Raise the number before the upgrade if your callers rely on that.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

### Fixes in 2.2.8

| Seen | Cause | Now |
|---|---|---|
| A MongoDB step waited without end when the server stopped answering during a request, although the connection has an *Operation timeout* | The MongoDB driver ignores the option that SutraFlow gave it | The limit is kept on the connection itself; a read is tried once more by the driver. The message says that no answer came, or that all pooled connections were in use |
| Since 2.0.10, the engine did about half as many steps a second as 1.7.6 | Every step read the Engine properties from the database several times | They are read once and kept in memory until something changes |
| Since 1.9.0, more engines on PostgreSQL brought less than they should | A database trigger woke the other engines from inside each transaction. PostgreSQL lets only one such transaction finish at a time, on the whole server | The engine sends the hint itself, apart from its transactions, at most every 25 ms |
| Many runs of one Sutra waited for each other when they ended | Each took the lock of the Sutra to look for queued runs, also without a limit for *Runs at once* | The lock is taken only when there is a limit and a run waits |
| Steps failed at once when PostgreSQL had no free connection | The pool gave the error of a refused connection to the step | The engine goes on with the connections it has and tries again after a minute |
| An engine that got no connection at its start stopped with a message that was hard to understand | The message of the driver was shown | It says in plain words that PostgreSQL allows no more connections, and what to do |
| Found in review: two changes of settings at the same moment could count as one, and an engine kept the old value | The change counter was read and written in two steps | It is raised in one step |
| In a cluster, callers could make more calls a minute than an API policy allows | Each engine counted for itself | The limit counts for all engines together |
| Two equal *Create* calls with the same `Idempotency-Key` at the same moment both ran | The key was saved only after the answer | The key is claimed together with the start of the run |
| A Sutra that called a Sutra in memory with *Wait for the result* could wait for ever | The end of a run in memory did not wake a run in the database | It does |

### 2.2.8 release gate

- New tests: `startkeys228` (10), `jirateams228` (8), `rates228` (7), `settingsmemory228` (7), `slack228` (6), `jirareports228` (6), `connections228` (3), `mongotoken228` (5), `deploybusy228` (3), `samples228` (2), `connfull228` (1), two in `cluster`, and one each in `performance` and `woocommerce227`.
- Full suite on the final code, with PostgreSQL and MySQL: 1146 results, 1129 passed, none failed, 17 skipped. In a first round, two older tests failed, because they change a published version directly in the database, which the engine now keeps in memory. The tests were corrected, and nothing in the product does this.
- Load test on one computer with 8 cores and PostgreSQL on it: 1, 2, 4, 8 and 12 engines did 657, 1,073, 1,285, 1,217 and 1,091 small steps a second. No run failed and no step ran twice. 2.2.7 on the same day: about 265 with one engine and 525 with four.
- The leader of four engines was killed under load, twice: another one led after 18 seconds, and all 900 runs were done.
- Deployments during steady calls to another API: 95 of 100 calls within 7 ms on SQLite, and 13 to 52 ms on PostgreSQL. The goal of 10 ms is not met on PostgreSQL.
- Slack was tested in a real workspace: messages at once, answers in threads, buttons and a slash command.
- Jira Cloud was tested with a real site: issues, comments, status, files, searches, the trigger and the reports. After the release, the sprint reports were tested there too, with three sprints made for the test: one normal, one with a start date in the past, and one running. The figures were right, except the total described under *After the release*.
- The signed message of a WooCommerce shop was tested after the release with a real shop on this computer: a completed order started one run at once, and the later check did not start it again. The message was sent directly, not through the background tasks of WordPress. A new order was not tested this way.
- **Not tested with the real service**: Microsoft Teams. It was tested against a stand-in.
- On real servers, separately: RabbitMQ 9 of 9, ActiveMQ 15 of 15, the REST interfaces of the brokers 3 passed and 1 skipped, and remote PostgreSQL and MySQL 6 of 6.
- MongoDB Atlas, separately: all 10 results passed on a real free cluster. The client ID and secret were tested only against a local stand-in, because Atlas needs a dedicated cluster for them. The service account and the API key of Atlas were tried, too: the database refuses both, so the connection says so at once.
- The hosted Kafka broker could not be tested, because the name of its server no longer exists. The Kafka connector has not changed since 2.2.7.
- Not tested: a connection pooler such as PgBouncer, and a cluster of several computers.
- The 24-hour soak is still to come.

## Earlier release: 2.2.7

2.2.7 connects WooCommerce shops, Excel files, Slack and Google Calendar, and lets a designer decide what happens to a step when the engine stops in the middle of it.

### In short in 2.2.7

- **WooCommerce**: a connection, a trigger for orders, their status, customers, products and low stock, and an activity for orders, products, stock, prices, customers and coupons, also for up to 100 changes in one call. Refunds stay in the shop.
- **Excel**: *Read Excel file* and *Write Excel file* for .xlsx, without Excel on the server and without a new library. New rows take over the formats of the rows above.
- **Slack**: a connection with a bot token or an incoming webhook, an activity for messages, threads, files and reactions, and a trigger that knows commands such as `!status A-1001`.
- **Google Calendar**: events, guests, Meet links and busy times, and a trigger for new, changed, cancelled and beginning events.
- **If the engine stops during this step**: a new setting of every step. *Run again* is how it was, and *Fail* is for work that must not be done twice.
- **Samples**: *WooCommerce: orders and low stock, and stock from a file*, *Excel: order list and report*, *Slack: appointments and order questions* (two Sutras each).

### Install and upgrade 2.2.7

Upgrade from 2.1.0 or later: unpack 2.2.7 in a folder of its own and run `bin/sutraflow upgrade` from there. The first engine that starts adds one column to the table `tasks`.

**Listeners are paused after the upgrade**, as with 2.2.4 and later: start them under *Applications* in the Admin Console, or run `sutra listeners start`. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).

### Fixes in 2.2.7

| Seen | Cause | Now |
|---|---|---|
| After a crash or a restart, a step that was running was done again, and nobody was told. A payment could be sent twice | The engine cannot know how far the step had come, and always repeated it | *If the engine stops during this step* offers *Fail*. The run then stops with a message that says to check the other system first |
| *MQTT request* with a fixed answer topic: when two runs asked the same device, both could take the first answer | An answer of an older device does not name its question | *Match field* and *Match value* compare a field of the answer with the question; without them, the requests on one answer topic take turns |
| *Messages that do not match: Reject* did nothing when messages were confirmed on receipt | Such messages are confirmed before the filter looks at them | The choice is hidden there, and the help says what happens |
| The sample *Cold room alarm* sent an alarm for every value above the limit | It did not remember the last state | One alarm when the limit is passed, and one message when the room is cold again |
| An update of the MQTT library could have changed how messages are confirmed | SutraFlow uses an internal method of the library, and any 5.x version was allowed | Exactly one tested version is used |

### 2.2.7 release gate

- New tests: `woocommerce227` (8), `recovery227` (3, with an engine process that is killed in the middle of its work), `excel227` (6), `slackcal227` (8), and one for the Excel samples.
- Full suite on the final code: 1067 results, 1024 passed, none failed, 43 skipped.
- The skipped tests need servers of their own. The tests on real servers ran separately: RabbitMQ 9 of 9, ActiveMQ 15 of 15, the REST interfaces of the brokers 3 passed and 1 skipped, MQTT over TLS 6 of 6, MongoDB 10 of 10, remote PostgreSQL and MySQL 6 of 6, and public services 4 of 4.
- Kafka over TLS, on a hosted broker: 10 of 11 in the first run. In the test *listener restart and partition concurrency*, a new trigger got no connection within 140 seconds. The same test passed when it was repeated on the same code.
- WooCommerce was tested with a real shop on this computer: reading orders, products and customers, creating and changing a product, setting its stock, creating and completing an order, and adding a note for the team. The trigger reported the new order and its completion once each, on two servers. Coupons, customers, many changes in one call and the low stock event were tested against a stand-in.
- New and extended workbooks were opened in Microsoft Excel without a repair.
- Slack was tested in a real workspace: messages, threads, changes, reactions, files, direct messages, lists, error messages, and the protection against @channel in texts and blocks. The trigger answered three messages of a person once each, also after it was started again.
- Google Calendar was tested with a real account: creating (also with a Meet link and for whole days), reading, listing, changing and deleting events, busy times, the list of calendars, and the trigger, which reported each event once, also after it was started again. Invitations to guests were not sent in this test.
- The 24-hour soak is still to come.

## Earlier release: 2.2.6

2.2.6 connects devices and sensors over MQTT, and gives the messages of all brokers a filter, a sequencing key and properties with a type.

### In short in 2.2.6

- **MQTT**: a new palette with *MQTT trigger*, *Publish MQTT message*, *Read MQTT message* and *MQTT request*, and a connection for MQTT 5 and 3.1.1 with TLS, WebSocket and client certificates. Retained values, wildcards, shared topics, groups of messages, and a session that the broker keeps while an engine restarts.
- **Message filter** for RabbitMQ, Kafka and MQTT: a formula over headers, properties, key and body. On a RabbitMQ queue you choose whether messages that do not match are rejected (dead-letter) or confirmed and skipped. ActiveMQ and AMQP 1.0 keep their *Message selector*.
- **Message fields**: a *Sequencing key* for every broker, and custom properties as text, number or boolean. The form shows only the fields that the chosen broker supports.
- **Request and answer**: message id, correlation id and reply to can be mapped on both sides; the guide and a sample show how.
- **Samples**: *Request and answer over a queue* (three Sutras) and *MQTT: cold room alarm and order display* (two Sutras).

### Fixes in 2.2.6

| Seen | Cause | Now |
|---|---|---|
| Found in testing: triggers ran again after they had been stopped, when a deployment had changed a moment before. In a cluster, an engine that had lost the lead could go on reading beside the new one, and a paused engine could go on taking work. In all versions since 2.1.11 | A change of the listeners that was still waiting did not know of the stop, and started them again | Only a change made after the stop starts them |
| A *Message selector* such as `type = 'order'` or `priority > 4` picked no message | The help named fields that the broker does not know | The help and the guide name `JMSType`, `JMSPriority` and the others |
| A selector on a number, such as `amount > 100`, picked no message | Custom properties were always sent as text | A property can be a number or a boolean |
| Messages to ActiveMQ and other AMQP 1.0 brokers had no time of sending | It was not sent | It is sent |
| *Publish message* offered priority, time to live and delivery mode for Kafka, which has none of them | The form did not look at the broker | They are hidden |

### 2.2.6 release gate

- New tests: `mqtt226` (19, with a small broker), `message-fields226`, `listener-stop226`, and one for Kafka.
- Full suite on the final code: 1037 results, 993 passed, 43 skipped, one failed: ten thousand MQTT messages with cut connections. The small broker of the test gave one number to two waiting messages, which MQTT forbids, and lost the second. SutraFlow had confirmed none of the lost messages. With the numbering corrected in the test, it passed 45 times out of 45.
- The skipped tests need servers of their own. The broker tests ran separately on real servers: RabbitMQ 9 of 9, ActiveMQ 15 of 15, Kafka over the internet 11 of 11, the message fields and samples on RabbitMQ and ActiveMQ 14 of 14, and an MQTT broker over the internet with TLS, with versions 5 and 3.1.1. *MQTT request* ran only on the small broker. PostgreSQL, MySQL and MongoDB servers were last tested with 2.2.4 on the same day.

## Earlier release: 2.2.5

2.2.5 makes the recognition of repeated messages reliable: the *Duplicate key* of the *Queue / topic trigger* works, comes before the message id, and never drops a message by mistake.

### In short in 2.2.5

- **Duplicate key**: read from each message, with several values, project properties or a formula, such as `{{body.shop}}-{{body.order}}`.
- **Your key comes first.** When it is set, it counts before the message id of the broker: an order that is sent twice under two ids starts one run. Without a key, the message id counts, as before.
- **An incomplete key is no key.** When a message lacks a field of the key, the message id counts. With neither, *Messages without an id* decides.
- **Nothing is skipped silently.** The project log names each skipped message and the run that handled it, and says once when messages come with neither an id nor a key.

### Fixes in 2.2.5

| Seen | Cause | Now |
|---|---|---|
| Of several messages without an id, only the first one started a run, although a *Duplicate key* told them apart. The others were confirmed and lost | The key was filled in when the trigger started, before there was a message: `{{body.shop}}-{{body.order}}` became `-` for all of them. A test run in the designer did not show it | The key is read from each message |
| A repeated message started a second run in spite of its *Duplicate key*, or was rejected as a message without an id | The same: a key of one value was empty | It is recognised, and the key counts as an id |
| Found in review: messages that lack a field of the key would all have had the same key | A missing field was read as empty text | Such a key is not used |
| The sample *Agent fed by a queue* would have ignored a question asked twice in a conversation | Its Duplicate key was the text of the question | The message id counts |
| Two tests of 2.2.4 failed now and then on other machines | They relied on timing, on line endings, or on a random password that happened to have a digit | They no longer depend on chance |

### 2.2.5 release gate

- New test `duplicate-key225`, with deployed triggers: keys of several values, of one value, with a project property and with a formula; a key against the message id; messages that lack fields of the key; and the lines in the project log.
- Full suite on the final code: 1004 results, 964 passed, none failed, 40 skipped.
- The skipped tests need servers of their own. The broker tests ran separately on real servers: RabbitMQ 9 of 9, ActiveMQ 15 of 15, and Kafka over the internet 10 of 10. Two of the Kafka tests timed out on an unsteady line and passed when they were repeated. PostgreSQL, MySQL and MongoDB were last tested with 2.2.4 on the same day.

## Earlier release: 2.2.4

2.2.4 decides what happens when a connection stays away: a trigger retries as often as you say, then goes on or pauses and tells support why. The engine writes a log that explains why it stopped. New steps pack and unpack archives, read news feeds and send notifications to a phone.

### In short in 2.2.4

- **Triggers**: *Retries*, *Retry interval* and *After last retry* (keep retrying, or pause the trigger) on the Settings tab. A paused trigger is resumed in the Admin Console, on the command line or through the API. Only this trigger stops; everything else runs on.
- **Alerts**: the new rule *Trigger paused* sends at once, one alert for each trigger, with the cause and the next action. The webhook has fixed fields for automation.
- **Listeners after an upgrade** are paused until you start them in the Admin Console, one kind of connection after another or all. They connect in groups of 2 to 10, a number for each kind (email, brokers, files, APIs), also after a restart and when they retry. The next one follows when one is connected, or after 5 seconds without an answer. `sutra listeners start --wait` ends when they are connected, for pipelines.
- **Guides**: the administration guide explains every engine setting in plain words and lists all commands from A to Z. The architecture page has a new picture of the server, one of how listeners start, and all engine settings. All of them describe SutraFlow as it is now; version numbers are left to *What is new* and the upgrade.
- **Paste connection string**: a database connection, the web installer and the Database page take the address that a hosted database shows (`postgres://...`, `mysql://...`) and fill in the fields. The password becomes a Secret property.
- **Example scripts for alerts** in `deploy/alerts`, for PowerShell and shell: they receive the webhook, check its signature, write each alert to a file and send it by email. A start for your own automation.
- **Engine log**: time, level and reason on every line, without passwords, kept to a size. It can be read and downloaded in the Admin Console.
- **Engine database away**: a webhook that does not need the database, and, when it is ticked, the engine stops after the minutes you set. The web and the silent installer offer it, and the Admin Console changes it later.
- **Archives**: *Pack files* and *Unpack archive* for zip, tar, tar.gz and gz; with the 7-Zip program also 7z, rar, xz, bzip2 and passwords. The Sutra waits, or goes on meanwhile.
- **Feeds and notifications**: *Read feed* and *Feed trigger* (RSS, Atom, JSON Feed), and *Push notification* through ntfy.
- **OAuth connections**: the scopes follow the chosen service. The guide explains the separate app that LinkedIn wants for company pages.
- **Samples**: *News feed to social posts*, and *Pack and unpack files*.

### Upgrading to 2.2.4

Upgrade from 2.1.0 or later: unpack 2.2.4 in a folder of its own and run `bin/sutraflow upgrade` from there. The upgrade adds the table `trigger_holds` and the column `item` in `alerts`.

**What changes for you:**
- **Listeners are paused after this upgrade.** Open *Applications* in the Admin Console and start them, or run `sutra listeners start`. Timers and services work at once. For servers without a person, set *After an upgrade* to *start listeners* (Engines, Tuning).
- **Triggers** keep retrying as before, until you choose *Pause trigger*. The rule *Trigger paused* is added once, with the channels of *Listeners in error*.
- **Listeners in error** opens one alert for each trigger. In the JSON of a webhook, `server.version` now holds the version, and the mode is in `server.mode`; `type` and `trigger` are new.
- **Log collectors**: read `logs/sutraflow-studio.log` and `logs/sutraflow-engine.log` instead of the `.out.log` files.

### Fixes in 2.2.4

| Seen | Cause | Now |
|---|---|---|
| A trigger whose broker or mailbox was away tried again without end, and nobody could change how often | The waits were fixed in the program | Retries, interval and what happens afterwards are settings of the trigger |
| After a start, or when a broker came back, a mail server or broker could refuse some of the listeners | Every listener connected at the same moment | They connect in groups, with a size for each kind of connection |
| A second trigger in trouble raised no alert while the alert of the first was open | A rule had one open alert for everything it found | One alert for each trigger |
| An alert was lost when its webhook or mail server did not answer at that moment | It was sent once | Three tries; the engine log notes an alert that could not be delivered |
| Support could not tell why an engine had stopped, or when it lost its database | The output file had no time and no reason, and grew without limit | The engine log, also after a process was killed |
| A message about a lost engine database could show the address with its password in the output file | Two messages were written without masking | Every line of the log and of the output is masked |
| Kafka and ActiveMQ triggers went on connecting by themselves beside the retries of SutraFlow | The clients had a reconnect of their own | Only the settings of the trigger count |
| An OAuth connection for LinkedIn or X began with the scopes of Google, and the sign-in failed | The starting value did not follow the service | The scopes change with the service, unless you typed your own |
| *Test connection* failed for a LinkedIn app that may only manage company pages | It wanted to read the person, which such an app may not | It names the pages |
| An engine stopped within ten seconds of its start, or without its database at that moment, could log an unexpected error | The first check of the HTTPS certificate was not cancelled, and did not expect a missing database | The check ends with the engine. Without the database it is noted and repeated later |
| Found in review, before release: an upgrade whose first start was cut off could leave some listeners running that should have waited | The new version was saved before the pauses | Both are saved together, or neither; the next start does it again |
| Found while upgrading, before release: after `sutraflow stop`, the engine log said that the engine had been killed | This way of stopping did not note that it was a normal stop | *Engine stopped normally*, and no warning at the next start |
| Found in review, before release: `sutra listeners waiting` and `start` answered *Unknown command* | The program did not pass them on | They work, and a test checks that every documented command is known |
| Found in review, before release: a pasted connection string could be saved with the password of the old server | The fields changed before the new password was confirmed | Address and password change together; Cancel changes nothing |
| A hosted database that accepts only SSL gave no answer without it, and the message blamed the firewall | The message did not name the likely cause | It says to turn SSL on first |
| In the administration guide, the contents list disappeared from the chapter *Knowledge admin* on | A table there closed the box of the page | The list stays beside every chapter, and the guide build checks it |
| In the webhook of an alert, `version` held the mode of the server | A wrong value | The version, and the mode beside it |

### 2.2.4 release gate

- New test `listener-start224`: 40 broker listeners never exceed their group size, also with refused connections and servers that do not answer; the pause after an upgrade, its alert and its start; and after a killed engine the listeners start by themselves with the retries of their trigger.
- New test `connection-string224`: addresses of hosted services, odd passwords, harmful or incomplete text, and the message of servers that want SSL.
- New test `guide-settings224`: the guides explain every engine setting and every command.
- New tests `reliability224` (retries, pause and Resume, one alert per trigger, the webhook, the engine log, a lost engine database) and `files-feeds224` (every archive format, damaged and harmful archives, feeds, notifications); the two new samples in `samples222`.
- Full suite on the final code: 998 results, 958 passed, none failed, 40 skipped. The round on PostgreSQL in memory (PGlite) is part of it.
- The skipped tests need servers of their own. Most of them were run separately, on real servers, and passed: PostgreSQL and MySQL on this machine and over the internet, Kafka (FlowMQ, over TLS), RabbitMQ, ActiveMQ, and a live exchange-rate service.
- MongoDB Atlas passed too, 10 of 10, on 26 December.
- The example receivers were tested with signed messages and a stand-in mail server: PowerShell 5.1 on Windows, and the shell script on Ubuntu (without socat, which only passes the connection on).
- Not run: the Kafka REST service; and a separate PostgreSQL server that insists on SSL.
- The new pages looked at in a browser: the settings of a trigger, a paused trigger in Applications, and the engine log. Type checks clean.

## Earlier release: 2.2.3

2.2.3 puts the waiting time of every connection in your hands, makes signing in to X and other services clearer, and lets you choose your LinkedIn page by name.

### In short in 2.2.3

- **Timeouts**: every connection has its own setting for how long it waits, and it can be a property. Databases, brokers and mail servers also have one for connecting.
- **LinkedIn**: choose the company page from a list with the names of your pages, in the LinkedIn step and trigger.
- **Signing in**: a connection says *Connected* only when the service has accepted the sign-in, and explains what is wrong when it has not.
- **User guide**: a check before you connect X (credit, callback address, tokens), with pictures, and a chapter on timeouts.

### Upgrading to 2.2.3

Upgrade from 2.1.0 or later: unpack 2.2.3 in a folder of its own and run `bin/sutraflow upgrade` from there. There are no new tables or columns after 2.2.2.

**What changes for you:**
- **SQL Server** statements are no longer cut off after 15 seconds; the step's own time limit counts, unless you set one on the connection.
- **PostgreSQL** gives up connecting after 30 seconds, as does the token request of an outgoing sign-in. Before, they waited as long as the step allowed. Both are settings now.

### Fixes in 2.2.3

| Seen | Cause | Now |
|---|---|---|
| A slow service or database could not be given more time, or less | The waiting time was fixed in the program | Each connection has its own timeout setting, which can be a property |
| A step on an Oracle server that accepts the connection and then stays silent waited without end | Only the network connection had a limit | Connecting has a limit of its own, and the step reports it |
| SQL Server statements stopped after 15 seconds, although the step allowed more | The driver's own limit was in force | The step's time limit counts |
| A connection showed *Connected*, but every call failed with *Value passed for the token was invalid* | The field *Refresh token (secret)* held the client secret. It was taken for a sign-in and replaced the real one | The connection says that the token has not been accepted yet, names the mistake, and keeps the real sign-in |
| A WebSocket trigger that could not connect did not say why | The reason was not passed on | Its state names the reason |
| Links from one chapter of the user guide to a part of another did not always go there, and small pictures were stretched | The page moved before the pictures were loaded; every picture got the same width | Links go to the right place, and pictures keep a fitting size |

### Tested with real accounts in 2.2.3

- **X**: sign-in, posts with text, pictures, a GIF, a video and a poll, a reply, deleting a post, own posts with their figures, and mentions read.
- **LinkedIn**: sign-in and a post with a picture, as a person.
- **Not yet**: posting as a LinkedIn page and its list of pages (LinkedIn must approve the app first), comments and statistics on LinkedIn, the X mention trigger, and Facebook, WhatsApp, Telegram, YouTube and Wix. These were tested with stand-in servers.

### 2.2.3 release gate

- New tests `timeouts223` (every kind of connection against a server that never answers, and a slow statement on real PostgreSQL and MySQL); more in `linkedin222`, `x222` and `social221`.
- Full suite on the final code: 954 results, 914 passed, none failed, 40 skipped. The round on PostgreSQL in memory (PGlite) is part of it.
- The skipped tests need servers of their own. Most of them were run separately, on real servers, and passed: PostgreSQL and MySQL on this machine and over the internet, Kafka (FlowMQ, over TLS), RabbitMQ, ActiveMQ, MongoDB Atlas, and a live exchange-rate service.
- Not run: the Kafka REST service, and a separate PostgreSQL server that insists on SSL.
- The Docker image was built and started: normal user, health check, a Sutra run, a password reaching PostgreSQL, and the data still there after a restart.
- The page list looked at in a browser with a stand-in for LinkedIn: choosing, saving, a property in its place, and LinkedIn refusing the list. Type checks clean.

## Earlier release: 2.2.2

2.2.2 connects LinkedIn, X and Wix, gives Facebook Page statistics, shows in one line what each step did, and keeps the engine running when a network or a server goes away.

- **LinkedIn**: posts with text, a link, images, a video, a document or a poll, as a person or as a company page; comments, page statistics, and a trigger for new comments.
- **X**: posts, replies, polls, images and videos; your posts with their figures; mentions, and a trigger for them. X charges for each call: the user guide lists the prices, and how to set a limit.
- **Wix**: blog articles, contacts, orders, stock, form entries and data collections, and a trigger for new orders, form entries and contacts.
- **Facebook Page**: statistics of a Page and of a post.
- **What a step did**: the Output tab, Runs and the Admin Console show a *Result* line, such as *20 greater than 19: true* for an If / else. Steps that only pass data on no longer show it as if it were theirs.
- **Joomla**: an article now comes with its address, its whole text, and the time from which visitors can read it.
- **New sample Sutras**: new WordPress or Joomla articles to LinkedIn and X after an approval, *X mention helper*, *LinkedIn page comments*, WooCommerce orders and a Wix order to the team. They call each other, and show how to handle errors.
- **The three guides** are rewritten in plain, friendly language.

### Upgrading to 2.2.2

Upgrade from 2.1.0 or later: unpack 2.2.2 in a folder of its own and run `bin/sutraflow upgrade` from there. The upgrade adds one column (`tasks.note`, for the Result line) and no table. The Administration Guide, *Upgrading*, has the notes for each version.

**What changes for you:**
- **The Output tab** of If / else, Switch, Router, Log, Set Local Variable, Wait and Confirm message shows *Result* first. The data is under *Data passed on*, which opens with a click. The data itself has not changed, so Sutras and mappings keep working.
- **Facebook statistics** need the scope `read_insights`: add it to the connection and press *Reconnect account*.

### Fixes in 2.2.2

| Seen | Cause | Now |
|---|---|---|
| When the network or a RabbitMQ broker cut a connection, the whole engine stopped | The error of the connection was caught by nothing | The trigger starts again by itself, and the next message opens a new connection |
| The same when a mail server cut its connection between two commands | The same, for the email trigger, the mailbox steps and *Test connection* | It is reported on the step or trigger, which tries again |
| Other libraries could stop the engine in the same way | An error of an idle connection has nobody to report to | It is written to the log and the engine keeps running. Any other unexpected error still stops it, as before |
| A server that did not answer held up a deployment and the start of the other triggers | The engine waited until every trigger had started | It waits a short time; the slow one goes on starting by itself, and its state says so |
| With the network down, a trigger could ask the same server twice at once | The next check started while the last one was still waiting | One check at a time |
| A file or email could start a second run when the connection was lost just after its first one | It could not be moved or marked, and nothing remembered that it was done | It is remembered, and moved or marked later without a second run |
| A file changed while the run for its earlier content still worked could be marked as handled, and the change never started a run | When the run ended, the file trigger marked the file as it was then, not as the run had read it | The new content gets a run of its own |
| The SFTP / FTP trigger, set to move or delete, could move or delete a file that was replaced during its run, unread | It looked at the name only | It compares size and time first; a replaced file stays for the next check |
| In the sample shop's chat, the earlier messages disappeared when the conversation got a new id | The page began afresh with each new id | The shop keeps the messages, while an approval is awaited and after it, until *New conversation* or a new sign-in |
| A chat page that waited for an approval lost the answer when the server restarted or the login ended meanwhile, and stopped asking after some minutes | Any error was taken for the answer | It asks again until the answer is there. In the shop it says *Waiting for approval* |
| An unexpected error of a library could write a password or token of its address into the engine's log | The text was logged as the library gave it | Passwords, tokens and keys in such a text are replaced by \*\*\* |
| In the Admin Console, the text of *Open the Approval Center* could not be read, in both themes | A rule for links that look like buttons gave the text the colour of the button | The text has its own colour in both themes |
| With several engines, a sign-in (OAuth) could end without a reason | Two engines renewed it at the same moment, and some services accept each renewal once | One engine renews it, and the others use the result |
| A new refresh token stored under the same secret name was ignored | The engine kept using the one it had saved | It notices the new one and uses it |
| A Kafka trigger with a broker far away did not start | The client library gave up connecting after one second | Ten seconds |
| On some Kafka-compatible brokers (seen with FlowMQ) no message was ever confirmed, so messages came again | The library sends an empty note in a form these brokers refuse, by closing the connection | The note is sent as empty text, which every broker takes |
| On such a broker, a Kafka trigger cut off before its first message skipped what arrived meanwhile | The starting place could not be saved before the group existed | It is saved right after joining |

### Not tested against the real service in 2.2.2

- **LinkedIn, X and Facebook statistics**, for want of test accounts, as before with WhatsApp, Telegram, Facebook Pages and YouTube. Every step and trigger was tested with stand-in servers that answer as the services' documentation says.
- **Wix**: the same. Wix accepted the key of a real account, but that account has no site to try the steps on.
- **X mentions**: X gives only the newest 800. When more arrive between two checks, the trigger says that some may be missing.
- **Lost connections** of SQL Server and Oracle: guarded, not tried with real servers.

### 2.2.2 release gate

- New tests `lostconnections222`, `stepresult222`, `linkedin222`, `x222`, `wix222` and `samples222`; more in `kafka`, `remote`, `email220` and `social221`.
- Kafka against a real FlowMQ broker over TLS: 10 of 10.
- Real local sites: an article with a picture published on WordPress and on Joomla by the sample, and both articles found again by the samples that offer them for social media. Orders read from a real WooCommerce shop, each announced once. Telegram, LinkedIn and X were stand-ins there.
- Full suite on the final code: 912 results, 875 passed, none failed, 37 skipped (tests that need a server of their own).
- The same suites on PostgreSQL in memory (PGlite): all passed. Rounds that ran beside another test run on the same computer had time-outs; the round now runs four files at a time.
- Real local PostgreSQL and MySQL servers: 101 passed, 1 skipped. One test file tripped while closing down on the busy computer, with all its tests passed; run again alone, it was clean.
- Load test, 2.2.2 beside 2.2.1 on the same computer: the same speed, about 350 steps a second on SQLite with one engine; no failed and no repeated step.
- The guide pictures, the new samples and the Traceability page looked at in a browser. Type checks clean.

## Earlier release: 2.2.1

2.2.1 connects WhatsApp, and lets Sutras do more with Telegram, Facebook Pages and YouTube, with triggers that lose nothing when the server restarts. It also repairs the Facebook connection, which used a version of Meta's API that has ended.

- **WhatsApp**: messages, approved templates, files, buttons, lists and reactions through Meta's Cloud API, and a trigger for messages and delivery reports.
- **Telegram**: buttons, albums, locations, editing and deleting messages, and saving received files. The trigger has an output for pressed buttons.
- **Facebook Page**: photos, videos, planned posts, and comments; a trigger for new comments and posts. A **long-lived token** kept as a secret can take the place of a sign-in.
- **YouTube**: comments, playlists, captions and deleting a video; a trigger for new comments and videos.
- **Every setting can be a property**, in steps, triggers and connections alike, also the choices that show or hide other settings.
- **New sample Sutras**: *WhatsApp order status*, *Telegram approval*, *Facebook comment alert* and *YouTube comment helper*.

### Upgrading to 2.2.1

- **Facebook connections**: press *Reconnect account* once. Sign-ins made before last only some hours.
- **Telegram triggers** handle what was sent while the server was down, up to 24 hours back.
- **Long Telegram messages**: plain text over 4096 characters goes out in parts; a caption over 1024 characters fails the step.
- **The guides** are in the package as before; the separate documents archive is no longer on the release page.

### Fixes in 2.2.1

| Seen | Cause | Now |
|---|---|---|
| Facebook connections used version 19.0 of Meta's API, which ended on 21 May 2026. Meta answered with a later version, which ends on 21 January 2027 | The version was written in three places and never raised | Version 27.0, in one place, with a setting on the connection. *Test connection* says when Meta answers with another version |
| A Facebook sign-in stopped working after some hours, though the guide said 60 days | Facebook's first token is a short one, and it was not exchanged | It is exchanged for one of about 60 days. The Page token taken with it is kept, encrypted, and has no end date |
| Messages sent to a Telegram bot while the server restarted, or while its Sutra was being deployed again, never started a run | At each start the trigger skipped everything that was waiting | The place reached is saved; Telegram keeps messages for 24 hours |
| A Telegram message over 4096 characters arrived cut off, and the step still said it was sent. Captions over 1024 characters the same | The text was cut to Telegram's limit without a word | A plain message goes out in parts; a caption that is too long is an error that says so |
| A GitHub trigger whose *How* was a property with the value *signed messages* had no address: GitHub got 404 | The gateway looked at the setting as written, not at the value of the property | The value counts, for the GitHub trigger and the new ones |
| When a PostgreSQL server used by a Sutra restarted, or closed its connections, the whole engine could stop | An error on a connection that no step was using was caught by nothing | It is logged, and the next query opens a new connection. A connection cut inside a transaction fails that step only. The same guard is in place for SQL Server, not tested against a real one |
| When a setting such as *Operation* was a property, the settings that depend on it disappeared from the step | They were compared with the name of the property | They are all shown, because the value may differ on each server |

### Not tested against the real service in 2.2.1

- WhatsApp, Telegram, Facebook Pages and YouTube, for want of test accounts: every step and trigger was tested with stand-in servers that answer as the services' documentation says, signed messages included. Checked with Meta itself, without an account: which version answers, and that it takes the token in a header.

### 2.2.1 release gate

- New test `social221`: WhatsApp, Telegram, Facebook Page and YouTube steps and triggers against stand-in servers: limits, errors without tokens, wrong signatures, repeated deliveries, many messages in one delivery, restarts, the exchange of the Facebook token, a long-lived token from a secret, every setting as a property, and the four samples.
- New test `dbpool-lost`: a real PostgreSQL server closes an idle connection and one inside a transaction; the engine goes on. The fault was found by the CI run before the release.
- The guide pictures and the new forms looked at in a browser.
- Full suite on SQLite, with real PostgreSQL and MySQL servers: 882 results, 867 passed, 13 skipped, 2 failed at first. One was a real fault, two steps of a new sample too close together, and is fixed. The other was a test of connection limits in the PostgreSQL round that timed out while the computer was busy. After that, the sample suites and the whole PostgreSQL round, `social221` included, passed. Type checks clean.
- Full suite again after the PostgreSQL connection fix: 883 results, 868 passed, 13 skipped, 2 failed at first: the new test file had no licence header, and three tests of the PGlite round timed out with three parts of the suite running at once. The header was added; both then passed, the PGlite round run alone.

## Earlier release: 2.2.0

2.2.0 shows where every mapped value comes from, connects GitHub, WordPress, Joomla and weather services, answers and files emails, and fixes email triggers that could start many runs for one email.

- **Mapping**: each reference in the selected field has the number and colour of its source step, with a list of the steps below. References use step names (`steps.Find customer.name`); `nodes.` keeps working. Pipes and functions are dragged onto a value.
- **GitHub**: issues, comments, pull requests, files, releases and workflow runs, and a trigger, at intervals or by signed messages.
- **WordPress and Joomla**: articles created and updated, images uploaded, main images set, and an image inside a text replaced.
- **Weather**: now and a forecast, from Open-Meteo (no key for non-commercial use) or OpenWeather.
- **Email**: a reply in the same conversation; search, read, move and mark. The email trigger creates the folder it moves emails to.
- **New sample Sutras**, among them *Website form to action*, which reads Metro Form Builder entries. Bundled samples and guides use step names.

### Upgrading to 2.2.0

Upgrade from 2.1.0 or later: unpack 2.2.0 in a folder of its own and run `bin/sutraflow upgrade` from there. It adds one table, `trigger_state`. The Administration Guide, *Upgrading*, has the notes for each version.

**What changes for you:**
- **Email triggers set to *leave***: one run for each email from now on. At the first check after the upgrade, each email that is unread then starts one more run.
- **Email triggers set to *move***: a missing folder is created. Untick *Create the mailbox if missing* to be told instead.
- **`| json` with a missing value** inside a larger text writes `null`.
- **Releases made with 2.2.0** use `steps.` and need a 2.2.0 server.

### Fixes in 2.2.0

| Seen | Cause | Now |
|---|---|---|
| An email trigger set to *leave* started a run for the same email at every check, by default each minute | The email stays unread, and nothing noted that it was handled | Handled emails are kept in the database: one run for each, also after a restart |
| An email trigger set to *move* did the same when the folder did not exist, while its status said *Checked INBOX* | The mail server refused the move, and the answer was not looked at | The folder is created. With that option off, the trigger says the folder was not found and starts nothing |
| Renaming a step *Orders* also changed references to *Orders by category* | The old name was replaced wherever the text began with it | Only the exact step name changes |
| After a rename, some references still had the old name | References in quotes, step settings and line conditions were not searched | All of them follow the rename |
| A JSON body was broken when a mapped value was missing | `\| json` wrote nothing for it | It writes `null`; alone in a field the value stays missing |
| A step put between two steps silently changed what the next step read | `input` always means the step just before | The designer asks whether the next step keeps its earlier source |
| In windows narrower than about 1200 px the version badge covered *Admin Console* | The badge was placed over the bar | It has its own place, and the bar wraps |
| With the *Input* tab open, the studio scrolled sideways below 1460 px, the size of most laptops, and the lists were too thin on small windows | The three columns asked for more than the window | They fit from 800 px on; on small windows the palette makes room |
| Now and then a step with a Google, Azure, Databricks, Firebase or OAuth connection failed with *read ECONNRESET* while asking for its access token, after some seconds without calls | The other server had just closed the kept connection, and the token request was not repeated | It is repeated once. A one-time sign-in code is still sent only once |
| During a move from SQLite to PostgreSQL, the *Database* page could show *idle* for an instant | The page read the status file while it was being rewritten | The file is swapped in whole |
| The guide's example `number:2` did not round | `number` turns text into a number | The guide uses `round:2` |

### Not tested against the real service in 2.2.0

- GitHub's signed messages, which need a public address: tested with GitHub's published example and a stand-in. Releases and workflow runs in the GitHub trigger, and *start workflow*: tested with stand-ins only.
- The paid Open-Meteo service.

### 2.2.0 release gate

- New test `mapping220`: references by step name in templates, formulas, JSONata and line conditions; renaming; a step put on a line; pipes and functions; numbers and sources.
- New test `connectors220`: GitHub, its trigger and signed messages, Open-Meteo, OpenWeather, WordPress and Joomla, against stand-in servers.
- New test `email220`: the email trigger's *leave* and *move*, the Mailbox step, replies, and the email and website form samples, against a small IMAP server.
- `sample-data`: *Remove samples* never opens the website database that the form sample reads.
- `pyyoutube`: a token request is repeated once after a reset connection; a one-time sign-in code is not.
- Checked against the real services: GitHub (a test repository), Open-Meteo and OpenWeather, a WordPress and a Joomla site, a Gmail mailbox, and the website form sample on MySQL with Metro's own table.
- The studio looked at in a browser from 800 to 1920 px, light and dark.
- Full suite on SQLite, with real PostgreSQL and MySQL servers: 865 results, 852 passed, 13 skipped, 0 failed. PostgreSQL round: 367 results, 365 passed, 2 skipped, 0 failed. Type checks clean.

## Earlier release: 2.1.14

2.1.14 lets an MCP client use an API key kept in a Secret property, checks a first deploy against the schemas and connections the release itself brings, and updates the libraries that had security advisories.

- **MCP client, API key**: the connection has an *API key* field (a Secret property) and an *API key header* (`X-API-Key` unless set otherwise), for MCP servers whose policy asks for an API key.
- **Release check**: `sutra check` and the deploy dialog judge each Sutra with the schemas in the release and the connections as they will be after the deploy, so a first deploy shows no warnings about things that are not wrong.
- **Security**: *mysql2*, *mailparser*, *axios*, *semver* and *domutils* are updated; `npm audit` reports nothing.

### Fixes in 2.1.14

| Seen | Cause | Now |
|---|---|---|
| An MCP client could not send an API key from a Secret property, so it could not use an MCP server whose policy asks for an API key (such as X-API-Key) | Only Bearer token picked a secret; Headers are plain text, and a key typed there would sit in the connection unprotected | The MCP client has an API key field (a Secret property) and an API key header (X-API-Key unless set otherwise); a release lists the key among the secrets to add |
| `sutra check` (and the deploy check in the Admin Console) of a release going to a server for the first time warned about problems that were not there: *Selected shared schema is missing* for a schema the release brings, and *its time limit (5 s) is not longer than the Timeout of its connection (30 s)* for a connection the release brings with a 4 s Timeout | The check looked up the release's schemas and connections on the server, where a first deploy has not put them yet; a connection that was not found counted as 30 s | The check uses the schemas in the release, and the connections as they will be after the deploy: those of the release with the deployment config applied, or the one already in the project, which a deploy keeps. Real problems are still reported |
| From 23 Dec 2026 the security audit failed on GitHub CI, though every test passed | Security advisories were published for libraries SutraFlow uses: *mysql2* (high: SQL injection when the MySQL server runs in the NO_BACKSLASH_ESCAPES mode), *axios* (high; certificate requests and SOAP), *domutils* (high; comes with the email reader) and *semver* (moderate) | *mysql2*, *mailparser*, *axios* and *semver* are updated within their current major versions, and *domutils* is held at 4.1.2, because the email reader has no release with the fix yet. The audit reports nothing |
| The 2.1.14 release on GitHub had its packages but no Docker image: the image job stopped after 3 seconds with *Unable to resolve action sigstore/cosign-installer@v4* | The workflow named version `v4` of the action that installs the signing tool; that action publishes full versions only | The workflow names `v4.1.4`, so the image is built, pushed and signed |
| The guides and the release notes of 2.1.14 still spoke of 2.1.12: *What is new in 2.1.12* in the user guide, no upgrade notes for 2.1.13 and 2.1.14, example commands that fetched the 2.1.11 image, and a release page listing the 2.1.12 downloads | Each fix updated its own topic, but the parts that sum up a release were left for later, and nothing checked them | They describe 2.1.14. The example commands take the version from the program, and a test fails when the notes, the guides or the deployment files name another version than the one being released |

## Earlier release: 2.1.13

2.1.13 lets a release be deployed before its secrets are stored, keeps an agent's conversation across reloads and behind an AI guard, and checks replies against the contract version a Sutra serves.

### Fixes in 2.1.13

| Seen | Cause | Now |
|---|---|---|
| After a newer version of an API contract was saved, a deployed Sutra refused its own JSON replies with a 500 *does not match*, although it still served the older version: a field renamed in the contract broke the live API | Send HTTP response checked its body schema against the contract as it is now, not against the version the Sutra serves | A reply is checked against the version its REST service trigger serves (the deployed version, or the version a draft was built against). A newer contract changes nothing live until the Sutra is aligned and deployed again |
| The same happened to XML replies, and to replies checked against a contract type (`type\|Customer`) | These two kinds of reply were still checked against the contract as it is now | They are checked against the version the trigger serves, like JSON replies |
| When a 200 reply changed in a newer contract, *Align* marked every Send HTTP response step after that operation, 404 error replies included | Align marked all reply steps of the operation, whatever status they answer | Align marks only the steps that answer the changed status. A step whose status is worked out at run time is still marked, since it could answer that status, and so is every step when the contract's default reply changes |
| In a new agent Sutra with an AI guard before the AI agent, the agent forgot every earlier message (the chat could answer 502), unless its *Session id* was changed to `{{trigger.sessionId}}` by hand. The bundled sample already set it | The *Session id* default was `{{input.sessionId}}`: the session of the step before. An AI guard passes on its own output, which has no session, so the agent got an empty one | The *Session id* of the AI agent, Load, Save and Clear memory, and Hand off to agent now defaults to `{{trigger.sessionId}}`, the session of the message that started the run, as Agent reply already did. Directly after the trigger this is the same value as before. Steps already on a canvas keep what they have |
| After a reload, an agent's chat page was empty, though the conversation went on. An answer a person gave while the page was closed (a refund the shop owner approved) never appeared, and the page's own *Reload the page later* lost it | The page kept only the conversation token: it started every load with no messages and forgot the answer it was waiting for | The chat page and the chat button keep the last 200 messages of the conversation in the browser with the token, and any answer still being worked on. A reload shows the conversation again and the waiting answer appears when it is ready. *New conversation* at the top starts afresh; a renewed conversation starts with an empty page. Nothing more is stored on the server |
| In the Admin Console's audit log, stopping or starting ticked Sutras showed only `POST /api/console/sutras/bulk`, and stopping or starting one Sutra read *Started or stopped a Sutra*, so the log did not say which | The audit log named each action by a fixed phrase per address, without looking at what was asked | The log reads *Stopped 2 Sutras*, *Started 2 Sutras*, *Restarted every Sutra of the project*, *Stopped a Sutra* or *Started a Sutra*, from what the entry recorded. Changes to the engine status levels have words too |
| A release with Secret properties could not be deployed to a new server, though its check said ready | The project a deploy created got a new id, and a Secret property may only point at the vault names made for its own project; the release's names were made from the studio project's id. The check only looked whether the names were stored | The package records its project id, and a deploy that creates the project uses it when it is free, so the release's vault names are that project's own. When the id is taken (or the release was built before 2.1.13) the check and plan say which Secret properties would be refused, before anything changes, and a deployment config can give them names of the environment |
| A release could not be deployed until every secret it needs was stored, and a deployment config that renamed a Secret property was still checked against the studio's name | Missing secrets stopped the deploy, checked under the release's own names | The check uses the names the deployment config gives. A secret not stored yet warns: the Sutras that need it, or a Secret property with no secret chosen, or a project property the project does not define, are deployed stopped and listed in the report, and Start in the Admin Console is refused until it is added |
| A release built while one of its Sutras was undeployed took that Sutra down where it was running, without anyone approving it: the plan listed it as *deployed again* | A Sutra the release marks not deployed is undeployed by the deploy, but the plan only counted Sutras left out of the release as undeployed | The plan lists such a Sutra as *undeployed* (Admin Console, designer, `sutra check`), and the deploy needs the project name typed or the plan id, like any other undeploy. Sutras of other projects, and unchanged Sutras of the same project, keep running: tested with their listeners and APIs |
| CI did not build the Docker image; only a release tag did | The image was built in the release workflow only | CI builds the image once every check has passed, starts it, checks its health, version, pages and non-root user, and keeps it as a build artifact for 7 days. Nothing is pushed to a registry |
| On GitHub CI, a real-PostgreSQL test sometimes failed with *terminating connection due to administrator command* (the pgvector knowledge test on 21 Dec 2026), while it passed alone | The PostgreSQL (PGlite) rerun of the test suites also repeated the tests against the real database server, at the same time as the main run; test databases were named by the millisecond, so one copy could drop the database the other was using | The PGlite rerun leaves the real-server tests to the main run, and every test database name has a random part. Only the tests changed, not SutraFlow |
| From 17 Dec 2026 every CI run on GitHub failed at its security audit, before any test ran | Security advisories were published for the MongoDB driver (critical: SRV lookup could send database traffic outside the expected domain), the SQL Server driver *tedious* (high) and the web build tool *vite* (critical) | The MongoDB driver is 7.10.1, *mssql* 12.8.9 with *tedious* 20.6.0, and *vite* 8.4.4, all within their current major versions; the audit passes at high. CI now runs the audit after the tests, so a new advisory still fails the run but the test results are always there. The release workflow's artifact, Docker and cosign actions moved to their Node 24 versions |
| An API security policy whose accepted keys were picked from a Secret property answered every call that sent a key with a 500 (*the selected stored secret is not behind a Secret property*) | The list of accepted keys was filled with the property's value instead of the name of its stored secret; signing secrets and Basic passwords the same | Accepted keys, signing secrets and Basic passwords picked from a Secret property resolve to the stored secret, and callers with the right key are let in. Stored secret names written directly keep working |
| A new SQL script step showed two errors before anyone typed | Its example script used `:id` and `:name`, but its *Parameters* were empty | The example script and its Parameters match |
| A new API contract showed warnings before anyone typed (one in OpenAPI, two in RAML) | The starting templates had problems of their own | The starting templates have no errors and no warnings |

## Previous release: 2.1.12

Prepared 2026-12-09. Copyright (c) 2026-27 Surya Partap Singh, MixAgile.com. AGPL-3.0-only; a commercial licence is available.

| Download | For |
|---|---|
| `sutraflow-2.1.12-windows.zip` | Windows 10, 11 and Windows Server 2019 or later |
| `sutraflow-2.1.12-windows-x64-offline.zip` | The same with the runtime packages inside, for servers without the npm registry |
| `sutraflow-2.1.12-linux.tar.gz` | Linux (x64 or arm64); also macOS |
| `sutraflow-2.1.12-docs.zip` | The user guide, the Administration Guide, the Sutra Design Guide and the architecture page, to put on a website |

Each comes with a `.sha256` file to check the download: `sha256sum -c <archive>.sha256`, or on Windows `Get-FileHash <archive> -Algorithm SHA256`.

2.1.12 is about running Sutras in production, and about bringing in API contracts you already have. Many Sutras of a project can be stopped, started or restarted at once, as one change, from the Admin Console or the command line. Listeners (mailboxes, queues, folders, chat) now start again only when something they use changes: saving one connection or one stored secret restarts only the listeners that use it, and a change made on another engine of a cluster, a Restart included, does the same on the leader. The Administration Guide has a new part, *Pausing Sutras in production*.

### In short

- **Stop, Start and Restart for many Sutras**: on the Admin Console's *Applications* page, tick Sutras (the header box ticks every Sutra of the project shown) and choose *Stop*, *Start* or *Restart*. The confirmation lists them; they change together as one change, so the routes, timers and listeners hear of it once. A Sutra already in that state is left alone, and Restart leaves stopped Sutras stopped. Each Sutra's outcome is reported; one that cannot change does not stop the others.
- **From a shell**: `sutra sutras stop | start | restart` takes several Sutra names, or `--all` for every deployed Sutra of the project. New admin route `POST /api/console/sutras/bulk` (`{projectId, action, ids}`), under the Operate permission on that project.
- **A connection saved restarts only its listeners**: a listener starts again when a connection it selects changes, or a connection behind that one, or a stored secret any of them selects. Every other listener keeps running. A new password reaches a running mailbox or broker listener without a Restart.
- **Clusters**: a Restart is recorded on the deployment (new column `deployments.restarted_at`), so the leader restarts only that Sutra's listeners, wherever Restart was pressed. Other changes made on another engine (a deploy, a connection, a secret) also restart only the listeners they touch, where 2.1.11 restarted all of them.
- **Importing API contracts**: *Import* (beside *New contract*, and *Import files or a folder* in the New API contract window) takes files, a whole folder or zips. A folder keeps its structure, so `!include` and `$ref` between its files work; a zip is unpacked into a folder named after it and the zip itself is not kept. Before saving, the import tree shows each file as *New*, *Replaces*, *Unchanged*, *Kept* or *Removed*, the main file, and the problems the contract would have (missing includes, references outside the folder or to http addresses, files that do not parse, files nothing refers to). JSON schemas or examples on their own get a short RAML or OpenAPI specification that includes them. *Import into it* on an open contract adds files (optionally into a folder) and asks to confirm, with the list, before it replaces or removes any. New admin route `POST /api/contracts/import/preview`.
- **User guide, AI concepts**: a note on response time. A model call takes 500 ms or more, often seconds; a busy hosted provider can take a minute or answer 503 (seen with Gemini's flash model at 75 s while flash-lite answered in under a second).
- **Administration Guide**: *Pausing Sutras in production* (when to stop what: maintenance on an outside system, a changed password, a misbehaving listener, an incident, engine work, changes in a cluster), and the upgrade notes for 2.1.12.

### Install and upgrade

Install as for 2.1.11. Upgrade from 2.1.0 to 2.1.11: unpack 2.1.12 in a folder of its own and run `bin/sutraflow upgrade` from there. The database changes add one column, `restarted_at`, to `deployments`; *Compare the data* reads each table on its earlier columns, so it is not counted as a change.

**What changes for you:**
- **Saving a connection or a stored secret** no longer restarts every listener of the engine; only those that use it start again.
- **Restart on a stopped Sutra is refused** (*This Sutra is stopped: start it instead*); 2.1.11 started it. Scripts that used Restart to start a Sutra use Start.
- **API callers**: new admin route `POST /api/console/sutras/bulk`.
- **Uploading into an existing contract** (`POST /api/contracts/upload` with an `id`) now keeps the contract's other files (send `keep: false` to replace them all, as before), and answers 409 when files would be replaced or removed until the call sends `confirmReplace: true`.

### Fixes in 2.1.12

| Seen | Cause | Now |
|---|---|---|
| Saving one connection stopped and started every listener of the engine: every mailbox, queue, folder and chat listener, also those that never use it | A connection change rebuilt all listeners | Only the listeners that select the connection, or a connection behind it, start again |
| A changed mailbox or broker password did not reach a running listener: it kept trying the old one until someone pressed Restart | Nothing told the listeners that a stored secret had changed | Saving or deleting a stored secret restarts the listeners whose settings or connections select it |
| In a cluster, one deploy or one Restart on another engine restarted every listener on the leader | A Restart was known only to the engine where it was pressed, so the leader rebuilt every listener to be safe | A Restart is recorded on the deployment; the leader restarts only the listeners a change touched |
| Stopping an application of many Sutras for maintenance meant one Stop per Sutra, each its own change | Stop, Start and Restart worked on one Sutra at a time | Tick several, or the whole project, and change them as one change (also `--all` from a shell) |
| Restart on a stopped Sutra started it | Restart was a stop followed by a start | Restart is refused for a stopped Sutra, and leaves stopped Sutras stopped in a bulk Restart |
| The New API contract window had no way to import an API you already have, and picking several files lost their folders, so `!include types/order.json` broke; a JSON Schema on its own was refused (*No specification found*) | Upload sat beside *New contract*, kept only file names, and needed a RAML or OpenAPI file | *Import* takes files, a folder (structure kept) or zips, shows the import tree with its problems before saving, and gives JSON schemas or examples alone a short specification that includes them |
| Uploading a new version of a contract replaced all its files without a word | The upload overwrote the contract | Importing into a contract keeps its other files and asks to confirm, listing them, before any file is replaced or removed |

### 2.1.12 release gate

- New test `bulk2112`: ticked Sutras and a whole project stop, start and restart as one change, and only their listeners stop or start; Sutras already in that state are left alone and Restart leaves stopped ones stopped; another project is untouched; a wrong action, a missing project or a Sutra of another project changes nothing; an operator of one project is refused on another; a saved connection or a changed stored secret restarts only the listeners that use it, and another connection or secret none; a Restart recorded on the deployment (as from another engine) restarts that Sutra only; Restart on a stopped Sutra is refused.
- New test `contractimport2112` (8 tests): a folder with nested includes becomes a contract; missing includes, references outside the folder, URLs, bad JSON, unused and non-contract files are listed by file; a zip among the files is unpacked into its own folder and not kept, a zip alone is the whole contract; importing into a contract refuses (409) to replace or remove files without confirming and keeps the rest; JSON schemas and an example alone get a RAML or OpenAPI specification with no problems of its own; one project cannot import into another's contract. In a browser on a fresh studio: a folder import with its tree and problems, then an import into it with a zip that replaced two files, confirmed in the *Replace files?* window; and a schema-only import.
- New test `contractscope2112` (3 tests): two contracts of one project both hold `openapi.yaml` and `schemas/customer.json` with different content, stored apart, and on the gateway each checks requests with its own `customer.json`; a second Sutra serving the same method and path is refused at deploy, in the same project and in another; a reference into another contract does not resolve (error), while a project schema is shared through `project/`; contract names are unique in a project, case ignored.
- After the contract import: the full suite again (real PostgreSQL and MySQL) 800 tests, 787 passed, 13 skipped, 0 failed; 4810 reinstalled from the rebuilt offline package (*Compare the data: unchanged*), where the import (folder, zip into a folder, replace refused until confirmed, schema only, reference outside the folder) and the bulk and listener check passed.
- Full suite (SQLite, with real PostgreSQL and MySQL): 792 tests, 777 passed, 13 skipped, 2 failed: both the command help layout check (a usage line without its description, also counted in the PGlite run); fixed, and the regression file then passed 29 of 29.
- On 4800 (the source folder, SQLite): six listeners; a bulk Stop of two stopped only those, a bulk Start of the project started them and left the running four alone, a bulk Restart of one restarted only it, saving one mailbox connection restarted only its listener, changing the stored password behind the other restarted only that one, saving an unused connection restarted none, and a bulk Stop of the project stopped all six (answers in 11 to 22 ms).
- On 4810 (Laragon, PostgreSQL) upgraded from 2.1.11 with the offline package: *Compare the data: unchanged*, backup checked; the same check passed; the runtime check of every palette and every sample passed with no missing file and memory at 239 MB.
- Real services from the maintainer’s connection details (everything except Kafka): remote PostgreSQL, MySQL and MongoDB Atlas, RabbitMQ and ActiveMQ passed their live tests; the MongoDB, RabbitMQ HTTP and ActiveMQ REST samples finished on 4810 as test and deployed runs; Gemini answered a prompt step. Firebase signed in, but Firestore and the Realtime Database are not enabled in its Firebase project yet.

## Previous release: 2.1.11

2.1.11 calls and publishes APIs by contract. Send HTTP request can call an operation of an API contract or a Resources service by its names, with the method, path, parameters and schemas from the API and every reply checked against it, and a call can be mocked in design and test runs: the contract's example, a fixed reply, an error or a Sutra, chosen by conditions. A deployed API can publish its contract and an API console with *Try it*, under its base path and behind its security policy. A REST service can set its own *Reply wait*, and the design check keeps the time-outs of an API that calls another one in order, so callers never get 504 while the outside service is still within its time.

### In short

- **Call by operation**: Send HTTP request has *Call*: URL (as before) or Operation. Pick the API (a contract or a Resources service of the project) and the operation by its names (*Order · ReadOrder*); method and path come from it, its parameters are filled by name, the request is checked against its schema, and replies against the response declared for their status (*Check replies*: off, report, fail the step).
- **Mock this call** (design and test runs only): answers with the contract example (a chosen status, the success status, or any example), a fixed reply, an error (a status, a refused connection, a timeout) or a Sutra that gets the request. *Only when* conditions on a parameter, query, header or body field choose the answer; the first that matches wins, and when none does the service is called. Deployed runs always call the service; packages warn while a mock is on.
- **Publish contract** (REST service with Resources or an API contract): the contract as written at `<base path>/openapi.yaml` (and `.json`) or `<base path>/api.raml` with the files it refers to, the OpenAPI a RAML contract or the Resources were read into, and an **API console** at `<base path>/console`: operations, schemas and examples, with a *Try it* form that sends real requests. All behind the API's security policy; the console page holds no API data until the caller's credential opens it.
- **The gateway's OpenAPI** now describes Resources and API contract services from their API with every response, gives One operation services the reply schema of their *Send HTTP response* steps, and is offered as YAML too (`/openapi.yaml`; in the Admin Console, *OpenAPI (YAML)*).
- **Reply wait per REST service, time-outs in order**: the REST service trigger has *Reply wait (ms)* (empty: the one in Admin, Tuning). The design check warns when a call step's *Timeout* is not longer than its connection's, or when the outside calls before a reply (every try, with the waits between them) can take longer than the Reply wait less 2 seconds, and says what to set. The step's *Timeout* hint names the connection's Timeout.
- **Contract editor**: problems are underlined where they are written in the specification, their lines tinted; point at one to read it, and the cursor's line shows its problems under the text.
- **Samples**: OpenAPI and RAML alike, each served built, served mock first and called by operation. New: *Sample: Orders API from RAML*, *Sample: Orders API from OpenAPI, mock first*, *Sample: Order client by operation* and *(RAML)*, and *Sample: Employee client with mocks* with *Sample: Employee mock answer* (error and Sutra answers). New sample *Quote API calling an outside rates service*: our published API prices a basket in rupees with discount rules, calls a free exchange-rate service (Frankfurter, no key), converts every amount and applies an approval rule; rupees skip the call, an unknown currency gets 422, no answer after retries 503 with `Retry-After`; time-outs 4 s < 5 s < 13.5 s < 20 s.
- **Smaller packages, only what runs**: the runtime packages are kept to their code, data and licences (no type definitions, source maps, tests, examples or binaries for other systems), in the offline archive, the container image and after `sutraflow setup`. The offline archive drops from 21,481 files (162 MB unpacked, 52.7 MB to download) to 7,603 files (79.6 MB, 28.7 MB). No tests, sources or build tools ship, and only this release's package receipt.
- **Deploying and undeploying, one change at a time**: undeploying a Sutra stops only its own listeners and lets go of what they held; the other listeners keep running. Deploys, undeploys, package deploys, imports, rollbacks, stop, start and restart are taken one at a time, and each answers once its listeners are stopped or started (15 s at most). A package deploying many Sutras starts their listeners once, after the whole package is in. *Restart* in the Admin Console still starts that Sutra's listeners again with the current connections.

### Install and upgrade

Install as for 2.1.10. Upgrade from 2.1.0 to 2.1.10: unpack 2.1.11 in a folder of its own and run `bin/sutraflow upgrade` from there. No new tables or settings.

**What changes for you:**
- **Nothing for existing Send HTTP request steps.** They read as *Call: URL* and run as before.
- **API callers**: new admin routes `GET /api/rest-service/apis` and `GET /api/rest-service/api-operations`.
- **Package checks and deployment plans** warn about steps whose *Mock this call* is on.
- **Publishing is off until you turn it on**: *Publish contract* on the REST service trigger, then deploy the Sutra again. The Admin Console *APIs* page lists published APIs with their contract and console addresses.
- **The gateway's OpenAPI changes shape for contract services** (if you publish it at `/openapi.json`): their operations now appear under their contract's names with full responses, and their types under `components/schemas` prefixed with the API title.
- **Samples**: *Sample: Orders API from OpenAPI* and *Sample: Orders API from RAML* have *Publish contract* on, so their consoles are at `/samples/api/orders/v1/console` and `/samples/api/orders-raml/v1/console` once deployed. *Sample: Orders API from RAML, mock first* now serves `/samples/api/orders-raml-mock/v1`; `/samples/api/orders-raml/v1` is served by the new built *Sample: Orders API from RAML*. Samples already in a project keep their paths.

### Fixes in 2.1.11

| Seen | Cause | Now |
|---|---|---|
| Calling an API described by a contract meant copying its paths, parameters and schemas into each Send HTTP request by hand, and nothing noticed when they drifted | Send HTTP request knew only a method and a URL | A call can name an operation of the contract; method, path, parameters and schemas come from it and replies are checked against it |
| A chain of Sutras could not be tested before the service it calls existed, or with the service's errors | Only the REST service trigger could mock | Mock this call answers a call in design and test runs, by conditions |
| The gateway's OpenAPI (`/openapi.json`) left out Resources and API contract services, and the Admin Console's showed them with one generic reply and no schemas | The gateway's OpenAPI was built from One operation routes only | Contract and Resources operations are described from their API, with every response and its schema |
| The contract editor marked a problem only by colouring its line number; the text gave no sign where the mistake was, and a problem on an operation pointed at the line after its key | Problems carried a line only, and a block value was located by where it starts, not by its key | Problems are underlined where they are written (syntax errors at their column) and their lines tinted, with the message on hover and under the text for the cursor's line; problems point at the key itself |
| An API whose Sutra called a slow outside service answered its callers 504 while the service was still within its time, and the run went on without anyone waiting | Every REST service used the one system *Reply wait* (60 s), and nothing compared it, or a step's *Timeout*, with the connection Timeout and retries of the calls before the reply | A REST service can set its own *Reply wait*; the design check warns when a step limit is not above its connection Timeout or the calls before the reply, retries included, can outlast the Reply wait |
| An upgrade from 2.1.7 (on 4810, PostgreSQL with stored secrets) stopped at *Compare the data* with *Changed by the upgrade: secrets* and put 2.1.7 back | The installer compared whole rows after the database changes, and 2.1.8 adds `project_id` to every stored secret | Each table is compared on the columns it had before the upgrade; a real change names the table and whether rows or values changed |
| The upgrade page stayed on *Stop* for about four minutes while the next step ran | *Program files free* opened some 21,000 old program files without letting the installer answer the page meanwhile | The check lets the page ask for progress as it goes, so the step that runs is shown |
| The offline archive held 21,481 files, two thirds of them never run, and unpacking and upgrading it took minutes on Windows | npm installs packages as their authors publish them, with type definitions, source maps, tests, examples, change logs and native binaries for every system; antivirus scans each file | `bin/prune-runtime.mjs` keeps only code, data and licences and checks every package still loads: 7,603 files. *Program files free* checks 16 files at a time |
| `sutraflow upgrade` opened the installer with *Install* chosen | The command was not passed on to the installer page | It opens with *Upgrade* chosen |
| Undeploying many Sutras one after another (or deploying a package of them) could make the engine stop answering while its memory climbed to many gigabytes (seen on 4810 at 11 GB, with the samples and their secrets set) | Every deploy or undeploy stopped and started every listener of the engine (mailboxes, queues, chat), and quick changes queued one such restart each; a hundred undeploys meant a hundred reconnects of every broker listener | Only the listeners of the Sutras that changed stop or start; the others keep running. One restart waits at most, covering every change before it; a package is one change; deployment changes are taken one at a time and answer when applied. Memory stays flat (under 300 MB in the same test) and falls back when Sutras are undeployed |
| `npm audit` reported advisories in packages SutraFlow uses: `minimatch` and `glob` (high, inside the gateway's static files), `basic-ftp` and `fast-xml-parser` (moderate), and CI stopped at its audit step | Advisories published after the versions were chosen; `glob` and `minimatch` were held at older versions by an override | Updated to the fixed releases (`glob` 14.0.7, `minimatch` 11.0.10 in the override, the others in the lock file); `npm audit` finds nothing |
| A deployed *Sample: Order client by operation* (and its RAML twin) failed with only *Invalid URL* | A call by operation without a connection has just the operation's path to call, and the step passed it on as it was | The step says *No address to call: /orders/A-1001 is not a full address* and to select a connection whose Base URL is the API's address (design and test runs keep using the sample's mock) |
| The engine log filled with *Unhandled error (the engine keeps running): IMAP password is not set* every poll of an Email trigger whose mailbox password was not set | The poll's error escaped the trigger instead of becoming its status | The trigger shows the problem in its status; nothing is logged as an unhandled error |

### What is new in 2.1.11

#### Send HTTP request

- **Call**: URL or Operation. **API operation**: the API (API contracts and Resources services of the project) and the operation, grouped by resource, labelled *Resource · Operation name* with method and path. Picking it sets the method, the body schema (for mapping the request), the response body schema (for later steps) and a parameter row per parameter.
- **Parameters** (Input tab): values by name; path parameters fill the path, query and header parameters go as such, other rows as query parameters. A required parameter missing is a design warning and fails the step before calling.
- **Check replies**: Report (default) adds `replyProblems` to the output and a warning to the run log; Fail the step; Off.
- **The connection holds the API's address with its base path**, so one contract serves test, production and the contract's mock service.
- **Design errors**: no API or operation chosen, an API that no longer exists or has errors, an operation the API no longer has, mock answers that cannot work (a contract example while calling by URL, no Sutra chosen, an error status that is not one).

#### Mock this call

- Answers in order; *Only when* conditions (parameter, query, header, body field equals a value, with `{{ }}` references) choose; an answer without conditions always applies.
- Contract example: a chosen status and example, the success status (201 for POST, else 200), or any example at random. Fixed reply: status, content type, headers and body. Error: a status, a refused connection, a timeout. Call a Sutra: gets `method`, `path`, `params`, `query`, `headers`, `body`; its result (`{ status, headers, body }` or the body) is the reply.
- Mocked replies are checked like real ones; the output has `mocked: true` and `mock`, and the run log names the answer used. Deployed runs never use them.

#### Publishing

- **Publish contract** on the REST service trigger (Resources or API contract). With a split API, the first deployed Sutra with it on publishes the API, behind its policy.
- **Addresses under the base path**: `openapi.yaml` and `openapi.json` (an OpenAPI contract byte for byte in its own format, the other format converted; a RAML contract or Resources: the OpenAPI 3.1 they were read into, one document with the types under `components/schemas`), `api.raml` for RAML, every other file of the contract at the path its references use, `console`, and `console/api.json` (the API as one OpenAPI document, for the console). An operation of the API at the same address is served as the operation.
- **Security**: everything but the console page needs the API's credential. The console page holds only the policy kind and header name and asks for the credential (API key, user name and password, or access token; a client certificate is the browser's; HMAC signing is not offered). It has a strict content security policy, cannot be framed, and keeps the credential in the page only.
- **API console**: operations by resource with parameters, request bodies, every response, schemas and examples; the contract files, read with the credential, shown or saved; *Try it* fills parameters and the body from the examples and shows the status, time, headers and body. A note says it sends real requests (on production: they change real data).
- **Gateway OpenAPI**: contract and Resources operations with their responses (each API's types prefixed with its title), One operation replies typed by their *Send HTTP response* body schema, unique operation ids, and YAML at `/openapi.yaml` and `GET /api/gateway/openapi?format=yaml`.
- **Admin Console**: *APIs* lists published APIs with their contract and console links; `GET /api/gateway/apis` returns them as `published`.

#### Time-outs in order

- **Reply wait (ms)** on the REST service trigger (One operation, Resources and API contract), from 1 s to 10 minutes; empty uses *Reply wait* in Admin, Tuning. Used by the gateway for that service's callers.
- **Design check**: for each Send HTTP request and SOAP call, one try lasts at most the shorter of its connection *Timeout* and its step *Timeout*; every try adds the retry waits (doubling). A warning when the step *Timeout* is not longer than the connection's, and when the calls on the way to a reply step add up to more than the Reply wait less 2 seconds (SOAP and MCP: the system Reply wait). Calls after the reply do not count.
- **Sample**: *Quote API calling an outside rates service* (`/samples/api/quotes/v1`, published with a console): logic before the call (line totals, discount rules), the outside reply mapped to our contract (every amount converted, an approval rule, a validity time), its 404 mapped to our 422 and its time-outs and 5xx after 3 tries to our 503 with `Retry-After`, its messages kept in the log. The connection *Sample Frankfurter rates* points at `https://api.frankfurter.dev/v1`.

#### Smaller changes

- **Documentation**: the chapter *Building an API from a contract* gains *Calling an API by operation*, *Mock this call*, *Publishing the contract and the API console* and *Time-outs in order: an API that calls another one*; *What is new in 2.1.11*; the new sample in the Sutra Design Guide; the Send HTTP request and REST service references.

### 2.1.11 release gate

- New test `callop2111`: operations by contract and by Resources service, picked by their names; parameters, request schema and reply checks per status; each mock kind; any example within the declared ones; 201 for POST; Only when order and fall-through to the real call; mocks ignored in deployed runs; the package warning; the client sample.
- Full suite after phase 6 (SQLite, local services): 755 tests, 718 passed, 36 skipped, 1 failed (stage217: a 401 sign-in, unrelated; passes on its own) (after fixing two failures the first run found: the new sample missing from the sample filing list, and the mock check reading the run of a step tested on its own).
- Full suite after phase 7 (SQLite, with real PostgreSQL and MySQL): 776 tests, 762 passed, 12 skipped, 2 failed; both were the README test count, behind by the 6 new tests (the PGlite run repeats that check). Fixed; the regression file then passes.
- New test `publish2111`: publishing off serves nothing; an OpenAPI contract published byte for byte with its referenced file, behind the policy; YAML and JSON the same document; RAML as written and as OpenAPI; Resources; an operation at the same address wins; the console page holds no API data and has a strict CSP; the console data and the gateway OpenAPI pass the OpenAPI 3.1 structure checks (paths, responses, parameters, unique operation ids, every `$ref` resolving in the document) and read back without errors. The official OpenAPI 3.1 JSON Schema is not bundled, so it is not used.
- Checked in a browser: the console asks for the key, refuses a wrong one, lists operations and schemas, shows the contract read with the key, and *Try it* reaches a built operation (a run) and an unbuilt one (the mock reply); no sideways scrolling at phone width.
- New test `quote2111`: the quote sample has no design warnings and its clocks in order (4 s < 5 s < 13.5 s + 2 s < 20 s); the design check warns for a step limit under its connection Timeout and for calls that outlast the Reply wait, not for calls after the reply; deployed against a local stand-in for the rates service: the quote converted and its rules applied, rupees without a call, 404 to 422, a contract-refused request never calling out, a 3 s answer and two hung tries then an answer arriving with the system Reply wait lowered to 5 s (the trigger's 20 s used), and a failing service giving 503 with `Retry-After` after 3 tries, its message not in the reply. Opt-in `SUTRA_LIVE_APIS=1` calls the real Frankfurter service; passed on 4 Dec 2026.
- Full suite after the Quote API sample (SQLite, with real PostgreSQL and MySQL): 780 tests, 767 passed, 0 failed, 13 skipped (after adding the sample to the list used to file old samples, which the first run caught).
- On 4800 (the 2.1.11 build): the sample added to a new project, deployed, and called through the gateway on 8080 against the real rates service: EUR (gold, 10% off) and USD (a 2,28,000-rupee basket, approval needed) converted at that day's rates in under a second, INR answered without a call, XYZ 422, a request the contract refuses 400 with its errors, the console and the contract served.
- On 4810 (Laragon, PostgreSQL, 2.1.7) with the web installer of the first 2.1.11 package: the upgrade stopped at *Compare the data* (*Changed by the upgrade: secrets*) and put 2.1.7 back as designed (runtime, settings and database restored from the checked `pg_dump`, started, answering 2.1.7). Fixed as above with a new test in `install` (a secret, then the column an upgrade adds: the same data; a changed value still found); the packages were built again. The rebuilt offline package then upgraded 4810 from 2.1.7 to 2.1.11 through the web installer (opened with Upgrade chosen; the page followed *Program files free* through its six minutes): every step passed, *Compare the data: unchanged*, backup `pg_dump` checked (62 tables); 4810 answers 2.1.11, ready, with its 105 Sutras, 4 projects and 3 secrets, the admin API and gateway 8090 answering.
- Smaller packages: the pruned offline package (7,603 files) was checked by the full suite against its own runtime packages, a static search for every file the code refers to (none removed), and a runtime check (below) on SQLite, on 4810 (PostgreSQL) and in the container: every activity of the 22 palettes test-run (123 runs) and every trigger deployed (20), the 115 samples checked, test-run (66) and deployed from the designer and as one package, the gateway's APIs, consoles and dashboards called, and the editor's 142 activity inspectors opened in a browser. No sign of a missing file anywhere. A first version of the pruner removed a chart library's own code file named `history.js`; fixed (code files are never removed) with a test.
- Undeploy memory: the runtime check's admin step (every sample deployed, the missing secrets set to placeholders, every Sutra undeployed one by one, then the package deployed) made the 2.1.11 build stop answering with its memory at 7 to 12 GB, on 4810 twice and in 2 of 3 throwaway runs. Fixed as in the Fixes table, with the new test `undeploy2111` (an undeploy stops only its own listeners and lets go of what they held; quick undeploys answer one at a time; a package starts each listener once; a new version or a connection change still restarts; Restart in the Admin Console restarts that Sutra's listener only, which a first version of the fix had stopped doing: the test fails without it). The same throwaway check then ran 3 times and the undeploy steps 4 times without it: memory peaked at 243 to 291 MB and fell back to about 140 MB.
- New test `emailtrigger2111`: an Email trigger without its mailbox password reports it in its status, with no unhandled error (it filled the container's log in the first runtime check). New test `prune`: what the pruner keeps and removes, a dry run, and a package that no longer loads.
- Full suite after these fixes (SQLite, with real PostgreSQL and MySQL): 785 tests, 765 passed, 13 skipped, 7 failed: the MySQL tests (the address read wrongly from the notes), the README test count and the PGlite run that repeats both. With the address fixed and the count at 760, those files and the PGlite run pass. After the Restart fix and the dependency updates, the whole suite again: 788 tests, 775 passed, 0 failed, 13 skipped; `npm audit` finds nothing.
- On 4810 with the rebuilt offline package (reinstall through `sutraflow upgrade --config`): every step passed, *Compare the data: unchanged*, backup `pg_dump` checked (62 tables). The leftovers of the interrupted check (167 Sutras, 2 projects, 16 placeholder secrets) were undeployed and removed with memory from 129 to 155 MB; then the whole runtime check passed on 4810 with memory peaking at 224 MB, and cleaned up after itself. After the Restart fix, 4810 was reinstalled with the final package: *Restart* on one of two folder-watching Sutras started only its listener again, and the whole runtime check passed again (peak 233 MB).

## Previous release: 2.1.10

2.1.10 builds APIs from contracts. A project keeps OpenAPI and RAML contracts, the one REST service trigger serves one operation, standard resources made from message structures, or the operations of a contract, and the gateway checks requests and replies against the API. Operations not built yet answer from the contract's examples outside production.

### In short

- **API contracts**: OpenAPI 3.0 and 3.1 (YAML or JSON; Swagger 2.0 is read as OpenAPI) and RAML 1.0, uploaded as one file or a zip, or written in the contract editor with live checks, a project schema folder to include, versions with a change list, and *Try it*.
- **One REST service trigger, three ways to serve**: *One operation* (as before; every existing trigger stays this way), *Resources* (List, Read, Create, Replace, Update and Delete from message structures, with paging, filters, problem replies, and optional Idempotency-Key and ETag / If-Match) and *API contract* (all or chosen operations under one base path). Each operation is an output named *Resource · Operation name* and typed by its operation.
- **Checks at the door**: requests that do not match are refused with 400, 404, 405 (with `Allow`), 406 or 415 before any run; *Strict query and headers*; replies reported or refused when they leave the API. Refusals use `application/problem+json`.
- **Default response and default error response**: the API's declared reply, then the operation's default, then the trigger's, when a path ends without Send HTTP response or a run fails without an error route.
- **Replies by the contract**: Send HTTP response offers the statuses the API declares for the operation and starts at its success status.
- **Mocks**: unbuilt operations answer from the named example, the schema's example or generated values (`X-Sutra-Mock: true`), with `Prefer` and `__example` outside production; 501 on production. *Serve as mock* publishes a contract under `/mock/<project>/<contract>` behind a security policy, where an administrator allows it.
- **One API across several Sutras**: Sutras that share a contract and base path are served by one router; an operation served twice is refused at deploy.
- **Export**: a Resources service exports as OpenAPI 3.1 YAML or RAML 1.0 with its schemas; *Turn into API contract* keeps it as a contract.
- **Create Sutra from contract**: one Sutra serving every operation of a contract, each answering with its example through a typed Send HTTP response, with an error route; it opens at once. The studio MCP server gains `list_contracts`, `get_contract`, `contract_changes` and `align_sutra`, and `create_sutra` can start from a contract.
- **Samples**: *API contracts* in Add samples: an Orders API in OpenAPI and in RAML, and an Employees API made from a message structure.

### Install and upgrade

Install as for 2.1.9. Upgrade from 2.1.0 to 2.1.9: unpack 2.1.10 in a folder of its own and run `bin/sutraflow upgrade` from there. It adds the table `api_idempotency` (first replies to a Create with an `Idempotency-Key`, kept 24 hours) and the setting `contract.mocks`.

**What changes for you:**
- **Nothing for existing REST services.** Every trigger made before reads as *Serves: One operation*, with its output `out`, and runs as before.
- **Mock services are off** until an administrator ticks *Allow mock services* in Admin Console, Gateway, APIs (gateway option `allowMocks`). They never answer on an engine whose environment is `production`; check the environment of every engine.
- **API callers**: new admin routes `POST /api/rest-service/operations`, `POST /api/rest-service/export`, and `GET` / `PUT /api/schemas/:id/contract/mock`. Deleting a contract also removes its mock service.
- **Send HTTP response** gains the content type `application/problem+json`.
- **Built against a version, and Align.** A Sutra works with the contract version it was built against until someone selects *Align with version N*: a change list per operation with the steps each change touches, suggested mapping changes to tick, and a choice for removed operations. New admin routes `POST /api/rest-service/align` and `POST /api/rest-service/align/apply`. Deploy plans gain `warnings`.
- **Contracts keep a copy of the project schemas they include.** Each contract version stores them; a changed project schema gives the contract a notice with *Compare* and *Refresh* instead of changing it. On upgrade, a contract reads its included schemas as they are until it is next saved or refreshed. New admin routes `GET` / `POST /api/schemas/:id/contract/refresh` and `GET /api/schemas/:id/included-by`.
- **Deployed APIs keep their contract.** A Resources or API contract trigger is pinned to the API it was deployed with; saving the contract changes nothing live until the Sutra is deployed again. On the first start, deployed versions are pinned to the API they serve, and the log names any Sutra whose contract was saved after it was deployed: test it and deploy it again.

- **New admin route** `POST /api/rest-service/from-contract` returns a Sutra made from a contract without saving it. **AI assistants** on the studio MCP server see four more tools (19 in all).

### Fixes in 2.1.10

| Seen | Cause | Now |
|---|---|---|
| A REST service could answer only one method and path, so an API of many operations needed one Sutra per path | The trigger had a single path | One trigger serves resources or a contract, with an output per operation |
| A RAML type included from a JSON schema lost its `id` property | The reader removed every `id` key as an old JSON Schema identifier | `id` is removed only where it is a schema identifier (a text value); properties named `id` are kept |
| A RAML body with an example but no type was read as text | A body without a type was given the default string type | A body without a type, schema or properties has no schema, and is checked by its example only |
| Operations read back from an exported RAML were named after the parent resource (`Employee` instead of `Payslip`) | Nested resources had no name of their own in the export | The export writes a `(resourceName)` annotation per method, and the reader uses it |
| A REST service serving a contract showed the outputs *contract* and *out* on the canvas, not one per operation | The designer worked out the outputs by trying the first field that changes them, which was *Serves* | The activity tells the designer which list makes its outputs and when; a test keeps the designer and the engine in step |
| Send HTTP response after an operation never showed the statuses the contract declares | The list was placed beside *Status code*, which is edited on the Input tab, so it was never drawn | The list sits under *Content type* on the General tab, and names the status the step uses now |
| The side tabs of the contract editor broke words in two (*Operatio ns*) | The side column was too narrow for its tabs | Tabs keep their words whole and the column is wider |
| After an API contract, or a project schema it includes, was saved, a deployed Sutra served the new contract as soon as the gateway rebuilt its routes (another deploy, a connection change, a restart), before anyone tested and deployed it again | The gateway read the contract as it was at that moment, not as it was when the Sutra was deployed | Each deployed version keeps the API it was deployed with: the contract's files with the project schemas they include, or the Resources operation model. The API changes only when the Sutra is deployed again. Drafts follow the contract as it is now |
| Saving a project schema changed at once every contract that includes it, with no warning and no record in the contract's versions | Contracts read included project schemas as they were at that moment; versions stored only the contract's own files | Each contract version stores the project schemas it includes and the contract reads that copy. A change is a notice on the contract with *Compare* and *Refresh*, and the schema editor names the contracts that include it |
| A new version of an API contract changed every Sutra using it at once in the designer and design runs, with only a warning for a removed operation | Sutras always read the latest contract | A Sutra keeps the version it was built against; *Align* shows the changes and the steps they touch, offers mapping fixes to tick, and asks what to do with removed operations |
| Two Sutras splitting one API could be deployed with different versions of the contract | Deploy checked only for paths served twice | Deploy refuses it and names the other Sutra and its version |
| Contract versions a Sutra was built against or deployed with could be pruned after 50 saves | Pruning kept the last 50 versions whatever used them | A REST service records the version it was built against; versions in use are kept |
| A package of chosen Sutras left out the project schemas their contract includes, and failed on deploy (*!include project/Order.json does not resolve*) | Packages found schemas only by their id in the Sutras | Packages follow a contract's `project/` includes and an XSD's `schemaLocation`. Each contract in a package must read with only the package's schemas, or the build is refused, naming the Sutra, the step and the missing file |
| Send HTTP response with a JSON content type and no body (a 204 reply) failed with *Body is not valid JSON after mapping* | An empty body was read as JSON | An empty body is sent empty |

### What is new in 2.1.10

#### API contracts

- **Formats**: OpenAPI 3.0 and 3.1 in YAML or JSON, Swagger 2.0 converted on reading, RAML 1.0 with types, traits, resource types, libraries (`uses:`) and `!include` within the upload. RAML types with no JSON Schema equivalent are reported, not dropped.
- **Limits**: no reference reaches outside the upload (http and file references are refused); 5 MB per file, 20 MB per zip, 2,000 operations; YAML aliases and pattern time are limited.
- **Editor**: *New contract* asks what you are writing and starts from a template; file list with `schemas/`, `examples/` and a read-only `project/` folder; every file checked as you type, with file and line; operations by resource; *Try it*; versions and a change list with breaking changes marked; *Download* as a zip.
- **Create Sutra**, on a contract's panel: a new Sutra whose REST service serves every operation, a Send HTTP response per operation with the contract's success example (typed by its reply schema) in lanes by resource, and an Error handler with a problem reply. It is built against the contract version it was made from.
- **Studio MCP**: `list_contracts`, `get_contract` (operations, problems, parts to pick as schemas), `contract_changes` (between two versions, or for a Sutra with its Align plan), `align_sutra` (plan and difference first, then confirm), and `create_sutra` with `fromContract`.

#### REST service trigger

- **Serves**: One operation, Resources, API contract. Base path, Operations (All or Chosen), the operations table with Resource and Operation name per operation and its own defaults, and *Test* per operation.
- **Checks**: Check requests (off, report, reject; default reject), Strict query and headers, Check replies (off, report, reject; default report), Operations not built (mock or 501).
- **Defaults**: Default status, content type and body (a template with `{{input...}}` and `{{last}}`); Default error status and body (`{{error}}`); per operation in the table.
- **Resources**: name, message structure, id field and type, collection path, Under (nested), standard operations, filters, List and Create structures, custom operations, Idempotency-Key on Create, ETag on Read with If-Match on Replace and Update (428 without it, 412 when stale), `Location` on 201.
- **Design checks**: contract errors, no contract, no operation, duplicate names; warnings for lines from outputs the API no longer has, paths without a reply and no default, a default status the API does not declare.
- **Deploy**: routes may not overlap other services; an operation served by two deployed Sutras is refused, naming both.

#### Mocks

- Unbuilt operations (no steps behind the output, or no deployed Sutra serving it) answer as mocks on development and test, and 501 on production.
- Mock services under `/mock/<project>/<contract>`, behind their security policy, with requests checked against the contract; no runs start; refused unless the gateway allows mocks; never on production.

#### Smaller changes

- The gateway's API list and OpenAPI include the operations of Resources and contract services.
- **Documentation**: a new user guide chapter *Building an API from a contract*, with a step-by-step Orders API from an OpenAPI contract in ten screenshots (`node tools/capture-guide-shots.mjs --only=api` takes them again), *What is new in 2.1.10*, the REST service and Send HTTP response references, a Sutra Design Guide section *Contract first, Resources, or one operation*, and Administration Guide notes on mock services and upgrading to 2.1.10.

### 2.1.10 release gate

- New tests: `contract2110` (OpenAPI 3.0, 3.1 and Swagger 2.0, RAML into the same model, problems with lines, project schemas, routing and checks, Resources export read-back), `restapi2110` (old triggers unchanged, contract and Resources modes, checks, defaults, replies by contract, samples, typing per output, the designer's outputs match the engine's), `mock2110` (mocks, Prefer, mock services, example requests).
- Full suite (SQLite, local services): 690 passed, 36 skipped, 3 failed: the README test count (corrected), the layout of two new samples (spaced out), and the PGlite run that repeats both; each passed when run again after the fix.
- Phase 5 (keeping Sutras in step with a changed contract) was built in 2.1.10 too, with tests `contractpin2110`, `contractalign2110` and `contractscaffold2110`. Final full suite: 745 tests, 709 passed, 36 skipped, 0 failed.
- Not in 2.1.10: calling APIs by contract (phase 6, in 2.1.11) and publishing (phase 7).

## Previous release: 2.1.9

2.1.9 keeps engines healthy under load. Memory tables now share a part of each engine's own memory instead of a fixed size, an engine short of memory stops taking new work until it recovers, and the Admin Console shows every engine's health in green, amber and red with levels an administrator sets.

### In short

- **Cache memory follows the engine**: all the memory tables of an engine together use at most its *cache memory*, by default 25 % of its Node memory, so it follows Node memory without anyone changing it. An administrator may set another share (5 to 50 %) or a fixed size, for every engine or one (Engines, Tuning); a value set by hand is never changed by SutraFlow. It is a ceiling, not a reservation: runs use what the tables leave. A project uses at most half of it unless it has its own limit.
- **Real memory, not data size**: memory tables count *estimated memory*, about twice the size of their data (measured on typical rows), plus indexes. The Memory tables page shows both.
- **Indexed fields**: a memory table can index the fields it is queried by; Memory Query with an equal match on one of them reads only the matching rows (many times faster on 100,000 rows), with the same results.
- **Health colours in the Admin Console**: each engine shows *Good*, *Strained* or *Critical* from its worst KPI: Node memory (amber from 60 %, red from 75 %), cache memory, CPU, event loop delay, database connections, heartbeat and free disk; the cluster adds the oldest waiting step, gateway errors and answer time, and the certificate. Levels are server-wide, an engine may have its own, and alerts use the same levels. The Engines page shows each KPI; Overview colours its tiles. The designer is not changed.
- **Back-pressure**: an engine at 80 % of its Node memory (two measurements in a row) stops claiming new steps and its leader's listeners stop fetching; it resumes below 70 %. Steps already running finish. While it is red, memory tables do not grow and memory-only tables give up their least recently used rows. Every value is set by the administrator, for all engines or one, and the pause is in the log, on the Engines page and in an alert.
- **Services when every engine is paused**: REST, SOAP and MCP calls that wait for a reply answer at once with 503 and `Retry-After: 10`, and a new WebSocket connection is refused, without writing a run (*refuse*, the default). *queue* keeps the old behaviour. `/ready` answers 503 on a paused engine while another one takes work, so load balancers send requests elsewhere.
- **Containers**: an engine reads its container's memory limit and warns, with a suggested value, when Node memory is too large for it. It changes nothing. The Kubernetes templates set `NODE_OPTIONS=--max-old-space-size` beside the limit.
- **Config files**: a server config file now holds `engines`: engine tuning (cache memory and back-pressure among it) and status levels for all engines, applied where none are saved and listed otherwise.
- **Command line and metrics**: `sutra engines health`, `sutra engines levels`, new `sutra engines tune` flags, and Prometheus gauges for engine memory, cache, CPU, taking work and status.

### Install and upgrade

Install as for 2.1.8. Upgrade from 2.1.0 to 2.1.8: unpack 2.1.9 in a folder of its own and run `bin/sutraflow upgrade` from there. It adds the columns `engines.health` and `engines.paused`, and the settings `health.levels` and `health.levels.engines` when levels are changed.

**What changes for you:**
- **Engine memory limit of memory tables.** A limit saved before 2.1.9 on the Memory tables page is kept as *Cache memory (fixed)* in Engines, Tuning, so it does not change. The old default of 2,048 MB is not carried over: the 25 % share applies. Projects keep the limits you saved; others may use half of the cache memory.
- **Tables already above the cache memory** keep working; the Engines page and `sutra engines health` name the largest. Loads and Set Memory that make them bigger are refused until you give the engines more cache or Node memory, or load fewer rows.
- **Back-pressure is on.** Engines that run near their Node memory may now pause; give them more Node memory, or change or switch off back-pressure in Engines, Tuning.
- **Clients of request/reply services** may get 503 with `Retry-After` when every engine is paused. Choose *queue* in Engines, Tuning (*Services when every engine is paused*) to keep the old behaviour.
- **Containers**: the image starts Node directly, so `ENGINE_MEMORY_MB` does not apply there. Set `NODE_OPTIONS=--max-old-space-size=<MB>` and `SUTRA_MEMORY_MB=<MB>` to about 70 % of the container's limit (2 GB: 1,408). The Kubernetes templates do; the Compose files show it as a comment.
- **API callers**: `PUT /api/console/memory-quotas` keeps only the engine's record limit (its memory is the cache memory) and answers 400 for a project above the cache memory; `GET` adds `warnings`. New `GET /api/console/health`, `GET` and `PUT /api/console/health/levels` and `PUT /api/console/health/levels/:id`. Two alert rule kinds: *Engine health* and *Taking no work*.

### Fixes in 2.1.9

| Seen | Cause | Now |
|---|---|---|
| An engine with 1 GB of Node memory could fill it with memory tables and stop | The memory tables' engine limit was a fixed 2,048 MB, whatever the engine's memory | The limit is a share of the engine's own Node memory (25 % by default) |
| Memory tables used about twice the memory the Memory tables page showed | Their size was the size of their JSON text | They count estimated memory, about twice the data plus indexes, and the page shows both |
| One project's memory tables could take all of an engine's cache | Projects without their own limit had none below the engine's | A project uses at most half of the cache memory unless it has its own limit |
| An engine short of memory kept taking new steps until Node ran out of memory | Nothing looked at memory before claiming work | Back-pressure stops claiming at 80 % and resumes below 70 % |
| Request/reply calls waited until their timeout when no engine could take work, then a run still ran later | The gateway always wrote the run | With every engine paused it answers 503 with Retry-After at once and writes no run (*refuse*) |
| In a container, Node memory set with `ENGINE_MEMORY_MB` had no effect | The image starts Node without the launcher | The templates set `NODE_OPTIONS`, and the engine warns when Node memory does not fit its container |
| Memory Query on a big memory table was slow | It checked every row | Indexed fields read only the matching rows |
| An engine's state was only alive or stopped | There was no measure of load | Health colours from KPIs, with levels an administrator sets |

### What is new in 2.1.9

#### Engine health

- **KPIs and default levels** (amber / red): Node memory 60 / 75 %, cache memory 80 / 95 %, CPU of one core 70 / 90 %, event loop delay (p99) 100 / 500 ms, database connections 70 / 90 %, heartbeat 2 / 3 beats, free disk below 20 / 10 %; for the cluster the oldest waiting step 1 / 5 min, gateway 5xx 1 / 5 % and answer time (p95) 1,000 / 2,000 ms over 10 minutes from 20 requests, certificate within 30 / 14 days.
- **Levels**: Server, Runtime, *Status levels* (or at the bottom of Engines) for the server; an engine's own on the Engines page. Saved as settings, applied at once, audited, Server settings permission. `sutra engines levels --kpi memory --amber 65 --red 80 [--engine <id>]`, `--set memory=60:75,cpu=70:90`, `--reset`.
- **Never colour alone**: the word and the value that set it are shown (*Strained: Node memory 64 %*).
- **Alerts**: *Engine health* (an engine red, or amber, for N minutes; default red for 2) and *Taking no work* (paused for N minutes; default 10).
- **Metrics**: `sutra_engine_memory_mb{of}`, `sutra_engine_cache_mb{of}`, `sutra_engine_cache_table_mb{table}`, `sutra_engine_cpu_percent`, `sutra_engine_taking_work`, `sutra_engine_status{kpi}`.

#### Cache memory and memory tables

- **Engines, Tuning, Cache memory**: *Cache memory (share)* 5 to 50 % (default 25) and *Cache memory (fixed)* in MB (0 = use the share; at most half of Node memory). `sutra engines tune --cache-percent 20` or `--cache-mb 512`, for all engines or `--engine <id>`.
- **When full**: a table at its own limit drops its least recently used rows as before; when all tables together would pass the cache memory, a load or Set Memory that grows them fails with a message on the step's error port. Making a table smaller is always allowed. Failsafe copies read back from the database are not refused.
- **Warnings** on the Memory tables and Engines pages when the tables' limits add up to more than the cache memory, when tables already use more, and when engines on one machine may use more Node memory than it has.
- **Indexed fields**: comma-separated field names on a memory table; the index is kept current by every change, refresh, expiry and change from another engine, and is counted in the table's memory.

#### Back-pressure

- **Engines, Tuning, Back-pressure**: on/off, *Stop taking work at* (80 %), *Resume at* (70 %, must be lower), *Also stop at event loop delay* (0 = memory only), *Not ready while paused* (*when another engine takes work* or *never*), and for the cluster *Services when every engine is paused* (*refuse* or *queue*). `sutra engines tune --pressure on --pressure-stop 85 --pressure-resume 70 --pressure-loop-ms 0 --pressure-not-ready never --pressure-gateway queue`.
- **While paused**: no new durable steps are claimed (in-memory runs continue), the leader's folder, mailbox, queue and Drive listeners stop fetching, schedules still queue their runs. SutraFlow never restarts or kills an engine on its own.

#### Smaller changes

- **Admin Console**: Engines shows the cluster's colour with what set it (a cluster KPI such as gateway errors can make it Critical while every engine is good), a Status column with each engine's KPIs, *takes work* or *takes no new work* with the reason, cache memory used, cluster tiles and warnings; Overview colours its Engines, Work queue and Gateway tiles; Tuning groups its fields under headings; Memory tables shows data and estimated memory and *Engine and project limits*.
- **Containers**: the engine reads cgroup v2 or v1 limits and warns when Node memory is above 75 % of the container's memory; the Kubernetes engine (2 GiB) and studio (1 GiB) templates set Node memory to 1,408 and 704 MB.
- **Documentation**: a new Administration Guide chapter *Engine health and back-pressure*, *Memory in a container*, upgrade notes for 2.1.9; the user guide's Memory tables chapter gains *Indexed fields* and *How much memory*, and *What is new in 2.1.9*.

### 2.1.9 release gate

- New tests: `memory219` (cache share, estimated memory, project half, upgrade of a saved limit, refusal and release under pressure), `memindex219` (indexes kept current, same results), `health219` (KPIs, levels, colours, metrics, the Engine health alert, permissions), `backpressure219` (pause and resume, REST and MCP refusal, in-memory Sutras, *queue*, `/ready`, listeners, settings, audit, alert; SOAP and WebSocket use the same check) and `container219` (cgroup v2 and v1, suggestions, warning text).
- Full suite (SQLite, local services): 671 passed, 36 skipped, 2 failed: the README test count (corrected) and one file inside the PGlite run, which passed alone; the PGlite run then passed on its own. Real PostgreSQL and MySQL tests, the Docker CI simulation and the 4800 upgrade wait for those servers and Docker to be running.
- Not in 2.1.9, as planned: one budget for all caches, large step outputs moved to payloads, and the memory-pressure soak.

## Previous release: 2.1.8

2.1.8 makes the project boundary hold: a person granted one project can no longer read, use, change or watch another project's secrets, connections, schemas or runs, and no project role can start a program on the server unless an administrator allowed it. It closes every finding of the 2.1.7 security audit. It also lets AI assistants build Sutras through the studio's own MCP server, gives each person a profile with their own API tokens, and adds moderation, language and an answer cache to the AI guard.

### In short

- **Security: project boundaries** (the seven audit findings and five review findings below): server environment variables only when an administrator allows them, never the server's own; a Secret property only for its own project's secret; AI command lines found on upgrade wait for approval; links and junctions cannot lead out of a folder; secrets only through the project's own Secret properties; programs on the server (AI command-line tools, MCP servers started by a command) only when an administrator allows them; one project per request, and create never overwrites; design previews and live run events show only the caller's projects; the rest of the API checked for the same mistakes; patched `glob` and `minimatch`.
- **Build Sutras with an AI assistant**: a new MCP server at `/mcp/studio` on the admin port. GitHub Copilot, Claude Code, Antigravity, Cursor and other MCP clients read projects, activities, connections and properties (never secret values), create and change Sutra drafts (a change is shown as a difference and saved only when confirmed), run the design check and test runs, and hand releases over. It never deploys without the plan id a person approved. Every call is in the audit log, marked *generated*.
- **My profile and personal API tokens**: select your name in the designer, or *My profile* in the Admin Console, to see your roles, change your password and make your own API tokens. A token acts as you, with your roles, expires after 30, 60 or 90 days (your choice) and is renewed with one click. Administrators see and revoke people's tokens and can switch personal tokens off for the server.
- **More AI guard checks**: moderation categories with a threshold each (block, or warn only), language detection with translation, and a cache of answers for repeated questions, per Sutra and per person (never shared across people unless set to *everyone*).
- **Personal data hidden in logs**: a project can mask e-mail addresses, phone and card numbers, IBAN, Aadhaar, PAN, SSN and similar data in its log lines and run history.
- **Admin Console charts**: the legend of the Overview charts no longer sits on the time labels, midnight reads *8 Nov* instead of a bare *8*, and an empty chart says *No activity in this period*.
- **Documentation**: MCP has its own part in the user guide, with new chapters *Connecting AI assistants over MCP*, *My profile: password and API tokens* and *What is new in 2.1.8*; the guides were reread and the dense or machine-like passages rewritten in plain words; "(2.1.x)" tags that only said when something arrived were removed.

### Security

The 2.1.7 security audit (8 November 2026, revision `1238f52`) found six ways a signed-in person could cross a project boundary or start a program, and one dependency advisory. All are fixed, each with tests that try the attack and expect a refusal.

| # | Seen in 2.1.7 | Now |
|---|---|---|
| F1 (High) | A person with Design in one project could have a stored secret of another project sent to an address of their choice, for example through an AI provider's model list | While a project's work runs (steps, listeners, Test connection, model lists, previews), only the secrets behind that project's own Secret properties and the engine's can be read, however the name arrives. `{{secret.NAME}}` with a bare vault name is refused. The list of secret names shows a project's own names, and the whole list needs the Secrets permission |
| F2 (High) | An AI provider using a command-line tool could start any program on the server, even with scripts switched off, with the server's whole environment | A separate *AI command-line tools* switch (Admin Console, Server, Runtime) with a list of allowed command lines; it also covers MCP servers started by a command. AI tools run in an empty folder, refuse flags that let them act without asking, and get a small environment |
| F3 (High) | A request could name one project for the permission check and another for the work (`projectId` and `project_id`) | The project of each request is settled before the permission check; a request naming two different projects is refused (400) and audited |
| F4 (High) | Creating a connection or schema with the id of another project's item overwrote it | Create refuses an id that exists (409); an update always keeps the stored project; the save functions never move an item to another project |
| F5 (Moderate) | The design preview showed the fields of another project's schema | The preview needs the project and shows a warning instead of another project's schema |
| F6 (Moderate) | The live event stream sent every run's id and status to every signed-in account | Each event is checked against the caller's current grants: View on the run's project, Design for test and debug runs |
| F7 (Moderate) | `glob` and `minimatch` advisories through `@fastify/static` | `@fastify/static` 10.1, `glob` 14.0.3 and `minimatch` 11.0.3; `npm audit --omit=dev` reports none |

A review of the 2.1.8 build found five more gaps before release. All are fixed, each with a test that tries the attack:

| # | Seen in the 2.1.8 build | Now |
|---|---|---|
| G1 (High) | A project property written `${env:SUTRA_ADMIN_TOKEN}` read the server's admin token, which then opened the administrator API | `${env:NAME}` in project properties, deployment config, logging and connections reads only names an administrator allowed (*Environment variables for projects*, Server, Runtime). Names starting with `SUTRA_` are the server's own and can never be allowed, and script steps no longer receive them |
| G2 (High) | A developer could point their own Secret property at another project's stored secret by its reference | Each stored secret records its project. A Secret property may point only to its own project's secret, a name not stored yet, or (with Manage secrets) a server secret. A secret of another project is refused when the property is saved and reads nothing at run time, even through a binding made earlier |
| G3 (High, on upgrade) | The upgrade switched AI command-line tools on and trusted every command found in existing connections | After the upgrade the switch is off. The commands found are listed under *Waiting for approval*, with the connections they came from, until an administrator approves or dismisses each |
| G4 (Moderate) | A directory junction or symbolic link inside a File step's folder, or a project's files folder, let reads and writes reach other folders | Paths are checked at their real location, following links and junctions. Folder listings do not follow links. *Also save to folder* of Build package saves only inside `<data>/releases` or a project files folder |
| G5 (Low) | A renewed JWT started a new answer cache for the same person | The cache knows a person by sign-in method, subject, issuer, tenant, audience and app, not by token times and ids. A different issuer or tenant is still a different person |

The rest of the API was checked for the same mistakes. Fixed as well: `POST /api/soap/describe` (another project's WSDL, connections and profiles, and files on the server by path), `POST /api/flows/validate`, `POST /api/packages/test` and `/open`, the Admin Console's memory tables, agent conversations and alerts, `GET /api/server`, and gateway policies reading secrets outside their project. A route table test fails when a new route without a project is added without a reviewed reason.

### Install and upgrade

Install as for 2.1.7. Upgrade from 2.1.0 to 2.1.7: unpack 2.1.8 in a folder of its own and run `bin/sutraflow upgrade` from there. It adds the table `guard_cache`, the column `secrets.project_id`, and the settings `aiCliPolicy`, `personalTokens` and `envBindings`, made on upgrade. Secrets stored from a project's Secret property are marked as that project's.

**What changes for you:**
- **Secrets named directly are refused.** A connection, Sutra or gateway policy that names a stored secret directly, or uses `{{secret.NAME}}` with a vault name, fails with a message saying so. Before upgrading production, run `sutra secret check` (exit 1 when anything is listed) or look at *Secrets that will be refused* on the Admin Console Overview after the upgrade. For each item, add a Secret project property (or an engine one) that points to the secret and pick it instead. A release that names a secret directly does not pass its check.
- **AI command-line tools need the new switch.** After the upgrade it is off on every server. If AI providers use the Claude, Gemini or Codex command-line tool, or MCP servers are started by a command, open Admin Console, Server, Runtime: the commands found are under *Waiting for approval*. Approve the ones you know and switch the tools on. A tool that signs in with an environment variable needs that variable listed on the same card. AI providers lose the *Working folder* field.
- **Environment variables need allowing.** A project property, deployment config, logging setting or connection that uses `${env:NAME}` stops working until an administrator allows NAME on the *Environment variables for projects* card, which lists the names in use. Names starting with `SUTRA_` cannot be allowed: put such values in a Secret property instead. Engine properties are not affected. Script steps no longer see the server's `SUTRA_` variables.
- **Secret properties point to their own project.** Saving a Secret property that points to another project's stored secret is refused. Pointing one at a server secret needs the Manage secrets permission.
- **Build package, Also save to folder**: a folder name such as `nightly` saves under `<data>/releases`. A full path must be inside that folder or a project files folder.
- **API callers**: `POST /api/resources` and `POST /api/schemas` answer 409 for an id that exists (they used to replace it); `POST /api/schemas` needs `project_id`; a request naming two different projects answers 400; `POST /api/design/schemas`, `POST /api/flows/validate` and `POST /api/soap/describe` need `projectId`; `GET /api/secrets` without `projectId` needs the Secrets permission; new `GET`/`PUT /api/env-bindings`; `PUT /api/ai/cli-policy` takes `approve` and `dismiss`.
- **Personal API tokens are on.** People can make their own tokens from the first start. Switch them off on the Users page (*Personal tokens: on/off*) if your organisation does not want them.

### Fixes in 2.1.8

| Seen | Cause | Now |
|---|---|---|
| A stored secret of one project could be read by a Sutra, connection test or model list of another project | The vault reader took any name it was given | Only names behind the running project's or the engine's Secret properties are read (F1) |
| An AI provider could start any program on the server | The command line came from the connection and was never checked | Programs start only when the administrator's switch is on and the command is allowed (F2) |
| A permission check could pass for one project while the work was done in another | Two body fields named the project, and handlers read the one the guard did not check | One project per request, settled before the check (F3) |
| Creating a connection or schema could overwrite another project's item | Create saved by the id the caller sent | Create refuses an existing id; an update keeps the stored project (F4) |
| A step's preview could show another project's schema, and live events reached everyone | Neither checked the project | Both check the caller's projects (F5, F6) |
| MongoDB and Firebase connections said "stored value is unavailable" or "not valid JSON" when a secret was refused | They caught the refusal and reported a guess | They pass the refusal on, so the message names the real cause |
| The legend of the Overview charts covered the time labels, and a lone "4" or "8" showed on an empty chart | The legend had no room of its own; ECharts labelled midnight with the bare day of the month | The legend has its own row, midnight reads *8 Nov*, an empty chart says *No activity in this period* |
| A designer could not use the studio's MCP server with their own rights | Only system accounts and the admin token had API tokens | Each person makes their own tokens in My profile |
| Several guide pages told readers to name a vault secret on a connection or policy | Written before secrets moved behind Secret properties | The guides and the help texts of those fields say to pick a Secret property |
| A project property could read the server's admin token from the environment | `${env:NAME}` read any environment variable of the server | Only names an administrator allowed, never `SUTRA_` ones (G1) |
| A Secret property could point to another project's stored secret | The vault did not know which project a secret belonged to | Each secret records its project; another project's secret is refused (G2) |
| The upgrade trusted the AI command lines found in connections | They were copied to the allowed commands | They wait for an administrator's approval (G3) |
| A junction or link inside a folder carried File steps and release files outside it | Paths were checked by their text only | Paths are checked at their real location (G4) |
| A renewed token missed the person's cached answers | The whole caller, token times included, made the cache key | The cache key is the person, not the token (G5) |
| The RabbitMQ, ActiveMQ and Kafka REST samples, and the secure Kafka, RabbitMQ and ActiveMQ sample connections, failed with "the selected stored secret is not behind a Secret property" | Their password and client key fields named a vault secret through a plain text property | The samples add Secret project properties (such as `RABBITMQ_HTTP_PASSWORD_SECRET`) and pick them; store the password in the vault under the same name |
| The user guide mixed up the studio MCP server with the AI tool activities of the AI palette | The MCP chapters did not say which part is built with the palette | The MCP part now separates three things: your Sutras as tools on the gateway (AI palette), tools of other MCP servers used by your Sutras, and the built-in studio server, which has no palette activities |

### What is new in 2.1.8

#### The studio MCP server

- **Address**: `/mcp/studio` on the admin port, for example `http://127.0.0.1:4800/mcp/studio`. Signed in with a Bearer token only (a person's own token, a system account's token or the admin token); a browser session is refused, so a web page cannot use someone's sign-in.
- **15 tools**. To learn (View): `list_projects`, `list_sutras`, `get_sutra`, `list_activities`, `list_connections`, `list_properties`, `list_schemas`, `list_samples`, `get_run`, `check_sutra`. To build (Design): `create_sutra` (always a draft), `change_sutra` (first a difference and a change id, then saved only when confirmed with that id), `test_sutra` (a design-time test run with each step's input, output and log). To hand over (Deploy): `check_release` and `deploy_release`, which needs the plan id a person approved.
- **Same rules as the designer**: each tool calls the studio's own API with the caller's token, so permissions, project checks and the audit log are those of the designer. No tool returns a secret value, and a generated Sutra reads secrets only through Secret properties.
- **Audit**: each call is recorded as *MCP studio* and the tool's name, with the client *mcp*; changes are marked *generated*. Test runs started this way are design runs with the client *mcp*.
- **Connect**: `claude mcp add --transport http sutraflow http://127.0.0.1:4800/mcp/studio --header "Authorization: Bearer <token>"`; VS Code (Copilot), Antigravity and Cursor take the same address and header. The user guide's MCP part explains each.

#### My profile and personal API tokens

- **My profile**: in the designer (select your name at the top) and in the Admin Console (*You*, *My profile*): name, e-mail, what you may do on each project, *Change password* (not shown for single sign-on), and *My API tokens*.
- **Tokens**: a name, an expiry of 30, 60 or 90 days, at most 20 per person, shown once and stored only as a hash. *Renew* (when expired or within 7 days) replaces a token with a new value, same name and period. A token cannot make or renew tokens or change the password.
- **Ended by**: revoking it, *Sign out everywhere*, a password reset by an administrator, or disabling the account. Changing your own password keeps them.
- **Administrators**: the Users page lists a person's tokens with *Revoke*, and *Personal tokens: on/off* switches them off for the whole server (the tokens that exist stop working until it is switched on again). System accounts are not affected.
- **API**: `GET` and `POST /api/access/me/tokens`, `POST /api/access/me/tokens/:id/renew`, `DELETE /api/access/me/tokens/:id`, `GET` and `PUT /api/access/personal-tokens`.

#### AI guard

- **Moderation**: categories with a threshold each; *Warn only* categories let the text through with a warning on the run. *Also ask a model* adds the model's score.
- **Language**: the language of the text (`en`, `hi` ...); *Translate to* translates it with the guard's model.
- **Answer cache**: one guard looks the question up (a hit leaves by the new *cached* port), another stores the answer for a set time. Cached per person by default; callers without an identity get no cache.
- **Sample** *AI agent: order desk* now checks moderation (harassment only warns) and language.

#### Smaller changes

- **Logging**: project option *Hide personal data in logs and run history*; the data steps pass on is unchanged.
- **Designer**: a field that depends on a list field (such as the guard's Checks) appears when any chosen value matches.
- **Samples**: Azure Data Factory, Databricks, Twitch, Discord, Telegram, the broker REST samples and the secure broker connections add a Secret project property instead of naming a secret directly.
- **Documentation**: the user guide's new MCP part and chapters; the guides reread and rewritten where they were dense; the architecture page on the studio MCP server, personal tokens, the AI guard and one project per request.

### 2.1.8 release gate

- The audit's attacks are covered by the new tests (`secrets218`, `aicli218`, `project218`, `events218`, `sweep218`) and refused. So are the review's (`secrets218`, `aicli218`, `confine218`, `guard218`, `project218`).
- Full suite with the local and remote outside services: 721 passed, 3 skipped (Kafka, left out on purpose, and the image build without Docker); the two failures were the README test count, since corrected. RabbitMQ, ActiveMQ and their REST APIs passed after the broker samples moved to Secret properties.
- The 24-hour remote PostgreSQL soak stays deferred and remains the backlog's Must have; the package receipt records it.

## Previous release: 2.1.7

2.1.7 is about trusting what the designer shows: a step sees only the data it can really receive, every line shows where it comes from, a called Sutra states its input once, and every run says whether it was a test or real work.

### In short

- **A step sees only the steps before it** (lanes): the Input tab, the condition picker, template and SQL fields, the design check and the engine apply one rule. A step may use the trigger, properties, Local variables and the outputs of steps before it on a connected path. A step on another lane is not offered, is a design problem, and fails the step at run time with the same message. After a Merge both lanes count. *Trigger data (trigger)* is listed on every step, and pointing at a `{{…}}` under a field says where it comes from.
- **Lines you can follow**: pointing at a line names it (*from step (port) → to step*) and highlights it; selecting a step lights its lines and dims the rest; *Path* lights every step before and after it. Where two or more lines meet, each takes its source step's colour from a palette of 8 (or one chosen by hand, saved in the Sutra; right-click a step to colour all its lines), with a key on the step's Input tab. *Tidy* lays a Sutra out left to right in one undo step. Error lines stay red and dashed, so meaning never depends on colour.
- **Called Sutras state their input once**: Manual start takes an XSD as well as a JSON Schema, with an XML test payload, and gives later steps the Parse XML shape plus the original `xml`. Call Sutra follows the called Sutra's Manual start schema as its input contract (*Input contract from the called Sutra*) and says when that Sutra changes it. An invalid input fails the Call Sutra step before any step of the called Sutra runs: the same check for the studio and the Run API.
- **Design runs and runtime runs**: every run records its stage (*design*: tests, debugging, drafts; *runtime*: deployed work) and the client that started it by hand (*studio*, *api*, *cli*). The Admin Console figures, alerts, Traceability, the runs-at-once limit and the Prometheus run metrics (new `stage` label) count runtime runs; Runs and Traceability have a Design / Runtime / All filter. Design runs are deleted after 7 days (`SUTRA_DESIGN_RUN_RETENTION_DAYS`, *Keep design runs*).
- **Smaller fixes**: a Dashboard page step links to its page once deployed and says *not deployed* before; a query on missing sample data names the install Sutra to run first; the bundled samples were laid out again so lines do not run under steps; two new samples show a called Sutra with an XML contract.

### Install and upgrade

Install as for 2.1.6. Upgrade from 2.1.0 to 2.1.6: unpack 2.1.7 in a folder of its own and run `bin/sutraflow upgrade` from there. It adds two columns to `runs` (`stage`, `client`) and an index, fills the stage of existing runs in batches from their source and version (a test, a debug run or a draft is design), and needs no new settings.

**What changes for you:**
- **A step that uses a step on another lane now fails** (decided for 2.1.7; no setting turns it off, and older Sutras are not handled specially). Before upgrading production, open each project and run the design check. Where a step uses a step on another lane, connect that step before it, or move the step after the place where the lanes meet (for example a Merge).
- **Design runs are deleted after 7 days.** Set *Keep design runs* (Engines, Tuning) or `SUTRA_DESIGN_RUN_RETENTION_DAYS` to keep them longer; 0 leaves them to *Keep finished runs*. Runtime runs are not affected.
- **Figures leave out every design run**, including runs of a draft started through its REST, SOAP or other trigger, which some figures used to count.
- **Prometheus**: `sutra_runs_started_total`, `sutra_runs_finished_total` and `sutra_run_duration_seconds` have a new `stage` label (`design` or `runtime`). Queries that match the old label sets exactly need `stage` added, or `sum without (stage)`.

### Fixes in 2.1.7

| Seen | Cause | Now |
|---|---|---|
| A step could use the output of a step on another lane; depending on timing it got that output, or nothing | The mapper listed other lanes ("available only after completion") and the engine let any step read any step's output | One rule for the designer, the design check and the engine: only the steps before it on its path. A reference to another lane is a problem in the design check and fails the step at run time with the same message |
| Where many lines met at one step (the dashboard samples) it was hard to tell which line came from where | Every line looked the same apart from its port; the connection was named only in the side panel | Lines are named when pointed at and highlighted with their ends; where two or more meet each has its source step's colour, with a key on the Input tab; *Path* and *Tidy* |
| In the bundled samples lines ran under steps and labels overlapped | The samples were laid out for columns 240 px apart while a step is 250 px wide | Samples are placed with columns 340 px apart and the crowded ones laid out again; a test fails when any sample's steps overlap or its lines have too little room |
| A Call Sutra step mapped to an input schema copied by hand, which still looked right after the called Sutra changed its input; the error came only from the called Sutra, after it had started | Call Sutra kept its own *Input schema*, unrelated to the called Sutra's Manual start | Call Sutra follows the called Sutra's schema for the chosen version, warns when it changes until the change is accepted, and refuses an invalid input before the called Sutra starts |
| Figures, alerts and traces could count test runs, and did not agree with each other | Each left out `test` and `debug` runs its own way, by source; runs of a draft through a trigger counted as real work | Every run has a stage, decided in one place when it starts (a called Sutra takes its caller's); every figure counts runtime runs only |
| A Dashboard page step did not show where its page was, or whether it was published | The page address was only in the guide | The step shows the page's link once deployed, *not deployed* before, and asks to deploy again when the draft's name differs |
| A sample query on missing sample data failed with only the database's message (*Table … doesn't exist*) | Nothing linked the sample to the install Sutra that makes its data | The error adds the install Sutra of the project that makes it: *Run 'Sample: Sales orders install' first: it makes sample_sutraflow.* |

### What is new in 2.1.7

#### What a step can see

- **The rule**: the trigger (`{{trigger…}}`), Project and Engine properties, Local variables, and the outputs of the steps before it on a connected path. After a join both lanes count; a loop back does not make later steps count as before; the Error handler sees every step; a condition on a line uses the step it leaves and the steps before it.
- **Designer**: Sutra Data, the condition picker and template fields offer only what the rule allows. *Trigger data (trigger)* is on every step, so dragging writes `{{trigger.params.region}}`. Under text fields (SQL, templates) each `{{…}}` says where it comes from, and SQL fields add that run data is sent as a bound parameter.
- **Design check**: a reference to a step that is not before this one is a problem naming the step, the field and the step used. `{{nodes.…}}` in mappings, templates and conditions, JSONata `$nodes` and Code steps' `nodes` count.
- **Engine**: such a reference fails the step with the same message. Each step gets only the outputs it may see.
- **Samples**: every sample passes the check (a test fails otherwise). The filter SQL of *Sales dashboard on a database* has a comment: an empty filter matches every row, and each value is a bound parameter.

#### Lines on the canvas

- **Pointing at a line**: a label *from step (port) → to step*, the line and both ends highlighted.
- **Selecting a step**: its lines and the steps at their other ends lit, the rest dimmed. **Path** (toolbar) lights every step before and after it.
- **Colours**: automatic only where two or more lines go into one step, by source step, stable when steps move; with more than 8 sources the least used colour is repeated. By hand in the line's side panel (palette or *Automatic*), saved as `edge.color` and kept in exports, packages and Git; right-click a step, *Colour its lines*, for all of them. The palette is checked for contrast in the light and dark themes.
- **Key**: a step receiving several lines lists them with their colours on its Input tab.
- **Tidy** (toolbar): columns by the longest path from the trigger, each column ordered to cross fewer lines, stacked by real step heights; one undo step.
- **Run view**: Runs, *Open in designer* shows the same colours and highlighting.

#### Manual start and Call Sutra contracts

- **Manual start with an XSD**: an XML test payload (the design check warns when it is not XML). Input may be XML text, `{ "xml": "…" }` or data in the Parse XML shape; text is checked against the XSD (DTDs and entities refused). Output: the Parse XML shape plus `xml`.
- **Call Sutra**: *Input contract from the called Sutra* (turned on when a Sutra is picked and the step has no schema of its own) uses the called Sutra's Manual start schema for the chosen version. The Input tab maps to it with required fields marked; *Input schema* is hidden while it is followed. A note shows the contract, *Accept the new input* after the called Sutra changes it, or *Use its input contract* for older steps that keep their own schema.
- **One check**: the called Sutra's Manual start check runs before the child starts, with or without *Wait for the result* (*Input for Order check refused: …*, on Call Sutra's error output). The studio and the Run API use the same check.
- **Samples**: *Sample: XML order check* (XSD, XML test payload, strict) and *Sample: Call the XML order check* (JSON mapped to the XML contract), added with the *XML* sample.
- **API**: `GET /api/flows/:id/contract?use=draft|deployed` returns the input contract of a Sutra (View permission on the Sutra).

#### Design runs and runtime runs

- **Stage and client**: `runs.stage` (*design* or *runtime*) and `runs.client` (*studio*, *api*, *cli*, or none for automatic starts). One function decides; a called Sutra takes its caller's stage. The `sutra` command sends `x-sutra-client: cli`.
- **Where it counts**: the Admin Console Overview and Applications, alerts, Traceability (runtime by default, with a Stage filter), the Operator view, the runs-at-once limit and the Prometheus run metrics (`stage` label). The designer's Runs shows all runs, with a Stage filter and column. `GET /api/runs?stage=design|runtime` filters.
- **Retention**: *Keep design runs* (engine tuning, `SUTRA_DESIGN_RUN_RETENTION_DAYS`, `sutra engines tune --design-retention-days`), 7 days by default; a project's *Clear test runs* now clears its design runs.
- **Upgrade**: existing runs get their stage from source and version, in batches of 5,000, on SQLite and PostgreSQL.

#### Smaller changes

- **Page link**: the Dashboard page step shows `/dash/<name>` as a link once deployed (`GET /api/flows/:id/page-link?node=`).
- **Missing sample data**: SQL query errors on a `sample_` database or table that is not there name the install Sutra of the project that makes it.
- **Documentation**: new user guide chapters *What a step can see, and the lines between steps* and *Inputs of called Sutras: JSON or XML*; the Sutra Design Guide's rules on lanes and contracts and its checklist; the Administration Guide on run stages, retention and metrics; screenshots retaken on 2.1.7.

### 2.1.7 release gate

The 24-hour remote-PostgreSQL soak, the backlog's only Must have, is deferred again (decided 7 November 2026) and stays the Must have; the package receipt records it and why.

## Previous release: 2.1.6

2.1.5 was built but not published: a review of its new features found four serious problems (fixed below). **2.1.6 holds everything 2.1.5 brought** (the sections *What is new in 2.1.5* below) **with those fixes**, plus 2.1.6's own changes. Upgrade from 2.1.4 straight to 2.1.6.

### In short

- **Redeploying needs a person** (2.1.6): a release may replace Sutras already deployed, but only after someone has seen the plan (each Sutra new, unchanged or replacing the version here, those undeployed) and approved it: `yes` typed at `sutra deploy`, `--approve <plan id>` in pipelines (exit code 3 without it), or the project name typed in the Admin Console. A plan id no longer matches once the server changes.
- **Never overwritten without a list** (2.1.6): deployments and config files create connections, project properties and settings that are missing and keep the ones already there, listing them in a checklist (name, type, where it points, the fields that differ, never values) for the operations team to verify.
- **Configuration as files** (2.1.6): `sutra config export | check | apply` keeps a server's settings (engine properties, roles, system accounts, shared connections, gateway, firewall, plans and apps, alerts, server knowledge bases) and projects' connections and properties in YAML or JSON in Git, with one small environment file per environment; secrets from `${env:}` or `file:` into the vault. Apply is all or nothing.
- **Containers, Kubernetes and pipelines** (2.1.6): an official image `ghcr.io/spinny007/sutraflow`, signed and with an SBOM, for amd64 and arm64; `sutraflow image build | save` for sites without internet; Compose files and Kustomize manifests (engines, optional studio, test and prod overlays, a config-and-deploy Job) in `deploy/`; release pipelines for GitHub Actions, GitLab CI, Azure DevOps and Jenkins with a manual approval of the plan.
- **Fixes to 2.1.5's new features** (2.1.6): a knowledge base offered as an MCP tool is never served without a policy; dashboards cached per caller keep callers with the same subject but another issuer or other claims apart; a project granted an area cannot remove another area that differs only in case; removing the samples keeps a Samples project that holds connections, schemas or properties of the site; write grants keep working when every project may search.
- **Dashboards**: a new Dashboards palette publishes a Sutra as a page of Apache ECharts charts on the gateway (`/dash/<name>`), on a database, an API or any JSON, behind a security policy, with filters (slicers) and click-to-filter, KPI cards, grouping of raw rows, refreshed on a schedule with results shared by every viewer, and PNG and SVG export; an AI may plan or suggest charts, used only after an allow-list check.
- **Knowledge admin**: an administrator shares a project's knowledge base with other projects (every project to search, or granted projects by area, to search or also to change), keeps areas in step with folders, SFTP, SharePoint, Google Drive, web pages, a database or an API on the leader (only changed items get new vectors), offers it as an MCP search tool, and exports a source as a Sutra; one writer per area, enforced by the engine.
- **Conversation tokens**: every answer of a published agent carries a token signed by SutraFlow. It continues the conversation only for the caller who started it, and only for a set time; administrators clear expired conversations and their memory.
- **Who is chatting**: the caller's verified claims and scopes reach the agent (`{trigger.caller.claims.role}`), so one agent can serve customers and support staff differently; the chat button carries a website's own login.
- **Knowledge from databases and APIs**: sample *Knowledge feed from a database* turns a MySQL product table into a knowledge base (changed rows again, unchanged skipped, unpublished removed) with a search API; tested on a local and a hosted remote MySQL.
- **A chat example with a website**: sample *Chat for customers and support* with the PHP website *Sutra Sample Shop* (`samples/sutra-sample-shop`, also a download of its own) that signs people in and hands the chat their token; eight skills, and the website can use a SutraFlow on another server.
- **Sample data named sample_**: everything the samples store is named `sample_<objective>` (tables, databases, collections, counters, queues, folders), and the installer's new *Samples* mode adds the samples to an installation or lists and removes them with their data, also through the *Sample ...* connections; earlier versions' sample names are recognised. No samples and no AI knowledge are set up unless chosen.
- **Installer**: server name, the gateway certificate (self-signed, your files or Let's Encrypt), sample Sutras, steps at once per engine, heartbeat and drain, a check that the engines see each other, `sutraflow engine-file` for an engine joining later, and YAML install files.

### Install and upgrade

Install as for 2.1.4. Upgrade from 2.1.0 to 2.1.4 (or a 2.1.5 build): unpack 2.1.6 in a folder of its own and run `bin/sutraflow upgrade` from there. It adds six tables (`agent_conversations`, and for Knowledge admin `kb_admin`, `kb_grants`, `kb_sources`, `kb_source_items`, `kb_sync_runs`), made on upgrade, and no required settings.

**What changes for you:**
- **Deployments that replace Sutras** already deployed (or undeploy them) need approval (2.1.6). Pipelines that ran `sutra deploy` unattended stop with exit code 3 and the plan: add a manual approval and `--approve <plan id>` from `sutra check` (templates in `deploy/ci`). Packages in `SUTRA_DEPLOY_DIR` and rollbacks are not affected.
- **A release's deployment config no longer changes connections and project properties already on the server** (2.1.6); it creates missing ones and lists the rest in the checklist. Change an existing connection in the Admin Console or the designer, on purpose.
- **Clients that made up their own session ids** for a published agent (the chat API, the OpenAI-compatible API, A2A `contextId`, the MCP tool's `session`) now get a new conversation each time, until they send back the token SutraFlow returns (`sessionId`, `X-Session-Id`, `contextId`, `session`). The chat page and widget already do. OpenAI-compatible clients that send the whole history are not affected.
- **Conversations end** after the agent channel's *Conversation lasts* time (24 hours unless set); the next message starts a new one.
- **Chat visitors** (no policy) get a new kind of signed identity; 2.1.4 identities are renewed on their next message, so nobody loses a conversation.

### Fixes in 2.1.6

| Seen | Cause | Now |
|---|---|---|
| Clearing the policy of an MCP server that offers a knowledge base as a tool opened the knowledge base to anyone: an anonymous request got private passages | Knowledge admin asked for a policy only when the tool was set up; the MCP handler served anonymously when the server had none | A knowledge tool answers only behind its MCP server's policy; without one it answers 503 and shows nothing |
| A dashboard cached *for each caller* could show one caller's result to another: two tokens with the same subject from different issuers shared the cache | The cache key held only the method, the subject and the app, while the Sutra also sees the issuer, roles, scopes and other claims | The key covers everything the Sutra receives about the caller (except the token's own times and id, so a renewed token keeps its cache) |
| A project granted the area `products` could remove `Products/private` from a knowledge base kept in SQLite | The access check compares areas with their case; the removal used SQLite's LIKE, which ignores case | Areas are matched exactly, with their case, on SQLite and PostgreSQL |
| Removing the samples could delete connections, schemas and properties someone had added to the Samples project, without listing them | The project went once no other Sutras were left in it, and deleting a project takes all its connections, schemas and folders | The project goes only when nothing but the listed sample items is in it; otherwise it is kept and the list says what it holds |
| Choosing *Every project may search* took away a project's grant to add and remove in its area | The access check returned search-only before reading the project's grants | Every project searches the whole base and write grants still apply; Knowledge admin shows the grants in both modes |
| The upgrader refused an installation already on the package's version ("It already runs 2.1.6"), leaving no safe way to repair damaged program files | Only a lower version counted as upgradable | *Reinstall* runs the same safe steps over the same version, only when asked for |

### What is new in 2.1.6

#### Redeploying needs approval

- **The plan**: `sutra check`, the Admin Console's Releases page and the designer's Releases page show what a release does before it changes anything: each Sutra *new*, *unchanged*, *deployed again* or *replaces* (with the version here), Sutras *undeployed*, changed schemas, what is created, the checklist, and a **plan id** (a hash of the release and of what is on the server now).
- **Approval**: replacing or undeploying needs a person: `yes` typed in a terminal, `sutra deploy --approve <plan id>` in a pipeline, the project name typed in the Admin Console, or the *Approved plan* field of the Release palette's *Deploy package*. Without it, `sutra deploy` stops with exit code 3 and the API answers 409 with the plan; an id that no longer matches is refused. Who approved, and the plan id, go into the deployment record and the audit log.
- **Checklist**: connections, project properties and logging already on the server are kept and listed (name, type, where it points without credentials, which fields differ); `--checklist file.md` writes it as Markdown. `sutra check --json` gives the plan to scripts.

#### Configuration as files

- `sutra config export --server-settings --project "A,B" --out sutraflow.yaml`: what is set now, YAML or JSON. Never people; system accounts without tokens, gateway apps without keys; secrets as `${env:SUTRA_<PROJECT>_<NAME>}` placeholders; a run-time `${env:}` reference stays one (`$${env:}`).
- `sutra config check <file> [--env env/prod.yaml]`: what applying would create and the checklist; runs the apply and undoes it, so it finds every error an apply would. Warns about secrets written directly, unless `--allow-plain-secrets`.
- `sutra config apply <file> [--env] [--yes] [--checklist]`: creates what is missing, all or nothing; asks first in a terminal; each item created is audited. Permissions follow what the file holds.
- Values: direct, `${env:NAME}` from where the command runs, `file:/path` for secret, private key and certificate properties (Kubernetes and Docker secrets). The environment file is merged over the config file, lists matched by name.
- `sutra deploy` and `sutra check` take `--env` too, and `--config` may be YAML.

#### Containers, Kubernetes and pipelines

- **Official image** `ghcr.io/spinny007/sutraflow:2.1.6` (and `2.1`, `latest`) for amd64 and arm64, built by the release workflow after the tests, smoke-tested (health, version, guides, non-root, clean stop), signed with cosign keyless, with an SBOM and provenance. OCI labels name the version, commit and source.
- **Offline**: `sutraflow image build` builds the image from a release package (`deploy/docker/Dockerfile.package`, no npm needed) or a source folder; `sutraflow image save` writes it to a file for `docker load`.
- **Docker**: `deploy/docker/compose.yml` (studio and engine) and `compose.cluster.yml` (PostgreSQL with pgvector, studio, two engines) from the image, with `env.example`; `sutraflow docker up` in a release package uses them.
- **Kubernetes**: `deploy/kubernetes`: engines with readiness on `/ready`, liveness on `/health` and time to drain, a disruption budget and network policy; an optional studio; `overlays/test` and `overlays/prod` (autoscaler, Ingress); a Job that applies the config file and deploys an approved release.
- **CI/CD**: `deploy/ci`: GitHub Actions, GitLab CI, Azure DevOps and Jenkins, each building from Git, testing, checking (plan and checklist), waiting for a person's approval and deploying with `--approve`.
- The Administration Guide has four new chapters: *Redeploying needs a person*, *Configuration as files*, *Containers and Kubernetes* and *CI/CD pipelines*.
- **`sutra` inside the image**: `docker exec <container> sutra status` (or `docker compose exec engine-1 sutra ...`) works with no address or token: it uses the container's own server and `SUTRA_ADMIN_TOKEN`. An empty `SUTRA_SERVER` works on the database directly.
- A new Administration Guide part, *Docker, Kubernetes and the application lifecycle*, for teams new to containers: *Docker in plain words, and making the image*, *From development to production, step by step* (with and without Docker, by hand or by pipeline), *Adding an application to a running cluster*, *One Admin Console for the whole cluster* (any engine shows all of it; what happens when the leader stops) and *Questions from DevOps teams*.
- **The admin API, documented**: a new Administration Guide part, *The admin API*, covers all 258 endpoints of the admin port. It covers addresses, signing in (admin token, system account tokens, sessions and the `X-Sutra` header), permissions, status codes, curl and PowerShell examples, and the `sutra` command beside each endpoint. Then come eight chapters by area, each endpoint with what it does, who may call it, and whether headless engines serve it. The tables are made from the server's own route and permission tables (`server/src/api-docs.ts`, `guard.ts`), and a test fails when an endpoint has no description or a route the `sutra` command calls has no command named.
- **Upgrading in containers**: engines of different versions must not share a database, so a SutraFlow upgrade stops every engine and starts them on the new tag; rolling restarts are for the same version only (guide and `deploy/kubernetes/README.md`).
- **Reinstall the same version** (a repair): the upgrader no longer only refuses an installation that already runs the package's version. *Check* says so, and ticking *Reinstall* (or `"reinstall": true` in `upgrade.json`) puts the package's program files in place again through the upgrade's own steps: graceful stop, backup (pg_dump checked), old files moved into the backup, data compared, started and checked, and the previous files put back if a step fails. Data, settings and deployed Sutras stay. It also works when the launcher is missing, and it never takes a newer installation back. *Upgrading* and *Troubleshooting servers* in the Administration Guide explain it.
- **Keep PostgreSQL near the engines** (about 2 ms round trip or less). Measured with the image and two engines: PostgreSQL 18.2 on the same machine answered 120 simultaneous calls in 3.9 s and survived a hard kill of the leader; a hosted PostgreSQL 17.2 over the internet (75 ms) worked correctly but took 3 to 8 s per call.

### What is new in 2.1.5

#### Dashboards

- **Dashboard page** (trigger): the page `/dash/<name>` while deployed, with a title, a description, filters (list, multi list, date range, number range, search: their values in the page address, `{{trigger.params.<field>}}` for SQL as bound parameters and `{{trigger.filters}}` for Chart steps; a click on a chart sets the filter of its category field), who may see it (a security policy: the page holds no data, its data request goes through the policy), a refresh time, whether results are the same for everyone or kept per caller, and the number of columns. `/dash/<name>/embed.js` puts it on another web page; a page with its own login passes it with `window.SutraDashboard = { token: () => accessToken }`.
- **Chart**: rows to a chart: bar, horizontal bar, line, area, pie, donut, scatter, a number, a KPI card (the total or the latest period, the change against the one before, a trend line, a target), a gauge or a table, with category and value fields, stacking, sorting, a row limit, a unit and a colour palette. Rows from SQL, an API answer (*List inside*), any JSON; raw rows grouped and added up (sum, average, count, distinct count, min, max), dates by day, week, month, quarter or year, series split by a field, nested fields such as `customer.city`; the page filters applied to the rows. Plain JSON options only: no code, no links.
- **Charts from AI** (new): plans the charts of a dashboard for rows of any shape. With an AI provider the model chooses from field names and kinds (and a few rows only when allowed); without one, built-in rules choose. Every chart passes the allow-list, and the numbers are worked out from the rows.
- **Settings from a step**: a Chart takes its settings from an earlier step, such as an AI prompt asked to choose a chart, only when they pass the allow-list (known settings, chart types and palettes, fields that are in the rows); anything else is refused and logged, and the step's own settings are used. The data always comes from the rows.
- **Dashboard reply**: the charts in the order the page shows them (a Charts from AI list counts as its charts), the choices of list filters, and a note. A dashboard run that ends without it (such as an SQL query with no rows whose *empty* port is not connected) now says so on the page.
- **Refresh and cache**: the page asks for data every refresh time; the answer is kept on the server for that time and shared by every viewer (or per caller), and viewers arriving during a run wait for it instead of starting another. The page's query parameters reach the Sutra as `params`.
- **Apache ECharts from SutraFlow itself**: `npm run build` copies ECharts (6.1.0, Apache-2.0, with its licence and notice) into `dist/web/vendor/echarts`; the gateway serves it at `/dash/vendor/echarts.min.js`. No CDN; dashboards work offline. Light and dark follow the viewer's system.
- **Export**: PNG and SVG buttons on every chart.
- **Sample: Sales dashboard on a database** (new, Samples/Dashboards): with *Sample: Sales orders install*, a MySQL table `sample_sutraflow.sample_sales_orders` (180 orders) and the page `/dash/sales-db`: filters for region, categories and dates as bound parameters, KPI cards with the change and a target, revenue by month split by region, click-to-filter by category and region, best customers and the latest orders.
- **Sample: Dashboard from JSON** (new, Samples/Dashboards): `/dash/orders-json` from an API-style answer, grouped by month, split by channel, a nested field, four filters including a search, and three charts planned by Charts from AI.
- **Sample: Sales dashboard** (new, Samples/Dashboards): five charts from SQL queries on the built-in SQLite file (total revenue, revenue by month, orders by category, top products, latest orders), and a suggestion step standing in for an AI whose unknown field is refused.

#### Knowledge admin

- **Admin Console, Knowledge admin** (new page, Server permission): every knowledge base with its home project. *Server knowledge base* on: *Every project* may search the whole base, or *Granted projects only*, each grant naming the project, the area (a folder of sources such as `products`; empty = whole base) and whether it may add and remove there. The home project keeps full use; removing everything, rebuilding vectors and building the search index stay with it and administrators.
- The engine checks every step, agent tool and API call: a project searches only its granted areas (a search without a filter searches all of them), and changing outside its areas fails with the reason. A granted knowledge base appears in the project's knowledge base lists marked with its home project and areas; its own connections are used through it, never offered to the project.
- **Managed sources**: files in a server folder, an SFTP or FTP folder, SharePoint or OneDrive, a Google Drive folder, web pages, a database query or an HTTP API (JSON), each writing one area, on a schedule (minutes or cron) or *Sync now*, on the leader only and one after another. Only new and changed items are read and get vectors (files by size and time, rows by their text and details); items gone from the source are removed; an item that cannot be read keeps its passages; an empty listing removes nothing. *History* (the last 50 syncs), *Re-index*, *Remove* with its passages. A *Sutra of a project* source gives that project changes to one area.
- **One writer per area**: an enabled managed source, a Sutra exported from one, or one granted project; a second writer on the same or an inner area is refused, naming the current one.
- **Export as Sutra** (database, folder and web sources): a Sutra of ordinary steps in the home project; the managed sync stops, and the exported Sutra may change only its area.
- **MCP search tool**: a server knowledge base as a tool on an MCP server connection of its home project, for an area; the MCP server must have a security policy.
- `sutra knowledge list | sync <base> <source> [--reindex] | runs <base> <source>`. New tables `kb_admin`, `kb_grants`, `kb_sources`, `kb_source_items`, `kb_sync_runs` (made on upgrade; nothing changes for existing knowledge bases until an administrator shares one).

#### Agent conversations

- A conversation token `c1.<id>.<expiry>.<signature>` is signed with a key derived from the master key over the conversation id, its expiry, the agent and the caller (policy and token issuer, subject, gateway app, or the visitor). A missing, altered, foreign or expired token, or a made-up session id, starts a new conversation. The Sutra sees the conversation id as `{trigger.sessionId}`; answers name the conversation by its token, with `conversationExpires`.
- The same in every entry point: chat page and API, OpenAI-compatible API (without a token, the same conversation for the same first message until it expires), A2A, and the MCP tool `ask_<agent>`, where each assistant user's conversation is bound to the gateway app and caller the assistant signed in with. Jobs name their conversation again.
- *Conversation lasts (hours)* on the Agent channel (24 by default).
- **Admin Console, Agent conversations** (new page): every agent's conversations, active and expired, with their messages; *Clear expired* removes expired conversations with their AI memory (messages, summaries, queue places) for one agent or all, for administrators (Server permission), recorded in the audit log. `sutra agents conversations` and `sutra agents clear-expired [--agent name]` do the same. The new table `agent_conversations` keeps no message text.
- Visitor identities (`v2`) expire after `SUTRA_VISITOR_DAYS` (30) and are renewed once half of that has passed while the visitor keeps coming back.

#### Who is chatting

- The caller's verified claims and scopes reach the agent Sutra as `trigger.caller.claims` and `trigger.caller.scopes` (JWT, OAuth introspection and gateway apps), beside the subject.
- The chat page and widget carry a website's login: the page sets `window.SutraChat = { token: () => accessToken }` before the widget script; the chat asks for it before each message, sends it as a bearer token, and asks again when it is refused as expired. The widget answers only its own frame and sends the token only to the SutraFlow address it came from. Without a login, the chat says to sign in on the website. `SutraChat.reload()` reopens the chat after a sign-in change.

#### Samples

- **Sample data named sample_**: the samples' tables, databases, collections, counters, channels, queues and folders are named `sample_<objective>`: MySQL `sample_sutraflow` (tables `sample_sales_orders`, `sample_products`, `sample_customers`, `sample_orders`, procedure `sample_customer_orders`, was `sutraflow_samples`), SQLite `sample_sutraflow.sqlite` (was `samples.sqlite`), MongoDB `sample_orders`, queues `sample_orders.in`/`.out`, and folders in the project's files folder (`sample_csv`, `sample_inbox`, `sample_outbox`, `sample_documents`, `sample_scripts`, `sample_downloads`, `sample_validation`) through project properties instead of `C:/sutra/...`. Samples added before keep their old names until they are removed and added again.
- **Knowledge feed from a database** (new, Samples/AI agents): *Sample: Product catalogue install* makes a product table in MySQL; *Sample: Product knowledge feed* reads the published rows of the table in the project property `PRODUCTS_TABLE` every 30 minutes, adds each product as a passage under `products/<id>` with its category, price and link as details (*Same text as before: skip*), and removes the products no longer published; *Sample: Product search API* (`POST /samples/products/search`) answers the closest products with their details. No AI model needed.
- **Chat for customers and support** (new, Samples/AI agents): *Sample: Customer and support chat*, published as `shop-help`, with the policy *Sample chat website sign-in* (JWT with a shared secret in the Secret property `CHAT_SITE_SECRET`, issuer `sutra-sample-shop`). Eight skills chosen by keywords: order status, tracking a parcel, returns and refunds (within 30 days of delivery), invoices, the delivery address, products and stock, a person from the support desk, and help. Customers see only their own orders, the support desk every order and every order of a customer; no AI model needed.
- **Sutra Sample Shop** (new): the PHP website for that sample, ready to ship as a repository of its own. Its own sign-in with two demo accounts, a 15-minute token per person, the chat button, a setup check page (`check.php`), settings in `config.local.php` or environment variables (never in the shipped files), and `SUTRAFLOW_URL` to use this SutraFlow or one on another server. Download it from *New Sutra*, *Samples* (*Download the website (zip)*), or as `sutra-sample-shop-<version>.zip` beside the release packages; its README is the install guide.

#### Installer

- **Server page**: *Server name* (`SUTRA_PUBLIC_URL`) and *Gateway certificate*: off, self-signed, your certificate files (checked against the key; the key kept in the vault) or Let's Encrypt (domains, email, staging or production, agreement).
- **Cluster page**: *Steps at once* per engine (`STUDIO_WORKERS`, `ENGINE_WORKERS`, and in further engines' files), *Heartbeat* (`SUTRA_HEARTBEAT_MS`) and *Finish steps on stop* (`SUTRA_DRAIN_MS`).
- **Review page**: *Add the sample Sutras* in a project named Samples.
- **Samples** (new, on the first page): add the samples to an installation of this version, or remove them and their data. *List* shows everything first (the sample Sutras and connections, their knowledge, memory, counters, properties and files, and the `sample_` tables, collections and files reached through *Sample ...* connections; what your own Sutras use is kept); SutraFlow is stopped while they change and started again. The same from the command line: `sutraflow samples list|add|remove [--folder <installation>]`.
- **Samples on upgrade**: the upgrade's Review page and `upgrade.json` (`"samples": "keep" | "add" | "remove" | "refresh"`) keep, add, remove or refresh the samples after the upgrade; a sample connection that cannot be reached is reported and does not undo the upgrade. The Administration Guide says when to add samples (designers' machines, training, proofs of concept) and when not (production).
- **Engines see each other**: after starting a studio and an engine beside it, the install checks that both beat in the shared database.
- **`sutraflow engine-file <name>`**: a settings file for an engine joining the cluster later, from the installed server's settings, without the database password.
- **YAML install files**: `sutraflow install --config install.yaml` (the same fields as JSON). The silent install takes the new fields too (`docs/install-example.json`).

#### Documentation

- User guide: *Dashboards*. Sutra Design Guide: *Blueprint: dashboards*, *Blueprint: knowledge bases from databases, APIs and files* (the feed Sutra, rules, a Joomla example, answering from it), and *Blueprint: chat agents for customers and support staff*, with the two agent patterns (a public agent that owns the conversation, and skills for an outside assistant), who is chatting from a third-party login, customers and staff, conversation tokens and their expiry, and the PHP example.
- User guide: conversations and who is chatting; the Agent conversations page. Administration Guide: the new installer choices, `engine-file`, YAML, `SUTRA_VISITOR_DAYS`.
- Administration Guide: *Knowledge admin: server knowledge bases* (settings, sources, grants, and using it: from a granted project's steps, from an assistant over MCP with curl and Claude Desktop examples, from the command line), and *The command line by task*: every `sutraflow` and `sutra` command grouped by task (installing and upgrading, starting and watching, engines and Docker, the database, releases, people and secrets, operating, alerts and the gateway), with what each does, when to use it and examples. User guide: *Exporting a Sutra application from the command line* in *Deploying and versions*, with deployment on servers pointing to the Administration Guide; server knowledge bases in *AI agents and knowledge bases*. Sutra Design Guide: one knowledge base for many projects, designed by area.

#### Fixes in 2.1.5

| Seen | Cause | Now |
|---|---|---|
| A client could choose any session id for a published agent and keep reusing it; conversations never ended | Session ids came from the caller and had no lifetime (each caller's memory was already kept apart) | Session ids are signed tokens issued by SutraFlow, bound to the caller, that expire |
| A chat visitor's identity lasted for ever | Visitor tokens had no time in them | They expire after 30 days and renew while the visitor keeps coming back |
| An agent could not tell a customer from a support agent signed in on the same website | Only the caller's subject, method and app reached the Sutra | The verified claims and scopes reach it too |
| The built-in chat button worked only for anonymous visitors | It could not send a website's login | It asks the page for its token and sends it as a bearer token |
| A knowledge base used by several projects had to be copied into each, and every copy fed again | A knowledge base belonged to one project only | An administrator shares it, by area, in Knowledge admin; managed sources feed it once |
| The installer could not set the server name, the gateway certificate, steps at once, heartbeat or drain, nor add an engine later | Those were only in the Admin Console or `sutraflow.env` | The install pages, the silent install and `sutraflow engine-file` set them |
| `sutra knowledge sync` with a misspelt knowledge base said the names were missing | Not found and not given shared one message | It names the knowledge base not found and lists the ones there are |
| GitHub CI proved upgrades from 2.1.0 only | The previous release was written into the workflow | CI upgrades from the newest published release other than the one being built (2.1.4 for 2.1.5) |

### 2.1.5 release gate

See `docs/releases/2.1.5-packages.md`.

## Previous release: 2.1.4

### In short

- **Trusted proxies**: behind Apache, nginx or IIS, SutraFlow now sees each caller's real address and the HTTPS the proxy ended, from the proxies you list, and from no one else.
- **Big documents use less memory**: streaming a 48 MB document into a pgvector knowledge base with 32 workers peaks at about 140 MB of live heap instead of 300 MB, and is faster.
- **Keys shown once**: the web installer shows the new master key and admin token on its last page, for safe keeping.
- **WebSocket broadcasts in a cluster**: a client that has just connected gets the next broadcast, and an engine that died stops collecting broadcasts it would later send to the wrong clients.
- **A new book, the Sutra Design Guide**: design standards for Sutras, from naming and functions to REST, SOAP, integration patterns, messaging, error handling and microservices; blueprints for a microservices platform, mobile APIs, broker integration and notifications; tracing an order from project to Sutra to run; every sample explained with what to change before production; a review checklist.
- **A new sample, Traceability and notifications**: one order through an intake Sutra, a called credit check and a notification hub on an internal channel, with one correlation id in every log line.

### Install and upgrade

Install as for 2.1.3: `bin/sutraflow install` in the unpacked folder (Windows `bin\sutraflow.cmd install`), or silently with `--config`. Upgrade from 2.1.0, 2.1.1, 2.1.2 or 2.1.3: unpack 2.1.4 in a folder of its own and run `bin/sutraflow upgrade` from there (the Administration Guide's *Upgrading*). 2.1.4 changes no database tables and adds no required settings.

**What changes for you:**
- **Behind a reverse proxy**: nothing changes until you list the proxy under Admin Console, Gateway, Firewall, *Trusted proxies*. Then the request log, firewall, IP rules, rate limits and sign-in attempts see the caller's address, and *Require HTTPS* accepts calls the proxy received over HTTPS. Make sure the proxy replaces `X-Forwarded-For` and `X-Forwarded-Proto` (the Administration Guide has the Apache, nginx and IIS settings).
- **Streaming steps** (Read file or List with *Stream in batches*) may pause a little more often: they wait while the batches they handed on hold more than 8 MB of input. `SUTRA_STREAM_BUFFER_MB` raises or lowers it.

### Trusted proxies

- Admin Console, Gateway, Firewall has a *Trusted proxies* list (addresses or IPv4 ranges); `sutra gateway proxies --trusted 127.0.0.1` sets it from the command line, and `GET/PUT /api/gateway/proxies` from the admin API (Gateway permission).
- From a trusted proxy, `X-Forwarded-For` gives the caller's address, read from the nearest hop back to the first address that is not a trusted proxy (a caller cannot hide behind a forged first entry), and `X-Forwarded-Proto: https` counts as HTTPS. From anyone else both are ignored.
- It applies to the gateway (REST, SOAP, MCP, AI agents, WebSocket upgrades, the firewall, policies' IP rules, Require HTTPS and rate limits, the request log, Started by) and to the studio (sign-in attempts, the audit log, secure cookies). Every engine applies a change within two seconds.

### Knowledge bases and big documents

- PostgreSQL (pgvector) knowledge bases store passages 100 to a statement instead of one: a 1 MB part took 800 round trips.
- A new source is learned 500 passages at a time (vectors made, then stored), so a big text never holds all its vectors at once. Replacing a source still makes every vector first, so a failure keeps the old passages.
- Streaming steps wait while the steps they handed on, waiting or running, hold more than `SUTRA_STREAM_BUFFER_MB` (8) of input; one batch always goes on. Before, only the number of waiting steps counted, and 32 workers could each hold a 1 MB part with its passages and vectors.
- Measured (one engine, 32 workers, a 48 MB document in 54 parts of 2,000 lines into pgvector): live heap during the run about 140 MB instead of 300 MB, the run 58 s instead of 88 s, and back to the starting 69 MB afterwards. The 8-hour 2.1.1 soak's 1.2 GB was memory not yet given back while load went on, not memory held: after the run the heap returns to where it started.

### Samples


- **Traceability and notifications** (new, Samples/Flow control): *Sample: Trace order intake* makes a correlation id from the order number, logs it, calls *Sample: Trace credit check* and announces the result on the channel `sample-order-events`; *Sample: Trace notification hub*, deployed, decides whom to tell. Every log line carries the order number, the correlation id and the run ids, so an order is found in Traceability (Find a run with the order number) and in the project log.

### Installer

- A new **Master key** step makes `data/master.key` before the tables (which used to make it without saying so).
- The last page shows a newly made master key and admin token once, with Copy buttons and the files they are in, until *I have kept a copy* and *Hide them*. They never go to the installer's log or the saved answers; a silent install prints only where they are.

### WebSocket services in a cluster

- A connection is registered before the client sees it open, so a broadcast sent at once reaches it.
- The leader removes the connections of an engine that stopped beating, and the broadcasts queued for it; an engine clears what was left for it when it starts, and drops a message older than 30 seconds instead of sending it to whoever connected since.

### Documentation

- **Sutra Design Guide** (`docs/sutraflow-design-guide.html`, new): the design standards for designers and reviewers, in 38 chapters. Foundations (principles, projects, folders and naming conventions); building blocks (the anatomy of a Sutra, functions and transformations in detail with the pitfalls of each function group, called Sutras as functions, variables and counters, data contracts, configuration and secrets); APIs and web services (REST resources, methods, status codes and a standard error body, SOAP contract-first, API security and the gateway with trusted proxies, calling other services, WebSockets and AI tools); integration processes (a catalogue of integration patterns built with Sutras, orchestration or choreography, messaging and acknowledgement, files and batch, databases, error handling with retries and compensation, logging and traceability); microservices (boundaries, synchronous and asynchronous communication, anti-patterns, resilience and performance); solution blueprints (packaging with properties, connections and secrets; a microservices platform with its deployment strategy; an API for mobile apps; integration through a message broker; notifications through an internal channel, a broker, Call Sutra or alert rules; error handling through logs and tracing an order from the project to each Sutra and run); every sample explained group by group with its design lessons and what to change before production; delivery (testing, versions and releases) and a design review checklist. Rules are marked Must, Should and May. It links into the user and administration guides, ships in every package and in the docs archive.
- The user and administration guides describe trusted proxies (with Apache, nginx and IIS settings), the master key and admin token (what they are, what losing them means, how to keep them), the keys shown once by the installer, and `SUTRA_STREAM_BUFFER_MB`.

### Fixes in 2.1.4

| Seen | Cause | Now |
|---|---|---|
| Learning a big streamed document took the engine's heap to about 300 MB with 32 workers (518 MB at the peak), and in the 8-hour soak the engine stayed at 1.2 GB | 32 Learn steps ran at once, each holding a 1 MB part with its passages and vectors while it waited for one of the knowledge base's 4 database connections; each passage was a statement of its own | Passages go 100 to a statement, a new source is learned 500 passages at a time, and streaming waits while 8 MB of input is in flight: about 140 MB, and faster |
| Behind a proxy every caller had the proxy's address (one caller's rate limit stopped everyone), and calls the proxy received over HTTPS were refused by Require HTTPS | The gateway never read forwarded headers | Forwarded headers are read from the trusted proxies you list, and only from them |
| A WebSocket client that had just connected could miss the next broadcast | Its connection was written to the database after the upgrade, without waiting | It is registered before the upgrade |
| After an engine was killed, broadcasts kept being queued for its connections, and when it started again it could send them to new clients | Nothing removed a dead engine's connections or its queued messages | The leader removes them; an engine clears its queue at start and drops messages older than 30 seconds |
| The soak reported 185 of 190 broadcasts during a planned engine kill | It counted a broadcast as expected before sending it, so one sent to the engine being killed (and refused) still counted | A broadcast is counted only when it was accepted |
| The installer made a new master key without saying so, and showed neither it nor the admin token | The tables step made the key as a side effect | A Master key step makes it, and the last page shows both once |
| Test connection on a MongoDB Atlas connection said only "MongoDB operation failed" after about 37 seconds, when Atlas had refused this server (its IP not on the project's Network Access list), and the same when Atlas refused the user name or password (code 8000) | Driver errors are not shown (they can hold the URI and its password), and these two had no category of their own | "server refused the TLS connection" says to add the server's public IP to Atlas Network Access; "no server reachable within the server selection timeout" lists what to check; code 8000 is "authorization/authentication failed". Still no driver text in the message |
| The first GitHub CI run (2.1.3) failed on Linux and Windows before any test ran | `npm audit --audit-level=high` found GHSA-mrwp-f3q8-3g9p in follow-redirects 1.16.1 (used by soap and by axios in acme-client): custom credentials could follow a redirect to another host | follow-redirects 1.16.2 in the lockfile; the audit passes. Five moderate advisories remain (glob and minimatch under @fastify/static and rimraf), below the CI threshold; their fixes need a major upgrade of @fastify/static |
| The 2.1.3 release notes showed their tables as loose lines, with a blank line after every line | The file had been saved with a blank line inserted after each line (the same fault as the guide chapters in 2.1.3) | Repaired; every Markdown and source file was checked for it |

## 2.1.4 release gate

See `docs/releases/2.1.4-packages.md`.

## Previous release: 2.1.3

### In short

This release adds explicit AI model selection and timeout controls alongside step logs and formula-learning improvements.

- **A new sample, Functions**: every function of the formula language on one order, a Map data step per group (text, conversion, encoding, variables, utility, dates, numbers, logic, sequences, lists), each followed by a Log of its results.
- **Local variables as records by ID**: Set Local Variable has a Record ID (1 for new steps), so many values of a run sit in one structure, `{ "1": { … }, "2": { … } }`, read as `{vars.1.name}`; Get Local Variables reads the whole structure or one ID, with the run id.
- **Set Local Variable shows what it set**: one log line per variable, and every step's Output tab now lists that step's own log lines.
- **The counter sample explains itself**: every step is described, and the local variable is read back with Get Local Variables.

### Install and upgrade

Install as for 2.1.2: `bin/sutraflow install` in the unpacked folder (Windows `bin\sutraflow.cmd install`), or silently with `--config`. Upgrade from 2.1.0, 2.1.1 or 2.1.2: unpack 2.1.3 in a folder of its own and run `bin/sutraflow upgrade` from there (the Administration Guide's *Upgrading*). 2.1.3 changes no database tables. AI connections gain model-selection and timeout settings.

**What changes for you:**
- **Set Local Variable steps you add now** start with Record ID 1: their values are read as `{vars.1.name}`. Clear the Record ID to set plain variables (`{vars.name}`) as before. Steps saved before 2.1.3 keep working unchanged.
- **Get Local Variables** returns one more field, `runId`. A mapping or check that compares its whole output with a fixed value needs that field added.
- **Samples already in a project** stay as they were. Adding a sample again gives the 2.1.3 version beside the old one, named with a number.

### Local variable usability

- General supports explicit plain-versus-record storage, declared variable selection, custom names and manual/formula values; Input mapping remains synchronised.
- Get shows name/value pairs from its own completed output, and General lists declared initial values. Earlier Get snapshots are never substituted with later run state.
- Both mapper data trees now retain record-ID nesting rather than presenting record children as plain variables.
- Cancelled-step output explains the run failure and distinguishes queued input from completed output. The engine’s cancellation and variable storage behavior are unchanged.

### AI credential setup usability fix

- Empty credential selectors now explain that a Secret property is needed instead of displaying empty group headings.
- Create and select a named encrypted project Secret directly beside a connection credential field; existing names are never overwritten. The same selector supports AI providers and other connection credentials.
- Refresh properties reloads project/administrator Secret choices. Connection Save retains the selected gv/ev reference; raw values never enter the connection configuration.

### AI connections and execution

- Explicit model selection is required by default across API, local-server and CLI providers. Automatic — first available model is a deliberate opt-in for API/server connections; missing models never silently switch.
- Fetch models uses the configured local/network/API URL and credentials. Gemini discovery follows pagination and generation capabilities, including available Gemini 3.x/4.x models.
- Resolve provider/model previews the provider, model and timeout without inference; step logs record the actual engine/model before requests.
- Connection timeouts default to 120 seconds. AI activities inherit them, with an optional activity override; cancellation reaches HTTP and CLI calls. Embedding models must be explicit.
- API key versus CLI sign-in guidance is visible in the connection editor. Secret values remain masked.
- Upgrade action: select a model on previously blank connections or explicitly opt into Automatic; existing positive step timeouts remain overrides.

### Samples
- **Sample: Functions** (Samples/Data and mapping): an order message with text, numbers, dates, lists and an empty field; then, group by group, a Map data step with one field per function, named after it, and a Log writing that group's results as JSON. All 122 functions have a working formula; a test fails when a new function has none. It brings a small Memory table, *Sample currency rates*, so `memory-lookup()` can show an empty result rather than an error.
- **Sample: Counter, Wait and Sutra variables** now says what each step is for: a local variable lives for one run, a Counter for the project across runs (test twice and the count grows). A *Get Local Variables* step reads the variable back, and the log line uses both.

### Designer
- **Step logs on the Output tab**: after a test, the Output tab lists the selected step's own log lines (what Log wrote, retries, warnings).
- **Set Local Variable** writes one log line per variable it sets (`batch = batch-0930`; secrets are masked in run logs). Its output is still its input, passed on, so existing Sutras behave as before.
- **Record IDs for local variables**: Set Local Variable has a *Record ID*, 1 for new steps. Steps with the same ID add to one record, another ID makes another, and an ID can come from the data (`{{input.orderId}}`), so a For-Each keeps one record per order instead of overwriting one value. All of a run's values sit in one structure, for example `{ "1": { "name": "Jane Doe", "role": "admin" }, "2": { "who": "jane.doe@example.com" } }`, read as `{vars.1.name}`.
- **Get Local Variables** reads the whole structure, one ID (new choice *one ID*), or a plain variable, and returns `runId`, the id of the run the variables belong to. Local variables are kept per run: runs at the same time never see each other's.
- Steps saved before 2.1.3 have no Record ID and keep setting plain variables (`{vars.name}`), so existing Sutras behave as before; the designer shows their Record ID empty.

### Fixes in 2.1.3

| Seen | Cause | Now |
|---|---|---|
| Set Local Variable's Output tab showed only `{}` after a test, as if nothing was set | Its output is its input, passed on; what it set was visible only in later steps | Its log says what it set, and the Output tab shows the step's log |
| The counter sample did not say what a Counter is for, nor how to read a variable back | Its steps had no descriptions and it never used Get Local Variables | Every step is described; it reads the variable back |
| In the Functions sample, trim, left-trim, right-trim and normalize-space all showed `asha KUMAR` on the Output tab, as if they did the same | The functions were right (string-length of the trimmed name is 12); the page collapsed the spaces when showing text | Text keeps its spaces on the Output tab, and text starting or ending with a space is shown in quotes; pointing at a value shows it exactly |
| Code examples in the guides had a blank line after every line | The guide chapters' source file had been saved with a blank line inserted after each line | The file is repaired; the guides are built from it again |
| `npm run architecture` stopped with "no description" for `server/src/ai/policy.ts` and `web/src/local-variables.ts` | The two files added for 2.1.3 had no entry in the architecture's file list | They are described |

## 2.1.3 release gate

See `docs/releases/2.1.3-packages.md`.

## Previous release: 2.1.2

### In short

A release on top of 2.1.1: a guide of its own for administrators, documentation in a clearer order, safer upgrades, and two installer conveniences.

- **SutraFlow Administration Guide**, new, at `/admin-guide` and in the Admin Console: planning a server, the web installer page by page, silent installation, how an upgrade works, the launcher and settings, PostgreSQL, engines and clusters, sizing, the Admin Console, security, receiving releases, monitoring and troubleshooting, with new pictures of every page. It replaces `docs/deployment.md`.
- **The user guide is for designers** and reads in order: what SutraFlow is and getting it, building Sutras, the palettes with their connections, AI, APIs and security, and releasing, under part headings in the contents.
- **Upgrades are safer**: the engine beside the studio stops and starts with it, a folder in use by a web server, terminal or Explorer no longer stops it (a file held without sharing is found before anything changes, with the process that holds it), the way back restores only what an upgrade changes and always starts the old version again, and an SQLite file of its own is upgraded as SQLite.
- **Connection pictures**: every common connection (HTTP, PostgreSQL and MySQL on this machine and remote, Kafka, RabbitMQ, ActiveMQ, MongoDB) shown filled in and tested, in its palette's chapter.
- **Save the installer's answers as a config file** on the Review page, to install the next server silently with the same choices. The file holds no password.
- **The web installer keeps a log**, in `data/logs/installer.log`, with a download link on its last page and when a step fails.

### Install

- **Web installer**: unpack, then `bin/sutraflow install` (Windows: `bin\sutraflow.cmd install`). It opens in the browser of that machine.
- **Silent**: `bin/sutraflow install --config install.json`; the example is `docs/install-example.json`, or the file the web installer saved; `--dry-run` prints the plan.
- **By hand**: `bin/sutraflow setup`, then `bin/sutraflow start`.

Node.js 22.13 or later is needed (24 recommended).

### Upgrade from 2.1.0 or 2.1.1

Unpack 2.1.2 beside the installation and run `bin/sutraflow upgrade` from the new folder (or `upgrade --config upgrade.json`). It stops SutraFlow gracefully, backs it up, upgrades, compares the data and starts it again, and puts the previous version back if a step fails: the Administration Guide's *Upgrading* has every step with pictures. 2.1.2 changes no database tables and no settings.

**What changes for you:**
- **Nothing needs closing for an upgrade** but programs that hold SutraFlow's files without sharing: web servers, terminals and Explorer windows in the folder can stay. When a file is held, the upgrade says which and by which process before changing anything.
- **`docs/deployment.md` is gone**: its content is in the Administration Guide (`/admin-guide`). Links and bookmarks to it should point there.
- **Administration chapters moved** from the user guide to the Administration Guide; links between the two guides open the other one at the right chapter.

### Documentation
- **SutraFlow Administration Guide** (`docs/sutraflow-admin-guide.html`, served at `/admin-guide`, **Admin guide** in the Admin Console, `sutraflow open admin-guide`): for the people who install and run SutraFlow. Parts: Getting started (what administrators do, planning a server), Installing and upgrading (each installer page with its picture, silent installation, how an upgrade works with its pictures, Laragon and Linux development machines), Running SutraFlow (the launcher and every server setting, data, PostgreSQL, monitoring), Engines and clusters, The Admin Console, Security and connections, Releases on servers, Reference and troubleshooting. The administration chapters moved here from the user guide, and `docs/deployment.md` is folded in and retired.
- **New pictures** taken on a real installation by `tools/capture-admin-shots.mjs`: the installer pages, the upgrade pages from a real upgrade, and the Admin Console (overview, applications, tuning, traceability, releases, engines with the cluster name and May lead, alerts, gateway apps and traffic, users, roles, audit, runtime, database).
- **User guide in parts**, for designers: Getting started, Building Sutras, Palettes and connections, AI, APIs security and approvals, Releasing, Reference. Release-specific chapters (strict boundaries, MongoDB) moved from the front to their topics. A link to a chapter that moved opens the Administration Guide there.
- **Connection pictures** beside their palettes: HTTP in *Calling services*, PostgreSQL and MySQL in *Databases*, MongoDB in its chapter, Kafka, RabbitMQ and ActiveMQ in *Broker connections*. Remote ones take host, database and user from Project properties and the password from a Secret property.
- **`sutraflow-2.1.2-docs.zip`**, new beside the archives: the user guide, the Administration Guide and the architecture page with an `index.html`, in one folder to upload to a website as it is. Every page holds its pictures and links to the others by file name.
- **README** keeps Python with the palettes; the architecture page has a section on installing and upgrading, and its section titles no longer carry version numbers.

### Installer
- **Save answers as a config file** (Review page): `sutraflow-install.json` for `sutraflow install --config` on the next server. Passwords are written as `{"env": "SUTRA_INSTALL_ADMIN_PASSWORD"}` and, when one was given, `{"env": "SUTRA_INSTALL_DB_PASSWORD"}`: set those on that server first.
- **Installer log**: every step of a web install or upgrade is written to `logs/installer.log` in the data folder of the installation it is for (an upgrade's in the upgraded installation's, not the new release's), as the silent install already did, and offered as a download on the Done page, which shows where it is kept, and next to an error.
- **The engine beside the studio** starts with it when *Start SutraFlow when installed* is ticked; an upgrade stops it with the studio and starts it again when it was running.
- **Upgrades work with the folder in use**: a folder a web server (Apache, IIS), a terminal or Explorer has open is copied into the backup and updated in place instead of moved. Program files are checked first (*Program files free*): a file held without sharing stops the upgrade before anything changes, with the file and, on Windows, the process id and name that hold it.
- **The way back after a failed upgrade** restores only what an upgrade changes (the SQLite database, the installer lock, the settings and, for PostgreSQL, the database from its dump, waiting at most a minute for locks), tries each part on its own, always starts the old version again, and reports anything it could not put back.
- The engine names on the installer's Cluster page are shown in full.

### Fixes in 2.1.2

| Seen | Cause | Now |
|---|---|---|
| The user guide opened with a 2.0.11 chapter and MongoDB before *What SutraFlow is* | New chapters were added at the front of the list | Chapters are listed by part; the build fails when a chapter is in no part or in two |
| A failed web install left no log to send | Only the silent install wrote `installer.log` | The web installer writes it too and offers it for download |
| `npm run architecture` stopped with "no description for tools/soak/RUNBOOK.md" | The soak runbook added in 2.1.1 had no entry in the file list | It has one |
| Three 2.0.10 notes looked like releases of their own in these notes | Their headings were one level too high | They sit under 2.0.10 |
| An upgrade of an installation with an engine beside the studio stopped only the studio; the engine ran on while the program and database changed, a failed upgrade's database restore waited for ever on the engine's tables, and after an upgrade only the studio started | The upgrader called the launcher's `stop` and `start`, which mean the studio only | It stops both, starts the engine again when it ran, and a restore waits at most a minute |
| With *A headless engine beside it* and *Start when installed*, only the studio started | The same: `start` means the studio | Both start |
| Upgrading a Laragon installation failed at "Move the old runtime aside: resource busy" after the backup | A console window had the folder's `bin` as its working folder, and Windows will not move a folder in use; web servers (Apache, IIS), terminals and Explorer windows can do the same | A folder in use is copied into the backup and updated in place; only a file held without sharing stops the upgrade, checked before anything changes (*Program files free*), naming the file and, on Windows, the process that holds it |
| After that failure the way back stopped at "Access is denied" on a Git object, leaving SutraFlow stopped | It copied the whole data folder back, and Git keeps its objects read-only; one error ended the way back before the start | Only what an upgrade changes is restored, each part on its own, and the old version is always started again |
| An installation on an SQLite file of its own (`shop.db`) could not be upgraded: the backup tried `pg_dump` | The upgrader took any `SUTRA_DB` for PostgreSQL, and that setting also names an SQLite file | Only a `postgres://` address is PostgreSQL |

## 2.1.2 release gate

See `docs/releases/2.1.2-packages.md`.

## Previous release: 2.1.1

### In short

- **A web installer and upgrader**, page by page like a CMS installer, or silent from a JSON file. It covers SQLite or PostgreSQL (with pgvector checked and enabled), ports, Node memory and cluster engines. Upgrades from 2.1.0 on make a backup, compare the data and roll back on failure.
- **Safe in a web folder**: unpacked under Laragon `www`, `htdocs` or IIS, a release shows only a page saying how to install it, never its settings or keys.
- **Node memory per engine**, set in the installer or the Admin Console and applied by Restart.
- **Certificates and keys** as files on the server (Windows or Linux), Certificate or Private key properties, or PEM text, in every connection and policy. Secrets are chosen from properties, never typed into a connection.
- **A separate identity for each anonymous visitor** of an agent channel.
- **Connection limits** now cover in-memory Sutras and each call inside a step.
- **Large messages are stored once**: a run with a 4 MB message took 93 ms instead of 536 ms.
- **One soak test** for everything, including the regression suite against real servers.

For PostgreSQL, the installer requires pgvector unless you choose to go on without it (below).

### Upgrade from 2.1.0

Unpack 2.1.1 beside the installation, then run from the new folder:

```
bin/sutraflow upgrade                              # the upgrade pages in the browser
bin/sutraflow upgrade --config upgrade.json        # silent: { "from": "/opt/sutraflow-2.1.0", "start": true }
```

The upgrade runs these steps; if one fails, it puts 2.1.0 back and starts it:
1. Stops SutraFlow gracefully.
2. Backs up the data folder and settings into `backups/2.1.0-<time>`. On PostgreSQL it also runs `pg_dump`, read back with `pg_restore --list` before anything changes.
3. Replaces the program and adds any new settings.
4. Applies the database changes and compares the data with a snapshot taken before.
5. Starts SutraFlow and checks it.

In a cluster, upgrade every engine's folder before starting any of them. Before 2.1.0, upgrade by hand as for earlier releases.

**What changes for you:**
- **Agent channels without a security policy.** An API client keeps its conversation across calls only by sending back its visitor token (the `X-Sutra-Visitor` header). Chat pages and the chat button do this for you. For integrations, a security policy is the better choice.
- **Secrets in connection forms are chosen from Secret properties.** Set or change their values under Configuration, Project variables, or in the Admin Console for engine properties. Connections that already reference a secret keep working.
- **Number properties are checked when saved.** A project holding a malformed number, such as `12,5`, must have it corrected before it can be saved again.
- **A site's own `.htaccess` and `web.config` are kept.** An installation without them gets the release's.

### Web installer and upgrader
- **`sutraflow install`** opens a page-by-page installer in the browser, on that machine only, at a one-time address:
  - welcome and system check;
  - administrator;
  - database: SQLite (a file name of your choice in the data folder) or PostgreSQL;
  - server ports, each checked free, with a free one suggested;
  - Node memory;
  - the cluster: its name, every engine's name, and which engines may lead, with a settings file for each further engine;
  - review, progress and done.

  It writes `sutraflow.env`, makes the tables and the first administrator, then locks itself (`--reset` unlocks it).
- **PostgreSQL**: host, port, database, user, password, SSL (off, require, verify), and create-the-database-when-missing. **Test connection** must pass before going on. It checks:
  - that the server can be reached, and the login;
  - that the database exists, or makes it;
  - the right to create tables;
  - the PostgreSQL version;
  - whether the database already holds SutraFlow data.
- **pgvector is required on PostgreSQL** (knowledge bases and AI memory search). The test enables it in the database (`CREATE EXTENSION vector`) when it is installed on the server. Otherwise it stops and says what to do:
  - **not installed on the server**: install it (the pgvector build on Windows, `postgresql-<version>-pgvector` on Linux, or allow the `vector` extension on a managed service);
  - **installed, but the user may not enable it**: a superuser runs `CREATE EXTENSION vector;` in that database.

  Choose **Continue without pgvector** on the page, or set `"pgvector": "optional"` in the config file, to go on without it; knowledge bases then use the built-in store or another vector database.
- **SQLite**: the database file is always in the data folder, with the master key and the backups; the installer asks for its name (`sutra.db` by default; `SUTRA_DB=shop.db` in `sutraflow.env`). SQLite has no user names or passwords: the file is protected by the data folder's permissions, and passwords and keys inside SutraFlow are encrypted with `master.key`. Choose PostgreSQL for a database with its own logins.
- **Cluster**:
  - a **cluster name**, shown in the Admin Console;
  - a **name for every engine**: this server (default `<machine>-studio`), the engine beside it, and further engines;
  - **May lead** for each engine. The leader runs timers, listeners, recovery and housekeeping. It is elected among the engines that may lead, and another takes over when it stops. Allowing only one fixes the leader, without failover; at least one must be allowed.

  In the Admin Console (Engines), **Name the cluster** and **May lead / Never lead** change these later (`sutra engines cluster-name`, `sutra engines lead <engine> --yes|--no`). The setting is kept in the shared database, so every engine follows it at its next heartbeat. The display names of engines were already changeable there.
- **Upgrade** from 2.1.0 on, as described above.
- **Silent install and upgrade**: `sutraflow install --config install.json` and `sutraflow upgrade --config upgrade.json` run the same steps from a JSON file.
  - Passwords are only ever environment variables or files.
  - Every problem is reported before anything changes.
  - `--dry-run` prints the plan.
  - Exit codes: 0 done, 1 a step failed, 2 the file is wrong.
  - Log: `<data>/logs/installer.log`.
- **`sutraflow setup`** asks for the ports when it makes `sutraflow.env` (or with `--ports`), checking each is free.
- **In a web folder** (Laragon `www`, `htdocs`, IIS `wwwroot`): the release's `.htaccess` (Apache) and `web.config` (IIS) let the web server show only `install-sutraflow.html`. That page says how to install, start and reach SutraFlow, and includes an Apache proxy example. Everything else is refused, so `sutraflow.env`, the data folder and the keys are never served.

### Node memory per engine
- Each engine is its own Node.js process with its own memory; engines do not draw from one shared pool. Its limit (`node --max-old-space-size`) can be set in any of these places; 0 lets Node.js decide, as before:
  - **Node memory** under Admin Console, Engines, Tuning (for every engine or one);
  - `sutra engines tune --memory-mb`;
  - `STUDIO_MEMORY_MB` / `ENGINE_MEMORY_MB` in `sutraflow.env`;
  - the installer: the Server page, and a Memory column for each engine of a cluster.
- The Engines list shows each engine's memory in use against its limit, and the machine's memory.
- A changed value is written by each engine to its own settings file and applies when the engine restarts.
  - **Restart** (or `sutra engines restart <engine>`) lets running steps finish and starts the engine again, for engines started with `sutraflow start`.
  - Engines started by a service manager or Docker show how to apply it there.
- The installer checks the sizes: 0, or 256 MB and more. The processes on one machine must leave at least 15% of its memory for the system.

### Certificates, keys and secrets in connections
- **One setting per certificate or key**, in every connection and security policy that uses one: databases, Kafka, RabbitMQ, ActiveMQ / AMQP 1.0, MongoDB, SFTP, outbound TLS and WS-Security, and inbound JWT, X.509 and SAML. Each takes any of:
  - a **file on the server**, on Windows (`C:\certs\ca.pem`, `\\server\certs\ca.pem`) or Linux (`/etc/ssl/ca.pem`, `~/certs/ca.pem`), optionally with a variable (`{{ev.CERTS}}/ca.pem`);
  - a **Certificate** or **Private key** property;
  - PEM text, which is what existing connections hold.

  On Linux, a backslash in a path is read as a folder separator, so settings written on Windows work. To renew a certificate, replace the file or change the property; the connections themselves don't change.
- **New property types** (project and engine):
  - **certificate**: PEM text or a file path, shown like a string;
  - **private key**: kept in the vault like a Secret, checked to be a PEM private key before it is encrypted, never shown again.
- **Secrets are chosen, not entered.** A password, key or passphrase setting in a connection is a pick of a Secret (or Private key) property; a key can also be a key file on the server. The value is entered once, where the property lives. Entering a value or creating a property from inside a connection is gone.
- Every certificate setting has the variable picker.
- Number properties take decimals (12.5, -0.075, 1e-3) and are checked when saved.

### Visitors on agent channels
- Callers of an agent channel without a security policy are no longer one anonymous caller. Each is a **visitor** with a signed visitor token, made with a key derived from the server's master key. The token comes back in the `X-Sutra-Visitor` response header, and as `visitor` in the chat API answer.
- Conversations, AI memory and job results are bound to the visitor, as they have been for authenticated callers since 2.1.0. A missing, forged or foreign token makes a new visitor, never someone else's.
- The chat page and chat button keep the token in the browser. Traceability shows such runs as started by `visitor <id>`.

### Connection limits: in-memory Sutras and each call
- **In-memory Sutras** can use limited connections. Each step takes a small lease in the shared engine database, renewed while it runs and expiring if its engine stops, so memory and durable Sutras share one cluster-wide limit.
  - With no room, the step waits with a growing pause.
  - A lost lease stops it.
  - If the engine database cannot be reached, the step fails with that reason. Before, such steps were refused.
- **Calls at the same time inside a step** are counted where the client makes them: database queries, procedures and transactions, AI requests and vectors.
  - Each extra call at the same time takes a place of its own, or waits for the step's own place, so a limit of 1 makes them take turns instead of deadlocking.
  - A query inside a transaction is not counted again.
  - MongoDB, HTTP and file connections are still counted per step.

### Large messages stored once
- A part of a run's input over 256 KB (a broker message body and its text, a file's content) is stored once, in the new `payloads` table. The run's input, step inputs and outputs, state and step data carry a small reference.
- Each step gets the whole value, through a cache bounded at 64 MB, and callers always get whole answers.
- Stored parts are removed with the run by retention; in-memory runs keep them when saved.
- 256 KB is where storing once starts, not a size limit: bigger inputs are accepted up to a service's Max body size. `SUTRA_PAYLOAD_STORE_KB` changes it (0 = never); `SUTRA_PAYLOAD_CACHE_MB` sets the cache.
- Measured on SQLite, on the same machine: a run with a 4 MB message used to write about 20 MB and now writes about 4 MB; it took 536 ms and now takes 93 ms.
- Traceability shows a stored part as *Stored once*, with a Download link (needs View permission on the run's project).

### One soak test
- `tools/soak.mjs` is now the one soak test; it is not shipped in the release. `--scenarios` picks the parts:
  - core, files, AI and faults;
  - **Amaron**, a made-up online shop kept between runs: orders, warehouse over RabbitMQ, customer care over ActiveMQ with AI decisions and pgvector, order events over Kafka, and reviews in MongoDB;
  - local RabbitMQ and ActiveMQ, started from their folders when needed;
  - remote Kafka, MongoDB, and remote PostgreSQL and MySQL;
  - the regression suite against the same servers.
- `--connections` reads the services' details from a notes file kept outside the repository.
- Every run has an id, stamped on every row and message it writes and recorded in `amaron.soak_runs`.
- How to run it: `tools/soak/RUNBOOK.md`.

### Fixes in 2.1.1

| What you would have seen | Cause | Now |
|---|---|---|
| A release unpacked under a web root (Laragon `www`, `htdocs`) was served by Apache file by file once installed, including `sutraflow.env` with the database password. | The archives carried no `.htaccess`; only installations set up by hand had one. | Every release carries an `.htaccess` (Apache) and a `web.config` (IIS) that refuse everything except the install page. An upgrade adds them where there are none and keeps a site's own. |
| A visitor of a published agent without a security policy could read another visitor's conversation or job answer by learning its session or job id. | All callers without a policy were one anonymous caller. | Each visitor has its own signed identity; conversations, memory and jobs are bound to it. |
| With large broker messages (2 MB, about 1 MB/s), engine event-loop delays rose from about 40 ms to 400–800 ms and CPU use doubled (2.1.0 soak). | Each message was written about five times per run: run input, step inputs, run outputs, run state, step data. | Large parts of a run's input are stored once and referenced: about 4 MB per run instead of about 20 MB, and 93 ms per run instead of 536 ms. |
| A message published as JSON whose body was written as JSON text with `{{...}}` values (for example `{"orderNo": "{{input.id}}"}`) arrived as a quoted string, and the subscriber found no fields. Found by the 2.1.1 soak. | The body field is text once its values are filled in, and the JSON message type encoded that text again. | Text that is a JSON object or array is published as that JSON; other text stays a string. |
| A number project property written with a comma (12,5), or as text, was accepted and arrived in Sutras as NaN. | Number properties were converted when used, never checked when saved. | A number property is checked when saved. Decimals with a point, negatives and exponents are allowed; anything else is refused with the reason. |
| The first large document learned into a new pgvector knowledge base could fail with `duplicate key value violates unique constraint "pg_type_typname_nsp_index"` (8-hour soak: the first 50 MB document). | Its parts are learned by steps running at the same time, and each tried to make the knowledge table at once; PostgreSQL's `CREATE TABLE IF NOT EXISTS` is not safe against that. The AI memory store made its table on every call, with the same risk. | Each table is made once per engine, every step waiting for it; a race lost to another engine is tried again. |
| On PostgreSQL, the installer went ahead when pgvector was missing; knowledge bases there then failed later. | pgvector was only noted. | The connection test enables pgvector, or stops and says how to install or enable it, unless you choose to go on without it. |

## 2.1.1 release gate

Done on 26 and 27 October 2026, from built 2.1.1 archives, in temporary folders on spare ports. Which check ran on which build is in `docs/releases/2.1.1-packages.md`.

- **Web installer, page by page in a browser.**
  - On SQLite: a busy port was found and a free one suggested.
  - On PostgreSQL: Next was refused until the connection test passed. Test connection made the database and enabled pgvector 0.8.6. The install made 52 tables.
  - Both times, the administrator signs in, a wrong password is refused, and the installer locks itself.
- **Silent install** on SQLite and on PostgreSQL, with Node memory. A cluster engine started from its generated settings file joined the studio.
- **Upgrade from 2.1.0**, with data and a deployed Sutra, on SQLite (twice) and on PostgreSQL. The data compared unchanged and the Sutra from before still runs.
  - **Rollback**: an upgrade to a deliberately broken build failed at start, then put 2.1.0 back with its database and started it.
- **Node memory**: set at install and changed in Tuning, then applied by Restart from the Admin Console with the new limit. This worked for the studio and for a cluster engine in another folder.
- **Web folder**: a release unpacked into Laragon `www` (Apache 2.4) served only the install page. `sutraflow.env`, the data folder, `bin`, `dist`, `docs` and `.htaccess` all returned 403.
- **Connection and property forms** were checked in a browser on a throwaway studio.
- **Full suite** on real PostgreSQL 18 (pgvector) and MySQL: 537 tests, 526 passed, 0 failed, 11 skipped. The skipped tests need outside brokers, Atlas M0, Docker or a remote database with TLS.
- **Runtime check** (`tools/runtime-check.mjs`) of the Linux archive, including the upgrade from the 2.1.0 Linux archive, passed on Windows. It now also runs in CI on Linux.
- **Eight-hour soak**, every scenario (run `amr-2.1.1-20261026-2249-b333`, report `docs/benchmarks/soak-2.1.1-8h-20261026-2252`). Three engines on local PostgreSQL, with Ollama, local RabbitMQ and ActiveMQ, the remote Kafka, MongoDB Atlas and the remote PostgreSQL and MySQL; an engine was killed and the database cut on purpose. **58 of 62 checks passed.**
  - The Amaron shop took 19,058 orders, 1,914 care tickets with 94 AI second opinions, 159 Kafka order events and 478 MongoDB reviews.
  - Every RabbitMQ and ActiveMQ message was delivered (56,131 and 56,133).
  - The four failures:
    - **The first 50 MB document failed to learn**: a real bug, fixed (Fixes table).
    - **ActiveMQ had 2 failed subscriber runs**: their messages were then delivered, and one was finished twice, which fits redelivery after the planned faults. The soak now keeps each failed run's error and time, and passes them only inside a planned fault.
    - **One engine's memory** rose from about 400 MB to 1.2 GB in the last hour, after it learned a 50 MB document, and stayed there; it was steady for the six and a half hours before. This is under investigation (backlog).
    - **Regression run on the same servers** (556 of 566 passed): the new `.htaccess` lacked its licence header (fixed); the MongoDB test was not given its login separately, and one Kafka test needs more than 3 minutes against a remote free-tier broker (both fixed in the soak).
- **Ten-minute soak** on local PostgreSQL, with three engines and Ollama: 25 checks passed, through a planned engine kill and a 20-second database cut.
  - Event-loop p99 was about 36 ms per engine.
  - REST, SOAP and WebSocket p95 stayed steady from the first period to the last.
  - The report is in `docs/benchmarks/soak-2.1.1-10min`.

**Still to do:**
- the 24-hour remote-PostgreSQL soak (runbook: `tools/soak/RUNBOOK.md`; it also covers the large-file and RAG phases, which do not start in ten minutes);
- the first CI run of the Linux runtime job on GitHub;
- a check of `web.config` on IIS.

### 2.1.0 follow-up checks
- A clean install of the final 2.1.0 offline archive passed, and so did the live MongoDB Atlas M0 suite (9 tests). See `docs/releases/2.1.0-packages.md`.

## Previous release: 2.1.0

Packaged 26 October 2026 and deployed to 4800 and Laragon 4810; see `docs/releases/2.1.0-packages.md`.

### Traceability in the Admin Console
- **Operate, Traceability**: each project's Sutras with their runs by outcome over an hour to 90 days, their runs, and each run as stored: what it started with, every step's input and output, error, try, time and engine, its reply and log, and the runs it called or was called by. Find a run by its id, by who started it, or by a value in its input such as an order number; download it as JSON.
- **Started by** is now kept with every run: the account (Run in the designer or Admin Console), the API client (policy method, caller, address, gateway app; anonymous where the route has no policy), the timer, listener, channel or alert, or the calling run. Older runs show the kind of starter only. Separate identities for anonymous callers remain on the backlog.

### Connection limits cover the work behind the scenes, listeners and background jobs
- **Behind the scenes**: a step is counted on the connections it selects *and* on those their settings select: a knowledge base with its vector database and its AI provider, an AI memory with its database and summary provider, a memory table with its database. An AI agent or Search knowledge step is held back when the database behind its knowledge base is full. All the places a step needs are taken at once or none, so two steps never block each other halfway.
- **Listener polls** (SFTP/FTP folders, mailboxes, Google Drive, OneDrive/SharePoint, Discord, Twitch, Data Factory) take a short lease for each poll, renewed while it runs. With no room the poll is skipped, the trigger's status says why, and the next poll tries again; nothing is lost.
- **Scheduled memory-table refreshes** take a lease on the table and its database, waiting up to a minute for room.
- **Subscriptions hold no place** (Kafka, RabbitMQ, ActiveMQ / AMQP 1.0, WebSocket client, Telegram), so a limit of 1 never blocks a subscriber's own Sutra; the steps of the runs they start count as usual.
- **Generous waiting**: a waiting step keeps its place in the queue without using a retry attempt or holding a worker, and its timeout (10 minutes for AI steps) starts only when it runs. Waiting steps are checked again with a pause growing up to 5 seconds. Durable waits (approvals, timers, Call Sutra, agent tools) give the place back.
- **Leases survive a crash safely**: renewed every 30 seconds, they run out 2 minutes after an engine stops; a lost lease stops its poll.
- **Project properties**: a limit can be `{{gv.CRM_LIMIT}}`, so each server has its own value; an invalid value fails the step that needs the connection with a message naming it, and shows in the Admin Console.
- **In-memory Sutras** still refuse a limited connection (fail closed), now also when the limit is on a connection behind the one selected, with a message naming it.
- **Admin Console, Operate, Connection limits**: every limited connection across all engines with its limit (and the property behind it), use by steps and by listener or background work, waiting steps with their reason (for example *Waiting for Orders DB (used through Manuals): 2 of 2 in use*) and a graph of use, waiting and limit over 1 hour to 7 days. The leader samples every 30 seconds and keeps 7 days.
- **User guide**: a new chapter, *Connection limits*, compares this limit with pool size, rate limits, Runs at once, Messages in parallel and Steps at once, lists exactly what counts, explains the effect on listeners and background work, and suggests values per kind of connection.

### MongoDB Bulk Write
- **Bulk write MongoDB documents** sends up to 1000 insertOne, updateOne, updateMany, replaceOne, deleteOne and deleteMany operations to one collection in one request, ordered (stop at the first failure) or unordered. It applies the guards of the single activities (operators for updates, plain replacement documents, no server-side JavaScript, an explicit opt-in for an empty updateMany/deleteMany filter) and strict schema validation of inserted and replacement documents before anything is sent. Any failed operation fails the step with the counts already written and the first errors, so a partial write is never shown as success. Tested live on Atlas M0; the shipped MongoDB sample uses it.

### Admin Console graphs with Apache ECharts
- The Overview's runs and gateway graphs and the new Connection limits graphs use Apache ECharts 6, bundled into the console (no CDN; works offline), coloured from the theme and redrawn when it switches.

### Security
- **Agent conversations belong to their caller.** A conversation that comes through an agent channel (chat page and API, OpenAI-compatible API, MCP, A2A, a hand-off) is kept in AI memory under the authenticated caller, the project and the agent as well as its session id. Another caller sending the same session id starts a conversation of their own. The session id people see is unchanged. Conversations saved before 2.1.0 under a bare session id are not shown to anyone through a channel any more (they stay in the store until its days to keep run out).
- **A job's answer only for the caller who started it.** Asking for a job (chat jobs, OpenAI-compatible `status <id>`, MCP `job`, A2A `tasks/get`) with another caller's job id answers "no such job", as for an id that does not exist.
- The caller includes its **realm**: the security policy that let it in and, for tokens, their issuer. Two identity providers that know the same subject are two different owners.
- Callers without a security policy are all one anonymous caller: their conversations and jobs are protected only by unguessable session and job ids. Put an API security policy on public channels, or wait for visitor tokens (backlog).
- **Connections stay in their project.** A step, a listener poll or Test connection can use connections of its own project and connections that belong to no project (shared), never another project's, however the id arrives (a setting, a property, run data, a connection behind a connection). Saving a connection that points at another project's connection is refused.
- **Mappings cannot reach JavaScript's object machinery.** A target path, a formula's `object()` or a schema field named `__proto__`, `prototype` or `constructor` is refused or ignored, and permission checks trust only flags a caller really holds.
- **Git imports read only the repository.** A schema file, a sidecar or a symlink that points outside the cloned repository is refused before anything is read.
- **Sign-in return paths are plain paths.** The address a person returns to after single sign-on may contain only ordinary path characters, and the page that sends them on escapes it for its script and its link.
- **Zip files are read within limits.** Office documents (64 MB per entry, 256 MB in all, 5000 entries) and release packages (256 MB, 1 GB, 10,000 entries) are refused when an entry unpacks past its limit, measured on the real output, before the memory is used.

### Documentation
- **User guide for the people who use SutraFlow**: Sutra designers, administrators, approvers and, later, developers using the developer portal. A new section in *Mapping data* explains picking data: paths, repeating elements (one item, the last, those that match, a field of every item, totals), filters, For-Each with `{item}`, `{index}` and `{outer}`, and pipes, with the two counting rules (from 1 in formulas, from 0 in text templates). *How a Sutra runs* now describes what designers see; the engine's internals moved to the architecture page.
- **Sutra-Contributor Information** (`docs/Sutra-Contributor Information.html`, in the source repository, generated with the guide) is new: building from source and development mode, where the code is, file headers and overviews, tests and their real-service settings, security rules for contributors, vendored packages, release builds, and the load, soak and big-file test tools. These moved out of the user guide. It is not part of the release packages.
- **Architecture page, The engine**: workers and the two engines, the ten stages of a step (start, queue, claim, admission, prepare, execute, checkpoint, route, wait, finish) with their code and what is stored, retries and recovery, guarantees and limits.

### Backlog
- `docs/backlog.md` is prioritised with MoSCoW. The MongoDB query preview and connection limits for in-memory Sutras were set aside (Could have); an ECharts palette and dashboard hosting are planned for discussion (Should have).

### Database
- Additive: columns `kind`, `holder`, `project`, `since` and `expires_at` on `connection_permits`, and the tables `connection_waits` and `connection_usage`. Existing data is unchanged. Upgrade every engine together: 2.0.11 engines do not know leases and would remove them.

### Fixes in 2.1.0

| What you would have seen | Cause | Now |
|---|---|---|
| A connection limit did not hold back an AI agent or Search knowledge step whose knowledge base used the limited database or AI provider. | Only connections a step selected itself were counted. | Connections behind the selected ones are counted too, all at once or none. |
| Listener polls and scheduled memory-table refreshes used a limited connection beside the steps, so the system behind it saw more than the limit. | Listeners and background work were not counted. | They take a lease for each poll or refresh and are skipped (or wait up to a minute) when there is no room. |
| Many steps waiting for one limited connection kept every engine busy re-checking them at its poll interval. | A waiting step went back to the queue with the same short pause every time. | The pause grows up to 5 seconds, and the reason the step waits is recorded. |
| With the engine database across the internet (650 to 750 ms per operation), work on limited connections crawled and could starve: a lease took 1.2 s to take and 0.7 s to give back, and everything queued behind one lock. | Every admission, lease and release took one cluster-wide lock and cleaned up old rows first, about six round trips each. | One lock per connection (several in id order), admission counts only what still holds a place in four round trips, a release needs no lock, and the leader cleans up every 30 s. Measured on a remote PostgreSQL: a lease 864 ms, a release 163 ms, four capped steps 12.5 s instead of 15.8 s. |
| The Admin Console could not show what used a limited connection or what waited for it. | Permits were not visible anywhere. | Admin Console, Connection limits. |
| The two-engine connection-limit test could, rarely, see a step run twice. | The test's second engine sent no heartbeat, so the leader handed its running steps back as orphans (correct for a dead engine). | The test engine heartbeats; the test also checks that every step runs exactly once. |
| Two callers of a published agent who sent the same session id shared one conversation history. | AI memory was keyed by the session id alone. | Conversations from agent channels are keyed by caller, project and agent as well. |
| A caller who learned another caller's job id could read that job's answer. | A job was checked against the agent's Sutra, not against who started it. | The caller must be the one who started the job; anyone else gets "no such job". |
| A designer of one project could, through a Map target such as `__proto__.all`, change an object shared by the whole server process and make other people's permission checks pass. | Mapping paths were followed into JavaScript's object prototype, and permission checks accepted an inherited flag. | Such path segments are refused or ignored everywhere data is read or written, and only a flag the caller object owns grants anything. |
| A Sutra of one project could use another project's connection (its credentials and data) by its id. | Connections were checked for existence and kind, not for their project. | Steps, listener polls and Test connection run as their project and may use only its own and shared connections; saving a cross-project reference is refused. |
| Importing a Git repository could copy a file from elsewhere on the server into a project as a schema. | A schema sidecar's file name (or a symlink) was joined to the repository path without checking where it led. | Only files inside the repository are read: relative paths, no `..`, symlinks never followed. |
| A crafted single sign-on link could run a script on the page shown right after signing in. | The return path could contain `</script>`, and the page wrote it into a script unescaped. | Return paths may contain only ordinary path characters, and the page escapes them for script and HTML. |
| With two identity providers on one agent, two people with the same user name could see each other's agent jobs and conversations. | The owner of a job or conversation was the subject alone, without the provider. | The owner includes the realm: the policy and the token issuer. |
| A small uploaded document or release zip could unpack to gigabytes and exhaust the server's memory. | Zip entries were unpacked without a size limit. | Per-entry, total and entry-count limits, measured on the real output. |
| *(found before release)* A connection limit naming a Secret property, or an invalid limit, could show the property's value in an error message to anyone watching the connection. | The error repeated the resolved value. | Secret properties are refused in limits (on save and at run time) and the message describes the problem without the value. |
| *(found before release)* On a connection shared by all projects, the Admin Console showed the names of other projects' Sutras, steps, runs and listeners. | Usage details were not filtered by the viewer's projects. | Other projects' work is counted but shown only as "Work of another project". |
| *(found before release)* When the engine database stopped answering, a listener poll could go on after its lease had run out, beside work that took its place. | Failed renewals were ignored until the database answered again. | The work is stopped a quarter of the lease before the expiry the database holds, unless a renewal reached it. |
| *(found in the 2.1.0 soak)* Two DB Ops transaction steps running at the same time on one SQLite connection could fail with "cannot start a transaction within a transaction", and a plain statement of another step could become part of a transaction that was still open. | A SQLite connection is a single database handle, and a transaction stays open while its step works through its statements; nothing kept other steps out meanwhile. | Each SQLite connection runs one transaction or statement at a time, in turn; PostgreSQL, MySQL, SQL Server and Oracle already give each transaction its own pooled connection. |
| *(found in the 2.1.0 soak)* During a 20-second cut of the engine database, one engine stood still for 23.6 seconds: no request, listener or step moved on it. | Some work reads the engine database synchronously; after a lost connection the database worker tried 10 times with growing waits (about 40 seconds) while the engine waited. | After a lost connection a statement tries once with a short time limit and fails at once; the work around it retries on its own. An administrator can set tries, wait between them and time per try (Admin Console, Database), and the page shows the longest pause they give. Start-up still tries 10 times. |
| *(found in the 2.1.0 soak)* Engine memory grew with the number of runs finished, faster on engines that only helped with runs. | Each engine kept the Sutra document of every run whose steps it ran; only the engine that ended a run dropped it. | Documents of runs are dropped once unused for 10 minutes (a run still going reads its document again). A test checks that the garbage collector frees finished runs. Waiters for a run removed by retention are answered instead of kept. |
| *(found in the 2.1.0 soak)* Knowledge search in PostgreSQL slowed as the knowledge base grew (1.7 s to 26.6 s at 457,034 passages). | The pgvector table had no search index, so every search compared each passage. | New tables get an HNSW search index; existing tables are indexed from Admin Console, Knowledge search (or a Remove knowledge step, build search index). Searches use iterative scans, so a small knowledge base in a shared table keeps its full results. Needs pgvector 0.8. |
| *(found in the 2.1.0 soak)* A Kafka publish failed when a hosted broker dropped the connection while signing in. | The error went straight to the step. | Nothing was sent then, so the message goes once more on a new connection; other errors are the step's, as before. |
| *(found while fixing the soak findings)* A memory-table change could stay in memory while its database copy failed to take it, so other engines, and this one after a crash, lost it. | The change was made in memory before it was written to the copy. | A change the copy does not take is taken back from memory and the step fails; its retry makes it again. |
| *(found in the 2.1.0 soaks)* A Kafka subscriber on an existing topic missed messages: 1 of 118 in six hours, 3 of 8 in ten minutes with an engine kill and a database cut. | A new consumer group has no committed offset on a partition until its first message there is handled; when the partition moved to another engine, the new owner started at "latest" and skipped what had arrived. | When a Sutra starts listening (not from the beginning), the topic's end is recorded as the group's starting point, so every later owner resumes from there. |
| *(found in the 2.1.0 ten-minute soak)* After a database cut moved the cluster leader, the ActiveMQ subscriber stopped receiving; 271 messages waited in the queue. | The new leader opened its listener under the same AMQP container id the old leader still held, ActiveMQ refused it, and a listener that failed to start was never tried again. A failed start also left its connection reconnecting in the background. | Queue listeners get a container id per engine (durable topic subscriptions keep theirs); a listener that fails to start is tried again (5 s doubling to a minute) until it starts; a failed start closes its connection. |
| *(found in the 2.1.0 ten-minute soak)* During a database cut, an engine stopped; runs stayed "running" with every step done; steps stayed "running" on a live engine. | A statement now fails at once when the database is away (see above): a timer's read went uncaught, and closing writes that failed were never retried; a step that failed to prepare stayed listed as running in its engine. | Database-unreachable errors in timers are logged and tried at the next tick; the leader closes runs whose steps all ended, each engine puts back steps it no longer runs, and a step is never left listed as running. |
| Docker and guide examples named older versions (2.0.4, 2.0.7). | They were not updated with each release. | They name 2.1.0. |

## 2.1.0 release gate

Source verified 25 and 26 October 2026 on Windows (Node.js 24.21).

- Full suite after the security fixes (26 October): **504 cases, 493 passed, 9 skipped**; the 2 failures were the README test count (one direct, one in the PGlite pass), corrected and rerun. With real PostgreSQL 18 and MySQL 8.4 together, the password-and-SSL PostgreSQL migration (Laragon's PostgreSQL binaries) and the live MongoDB Atlas M0 suite, which includes Bulk Write. The 9 skips need services not set up on this machine: a Linux Docker daemon, Kafka, RabbitMQ and ActiveMQ brokers with their REST checks, and the remote-database scenario.
- The PostgreSQL-compatible (PGlite) pass runs every in-process suite again, including the new connection-limit and security suites.
- Security review findings: each is reproduced by a test that now fails safely (`test/security210.test.ts`, the two-caller tests in `agentchannel.test.ts`, and `connlimits.test.ts`).
- Connection limits on a **remote PostgreSQL across the internet** (about 70 ms per round trip, 500 to 700 ms per transaction): before the security fixes 10 of 10 passed; after them 12 of 13, the lease test stopped once while the pooled endpoint dropped a connection ("server conn crashed?"), as the renewal deadline intends, and passed in two reruns. A probe on the same database showed a 6-second lease renewed every 0.75 s in about 80 ms and held for 13.5 s. The suite measures the database and stretches its time budgets (15 times over the internet); its temporary databases were removed.
- Connection limits on local PostgreSQL with two engines: repeated 10 times, every step ran exactly once and never beside another under a limit of 1.
- Type checks, production build, `npm audit` (0 vulnerabilities), file-overview drift check and documentation generators passed. The Admin Console's Connection limits page and ECharts graphs were checked in a browser on a separate test instance (light and dark theme, no console errors).

Not covered: Linux runtime, the 24-hour remote soak (Must have in the backlog), and certification of the connectors behind the skipped suites.

## Previous release: 2.0.11

Packaged and deployed to 4800 and Laragon 4810 on 25 October 2026; see `docs/releases/2.0.11-deployment.md`.

Core scope: schema-boundary audit, durable per-resource activity admission and code-maintenance housekeeping. Generic Map, MCP input/result, AI Guard and SOAP request/response/reply boundaries now have explicit enforcement; descriptive defaults remain compatible. Connection limits are shared by durable task claims across engines, acquire multiple explicit resources atomically and queue excess work without retry/worker consumption. Capped resources reject in-memory execution rather than silently bypassing admission. Limits do not cover implicit nested integrations, listeners or admin traffic and do not retract external side effects.

First-party files now carry maintainable overview comments with purpose/support, connected imports and function entry points. Non-comment configuration formats have a companion code-navigation index; generated/vendor/private files are excluded. A check-only regression detects drift. The 2.0.10 backlog/deployment history is reconciled with the actual 4800/4810 receipts.

Verification: 437 passed, 0 failed and 27 optional skips in the full suite (including the PostgreSQL-compatible suite); six additional real local PostgreSQL cases passed. Production build, type checks, documentation generators, overview/header gates and dependency audit passed. MongoDB read-only query preview and mixed Bulk Write remain optional next work, not claimed as implemented. X.509 live testing stays deferred. No 2.0.11 deployment or release package is implied by this source change; final evidence and limits are recorded in docs/releases/2.0.11-verification.md.

## Previous release: 2.0.10

Prepared 2026-10-24. Copyright (c) 2026-27 Surya Partap Singh, MixAgile.com. AGPL-3.0-only; a commercial licence is available.

### 25 October usability revision — verified for packaging

Aggregate input follow-up: pipeline help and guide examples distinguish database stages from incoming records. Source lines recognize run/process aliases; previews require current-run context and discard obsolete responses. MongoDB design-time output shapes follow Find/Count/Distinct and Update operation choices, with declared result schemas exposed without collection sampling. Sample descriptions explicitly identify final Delete cleanup. Focused checks: eight passed plus one optional skipped; separate live M0 checks: eight passed. See [Aggregate input verification](docs/releases/2.0.10-aggregate-input-usability.md); this focused follow-up does not replace the earlier full-suite release evidence.

Named Secret connection refinement: credential dropdowns show Secret GVs and administrator Secret EVs, not vault implementation keys. A permission-checked API stores each named project Secret and its backing reference transactionally, reuses that property's entry on rotation and prevents cross-project name collisions. Existing legacy references are preserved. MongoDB diagnostics distinguish DNS failure before authentication from credential-bearing public server URI misuse. Administrators can explicitly set SUTRA_DNS_SERVERS for the Node process only; no operating-system DNS change or implicit public-resolver fallback is made.

Follow-up project-variable correction: the variables Save button encrypts pending Secret text and persists its reference in the same workflow. Failed Secret storage aborts the property save. Existing variables start collapsed with +/− controls; new variables open for editing. Stable editor identities prevent one row inheriting another row's Secret draft after deletion. A selected reference is retained even if it is not listed in the current secret catalogue. The isolated browser save→refresh case and 16 focused credential/project tests passed; this is additional focused evidence, not a new full-suite or external-service recertification.

- MongoDB palette/connection branding is generic; Atlas M0 remains the tested baseline, not an implied compatibility certificate for other services.
- Separate host/SRV/port, username/password and complete-URI configuration, plus X.509 certificate/key options, private CA trust and read preference. Non-TLS is restricted to direct loopback development. No automatic database-user provisioning or admin grants.
- Secret project/engine properties can store encrypted values directly from their editors. Connection credential slots prefer Secret properties and resolve their vault reference once. Inline secret entry is available on other connection forms too. Values are masked by default; an eye reveals only text being entered, never retrieves an existing stored password. Existing permissions remain unchanged.
- Project variable editors use full-width cards so names, types and Secret entry remain readable in the narrow Designer panel.
- Credential lookup failures withhold supplied reference/value text instead of echoing a credential-bearing URI. Existing complete-URI configurations remain compatible.
- New List Collections activity and sample coverage; mapped collection input takes precedence over General configuration. Updates support array filters and findOneAndUpdate with Before/After documents.
- Aggregation remains read-only/no-spill in the M0 baseline. General MongoDB capabilities require explicit disk/output-stage opt-in and server authorization; X.509 and these advanced deployment options need separate live certification.
- The updated sample imports a Secret MONGODB_URI project property and does not replace a customized existing property or connection. The usability revision was deployed to 4800 and Laragon 4810 on 25 October with fresh backups and preservation checks; see the [deployment receipt](docs/releases/2.0.10-usability-deployment.md).
- Verification: 427 passed, 27 optional skipped, zero failures in the full regression; eight live M0 checks passed; final build/type checks and documentation generation passed; dependency audit found zero vulnerabilities. Live X.509 testing is explicitly deferred. P1/P2 MongoDB expansion remains in the backlog. See the dated verification amendment for scope and limitations.

### Implemented for verification

- Manual start has explicit strict schema validation. Engine admission rejects invalid configured/supplied input before creating a run; execution rechecks the actual payload. Off remains descriptive for existing flows, with an explicit warning.
- Strict contracts are project-scoped, do not coerce/remove/default data, and reject unsupported JSON Schema validation keywords instead of silently ignoring them.
- REST, SOAP and WebSocket reject-invalid modes also apply to direct engine, Test/Debug and Run API inputs, closing gateway-only enforcement gaps. SOAP admission uses real XSD pattern/namespace validation.
- Call Sutra has independent strict input/result controls, including resumed child results; Return and internal channel send/receive also have explicit contract controls.
- Strict local/remote file triggers reject invalid parsed test events and read-error envelopes before downstream processing. Strict file reading with an incompatible format fails explicitly.
- The source browser consolidates the unique immediate predecessor into current input. Earlier/parallel sources remain separate; existing named-output formulas remain valid.
- Native MongoDB connection and five M0-verified document activities: insert; find/find-one/count/distinct; update/update-many/replace/upsert; delete; read-only aggregation. TLS is verified, URI credentials use the vault, clients are pooled with bounded operations, and BSON is preserved as Extended JSON.
- Credential-free, run-ID-scoped MongoDB sample with imported strict starter schema, query modes, update, aggregation and precise deletion. New typed mapping imports also enable strict starters; customized imports are not overwritten.
- A regression inventory records every schema-aware activity/field so new contract fields require explicit review and negative tests.

### Scope and verification status

Live Atlas M0 seeded engine checks passed on MongoDB 8.0.34, including CRUD/query/aggregate behavior, duplicate-key rejection, strict invalid-input/no-write and invalid-output behavior, and the executable lifecycle sample. M0 driver-level probes also passed transaction rollback, change streams and a small GridFS round-trip; these are not finished/certified activities and are not exposed in the palette.

The default local DNS resolver refused SRV lookups; live verification used a process-local alternate resolver. Windows DNS and Atlas permissions were not changed. This environment caveat must remain in certification.

Build and server/web/test type checks passed. Full regression passed with 424 passed, 27 optional skipped and no failures; the separate opt-in Atlas gate passed all seven checks. Dependency audit reports zero vulnerabilities. The guide and architecture are regenerated. See [verification scope and limitations](docs/releases/2.0.10-verification.md).

Every exposed MongoDB activity is covered by the lifecycle sample, available both in the sample catalogue and as `samples/mongodb-m0-document-lifecycle.zip`. Its connection contains only a vault-secret name, never credentials.

The broader schema-boundary audit, advanced durable MongoDB activities and fresh interactive UI review remain in the canonical backlog. Packaging and deployment to Laragon 4810 are the current user-requested handoff; 4800 is not part of this upgrade. No commit/tag is made.

Previous release: [2.0.9](docs/releases/2.0.9.md).
