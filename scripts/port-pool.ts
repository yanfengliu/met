/**
 * Says when closed connections that Windows never clears have used up the machine's local ports, so the browser tests stop at once and say why.
 *
 * A closed TCP connection waits in TIME_WAIT, holding its local port, and Windows clears it within four minutes. On 2026-12-16 none was cleared: 20,930 waited,
 * holding 15,588 of the 16,384 local ports Windows hands out (49152 to 65535). The e2e browser then could not reach the dev server (`net::ERR_ADDRESS_IN_USE`),
 * ten of the first 34 tests failed and the run hung, with nothing wrong in the change under test (docs/learning/gate-proofs.md). The session of Windows was a
 * month old: with Fast Startup on, Shut down hibernates it and the next power-on resumes it, so only Restart ends it.
 *
 * tests/e2e/global-setup.ts asks here before it starts the browser. Bound: Windows only, where it happened and where `netstat -an` prints this table; the count
 * is of distinct local port numbers over every local address, and the range is taken as Windows' default, so a machine given a wider one is held to a stricter
 * limit than half. A healthy machine holds a few hundred such ports just after a run of the browser tests, which opens about ten connections a test. A table
 * that cannot be read is not checked, and the reader says so.
 */
import { execFileSync } from 'node:child_process';

/** The local ports Windows hands out to outgoing connections by default: 49152 to 65535. */
export const DYNAMIC_PORTS = 16_384;

/** Over this many local ports held by closed connections, the browser tests do not start: half of them. */
export const WAITING_PORT_LIMIT = DYNAMIC_PORTS / 2;

/** The number of distinct local ports that the TCP rows in TIME_WAIT of a `netstat -an` table hold. */
export function waitingPorts(netstat: string): number {
  const ports = new Set<string>();
  for (const line of netstat.split(/\r?\n/)) {
    const [protocol, local, , state] = line.trim().split(/\s+/);
    if (protocol !== 'TCP' || state !== 'TIME_WAIT' || local === undefined) continue;
    const port = /:(\d+)$/.exec(local)?.[1];
    if (port !== undefined) ports.add(port);
  }
  return ports.size;
}

/** Why the browser tests cannot run on this machine now, or undefined when they can. `read` gives `netstat -an`'s table and is asked only on Windows. */
export function portPoolProblem(platform: NodeJS.Platform, read: () => string): string | undefined {
  if (platform !== 'win32') return undefined;
  const waiting = waitingPorts(read());
  if (waiting <= WAITING_PORT_LIMIT) return undefined;
  return (
    `The e2e browser cannot reach the dev server reliably: closed connections that Windows has not cleared (TIME_WAIT in \`netstat -an\`) hold ` +
    `${String(waiting)} of its ${String(DYNAMIC_PORTS)} local ports. A healthy machine clears them within four minutes. If \`netstat -an\` shows as many in five ` +
    'minutes, restart Windows with Restart: with Fast Startup on, Shut down and a power-on resume the same session and clear nothing ' +
    '(scripts/port-pool.ts, docs/learning/gate-proofs.md).'
  );
}

/** `netstat -an`'s table, or an empty one, with a line on standard error, when it cannot be read. */
export function readNetstat(): string {
  try {
    return execFileSync('netstat', ['-an'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 30_000, windowsHide: true });
  } catch (error) {
    process.stderr.write(`port-pool.ts: could not read \`netstat -an\`, so the local ports were not checked: ${String(error)}\n`);
    return '';
  }
}
