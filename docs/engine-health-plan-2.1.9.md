# 2.1.9 plan: engine memory, health colours and back-pressure

Status: planned 11 November 2026; questions settled the same day (see *Decisions* at the end). All five phases built 11 November 2026; see *Built: what differs from the plan* at the end.

The aim of this release is that an engine never runs out of memory because of its caches, that a spike slows an engine down instead of stopping it, and that an administrator sees at a glance which engine is healthy, under strain or in trouble.

When an item ships it is ticked in [backlog.md](backlog.md) and moved to *Done* (nothing is deleted). The 24-hour remote PostgreSQL soak stays the separate release gate (Must have).

## What exists today (2.1.8)

| Area | Today | Where |
| --- | --- | --- |
| Memory table limits | Per table: 10,000 rows and 16 MB by default, at most 100,000 rows and 256 MB. Per project 250,000 rows and 512 MB; per engine 1,000,000 rows and 2 GB. Fixed numbers: never compared with the engine's Node memory or the machine's RAM. | `server/src/memtables.ts` (`MAX_ROWS`, `MAX_MB`, `DEFAULT_PROJECT_QUOTA`, `DEFAULT_ENGINE_QUOTA`, `assertAggregateQuota`) |
| Size of a row | `JSON.stringify(row).length`. Measured on 100,000 typical customer rows: 14.5 MB counted, 27.9 MB of real memory (1.9 times). | `memtables.ts` (`size`) |
| Copies | Each engine keeps its own copy of every table it uses; failsafe tables sync from `mem_rows` every second. | `memtables.ts` (`sync`, `readCopy`) |
| Query Memory Records | Checks every row in turn; no index. | `memtables.ts` (`memQuery`) |
| Node memory per engine | `STUDIO_MEMORY_MB` / `ENGINE_MEMORY_MB`, set by the installer or the Admin Console (Engines, Tuning), applied by a restart; heap used and limit in the heartbeat. | `server/src/engine-memory.ts` |
| Other caches | Loaded payloads (`SUTRA_PAYLOAD_CACHE_MB`, 64 MB), dashboard results (500 entries), parsed expressions (5,000), small lookups (projects, connections, tokens). Each has its own limit. | `engine/payloads.ts`, `gateway/dashboards.ts`, `expr.ts` |
| Taking work | Each engine claims up to 16 steps at a time while it has free slots; nothing looks at memory. | `server/src/engine/scheduler.ts` |
| REST and SOAP services | The gateway writes the run, any engine may run it, and the reply reaches the waiting request across engines. No reply within `SUTRA_REPLY_TIMEOUT_MS` (60 s): 504, and the run stays queued and still runs later. | `server/src/gateway/gateway.ts` (`waitReply`), `engine/waits.ts` |
| Readiness | `/ready` answers 503 while storage fails or packages deploy. | `server/src/lifecycle.ts` |
| Alerts | Nine rule kinds checked by the leader every 30 seconds (failed runs, slow runs, gateway errors and latency, engines, work waiting, approvals, certificate, listeners). | `server/src/alerts.ts` |

## Phase 1: memory share for memory tables

