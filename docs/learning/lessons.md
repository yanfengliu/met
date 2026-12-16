# Lessons

The one-line form of every lesson this repo has paid for and has NOT yet gated. Read this file at session start; it is short by construction, because every entry leaves as soon as its gate lands.

Each rule links into [lessons-evidence.md](lessons-evidence.md), which holds the war story and the anchor. Open that only when a rule is in doubt, or the work is in that area; it is not session-start reading.

A new lesson is an entry there plus one line here, and that line names the gate it is waiting for. If you cannot name one, this is not the file: stage it in the fleet's `canon-candidates.md` (`../fleet/canon-candidates.md`) if it is fleet-wide, ask the owner about [local-rules.md](../policies/local-rules.md) if it is true only here, or drop it.

When the gate lands, prove it red by reintroducing the defect, record that in [gate-proofs.md](gate-proofs.md), and delete both halves in the same commit.

## Rules

- On Windows, closed sockets can stop clearing, and then the browser tests cannot load the page (`net::ERR_ADDRESS_IN_USE`) and the run hangs, whatever the change: before blaming it, read `netstat -an | grep -c TIME_WAIT` twice, minutes apart, and if the thousands there do not fall, ask the owner for a Restart, since Shut down with Fast Startup on resumes the same kernel. — **gate:** the e2e global setup refuses to start on Windows, naming the count and the fix, when sockets in TIME_WAIT hold more than half of the local port range, its reading unit-tested red on a table like 2026-12-16's ([evidence](lessons-evidence.md#closed-sockets-that-never-clear-fail-the-browser-tests-on-windows))
