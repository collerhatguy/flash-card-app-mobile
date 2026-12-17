#!/usr/bin/env node

/**
 * Runs the Maestro E2E flows in .maestro/ against a local Android emulator.
 *
 *   npm run e2e                     run every flow (builds the app if it is not installed)
 *   npm run e2e -- --build          rebuild and reinstall the release app first
 *   npm run e2e -- .maestro/x.yml   run one flow (any other arguments go to `maestro test`)
 *
 * It finds Java 17+, the Maestro CLI and the Android SDK, and boots an emulator if
 * none is running (set E2E_AVD to choose which; otherwise the first AVD is used).
 */

const { spawn, spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const APP_ID = 'jacob.shomali.flashcards'
const FLOWS_DIR = '.maestro'
const BOOT_TIMEOUT_MS = 180_000

const isWindows = process.platform === 'win32'
const root = path.resolve(__dirname, '..')

function fail(message) {
  console.error(`\n[e2e] ${message}`)
  process.exit(1)
}

function log(message) {
  console.log(`[e2e] ${message}`)
}

/** Runs a command, quoting arguments when a shell is needed (Windows .bat/.cmd files). */
function run(command, args, options = {}) {
  const useShell = isWindows && /\.(bat|cmd)$|^npx$/i.test(path.basename(command))
  const quote = arg => (useShell && /[\s&()^|<>]/.test(arg) ? `"${arg}"` : arg)
  return spawnSync(quote(command), args.map(quote), {
    stdio: 'inherit',
    cwd: root,
    shell: useShell,
    ...options,
  })
}

function capture(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8' })
  return result.status === 0 ? result.stdout.trim() : ''
}

function exists(file) {
  return Boolean(file) && fs.existsSync(file)
}

function javaMajorVersion(javaHome) {
  const java = path.join(javaHome, 'bin', isWindows ? 'java.exe' : 'java')
  if (!exists(java)) return 0
  // `java -version` prints to stderr, e.g. `openjdk version "17.0.9"` or `"1.8.0_391"`.
  const { stderr = '' } = spawnSync(java, ['-version'], { encoding: 'utf8' })
  const match = stderr.match(/version "(\d+)(?:\.(\d+))?/)
  if (!match) return 0
  return match[1] === '1' ? Number(match[2]) : Number(match[1])
}

/** Maestro and the Android build both need Java 17+. Falls back to Android Studio's bundled JDK. */
function findJavaHome() {
  const candidates = [
    process.env.JAVA_HOME,
    isWindows && 'C:\\Program Files\\Android\\Android Studio\\jbr',
    process.platform === 'darwin' &&
      '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
    process.platform === 'linux' && '/opt/android-studio/jbr',
  ].filter(Boolean)

  const javaHome = candidates.find(home => javaMajorVersion(home) >= 17)
  if (!javaHome) {
    fail(
      'Java 17 or newer was not found. Install Android Studio, or set JAVA_HOME to a JDK 17+.',
    )
  }
  return javaHome
}

function findAndroidSdk() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    isWindows && path.join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk'),
    process.platform === 'darwin' && path.join(os.homedir(), 'Library', 'Android', 'sdk'),
    process.platform === 'linux' && path.join(os.homedir(), 'Android', 'Sdk'),
  ].filter(Boolean)

  const sdk = candidates.find(dir => exists(path.join(dir, 'platform-tools')))
  if (!sdk) fail('Android SDK not found. Install it with Android Studio, or set ANDROID_HOME.')
  return sdk
}

function findMaestro() {
  const local = path.join(os.homedir(), '.maestro', 'bin', isWindows ? 'maestro.bat' : 'maestro')
  if (exists(local)) return local

  const onPath = capture(isWindows ? 'where' : 'which', ['maestro']).split(/\r?\n/)[0]
  if (onPath) return onPath

  fail(
    'Maestro CLI not found. Install it: https://docs.maestro.dev/getting-started/installing-maestro',
  )
}

function connectedDevices(adb) {
  return capture(adb, ['devices'])
    .split(/\r?\n/)
    .slice(1)
    .filter(line => /\tdevice$/.test(line))
    .map(line => line.split('\t')[0])
}

