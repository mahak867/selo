/*
 * Makes one secret for the owner. Run it yourself, on your own computer:
 *   node tools/keys/make.js log        the key that signs the seal log
 *   node tools/keys/make.js witness    the key of the outside witness
 *   node tools/keys/make.js cron       the password for the daily signing call
 *
 * The secret goes into a file in your home folder and is never shown on screen, because terminal
 * history, screenshots and assistants all keep what a screen shows.
 */
'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { makeKey } = require('../../ledger/keys.js');
const { origin } = require('../../ledger/public-keys.json');

const WITNESS = 'github.com/mahak867/selo-witness';
const VERCEL = (name) => 'Vercel > the Selo project > Settings > Environment Variables > ' + name + ', Production only, marked Sensitive';
const KINDS = {
  log: {
    file: 'SECRET-selo-log-key.txt', to: VERCEL('SELO_LOG_PRIVATE_KEY'), make: () => makeKey(origin),
    publicTo: ['ledger/public-keys.json, as the FIRST entry of "log"', 'config.json of the witness, in "logKeys"']
  },
  witness: {
    file: 'SECRET-selo-witness-key.txt', make: () => makeKey(WITNESS),
    to: 'GitHub > selo-witness > Settings > Secrets and variables > Actions > WITNESS_PRIVATE_KEY. Never in Vercel',
    publicTo: ['config.json of the witness, in "witnessKeys"', 'ledger/public-keys.json, as the first entry of "witness"']
  },
  cron: { file: 'SECRET-selo-cron.txt', to: VERCEL('CRON_SECRET'), make: () => ({ secretLine: crypto.randomBytes(32).toString('hex') }) }
};

function insideGit(dir) {
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, '.git'))) return true;
    if (d === path.dirname(d)) return false;
  }
}

function main(kind, folder) {
  const k = Object.hasOwn(KINDS, kind || '') ? KINDS[kind] : null;
  if (!k) return ['Say which secret to make: node tools/keys/make.js log | witness | cron', 1];
  const file = path.join(folder, k.file);
  if (insideGit(folder)) return ['Stopped. ' + folder + ' is inside a git repository, and a secret must never be near one.', 1];
  if (fs.existsSync(file)) return ['Stopped. ' + file + ' already exists. Finish with that one and delete it first.', 1];
  const made = k.make();
  fs.writeFileSync(file, made.secretLine + '\n', { flag: 'wx', mode: 0o600 });
  const out = [
    'SECRET. Not shown here. It is the one line in this file:', '  ' + file,
    '  1. Copy that line into ' + k.to + '.',
    '  2. Delete the file. You need no backup: if the secret is ever lost, make a new one.',
    '  Never commit it, send it, or paste it into a chat, even with an assistant.'
  ];
  if (made.publicLine) out.push('', 'PUBLIC. Safe to share, and meant to be:', '  ' + made.publicLine, ...k.publicTo.map((p) => '  Put it in ' + p + '.'));
  return [out.join('\n'), 0];
}

module.exports = { main };
if (require.main === module) {
  const [text, code] = main(process.argv[2], os.homedir());
  console.log(text);
  process.exitCode = code;
}
