# 2.1.10 plan: API contracts, one address for a whole API, and mock services

Status: planned 26 November 2026; all questions settled by 1 December 2026 (see *Decisions* at the end). Built: phases 1, 1A, 2, 3, 4, 5 and 8 in 2.1.10 (released 2 December 2026), phases 6 and 7 in 2.1.11 (phase 7 on 4 December 2026). Nothing is left of this plan.

**Split into two releases (decided):**
- **2.1.10**: reading contracts in OpenAPI and RAML 1.0 (phase 1), the contract editor (phase 1A), the REST service trigger with contracts (phase 2), replies by the contract (phase 3), mocks (phase 4), and docs and samples for these (phase 8).
- **2.1.11**: keeping Sutras in step with contract changes (phase 5), calling APIs by operation with its mock in design runs (phases 6 and 4.5), and publishing with the API console (phase 7).

RAML moved into 2.1.10 because the editor writes RAML specifications with `!include`.

The aim of this release is contract-first REST. A team writes or receives an API contract in OpenAPI (YAML or JSON) or RAML. SutraFlow reads it and serves the whole API at one address. The one REST trigger serves either a single operation or many: each operation of the contract it serves becomes an output of that trigger, and requests and replies are checked against the contract. Operations nobody has built yet answer with the contract's examples. This lets callers start testing on the first day, before any Sutra does real work.

When an item ships it is ticked in [backlog.md](backlog.md) and moved to *Done* (nothing is deleted). The 24-hour remote PostgreSQL soak stays the separate release gate (Must have).

## How contract-first tools work, and what we take from them

The established API-led integration platforms share one pattern:

1. **A contract designer with a live mock.** The API is written as RAML or OpenAPI in a browser editor. Errors are shown as you type and the operations appear as a tree. A *mocking service* answers every operation with the examples from the contract straight away, so consumers can call the API before it exists. A built-in console tries each operation.
2. **The contract drives the implementation.** Importing the contract into the development tool creates one main flow. That flow listens on the API's base address (for example `/api/*`) and hands each request to a *router*. The router matches the request to an operation and checks its path and query parameters, headers and body against the contract. It then calls a separate flow for each operation, named after the method, resource and contract. Requests that do not match get standard answers: 400 bad request, 404 not found, 405 method not allowed, 406 not acceptable, 415 unsupported media type and 501 not implemented.
3. **Generated flows start as mocks.** Each generated operation flow first returns the contract's example. A developer replaces the example with real work, one operation at a time.
4. **The contract keeps the code in step.** When the contract changes, the tool adds flows for new operations and does not overwrite the ones already built.
5. **The contract is published.** The contract goes to a catalogue with its documentation and console, and other teams use it to call the API.

### How the contract helps while building (researched 1 December 2026)

6. **Types become mapping fields.** The request and response types of each operation, from RAML types or OpenAPI schemas, show in the mapper of that operation's flow. Inputs and outputs are typed without writing a schema twice.
7. **Names come from the contract.** Generated flows are named from method, resource and contract (`get:\employees\{id}:hr-api`). When a contract is turned into a client for other flows to call, each operation is named by an operation-name annotation (RAML annotation, or an OpenAPI `x-` field) when there is one, else its display name or `operationId`, else method and path.
8. **The router's checks can be tuned.** Request checks are on by default. Strict checks for undeclared query parameters and headers can be switched on; well-known headers are always allowed. All checks can be switched off where speed matters more. Signing in is not the router's job: policies in front of it do that.
9. **Regenerating adds and keeps.** After a contract changes, generating again adds flows for new operations. A mapping table can tie an operation to a flow with another name, which is how an existing project is brought under a contract.
10. **Reuse through fragments.** Types, examples, traits and security schemes are kept as separate files and included, so many contracts share one `Employee` type.
11. **Testing calls to other services.** A test can replace an outbound call that matches given attributes (method, path, a header) with:
    - a fixed reply: body, status and headers;
    - an error, such as a refused connection or a timeout;
    - a call to another flow, which builds the reply from the request.

    A contract mock answers with the contract's examples. It picks one at random when an operation has several, answers 201 to a successful POST, and answers 200 with a short message when the contract declares no reply.

SutraFlow will do the same with its own pieces: a contract is a new kind of schema; the existing **REST service** trigger becomes the router, with one output per operation it serves; *Send HTTP response* answers by the contract; an operation that is not built yet answers from the examples; and the gateway publishes the contract. We do not copy any product's names, screens or file formats beyond the open standards (OpenAPI, RAML, JSON Schema).

## What exists today (2.1.9)

| Area | Today | Where |
| --- | --- | --- |
| REST service trigger | One method (or ANY) and one path per trigger, path parameters `:id`. One optional request body schema (JSON Schema, JSON sample or XSD); *Validate requests* refuses a body that does not match. ANY serves every method on one path, with one schema for all of them; the Sutra branches on `{{input.method}}`. | `palettes/core.ts` (`restService`) |
| Two Sutras on one path | Allowed when their methods differ; the same method or ANY on the same path is refused at deploy. | `flows.ts` (route check) |
| Reply | *Send HTTP response*: status, content type, template or mapping, one optional body schema checked before replying. | `palettes/http.ts` (`httpResponse`) |
| Calling an API | *Send HTTP request* with an optional response body schema. | `palettes/http.ts` (`httpRequest`) |
| Schemas | Kinds `json`, `xsd`, `wsdl`. JSON Schema `$ref` only within the same document (`#/definitions`, `#/$defs`). A WSDL already gives the SOAP service its operations, one output port each. | `schemas.ts`, `palettes/core.ts` (`soapService`) |
| OpenAPI | OpenAPI 3.1, JSON only, generated from deployed services at `/openapi.json` (when *Publish OpenAPI* is on) and `/api/gateway/openapi`. It has paths, path parameters, the request body schema and the security of each policy. Responses are generic (no response schemas). | `gateway/apps.ts` (`openApi`) |
| RAML | Not supported. | |
| Mock replies | None. A Sutra must be built and deployed before its address answers. | |
| YAML | The `yaml` package is already a dependency (config files). | `package.json` |

## New ideas in this release