1. **25 % of the engine's Node memory by default.** The engine's cache share is 25 % of its Node memory limit (`v8.getHeapStatistics().heap_size_limit`), so it follows `ENGINE_MEMORY_MB` / `STUDIO_MEMORY_MB` without anyone touching it: set the engine's memory once and the cache follows.
2. **The administrator decides.** Admin Console, Engines, Tuning (all engines or one, as tuning works today) and the server config file: *Cache memory* as a share (`25%`) or a fixed size (`512 MB`). A value an administrator sets is kept as it is: SutraFlow never changes it, and an upgrade keeps it. A fixed size larger than half of the Node memory is refused with the reason.
3. **The share is a ceiling for caches, not a floor.** Memory tables never grow beyond it, even when memory is free. The part they do not use is free for runs: a spike may use it. Nothing is set aside or allocated in advance.
4. **Real memory, not JSON length.** Row sizes are estimated as real memory (JSON length times a factor, 2 by default, from the measurement above; tested on the sample shapes). Every figure in the Admin Console says *estimated memory*.
5. **Project default.** A project may use at most half of the engine's share unless an administrator sets its own limit, so one project cannot take every engine's whole cache. Per-table defaults stay (10,000 rows, 16 MB); the table ceilings (100,000 rows, 256 MB) are also capped by the engine's share.
6. **Under pressure.** When the engine is red (phase 2), memory tables stop growing: a load or *Set Memory* that would add memory fails with a clear message (the step's error port), and memory-only tables give up their least recently used rows first. Failsafe tables keep their rows (their copy in the database is the truth). Work in progress is never stopped to make room for the cache.
7. **Warnings.** The Admin Console warns when the tables' settings add up to more than the engine's share, counting every engine on the same machine (each keeps its own copy).
8. **Upgrade.** Existing quotas an administrator saved are kept. Where none was saved, the new automatic share applies. The upgrade check lists tables whose current size is above the new share (they keep working; a refresh above the share is refused).

Tests (`memory219`): the share follows a changed Node memory; a fixed size and a share set by an administrator are kept, and kept across an upgrade; growth refused at the share; free share used by a run spike (the share is never allocated); estimated size against measured heap within a tolerance; the project default; memory-only LRU release and failsafe rows kept under pressure; the warning when settings add up to more than the share; an upgrade with and without saved quotas.

## Phase 2: engine health colours (green, amber, red)

1. **Status levels for every KPI.** One rule shape, used everywhere: each KPI has an amber and a red level. Green below amber, amber from amber, red from red. Defaults:

   | KPI | Amber from | Red from |
   | --- | --- | --- |
   | Node memory used (of its limit) | 60 % | 75 % |
   | Cache memory used (of its share) | 80 % | 95 % |
   | CPU of the engine process | 70 % | 90 % |
   | Event loop delay (99th percentile) | 100 ms | 500 ms |
   | Oldest step waiting in the queue | 1 min | 5 min |
   | Database connections in use (of the pool) | 70 % | 90 % |
   | Heartbeat age | 2 heartbeats | engine counted as stopped |
   | Gateway 5xx answers (10 min) | 1 % | 5 % |
   | Gateway answer time (95th percentile, 10 min) | 1,000 ms | 2,000 ms |
   | Free disk in the data folder | below 20 % | below 10 % |
   | Gateway certificate | ends within 30 days | ends within 14 days |

   An administrator changes any level in Admin Console, Server, *Status levels* (and in the server config file). Levels are server-wide, and an administrator may set different levels for one engine (for example a small one); an engine without its own levels uses the server's.
2. **Engines page.** Each engine (node) shows a coloured status with the KPI that set it ("Amber: memory 64 %"), its Node memory and cache share, cache used per table, steps running and waiting, and whether it is taking work (phase 3). The engine's colour is its worst KPI; the Overview tile shows the cluster's worst engine and the count per colour.
3. **Other places.** The same colours on the Overview tiles (gateway, queue, certificate, approvals) and wherever a KPI is shown, so a level means the same thing everywhere. Colour is never the only signal: the word (Good, Strained, Critical) and the value are shown too.
4. **Metrics.** Prometheus gauges per engine: Node memory used and limit, cache share and used (per table), event loop delay, CPU, taking work (1/0), and `sutraflow_engine_status` (0 green, 1 amber, 2 red) with the KPI as a label.
5. **Alerts.** A new rule kind, *Engine health*: an engine amber or red (chosen) for at least N minutes (default red for 2 minutes), and *Taking no work* longer than N minutes (default 10). It uses the same status levels, so colours and alerts never disagree.

Tests (`health219`): each KPI's colour at its levels; changed levels apply at once; the engine colour is its worst KPI; the Overview counts; the gauges; the alert opening and resolving; an administrator without Server settings cannot change levels.

## Phase 3: back-pressure on spikes

1. **What it does.** When an engine's Node memory reaches *Stop taking work at* (default 80 %), it stops claiming new steps; other engines take them. Steps already running finish. When memory falls below *Resume at* (default 70 %), it claims again. The pause and resume are shown on the Engines page and in the engine's log, with the value that caused them.
2. **What the administrator configures** (Admin Console, Engines, Tuning, all engines or one): on or off (default on); *Stop taking work at* and *Resume at*; optionally also stop on a red event loop delay; *Gateway when every engine is paused* (see 4); *Report not ready while paused* (see 5); *Alert when paused longer than* (default 10 minutes). Changes apply without a restart and are audited.
3. **Triggers.** On a paused engine, broker and mailbox listeners stop fetching (messages stay in the broker or mailbox) and resume with it. Schedules still add their runs to the queue (the database holds them).
4. **REST, SOAP, WebSocket and MCP services.** The gateway keeps answering on a paused engine; the request's run is written to the queue and another engine runs it, and the reply reaches the caller as today (only a little slower). When *every* alive engine is paused, the administrator's choice applies:
   - **Refuse new requests** (the default, decided 11 November 2026): request/reply services answer at once with 503 and `Retry-After` (a SOAP fault for SOAP, a JSON-RPC error for MCP, a refused upgrade for a new WebSocket) and no run is written, so a client that retries makes no duplicate run. Services that answer at once with 202 (no reply) still queue.
   - **Queue and wait:** requests queue as today; a pause longer than the reply time gives the caller a 504 while the run still runs later (a retry then starts a second run unless the service uses a duplicate key: see *Duplicate protection* in the backlog).
   Existing WebSocket connections stay open. `/health`, `/ready`, `/metrics`, the Admin Console, sign-in and the Approval Center are always served.
5. **Readiness for load balancers.** With *Report not ready while paused* on, `/ready` answers 503 while the engine is paused, so a load balancer or Kubernetes sends new requests to other engines. To avoid taking every engine out of service, an engine reports not ready only while at least one other engine is alive and not paused (default on).
6. **Never a restart.** SutraFlow does not restart or kill an engine on its own. A long pause raises the alert; the administrator decides (more memory, another engine, a drain).

Tests (`backpressure219`): an engine above the stop level claims nothing while another engine takes the steps; resume below the resume level; running steps finish; listeners pause and resume with no message lost; a REST call answered through another engine while one is paused; every engine paused: 503 with `Retry-After` and no run written (refuse), queued and answered after resume (queue); a 202 service still queued; `/ready` 503 only while another engine is ready; settings changed live and audited; the alert after the set time.

## Phase 4: container check

1. **Read the container's memory limit** (Linux cgroup v2 `memory.max`, cgroup v1 `memory.limit_in_bytes`; Docker and Kubernetes).
2. **Warn, never change.** When an engine's Node memory is set above about 75 % of the container's limit (Node needs memory outside its heap), the Admin Console, `sutra status` and the engine's start log warn with a suggested value. Nothing is changed automatically: the administrator decides.
3. **Docs and templates.** The Docker and Kubernetes templates set `ENGINE_MEMORY_MB` from the container limit with a comment; the Administration Guide gets a table of container sizes and suggested Node memory and cache share.

Tests (`container219`): limits read from cgroup v1 and v2 files (fixtures), no limit on Windows and outside containers, the warning and its suggestion, nothing changed.

## Phase 5: memory table indexes

1. **Indexed fields.** A memory table can name fields to index (Admin Console and the connection editor). *Query Memory Records* with an equal match on an indexed field reads the index instead of every row; other matches still check every row, as today.
2. **Kept current** on Set, Delete, expiry, LRU release, sync from other engines and the refresh swap (the replacement's index is built before the swap).
3. **Counted.** Index memory counts in the table's estimated size and the engine's share.

Tests (`memindex219`): the same results with and without an index; an index updated by every kind of change, including sync and refresh; a speed check on 100,000 rows (indexed match well under the full check); index memory counted.

## Docs, samples and release

- User guide: memory tables (share, estimated memory, indexes, what happens under pressure); Administration Guide: Engines page colours, status levels, back-pressure settings and what services do, container sizing; architecture page entries; README features and test count.
- Samples: the memory table sample shows an index and the estimated size (samples follow every rule change).
- Release notes with a Fixes table: memory limits not tied to the engine's memory (seen / cause / now).
- Screenshots retaken at 2.1.9.
- Release gates: full suite; the CI simulation in Docker (Linux, password-protected PostgreSQL and MySQL, a Git copy) before tagging; packages; image; 4800 upgraded.

## Not in 2.1.9

- **One budget for every cache** (payloads, dashboard results, AI answer cache counted in the same share): not chosen for this release; the Engines page shows their sizes so the need can be judged.
- **Large step outputs in the payload store** and **the memory-pressure soak**: stay in the backlog.

## Decisions (11 November 2026)

1. When every engine is paused, request/reply services **refuse new requests with 503 and `Retry-After`**; no run is written. *Queue and wait* stays a choice for administrators.
2. Status levels are server-wide, and an administrator may set **different levels for one engine**.
3. Health colours are an **Admin Console** enhancement only. The designer is for designing, testing and deploying Sutras and their documentation; it shows no engine health.

## Built: what differs from the plan

Decided while building (11 November 2026):

1. **A table's own *Most memory (MB)* still limits its data** (JSON size), as before, so tables keep their limits on upgrade. The engine's cache memory and project limits count estimated memory.
2. **The old default is not an administrator's choice.** On upgrade, a saved engine memory quota other than 2,048 MB becomes *Cache memory (fixed)* (unless one is set already); exactly 2,048 MB was the old default and the 25 % share applies. The engine quota keeps only its record limit.
3. **Shrinking is always allowed**, and failsafe copies read back from the database are never refused, so a restart or a sync cannot lose rows.
4. **Alert when paused** is the alert rule kind *Taking no work* (default 10 minutes), not a field in Tuning, so it has channels and severity like every rule.
5. **The container warning** is in the start log, on the Engines page and in `sutra engines health` (a new command beside `sutra engines levels`), not in `sutra status`.
6. **Containers**: the image starts Node directly, so `ENGINE_MEMORY_MB` (a launcher setting) does not apply there. The Kubernetes templates set `NODE_OPTIONS=--max-old-space-size` and `SUTRA_MEMORY_MB` (70 % of the limit: 1,408 MB for 2 GiB, 704 MB for 1 GiB); the Compose files show them as a comment.
7. **Config files** hold `server.engines`: engine tuning and status levels for all engines. An engine's own values stay in the Admin Console, since engine ids differ between servers.
8. **Request admission lives in `pressure.ts`**, not `health.ts`, so the gateway does not import the sampler and the memory tables (that made an import cycle).
9. **The engine-health view shows memory table names only to callers with Server settings**; other figures are engine-wide and carry no project data.
10. **Samples**: the bundled memory table (*Sample currency rates*, filled by Sutras and read with one function) is too small for an index to show anything, so it was left as it is; the user guide's *Indexed fields* section explains when to use one.
11. **Tests**: SOAP and WebSocket refusal use the same check as REST and MCP, which `backpressure219` tests; the gateway has no 202 services that skip the reply.

