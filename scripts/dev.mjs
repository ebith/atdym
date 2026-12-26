import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { networkInterfaces, tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const demoUser = '00000000-0000-4000-8000-000000000000'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const wranglerBin = path.join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js')

export const parseOption = (args, name) => {
  for (let index = 0; index < args.length; index++) {
    const arg = args[index]
    if (arg === name) return args[index + 1]
    if (arg.startsWith(`${name}=`)) return arg.slice(name.length + 1)
  }
  return undefined
}

const hostForUrl = (host) => (host.includes(':') ? `[${host}]` : host)

export const viewUrls = (ip, port, user, interfaces = networkInterfaces()) => {
  const hosts = []
  const addHost = (host) => {
    if (host && !hosts.includes(host)) hosts.push(host)
  }
  const addAddresses = (family) => {
    for (const addresses of Object.values(interfaces)) {
      for (const address of addresses ?? []) {
        if (address.family === family && !address.internal) addHost(address.address)
      }
    }
  }

  if (ip === '0.0.0.0') {
    addHost('localhost')
    addAddresses('IPv4')
  } else if (ip === '::') {
    addHost('localhost')
    addAddresses('IPv4')
    addAddresses('IPv6')
  } else {
    addHost(ip ?? 'localhost')
  }

  return hosts.map((host) => `http://${hostForUrl(host)}:${port}/${user}`)
}

const main = () => {
  const args = process.argv.slice(2)
  if (args.some((arg) => ['--help', '-h', '--version', '-v'].includes(arg))) {
    const result = spawnSync(process.execPath, [wranglerBin, 'dev', ...args], { cwd: root, stdio: 'inherit' })
    process.exit(result.status ?? 1)
  }

  rmSync(path.join(root, '.wrangler', 'state'), { recursive: true, force: true })

  const seedSql = [
    readFileSync(path.join(root, 'data', 'createTable.sql'), 'utf8'),
    readFileSync(path.join(root, 'data', 'createIndex.sql'), 'utf8'),
    readFileSync(path.join(root, 'scripts', 'dev-seed.sql'), 'utf8'),
  ].join('\n')
  const tempDir = mkdtempSync(path.join(tmpdir(), 'atdym-dev-'))
  let seedResult
  try {
    const seedFile = path.join(tempDir, 'seed.sql')
    writeFileSync(seedFile, seedSql)
    seedResult = spawnSync(
      process.execPath,
      [wranglerBin, 'd1', 'execute', 'atdym', '--local', '--file', seedFile],
      { cwd: root, stdio: ['inherit', 'pipe', 'inherit'], encoding: 'utf8' },
    )
  } finally {
    rmSync(tempDir, { recursive: true, force: true })
  }
  if (seedResult.status !== 0) {
    process.stdout.write(seedResult.stdout ?? '')
    process.exit(seedResult.status ?? 1)
  }

  console.log('\nLocal D1 was reset and seeded.')
  console.log('Open:')
  for (const url of viewUrls(parseOption(args, '--ip'), parseOption(args, '--port') ?? '8787', demoUser)) {
    console.log(`  ${url}`)
  }
  console.log()

  const result = spawnSync(process.execPath, [wranglerBin, 'dev', ...args], { cwd: root, stdio: 'inherit' })
  process.exit(result.status ?? 1)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main()
}