async function ensureDevice(adb, sdk) {
  if (connectedDevices(adb).length > 0) return

  const emulator = path.join(sdk, 'emulator', isWindows ? 'emulator.exe' : 'emulator')
  if (!exists(emulator)) fail('No device connected and the Android emulator is not installed.')

  const avds = capture(emulator, ['-list-avds']).split(/\r?\n/).filter(Boolean)
  const avd = process.env.E2E_AVD ?? avds[0]
  if (!avd) fail('No device connected and no emulator (AVD) exists. Create one in Android Studio.')
  if (!avds.includes(avd)) fail(`AVD "${avd}" not found. Available: ${avds.join(', ')}`)

  log(`Starting emulator "${avd}"...`)
  spawn(emulator, ['-avd', avd, '-no-snapshot-save'], {
    detached: true,
    stdio: 'ignore',
  }).unref()

  const deadline = Date.now() + BOOT_TIMEOUT_MS
  while (Date.now() < deadline) {
    if (capture(adb, ['shell', 'getprop', 'sys.boot_completed']) === '1') {
      log('Emulator booted.')
      return
    }
    await new Promise(resolve => setTimeout(resolve, 2000))
  }
  fail(`The emulator did not finish booting within ${BOOT_TIMEOUT_MS / 1000}s.`)
}

function isAppInstalled(adb) {
  return capture(adb, ['shell', 'pm', 'list', 'packages', APP_ID])
    .split(/\r?\n/)
    .some(line => line.trim() === `package:${APP_ID}`)
}

/**
 * Builds the release APK with Gradle and installs it. A release build bundles the JS,
 * so the flows run without a Metro server. (`expo run:android --variant release` is
 * avoided: with `web.output: "server"` it also exports a Node server bundle, which
 * fails on aws-amplify's tslib import.)
 */
function buildAndInstall(adb, env) {
  log('Syncing the generated android/ project with app.json...')
  if (run('npx', ['expo', 'prebuild', '--platform', 'android', '--no-install'], { env }).status !== 0) {
    fail('expo prebuild failed.')
  }

  // Build only for the emulator's CPU, which makes the build much faster.
  const abi = capture(adb, ['shell', 'getprop', 'ro.product.cpu.abi']) || 'x86_64'
  log(`Building the release APK for ${abi} (this takes a while the first time)...`)
  const gradlew = path.join(root, 'android', isWindows ? 'gradlew.bat' : 'gradlew')
  const build = run(gradlew, ['assembleRelease', `-PreactNativeArchitectures=${abi}`], {
    cwd: path.join(root, 'android'),
    env,
  })
  if (build.status !== 0) fail('The Android build failed.')

  const apk = path.join(root, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk')
  log('Installing the APK...')
  if (run(adb, ['install', '-r', apk], { env }).status !== 0) fail('Installing the APK failed.')
}

async function main() {
  const args = process.argv.slice(2)
  const forceBuild = args.includes('--build')
  const maestroArgs = args.filter(arg => arg !== '--build')
  if (!maestroArgs.some(arg => !arg.startsWith('-'))) maestroArgs.push(FLOWS_DIR)

  const javaHome = findJavaHome()
  const sdk = findAndroidSdk()
  const adb = path.join(sdk, 'platform-tools', isWindows ? 'adb.exe' : 'adb')
  const maestro = findMaestro()

  const env = {
    ...process.env,
    JAVA_HOME: javaHome,
    ANDROID_HOME: sdk,
    PATH: [path.join(javaHome, 'bin'), path.join(sdk, 'platform-tools'), process.env.PATH].join(
      path.delimiter,
    ),
  }

  await ensureDevice(adb, sdk)

  if (forceBuild || !isAppInstalled(adb)) {
    buildAndInstall(adb, env)
  } else {
    log('Using the app already installed. Pass --build to rebuild it with your latest changes.')
  }

  log(`maestro test ${maestroArgs.join(' ')}`)
  const result = run(maestro, ['test', ...maestroArgs], { env })
  process.exit(result.status ?? 1)
}

main().catch(error => fail(error.stack ?? String(error)))
