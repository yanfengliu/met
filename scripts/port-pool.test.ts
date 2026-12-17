/**
 * The reading that stops the browser tests when closed connections hold the machine's local ports (scripts/port-pool.ts).
 *
 * The tables are written here in `netstat -an`'s form, not captured: a real one carries the machine's addresses. Red proofs: docs/learning/gate-proofs.md.
 */
import { describe, expect, it } from 'vitest';

import { DYNAMIC_PORTS, portPoolProblem, waitingPorts, WAITING_PORT_LIMIT } from './port-pool.js';

const HEAD = ['', 'Active Connections', '', '  Proto  Local Address          Foreign Address        State'];

/** One TCP row of the table. */
function row(local: string, remote: string, state: string): string {
  return `  TCP    ${local}    ${remote}    ${state}`;
}

/** A table whose TIME_WAIT rows hold `ports` distinct local ports from 49152 up, on `local`, after `others`. */
function table(ports: number, others: readonly string[] = [], local = '127.0.0.1'): string {
  const waiting = Array.from({ length: ports }, (_, i) => row(`${local}:${String(49_152 + i)}`, '127.0.0.1:5346', 'TIME_WAIT'));
  return [...HEAD, ...others, ...waiting, ''].join('\r\n');
}

describe('waitingPorts', () => {
  it('counts each local port once, over both families and every local address', () => {
    const rows = [
      row('127.0.0.1:50000', '127.0.0.1:5346', 'TIME_WAIT'),
      row('10.0.0.26:50000', '75.75.75.75:53', 'TIME_WAIT'),
      row('[2601:647:4001::1]:50001', '[2606:4700::1]:443', 'TIME_WAIT'),
      row('[::1]:50001', '[::1]:5346', 'TIME_WAIT'),
      row('127.0.0.1:50002', '127.0.0.1:5346', 'TIME_WAIT'),
    ];
    expect(waitingPorts([...HEAD, ...rows].join('\r\n'))).toBe(3);
    expect(waitingPorts([...HEAD, ...rows].join('\n'))).toBe(3);
  });

  it('reads only TCP rows in TIME_WAIT', () => {
    const rows = [
      row('0.0.0.0:135', '0.0.0.0:0', 'LISTENING'),
      row('127.0.0.1:50010', '127.0.0.1:5346', 'ESTABLISHED'),
      row('127.0.0.1:50011', '127.0.0.1:5346', 'LAST_ACK'),
      row('127.0.0.1:50012', '127.0.0.1:5346', 'CLOSING'),
      '  UDP    0.0.0.0:5353           *:*',
      '  UDP    [::]:50013             *:*',
      'TIME_WAIT',
      '  TCP    not-an-address    127.0.0.1:5346    TIME_WAIT',
      row('127.0.0.1:50014', '127.0.0.1:5346', 'TIME_WAIT'),
    ];
    expect(waitingPorts([...HEAD, ...rows].join('\r\n'))).toBe(1);
    expect(waitingPorts('')).toBe(0);
  });
});

describe('portPoolProblem', () => {
  const windows = (netstat: string): string | undefined => portPoolProblem('win32', () => netstat);

  it('lets a healthy machine run, just after a run of the browser tests too', () => {
    expect(windows(table(0))).toBeUndefined();
    expect(windows(table(70))).toBeUndefined();
    expect(windows(table(1200, [row('0.0.0.0:5346', '0.0.0.0:0', 'LISTENING')]))).toBeUndefined();
  });

  it('runs at half of the local ports and stops at one more', () => {
    expect(WAITING_PORT_LIMIT).toBe(8192);
    expect(windows(table(WAITING_PORT_LIMIT))).toBeUndefined();
    expect(windows(table(WAITING_PORT_LIMIT + 1))).toContain(`${String(WAITING_PORT_LIMIT + 1)} of its ${String(DYNAMIC_PORTS)} local ports`);
  });

  it("stops on a table like 2026-12-16's, naming the count, where to look and the fix", () => {
    // 20,930 rows in TIME_WAIT over 15,588 local ports: the second address repeats 5,342 of the first one's ports.
    const repeats = Array.from({ length: 5342 }, (_, i) => row(`10.0.0.26:${String(49_152 + i)}`, '75.75.75.75:53', 'TIME_WAIT'));
    const problem = windows(table(15_588, repeats));
    expect(problem).toContain('15588 of its 16384 local ports');
    expect(problem).toContain('TIME_WAIT');
    expect(problem).toContain('netstat -an');
    expect(problem).toContain('Restart');
    expect(problem).toContain('Fast Startup');
  });

  it('does not ask for the table off Windows', () => {
    const read = (): string => {
      throw new Error('read off Windows');
    };
    expect(portPoolProblem('linux', read)).toBeUndefined();
    expect(portPoolProblem('darwin', read)).toBeUndefined();
    expect(() => portPoolProblem('win32', read)).toThrow('read off Windows');
  });

  it('lets a run go on when the table could not be read', () => {
    expect(windows('')).toBeUndefined();
  });
});
