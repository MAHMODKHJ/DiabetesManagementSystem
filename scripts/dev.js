// Runs the backend (prefixed output) and Expo together in one terminal.
// Expo gets the real terminal (stdio: 'inherit') so its QR code and key shortcuts work,
// which they don't when its output is piped through a tool like concurrently.
const { spawn } = require('child_process');
const os = require('os');
const path = require('path');

const root = path.join(__dirname, '..');
const children = [];

// Expo sometimes falls back to 127.0.0.1, which a phone can't reach. Pin it to the LAN IP,
// preferring Wi-Fi/Ethernet adapters over virtual ones (VPN, Hyper-V, WSL).
function lanIp() {
  const candidates = Object.entries(os.networkInterfaces()).flatMap(([name, addrs]) =>
    (addrs || [])
      .filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'))
      .map((a) => ({ name, address: a.address })),
  );
  const physical = candidates.find((c) => /wi-?fi|wlan|ethernet|^en|^eth/i.test(c.name));
  return (physical || candidates[0] || {}).address;
}

function run(name, cwd, args, { inherit = false, color = 34, env = {} } = {}) {
  const child = spawn(`npm ${args.join(' ')}`, {
    cwd: path.join(root, cwd),
    env: { ...process.env, ...env },
    shell: true,
    stdio: inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
  });

  if (!inherit) {
    const prefix = `\x1b[${color}m[${name}]\x1b[0m `;
    const forward = (stream, out) => {
      let buffered = '';
      stream.on('data', (chunk) => {
        const lines = (buffered + chunk).split(/\r?\n/);
        buffered = lines.pop();
        lines.forEach((line) => out.write(prefix + line + '\n'));
      });
    };
    forward(child.stdout, process.stdout);
    forward(child.stderr, process.stderr);
  }

  child.on('exit', (code) => {
    console.log(`\x1b[${color}m[${name}]\x1b[0m exited with code ${code}`);
    if (inherit) shutdown(code ?? 0);
  });

  children.push(child);
  return child;
}

function shutdown(code) {
  children.forEach((child) => {
    if (child.exitCode !== null) return;
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  });
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));

const ip = lanIp();
if (ip) console.log(`Phone (Expo Go) will connect to ${ip} - keep it on the same Wi-Fi.`);
console.log('Web app: http://localhost:3000   API: http://localhost:5000/api\n');

run('backend', 'backend', ['run', 'dev'], { color: 34 });
run('web', 'frontend', ['start'], { color: 32, env: { BROWSER: 'none' } });
run('mobile', 'mobile', ['start'], {
  inherit: true,
  env: ip ? { REACT_NATIVE_PACKAGER_HOSTNAME: ip } : {},
});