- **API contract**: two new schema kinds, `openapi` (OpenAPI 3.0 and 3.1, YAML or JSON; Swagger 2.0 read and treated as OpenAPI) and `raml` (RAML 1.0). Both are read into one model: operations, parameters, request bodies, responses, types, examples and security. Everything else in SutraFlow works from that model, so the two formats behave alike.
- **One REST trigger for one operation or many**: the existing *REST service* trigger is extended rather than joined by a second trigger. By its settings it serves one operation, as today, or the operations of an API contract under one base address: all of them, or the ones chosen, with one output port each and checks by the contract.
- **REST resources without a specification**: the same trigger can define resources and standard operations in its property panel from the project's message structures (schemas). SutraFlow fills in the REST rules and can export the result as an OpenAPI or RAML contract.
- **Operation names and a default response** in the property panel: each operation has a resource name (`Employee`) and an operation name (`EmpDetails`). A default reply fills whatever the contract leaves out.
- **Mock**: an operation that has no steps behind it answers from the contract's examples. A contract can also be served as a mock service on its own, before any Sutra exists.

## Phase 1: read API contracts

1. **Formats.** OpenAPI 3.0 and 3.1 in YAML or JSON; Swagger 2.0 converted on reading; RAML 1.0 (see *RAML* below). A contract is pasted, uploaded as one file, or uploaded as a zip with several files that refer to each other (`$ref: ./types/order.yaml`, `!include types/order.raml`, RAML `uses:` libraries).
2. **One model.** Each operation has:
   - an id (OpenAPI `operationId`, otherwise `get /orders/{id}`);
   - its method and path template;
   - parameters in the path, query and headers, with type, required flag, default and enum;
   - request bodies by media type, each with a schema and named examples;
   - responses by status and media type, each with a schema, examples and headers;
   - its security requirements.

   Types become the schema trees mapping already uses, through the JSON Schema reader in `schemas.ts`. That reader is extended for `$ref` across the files of the contract, `allOf`/`oneOf`/`anyOf`, `nullable` (3.0) and `discriminator`.
3. **The contract check.** Problems are listed with file and line, such as an unresolved reference, an operation without responses, a duplicate operation id, or an example that does not match its schema. A contract with errors can be saved but not used by a deployed trigger.
4. **Schemas page.** A contract shows its operations as a tree (resource, method, status codes), each with its parameters, request and responses. Any request or response body can be picked wherever a schema is asked for today.
5. **Changes are tracked.** Saving a new version of a contract lists what changed: operations added and removed, required fields added, types changed. Breaking changes are marked. Sutras that use the contract show the list in the design check.
6. **Limits.** No reference reaches outside the uploaded files: http(s) and file references are refused, as no server-side fetch should be triggered by a document. Size limits apply (a 5 MB file, a 20 MB zip, 2,000 operations). YAML aliases are limited (`maxAliasCount`). Schema `pattern`s are checked with a time limit.

## Phase 1A: the contract editor and upload

People either upload a finished contract or write one in SutraFlow. Both end up as the same contract: a small set of files kept together in the project.

1. **Upload: the contract must be complete.** An upload is one file or a zip. Every schema, example and `!include` / `$ref` it uses must be inside it or be a project schema it names (point 4). An upload with a reference that does not resolve is saved with its errors listed, and cannot be used by a trigger until they are fixed. Nothing is fetched from outside.
2. **Choose what you are writing first.** *New contract* asks:
   - **Specification**: RAML 1.0 (`.raml`) or OpenAPI (`.yaml`), the format of the main file;
   - **Request schema** or **Response schema**: a JSON Schema (`.json`) for a body;
   - **Example**: a JSON example of a request or a response (`.json`).

   Each choice starts from a short template of its kind, so the person sees the shape at once. Later files are added with the same choice.
3. **One contract, several files.** The editor has a file list on the left: the specification, `schemas/` (request and response schemas) and `examples/`. The text of the chosen file is in the middle. The operations tree, the problems list and a mock preview are on the right. Files can be renamed, moved between folders and deleted; references to them are updated, or listed as broken when they cannot be.
4. **Reuse schemas already built.** The specification refers to the contract's own files and to the project's existing JSON schemas:
   - RAML: `type: !include schemas/order-request.json`, `example: !include examples/order.json`;
   - OpenAPI: `$ref: ./schemas/order-request.json`, `externalValue`/`$ref` for examples;
   - **Project schemas** appear in the file list under a read-only `project/` folder with their names, such as `project/Order.json`, so `!include project/Order.json` uses the schema the project already has. Editing that schema in the Schemas page changes every contract that includes it; the contract's change list (phase 1.5) shows the effect.

   An XSD schema can be included for an XML body (`application/xml`).
5. **Checked as you type.** Every file is checked as it is written, with the problem marked on its line and listed with file and line:
   - syntax: YAML, RAML tags, JSON;
   - structure: the specification follows the RAML 1.0 or OpenAPI 3.x rules, and each schema is a valid JSON Schema;
   - references: every `!include`, `$ref`, type and trait name resolves, with no loops;
   - examples: every example matches its schema, for each request body, response and parameter;
   - operations: no duplicate paths or operation ids; every operation has at least one response; path parameters are declared; media types are valid;
   - types: unknown facets, a `pattern` that is not a valid expression, enum values of the wrong type, and the RAML-only types with no JSON Schema equivalent (reported, not dropped);
   - security: schemes that SutraFlow cannot apply are named, and the policy to use is suggested.

   Warnings, such as a missing description or a response without an example, are shown apart from errors and never stop a deploy.
6. **Help while writing.** The editor completes RAML keywords and OpenAPI fields, offers type and file names in `!include` and `$ref`, and folds sections. Selecting an operation in the tree shows its request and responses as SutraFlow will see them.
7. **Try it in the editor.** For a selected operation, *Send example request* runs it against the mock preview (phase 4) and shows the reply, so a contract can be tested before any Sutra uses it.
8. **Saving.** Saving keeps the contract's version history (who and when, as for Sutras), and Git carries the files as they are. *Download* gives the files as a zip, so the contract can go to other tools unchanged.

Tests (`contracteditor2110`): each *New* choice gives a valid template; a contract made of a RAML specification, JSON request and response schemas and JSON examples reads into the same model as an uploaded zip of the same files; `!include project/Order.json` uses the project schema and follows its changes; every check in point 5 has a case with the right file and line; a renamed file updates its references; an upload with an unresolved reference is listed, saved and refused by a trigger.

