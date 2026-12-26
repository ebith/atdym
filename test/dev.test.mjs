import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseOption, viewUrls } from '../scripts/dev.mjs'

test('parseOption reads separate and equals forms', () => {
  assert.equal(parseOption(['--ip', '0.0.0.0'], '--ip'), '0.0.0.0')
  assert.equal(parseOption(['--ip=0.0.0.0'], '--ip'), '0.0.0.0')
  assert.equal(parseOption([], '--ip'), undefined)
})

test('viewUrls defaults to localhost', () => {
  assert.deepEqual(viewUrls(undefined, '8787', 'user', {}), ['http://localhost:8787/user'])
})

test('viewUrls lists reachable IPv4 addresses for 0.0.0.0', () => {
  const interfaces = {
    lo: [
      { address: '127.0.0.1', family: 'IPv4', internal: true },
      { address: '::1', family: 'IPv6', internal: true },
    ],
    eth0: [{ address: '192.168.0.111', family: 'IPv4', internal: false }],
    tailscale0: [
      { address: '100.111.111.111', family: 'IPv4', internal: false },
      { address: 'fd7a:115c:a1e0::1', family: 'IPv6', internal: false },
    ],
  }
  assert.deepEqual(viewUrls('0.0.0.0', '8787', 'user', interfaces), [
    'http://localhost:8787/user',
    'http://192.168.0.111:8787/user',
    'http://100.111.111.111:8787/user',
  ])
})

test('viewUrls brackets IPv6 hosts', () => {
  assert.deepEqual(viewUrls('::1', '8787', 'user', {}), ['http://[::1]:8787/user'])
})
