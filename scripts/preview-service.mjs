import { accessSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'

const root = fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, '')
const label = 'com.faucontrade.customer-app-preview'
const domain = `gui/${process.getuid?.()}`
const service = `${domain}/${label}`
const plist = join(homedir(), 'Library/LaunchAgents', `${label}.plist`)
const logs = join(homedir(), 'Library/Logs/FauconCustomerApp')
const url = 'http://127.0.0.1:4178/'
const command = process.argv[2] || 'status'

function run(binary, args, optional = false) {
  const result = spawnSync(binary, args, { encoding: 'utf8', timeout: 10_000 })
  if (!optional && (result.error || result.status !== 0)) {
    throw new Error(result.error?.message || result.stderr.trim() || `${binary} 退出码 ${result.status}`)
  }
  return result
}
const launch = (...args) => run('/bin/launchctl', args)
const state = () => run('/bin/launchctl', ['print', service], true)
const listeners = () => run('/usr/sbin/lsof', ['-nP', '-iTCP:4178', '-sTCP:LISTEN', '-t'], true).stdout.trim().split(/\s+/).filter(Boolean)
const xml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char])

function assertOwnedConfiguration() {
  if (!existsSync(plist)) throw new Error('尚未安装后台服务，请先执行 npm run preview:install。')
  const configuredRoot = run('/usr/bin/plutil', ['-extract', 'WorkingDirectory', 'raw', '-o', '-', plist]).stdout.trim()
  if (configuredRoot !== root) throw new Error(`该服务属于另一目录：${configuredRoot}。未修改或停止它。`)
}

function install() {
  accessSync(join(root, 'node_modules/vite/bin/vite.js'))
  if (existsSync(plist)) assertOwnedConfiguration()
  if (state().status !== 0 && listeners().length) throw new Error('4178 已被其他进程占用。请先确认并停止占用者；本脚本不会强制结束其他进程。')
  mkdirSync(dirname(plist), { recursive: true })
  mkdirSync(logs, { recursive: true })
  const args = [process.execPath, join(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '4178', '--strictPort', '--clearScreen', 'false', '--logLevel', 'warn']
  const content = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>${label}</string>
  <key>ProgramArguments</key><array>${args.map(arg => `<string>${xml(arg)}</string>`).join('')}</array>
  <key>WorkingDirectory</key><string>${xml(root)}</string>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>${xml(dirname(process.execPath))}:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string></dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>5</integer>
  <key>StandardOutPath</key><string>${xml(join(logs, 'stdout.log'))}</string>
  <key>StandardErrorPath</key><string>${xml(join(logs, 'stderr.log'))}</string>
</dict></plist>
`
  if (!existsSync(plist) || readFileSync(plist, 'utf8') !== content) {
    if (state().status === 0) launch('bootout', service)
    writeFileSync(plist, content, { mode: 0o644 })
  }
  run('/usr/bin/plutil', ['-lint', plist])
}

function start() {
  assertOwnedConfiguration()
  if (state().status !== 0 && listeners().length) throw new Error('4178 已被其他进程占用，未启动重复服务。')
  launch('enable', service)
  if (state().status !== 0) launch('bootstrap', domain, plist)
}

async function check() {
  const result = state()
  const pid = result.stdout.match(/\bpid = (\d+)/)?.[1]
  if (!pid || !listeners().includes(pid)) throw new Error('后台进程尚未在 4178 监听。')
  const response = await fetch(url, { signal: AbortSignal.timeout(2_000) })
  if (!response.ok || !(await response.text()).includes('/src/main.js')) throw new Error('端口已打开，但 App 页面未正确返回。')
  const entry = await fetch(`${url}src/main.js`, { signal: AbortSignal.timeout(2_000) })
  if (!entry.ok) throw new Error(`App 模块加载失败：HTTP ${entry.status}。`)
  return pid
}

async function waitUntilReady() {
  const deadline = Date.now() + 20_000
  let failure
  do {
    try { return await check() } catch (error) { failure = error }
    await delay(500)
  } while (Date.now() < deadline)
  throw failure
}

try {
  if (process.platform !== 'darwin') throw new Error('后台托管命令仅适用于 macOS；其他系统使用 npm run dev。')
  if (!['install', 'start', 'restart', 'status', 'stop'].includes(command)) throw new Error('支持的命令：install / start / restart / status / stop。')
  if (command === 'install') install()
  else assertOwnedConfiguration()

  if (command === 'stop') {
    // disable 保证用户主动停止后不会在下次登录时自行恢复；start 可重新启用。
    launch('disable', service)
    if (state().status === 0) launch('bootout', service)
    console.log('App 预览已停止，并暂停登录自启。恢复：npm run preview:start')
  } else {
    if (command !== 'status') start()
    if (command === 'restart') launch('kickstart', '-k', service)
    const pid = command === 'status' ? await check() : await waitUntilReady()
    console.log(`App 预览正常 · PID ${pid}\n${url}\n评审：${url}?appReview=1\n日志：${logs}`)
  }
} catch (error) {
  console.error(`${error.message}\n服务：${service}\n日志：${logs}\n依赖缺失时先运行 npm ci；Node 路径变化后重新运行 npm run preview:install。项目目录迁移需重新配置服务，不能直接覆盖其他目录的配置。`)
  process.exitCode = 1
}