Tests (`contract2110`): OpenAPI 3.0, 3.1 and Swagger 2.0 in YAML and JSON; multi-file references in a zip; RAML with types, traits, resource types and libraries reads into the same model as its OpenAPI twin; errors with lines; refused remote references; alias and size limits; change list with breaking changes.

## Phase 2: one REST trigger, one operation or a whole API

There is one REST trigger in the palette, *REST service*. Its settings decide whether it serves one operation or many. There is no second trigger to choose between, and Sutras made before 2.1.10 keep working unchanged.

1. **Serves.** A new first field with three choices:
   - **One operation** (the default, and what every existing trigger becomes): method (or ANY) and path, request body schema and *Validate requests* as today, with one output port `out`. Nothing changes for these.
   - **Resources (no specification)**: resources and operations defined in the property panel from message structures (point 2A).
   - **API contract**: the fields below. The method and path fields are hidden; they come from the contract.
2. **Fields with an API contract.**
   - *API contract* (an `openapi` or `raml` schema);
   - *Base path*, from the contract's server URL or `baseUri`, such as `/api/orders/v1`;
   - *Operations*: **All** (every operation of the contract, and new ones as they are added) or **Chosen** (pick one or several from the contract's tree, by resource);
   - *API security policy*, which the contract's security can suggest; scopes per operation come from the contract's security;
   - *Check requests*: off, report, or reject (default *reject*), plus *Strict query and headers* (off by default): query parameters and headers the contract does not declare are refused, though well-known headers such as `Accept` and `Authorization` are always allowed;
   - *Check replies*: off, report, or reject (default *report*);
   - *Operations not built*: mock, or 501 (always 501 in production, decision 3);
   - *Default response* and *Default error response* (point 2C).

2A. **Resources without a specification.** Many services are plain create, read, update and delete over one or a few resources. For these, nobody should have to write a contract first. With *Serves: Resources*, the property panel builds the API from the project's message structures, and SutraFlow fills in the REST rules:
   - *Base path* with a version, such as `/api/hr/v1`. A new major version is a new base path.
   - *Resources*: each has a name (`Employee`), a message structure from the project's schemas (`Employee.json`), and an id field with its type. The paths follow from the name: a plural, lower-case collection `/employees` and an item `/employees/{id}`. Both can be edited. A resource can sit under another (`/employees/{id}/payslips`).
   - *Operations*: tick the standard ones, and SutraFlow sets their method, path and reply:

     | Operation | Method and path | Request | Success reply | Other replies |
     | --- | --- | --- | --- | --- |
     | List | `GET /employees` | query: `page`, `pageSize`, `sort`, and filters on the structure's fields that are chosen | 200, a page: `items`, `page`, `pageSize`, `total` | 400 |
     | Read | `GET /employees/{id}` | none | 200, the resource | 404 |
     | Create | `POST /employees` | the resource without read-only fields such as `id` | 201, the resource, with a `Location` header | 400, 409, 415 |
     | Replace | `PUT /employees/{id}` | the whole resource | 200 with the resource, or 204 | 400, 404, 415 |
     | Update | `PATCH /employees/{id}` | some fields (`application/merge-patch+json`) | 200, the resource | 400, 404, 415 |
     | Delete | `DELETE /employees/{id}` | none | 204 | 404 |

   - *Custom operations* for what does not fit a standard one: a method, a sub-path (a sub-resource such as `/employees/{id}/payslips`, or an action such as `POST /employees/{id}/terminate`), and request and response message structures.
   - *Message structures per operation*: an operation can use another structure than its resource's, such as `EmployeeSummary` for List or `NewEmployee` for Create.
   - *Errors*: every error reply uses one problem shape (`application/problem+json`: `type`, `title`, `status`, `detail`, and the list of problems for a 400).
   - *Optional safeguards*: an `Idempotency-Key` header on Create, where a repeated key gets the first reply back and runs nothing; `ETag` on Read with `If-Match` on Replace and Update, where a stale version gets 412.
   - *Checks*: the design check warns when a path has a verb in it (`/getEmployee`), when a collection name is singular, or when GET or DELETE takes a body. A warning never stops a deploy.

   The panel builds the same operation model as a contract (phase 1), so ports, routing, checks, mocks (values made from the message structures), *Send HTTP response* and publishing all work alike. Each resource is a small service of its own: resources can be split across Sutras under one base path, with the same rule as a split contract, one Sutra per operation. *Export as specification* writes the API as OpenAPI 3.1 YAML or RAML 1.0, with the message structures as `schemas/` files referred to by `$ref` or `!include`. *Turn into API contract* saves that export as a contract and switches the trigger to *API contract*; ports and steps are kept.

2B. **Operation names.** Each operation has two names in the property panel, in the operations table:
   - *Resource*, such as `Employee`: it groups operations, and the designer lays the operations out in lanes by resource;
   - *Operation name*, such as `EmpDetails`.

   With a contract, the names start from the contract and can be changed:
   - resource: the RAML resource's `displayName`, or the OpenAPI operation's first tag; otherwise the first path segment, singular, with a capital letter;
   - operation: a RAML `(operationName)` annotation or the method's `displayName`, or the OpenAPI `operationId` or `x-operation-name`; otherwise method and path.

   In *Resources* mode they start from the resource and the standard operation (`Employee`, `Read`). Names must be unique within the API. A port shows *Resource · Operation name* (`Employee · EmpDetails`). Its tooltip shows method, path and `operationId`. Renaming changes no address. Wires stay, because a port is keyed by method and path. The names are used in run history, logs, metrics and the test picker. In 2.1.11, other Sutras pick the operation by these names (phase 6).

2C. **Default response.** The trigger has a *Default response*: status, content type, and a body written as a template or chosen from a message structure and its example. It also has a *Default error response*, which is the problem shape with status 500. An operation can override either one in the operations table. The defaults fill in what nothing else gives, in this order, with the first that answers winning:
   1. the *Send HTTP response* step the run reaches;
   2. the contract's response for that operation (its status, its content type, and its example or schema);
   3. the operation's own default;
   4. the trigger's default.

   This means the specification (YAML or RAML) overrides the defaults wherever it says something, and the defaults cover only what it leaves out. The defaults are used:
   - when a run path ends without a reply, such as a 202 Accepted for work handed on. With a default set, such a path is a warning in the design check, not an error;
   - when a mock has no example from the contract;
   - when a run fails without an error route.

   A default that does not match the contract's response is a design-check warning. In *Resources* mode, the standard reply of each operation in the table above is its default.
3. **Ports.** One output port per operation the trigger serves, labelled by its names (point 2B), such as `Employee · EmpDetails`. A trigger with one chosen operation still has that operation's port, so its data is typed by the contract. Mapping after a port sees that operation's typed fields: `params`, `query`, `headers`, `body`, `auth` and `client`. Path and query values are converted to their declared types (`limit` arrives as a number).
4. **One API, one or several Sutras.** A whole API can be one Sutra (*All*), or split across Sutras that use the same contract and base path, each with *Chosen* operations (orders in one Sutra, invoices in another). The gateway builds one router per contract and base path from every deployed Sutra that serves it. Each operation may be served by only one deployed Sutra. An operation that no deployed Sutra serves answers as a mock on development and test environments, else 501.
5. **Routing.** A request under the base path is matched to an operation by method and path template; a literal segment beats a parameter, as `/orders/summary` beats `/orders/{id}`. Requests that match no operation get the standard answers in the same JSON error shape as today:
   - 404: no resource matches;
   - 405: the resource exists but not the method; the reply has an `Allow` header;
   - 415: the content type is not one the operation takes;
   - 406: the `Accept` header asks for a type the operation cannot give;
   - 400: parameters or body do not match, with every problem listed by location.

   Requests that are refused never start a run.
6. **Deploy checks.** A trigger with a contract must not overlap routes of *One operation* triggers or of other contracts. Two Sutras may share a contract and base path only with different operations; an operation served twice is refused and both Sutras are named. Each port must end in a reply on every path (the existing reply rule, per operation). A contract with errors stops the deploy.
7. **Switching.** A *One operation* trigger can be switched to *API contract* and back. When switching to a contract, SutraFlow offers the operation matching the old method and path, and moves the steps after `out` to that operation's port.
8. **Designer test.** *Test* asks which operation and which example to use. The test request is built from the contract's examples, and its parameters and body can be edited before it runs.

Tests (`restapi2110`): a trigger saved before 2.1.10 runs unchanged as *One operation*; *Resources* mode gives the six standard operations with the right methods, paths and replies (201 with `Location`, 204, problem replies), paging, sorting and filters, `Idempotency-Key` replay, and `If-Match` 412; export to OpenAPI YAML and RAML reads back into the same model; *Turn into API contract* keeps ports and steps; names from RAML `displayName` and the annotation, from OpenAPI tags and `operationId`, and from method and path; renaming a port keeps its wires; the default response order (step, contract, operation, trigger) and the 202 path without a reply; strict query and headers; *All* gives a port per operation and picks up an added operation; *Chosen* with one and with several operations; two Sutras splitting one contract are routed by one router, and an operation served twice is refused at deploy; an unserved operation answers mock on test and 501 in production; routing with literal and parameter segments; 400, 404, 405 with Allow, 406 and 415 without a run; typed parameters; port names from `operationId` and from method and path; switching from *One operation* moves the steps; scopes per operation.

## Phase 3: replies by the contract

1. **Send HTTP response knows the operation.** After an operation's port of the REST service trigger, the status field lists the contract's statuses for that operation. The body schema and mapping targets follow the chosen status and content type, and the declared response headers are offered.
2. **Checking replies.** With *Check replies* on, a reply whose status, content type or body is not in the contract is reported in the run, or with *reject* replaced by a 500 problem reply that names the mismatch. The run log keeps the details. The caller never sees internal data.
3. **Errors by the contract.** An error route can answer with the contract's error schema, such as 400 or 404 with its body. When the contract has none, the *Default error response* (phase 2C) is used.
4. **Status picked for you.** The status field starts at the contract's success status for the operation (201 for a Create), and otherwise at the default response's status.

Tests: the status list follows the operation; body checked per status; report and reject behave as set; the error reply follows the contract's schema.

## Phase 4: mocks (answers before the work is built)

1. **Unbuilt operations answer from examples.** A port with no steps behind it answers by itself when the trigger's *Operations not built* is *mock*. It uses the operation's first success response: the named example, else the schema's example, else a value generated from the schema (types, formats, enums, lengths). The reply carries `X-Sutra-Mock: true` and the run is marked *mock*. With *501* the caller gets 501 Not Implemented.
2. **Choosing the answer.** In design runs and on mock services, a caller can ask for another status or example. `Prefer: code=404, example=notFound` works, as does the query `__example=notFound`. Deployed Sutras in production ignore both.
3. **Mock service from the contract alone.** On the contract's page, *Serve as mock* publishes every operation on the gateway under `/mock/<project>/<contract>/...` with a security policy, before any Sutra exists. This is for consumer teams and for the people writing the contract. It runs no steps, starts no runs and keeps only gateway request logs. Mock services run only on development and test environments, and always need a security policy. In production, an operation with no steps behind it answers 501 Not Implemented, whatever the trigger says.
4. **Mock requests for testing.** For each operation the designer offers *Send example request*, built from the request examples or generated from the schema. It runs against the Sutra in a design run, against the mock service, or against a deployed address on a test environment, so the Sutra can be tested without writing requests by hand. The results show the request sent, the reply and any contract mismatches.
5. **Calling an API that is not built yet** (2.1.11, with phase 6). *Send HTTP request* can name an operation, and in design and test runs it can answer from a mock instead of calling the service. See phase 6.3.

Tests (`mock2110`): an unbuilt port answers with the named example, else the schema example, else a generated value; `Prefer` and `__example` in design runs only; mock service under `/mock/...` with its policy, no runs started, refused where the administrator has not allowed mocks; generated values match their schemas; *Send example request* covers every operation of a sample contract.

## Phase 5: create and keep Sutras in step with the contract

Planned in detail on 2 December 2026, after trying a contract change against a deployed 2.1.10 Sutra.

### What 2.1.10 does when a contract changes (tried 2 December 2026)

A Sutra served a contract with three operations (Create, Read, Cancel) and was deployed. The contract was then saved with Cancel removed, an Update operation added, and a new required request field `currency` on Create.

| Change | Draft Sutra | Deployed Sutra |
| --- | --- | --- |
| Operation removed | A warning only (*the output DELETE /orders/{id} is not an operation it serves; its steps never run*). The output and its steps stay, labelled *(not in the API)*. Deploy is still allowed. | Still served, from the old contract. |
| Operation added | Its output appears only when the Sutra is next opened and saved; until built it answers as a mock. | 405: the router does not know it yet. |
| Required request field added | Nothing is shown. | Requests without the field are still accepted. |

Three gaps follow:

1. **No review.** Contract versions and their differences, with breaking changes marked, already exist (`contractChanges`, *Versions* in the editor). A Sutra never shows them, and nothing offers to bring it in line.
2. **A breaking change is easy to miss.** Steps behind a removed operation can be deployed and never run, and the warning is shown only in the design check.
3. **The deployed API follows the contract by accident.** The gateway builds its routers from the contract as saved *now*, whenever it rebuilds them: on any deploy, a change to a connection or policy, or a restart. A deployed Sutra can change shape without anyone deploying it, and the same Sutra version can behave differently on two engines. This is a defect of 2.1.10 (point 5.3 fixes it).

Three more facts shape the design:

- **Versions are pruned.** `schema_versions` keeps the last 50 saves of a contract. A version a deployed Sutra relies on could be pruned away.
- **Included project schemas are read live.** A contract's `project/` files (decision 4) are not stored in its versions. Changing a project schema changes every contract that includes it, without a new contract version.
- **A package of chosen Sutras can be incomplete** (tried 2 December 2026). A package of the whole project carries every schema, used or not. A package of chosen Sutras carries only the schemas whose ids appear in those Sutras: a contract named by the trigger is carried, but the project schemas it includes by name (`!include project/Order.json`) are not. Importing such a package fails: *the API contract has an error: api.raml:5 !include project/Order.json does not resolve*. This is a second defect of 2.1.10 (point 5.6 fixes it).

### 5.1 Create Sutra from contract

The command builds one Sutra with:

- the REST service trigger serving *All* operations of the contract;
- for each operation, a *Send HTTP response* that returns that operation's success example, laid out in lanes by resource;
- an error route that answers with the contract's error schema.

Each reply is the mock until someone builds the real work. The new Sutra is built against the contract version it was made from (5.2).

### 5.2 Built against a version

- **The trigger records the version.** A REST service serving a contract keeps *built against version N* (`builtAgainst` in its config) and a fingerprint of the contract as it read it, including the included project schemas. Saving the Sutra after aligning (5.4) sets them.
- **Versions hold everything they need.** Each contract version also stores the project schemas it included at that time, so a version reads back exactly, whatever happens to those schemas later.
- **A change to an included project schema gives the contract a notice, not a new version** (decision 17). The contract keeps reading the schema as its latest version stored it, so nothing changes by itself. Its panel and editor say *Project schema Order.json changed after version 7*, with *Compare* (what the change does to the contract's operations) and *Refresh*, which saves version 8 with the new schema; from then on it shows in the change list like any other change. Saving a project schema that contracts include lists them first (*Used by the contracts Orders API and Billing API*).
- **Versions in use are never pruned.** A version that a Sutra draft, a deployed version or a package refers to is kept; only unused versions beyond the last 50 are removed.

### 5.3 Deployed Sutras keep their version

- **Deploy pins the version.** The deployed Sutra version serves the contract version it was built against. The gateway builds its router from that version, not from the contract as saved now. The live API changes only when someone deploys again.
- **Two Sutras splitting one API** (decision 5) must be built against the same contract version to deploy together; otherwise the deploy is refused and names the other Sutra and its version.
- **Packages and release zips** carry the pinned version's files (and included schemas), so a server receiving the package serves exactly what was tested.
- **Upgrade from 2.1.10** (decision 16): a deployed Sutra is pinned to what it serves at the moment of the upgrade, so callers see no change. A 2.1.10 gateway reads the latest saved contract each time it starts, so that is the contract's latest version. The upgrade report lists each pinned Sutra, and marks those whose contract was saved after the Sutra was last deployed: *Orders API serves contract version 7, saved after its last deploy; test it and deploy again*. A draft records *built against* the contract version that was current when the draft was last saved (from the save times), so changes made since then appear in its change list (5.4). Where that version was already pruned, the oldest kept version is used and the draft says so.
- **Mock services** (`/mock/...`) keep answering from the latest saved contract: they exist for the people writing it.

### 5.4 Contract changes in the designer

When the contract has a newer version than the one the Sutra was built against:

- **A notice on the trigger** in the canvas (a small badge: *Contract changed*) and at the top of its properties: *Orders API is at version 7; this Sutra is built against version 5.*
- **The change list**, grouped and marked:
  - **Added operations**: will get new outputs; they answer as mocks until built.
  - **Removed operations**: their outputs and the steps behind them, by name.
  - **Changed operations**: new or removed parameters, fields now required, types changed, responses removed. For each, the steps that use the changed field are named, reusing the schema impact check that already compares two schema trees and reports the design problems a change causes in saved drafts (`schema-impact.ts`), such as *New order maps body.qty, which is now a number*.
  - **Breaking** changes are marked, as in the contract's own change list.
- **Align with version 7** adds the outputs for added operations, updates names and typing per output, and records version 7 as built against. It never deletes a step.
- **Suggested mapping changes** (decision 15): where the change has an obvious fix, Align asks first. A dialog lists each suggestion with a tick box, none ticked: a renamed field (*body.qty is now body.quantity: change the 3 mappings that use it*), a type change with a conversion (*params.id is now a number: wrap it in number()*), a new required field the reply must fill. The person ticks what to apply; the rest are left as they are. Every step that still needs a look keeps a marker until it is opened and saved.
- **Removed operations** get a choice per output: *Remove the output and its steps*, *Move the steps to another operation* (a list of the current operations), or *Keep for now*. Kept outputs stay marked *(not in the API)*.
- **Compare** opens the two contract versions side by side (the editor's *Versions* tab, with the operations in question selected).
- **Not aligning is allowed** for a draft: the Sutra keeps serving its version in design runs, with the notice.

### 5.5 Design check and deploy

- **Errors (stop the deploy):** a split API whose Sutras are built against different versions; a contract version that no longer reads (errors).
- **Warnings:** an output whose operation is not in the version being deployed and that still has steps behind it (decision 14: those steps can never run, as no request reaches that operation; the developer clears the warning in development, before the Sutra goes on through testing); the contract has a newer version than the one built against (with the count of breaking changes); steps that use a changed field and have not been looked at since aligning.
- **Warnings are shown where it matters:** in the deploy dialog, in the package's check and in the deploy plan on the receiving server, so a warning left in development is seen again before production. On production nothing is changed in place: a new package is deployed after testing.
- **Deploying an older version on purpose** is allowed: the deploy dialog says *Built against version 5; the contract is at version 7 (2 breaking changes)* and asks for a note, which is kept with the deployment.

### 5.6 Packages carry everything a Sutra refers to

Rule: **every schema and contract a Sutra in the package refers to, directly or through another schema or contract, is in the package**, at the version the Sutra uses. A package never depends on what happens to exist on the receiving server.

- **What counts as referring:**
  - a schema or contract picked in any step (by id): REST service *API contract* and *Request body schema*, Resources message structures (resource, list items, create body), *Send HTTP response* body schemas (including a contract's response part, `contract::response|...`), Map data targets, Parse/Render, file row schemas, Manual start and Call Sutra contracts, WSDLs;
  - what a contract includes: its own files, and the project schemas under `project/` (by name);
  - what a schema refers to: a JSON Schema `$ref` to another project schema, an XSD `import` or `include`, recursively;
  - called Sutras in the package bring their own references.
- **Pinned versions** (5.3): a contract goes into the package as the version each Sutra was built against, with the project schemas that version included. If two Sutras in one package are built against different versions of the same contract, the build is refused and names them (as for deploy, 5.5).
- **The package checks itself before it is written:** every contract and schema in it is read as the receiving server will read it, from the package alone. Anything that does not resolve stops the build and names the Sutra, the step and the missing schema, such as *Orders API: the contract Orders includes project/Order.json, which is not in the package*.
- **The deploy plan shows them:** the package's deploy plan (Releases, *Check*) lists each schema and contract with *new*, *unchanged* or *replaces*, and for a contract its version, so the receiving administrator sees an API change before deploying it.
- **Receiving a package:** a contract or schema in the package replaces the one of the same name in the target project only as the package's deploy plan says; a Sutra never falls back to a schema of the same name that the package did not carry.
- **Release zips, config files and Git** follow the same rule: what they carry for a Sutra resolves on its own.

### 5.7 Studio MCP

New tools `list_contracts` and `get_contract` (operations and schemas, never secrets), `contract_changes` (the change list between two versions, and what it means for a Sutra), and `create_sutra` can start from a contract. An AI assistant can then build an API from its contract operation by operation, and align a Sutra after a change, with the same difference-then-confirm rule as today.

### Tests

`contractsync2111`:

- a contract change shows added, removed and changed operations on the Sutra, with the steps that use changed fields named;
- *Align* adds outputs and keeps every step; *Remove*, *Move* and *Keep* on removed operations;
- a deployed Sutra keeps answering from its pinned version after the contract is saved, after a restart, and on a second engine; it changes only on a new deploy;
- a split API with two built-against versions is refused at deploy;
- a change to an included project schema leaves the contract as it was, with a notice; *Refresh* saves a new version that shows in the change list;
- a removed operation with steps behind it warns in the design check, the deploy dialog, the package check and the deploy plan, and does not stop the deploy;
- Align offers the suggested mapping changes unticked and applies only the ticked ones;
- upgrade from 2.1.10 marks Sutras whose contract changed after their last deploy, and drafts list the changes since their last save;
- versions in use survive pruning;
- packages carry the pinned version and serve it on another server;
- a package of one chosen Sutra carries the contract it serves, the project schemas that contract includes, schemas those refer to (`$ref`, XSD import), and the schemas of its other steps; it imports into an empty project with no design errors;
- a package whose references do not resolve is refused at build, naming the Sutra, the step and the missing schema;
- upgrade from 2.1.10 pins existing Sutras to the latest version and changes no answer;
- the generated Sutra (5.1) passes its design check and answers every operation with its example;
- MCP tools by role and project.

### Open questions for phase 5

All settled on 2 December 2026: decisions 13 to 17.

## Phase 6: calling APIs by contract

**Built 2 December 2026, in 2.1.11** (test `callop2111`): `apicontract/client.ts` (APIs of a project, operations by names, schemas per operation, request from parameters, mock choice), Send HTTP request fields *Call*, *API operation*, *Parameters*, *Check replies*, *Mock this call*, *Mock answers* (`palettes/http.ts`), the designer picker and mock editor (`web/src/ApiCall.tsx`), routes `GET /api/rest-service/apis` and `/api-operations`, package and deploy-plan warnings (`mockWarnings`), and *Sample: Order client by operation*. The connection holds the API's address with its base path (the step sends the operation's path), which is also how the mock service is addressed. A Resources API is read from its Sutra's draft in the same project; its operations use the resource's message structure as request and reply schema.

1. **Send HTTP request, Operation.** Pick a contract and an operation. Method and path are filled in, parameters become fields, and the request body and response schemas come from the contract. Received replies are checked against the response for their status: off, report, or fail the step.
   The operation can come from an `openapi` or `raml` contract, or from a *Resources* API in the same project. It is picked by its names (*Employee · EmpDetails*, phase 2B), as a generated client would name it, and shows method and path beside them.
2. **Connection.** The base URL comes from the HTTP connection, as today, so one contract serves test and production. On a test environment, the connection can point at the contract's mock service (`/mock/...`, phase 4.3), so a whole chain can run before the service it calls exists.
3. **Mock this call** (design and test runs only). The step has a *Mock* setting:
   - **Off** (default): the real service is called.
   - **Contract example**: answer with the operation's example for a chosen status. With *Any example*, one is picked at random among the operation's examples. Without a chosen status, the success status is used: 201 for POST, else 200.
   - **Fixed reply**: status, headers and a body written in the step.
   - **Error**: a refused connection, a timeout, or a status such as 503, so error routes and retries can be tested.
   - **Call a Sutra**: a chosen Sutra gets the request (method, path, parameters, headers, body) and its reply is used, for answers that depend on the request.

   *Only when* conditions (a parameter, header or body field equals a value) choose between several mock answers on one step. The first that matches wins; if none matches, the real service is called. The reply is checked against the operation's response like a real one, and the step shows *mocked* in the run. Deployed runs never use the setting, and a package check warns when a step has a mock left switched on.

Tests: fields from the operation, by contract and by *Resources* API; operation picked by its names; reply checked per status; each mock kind in design runs; *Any example* stays within the declared examples; 201 for POST; *Only when* order and fallthrough to the real call; the mock ignored in deployed runs; package warning.

## Phase 7: publishing

1. **The contract as written.** Each deployed API (contract and base path) serves its contract unchanged at `<base path>/openapi.yaml` (or `.json`) and `<base path>/api.raml`, and also, for RAML, the OpenAPI it was read into. They are protected by the same policy as the API, and served only when *Publish contracts* is on.
2. **The gateway's OpenAPI** includes REST service triggers that serve a contract, from that contract with full responses, and *One operation* triggers with the response schema of their *Send HTTP response* where one is set. It is offered as YAML at `/openapi.yaml` as well as JSON.
3. **API console.** A read-only page per published API lists its operations, schemas and examples, with a *Try it* form that sends real requests through the API's policy. This is the first part of the *Developer portal* backlog item.

Tests: the original contract served byte for byte; generated OpenAPI valid against the OpenAPI 3.1 schema, with responses; YAML and JSON give the same document; the console hidden when publishing is off.

### Phase 7 as built (4 December 2026): what differs from the plan

1. **Publish contract is a field of the REST service trigger** (Resources or API contract), off by default, so nothing new is exposed after an upgrade. With an API split across Sutras, the first deployed Sutra with it on publishes the API, behind its own policy.
2. **The console page is served without the policy, and holds no API data.** A browser opening an address cannot send an API key or a token, so the page carries only the policy kind and header name, asks for the credential, and reads the API from `<base path>/console/api.json` with it. Everything else (the contract, its files, the console data) needs the credential. HMAC signing is not offered in the console.
3. **The contract's other files are served at their relative paths** (`<base path>/schemas/Order.json`), so the original contract's `$ref` and `!include` work for a tool that reads it. An operation at the same address always wins; so does a One operation service.
4. **Resources publish too**: `openapi.yaml` and `openapi.json` are the OpenAPI they make (no `api.raml`).
5. **The console reads the API as one generated OpenAPI document** (types under `components/schemas`), whatever the contract's format, so it shows OpenAPI, RAML and Resources alike.
6. **Tests check OpenAPI 3.1 by its rules, not by the official JSON Schema**, which is not bundled (fetching it would be a download): paths, responses, parameters, unique operation ids, every `$ref` resolving inside the document, and a round trip through SutraFlow's own reader without errors.
7. **The gateway OpenAPI prefixes each API's types with its title** (`Orders_API.Order`) so two APIs may both have an Order, and makes operation ids unique.
8. **Samples**: *Sample: Orders API from OpenAPI* and *Sample: Orders API from RAML* have Publish contract on.

## Phase 8: documentation and samples

- **Samples:**
  - an *Orders API* contract in OpenAPI YAML and the same API in RAML 1.0;
  - *Orders API (mock)*, served as a mock service;
  - *Orders API*, created from the contract, with two operations built against the sample database and the rest left as mocks;
  - a client Sutra calling the API by operation, with a mocked call for design runs;
  - *Employees API*, a *Resources* service over the sample database with List, Read, Create, Update and Delete, named `Employee · EmpDetails` and so on, exported as OpenAPI YAML.

  The samples follow the samples rules: new Sutras, new ids, and stored data named `sample_<objective>`.
- **User guide:** a new chapter *Building an API from a contract* covers the contract, the REST service trigger serving one operation or a whole API, splitting an API across Sutras, mocks, testing with example requests, and keeping in step. The activities reference gains the trigger's new fields. The *What is new* chapter is updated.
- **Admin Guide:** allowing mock services, publishing contracts, and the API console.
- **Sutra Design Guide:** contract first, or *Resources* for simple services, and exporting the contract later; REST rules (plural nouns, no verbs in paths, status codes, problem replies, paging, idempotency, versions in the base path); one Sutra per resource as a small service; when one Sutra should serve all operations and when to split an API across Sutras; check requests in production; when *One operation* without a contract is enough.
- **Architecture page:** contract model, router, mock, new routes and tables.

## RAML

- **Scope:** RAML 1.0, covering:
  - resources and nested resources, methods, URI, query and header parameters;
  - `types` and inline types: object, array, union, inheritance, facets such as `minLength`, `pattern` and `enum`;
  - `example` and `examples`, `traits`, `resourceTypes` with `<<parameters>>` and functions such as `!singularize`, `securitySchemes` (Basic, OAuth 2.0 and pass-through, mapped to policies);
  - `uses:` libraries and `!include` within the upload.

  Annotations are kept but not acted on. RAML 0.8 is not supported (decision 2).
- **Parser:** our own reader on top of the `yaml` package, writing the same model as OpenAPI. The old official RAML parsers have not been maintained for years and pull in large dependency trees. Checked against public sample RAMLs and against OpenAPI twins of the same API.
- **Exactness:** RAML types that have no JSON Schema equivalent are reported in the contract check, not silently dropped. An example is a union of different scalar types with facets.

## Security and limits

- A contract never makes the server fetch anything: no remote `$ref`, `!include` or library URL.
- Contracts belong to one project, like other schemas; the one-project-per-request rules apply.
- Mock services start no runs and read no stored data. They run only on development and test environments, always behind a security policy.
- `Prefer` and `__example` are honoured only in design runs and on mock services.
- Request and reply checks never echo stored or internal data to the caller.
- Limits on size, operations, aliases and pattern time (phase 1.6).

## Upgrade and compatibility

- REST service, Send HTTP response and Send HTTP request keep working unchanged: every existing REST service trigger reads as *Serves: One operation*, and the new fields are optional.
- New schema kinds go in the existing `schemas` table (`kind = 'openapi' | 'raml'`, plus the files of a multi-file contract); packages, release zips, config files and Git carry them like other schemas.
- The gateway's generated OpenAPI changes only by gaining response schemas and a YAML address.

## Out of scope

- GraphQL, AsyncAPI, gRPC and OData contracts.
- A visual contract editor (drag and drop). Contracts are written as text with a live check (phase 1A).
- Publishing to outside API catalogues.
- Generating client SDKs.

## Decisions (26 November 2026)

1. **Release size**: split in two. 2.1.10 has phases 1, 1A, 2, 3, 4 and 8; 2.1.11 has phases 5, 6 and 7. RAML is in 2.1.10 because the editor writes RAML.
2. **RAML**: RAML 1.0 in full: types, examples, traits, resource types, libraries and `!include`. No RAML 0.8.
3. **Mock services**: only on development and test environments, always behind a security policy. In production, an operation that is not built answers 501 Not Implemented.
4. **Contracts are uploaded or written in the editor** (phase 1A). An upload must hold complete schemas. In the editor, the person first chooses what they are writing: a request or response schema (`.json`), an example (`.json`), or the specification (`.raml` or OpenAPI `.yaml`). The specification uses `!include` (or `$ref`) for the contract's own schemas and examples and for schemas the project already has. Every file is checked as it is typed, with the full set of checks of a contract designer.

## Decisions (1 December 2026)

5. **One REST trigger.** The palette keeps one REST trigger, *REST service*. Its settings decide whether it serves one operation (method and path, as today) or the operations of an API contract: all of them or the ones chosen, one output port each. No second REST trigger. An API can be split across Sutras that share a contract (phase 2.4).
6. **Port names**: the contract's `operationId` when there is one, otherwise method and path (`GET /orders/{id}`). Extended by decision 9.
7. **Default checks** with a contract: requests *reject*, replies *report*.
8. **Outbound mock** ships with calling by operation (phase 6) in 2.1.11, designed in phase 6.3: a contract example (chosen, or any at random), a fixed reply, an error, or a call to a Sutra, chosen by *Only when* conditions, in design and test runs only.
9. **Operation names** (replaces the port naming in decision 6): each operation has a *Resource* name and an *Operation name* in the property panel, such as `Employee` and `EmpDetails`. They start from the contract (RAML `displayName` or annotation, OpenAPI tag and `operationId`), otherwise from method and path, and can be changed. Ports are labelled *Resource · Operation name*.
10. **REST without a specification**: a third *Serves* choice, *Resources*, builds standard REST operations from message structures and settings (phase 2A), and can be exported as OpenAPI YAML or RAML.
11. **Default response** in the property panel, per trigger and per operation; the specification's response overrides it wherever it says something (phase 2C).
12. **Strict query and headers** is an option of *Check requests*, off by default.

## Decisions (2 December 2026)

13. **Phase 5 is built in steps**, each tested and released before the next:
    1. the two 2.1.10 defects: deployed Sutras keep the contract version they were deployed with (5.3), and packages carry every schema and contract their Sutras refer to, checked at build (5.6) **Built 2 December 2026, in 2.1.10** (test `contractpin2110`): each deployed version carries a pin (the contract's files with the project schemas they include, or the Resources operation model) and the gateway serves it; drafts carry none; start-up pins older deployed versions to what is live and logs Sutras whose contract was saved after deploy; packages follow `project/` includes and XSD `schemaLocation`, and `checkPackageSchemas` refuses an incomplete build;
    2. versions built against, versions kept while in use, and the project schema notice (5.2); **Built 2 December 2026, in 2.1.10**: versions store the included project schemas (`includedProjectFiles`) and contracts read that copy (`storedIncludes`); `contractNotices`, Compare and Refresh (`/contract/refresh`), *Included by* in the schema editors (`/included-by`); `builtAgainst {contract, version, sha}` on contract triggers, reset when the fingerprint does not match (another server, another contract); `versionsInUse` keeps built-against and pinned versions from pruning; start-up `recordBuiltAgainst` for drafts; package and Git imports save project schemas before contracts;
    3. the change list, Align and the suggested mapping changes in the designer (5.4), with the design and deploy checks (5.5); **Built 2 December 2026, in 2.1.10** (test `contractalign2110`): drafts read the built-against version (`builtVersion`, `contractVersion` cache), deploy pins it with `behind` when newer exists; `apicontract/align.ts` (`alignPlan`, `applyAlign`: field-level request and reply changes, steps that use them, rename suggestion by type and name, remove/move/keep, `needsLook` markers); trigger notice and Align dialog, canvas marks, *Check after aligning* box; deploy note required for an older version; split-API version check at deploy; `DeployPlan.warnings`; *Compare* is the change list in the dialog (the editor's Versions tab still compares any two versions);
    4. Create Sutra from contract (5.1) and the studio MCP tools (5.7). **Built 2 December 2026, in 2.1.10** (test `contractscaffold2110`): `apicontract/scaffold.ts` `sutraFromContract` (nothing saved; `POST /api/rest-service/from-contract`), *Create Sutra* on the contract panel opens the new Sutra; the error route answers with a problem reply (one handler serves every operation, so it cannot use one operation's error schema; per-operation error replies stay with the trigger's default error response); MCP `list_contracts`, `get_contract`, `contract_changes` (with `sutraId`: the Align plan), `align_sutra` (difference and changeId, then confirm) and `create_sutra` `fromContract`. Also fixed: Send HTTP response with a JSON type and an empty body (204) failed.
14. **A removed operation with steps behind it is a warning, not an error.** The steps can never run, because no request reaches an operation the contract no longer has. Developers clear the warning in development; production receives a new, tested package and nothing is removed there in place. The warning is shown again in the deploy dialog, the package check and the receiving server's deploy plan.
15. **Align asks before changing mappings.** Obvious fixes (a renamed field, a type conversion, a new required reply field) are offered in a dialog, one tick box each, none ticked; only what the person ticks is applied.
16. **Upgrade pins to what is live.** A deployed Sutra is pinned to the contract version it serves at the upgrade (the latest saved, as a 2.1.10 gateway reads it at each start), so no caller sees a change; the upgrade report marks Sutras whose contract changed after their last deploy, to test and deploy again. Drafts record the version current at their last save, so later changes reach their change list. This follows the usual rule for deployments: a deployment is immutable and keeps serving exactly what it served; an upgrade records that state and never changes it.
17. **A changed project schema gives the contracts that include it a notice, not a new version.** The contract keeps its stored copy until someone selects *Refresh* (after *Compare*), which saves a new version. Saving a project schema lists the contracts that include it first.
