/*
 * Signed cookies. Three can exist: the visitor's workspace, and one officer in each of two seats.
 * This is a demo sign-in without passwords: anyone may sit down as any demo officer. What it does
 * guarantee is that nobody can edit a cookie, or a request, to act as an officer who has not signed in.
 */
'use strict';
const { createHmac, timingSafeEqual } = require('node:crypto');

const WORKSPACE = 'selo_workspace';
const officerCookie = (seat) => 'selo_officer_' + seat;

const secret = () => {
  const s = process.env.SESSION_SECRET || '';
  return s.length >= 32 ? s : null; // a short secret could be guessed, so it counts as missing
};

const hmac = (text) => createHmac('sha256', secret()).update(text).digest('base64url');

// The cookie's name is signed too, so one kind of cookie cannot be passed off as another.
function sign(name, data) {
  const body = Buffer.from(JSON.stringify(data)).toString('base64url');
  return body + '.' + hmac(name + '.' + body);
}

function read(req, name, now = Date.now()) {
  const pair = String(req.headers.cookie || '').split(/; */).find((c) => c.startsWith(name + '='));
  const [body, mark, extra] = pair ? pair.slice(name.length + 1).split('.') : [];
  if (!body || !mark || extra !== undefined) return null;
  const want = Buffer.from(hmac(name + '.' + body)), got = Buffer.from(mark);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  const data = JSON.parse(Buffer.from(body, 'base64url')); // safe: only we could have signed it
  return data.until > now ? data : null;
}

const FLAGS = 'Path=/api/desk; HttpOnly; Secure; SameSite=Strict';
const setCookie = (name, data) => `${name}=${sign(name, data)}; ${FLAGS}; Max-Age=${Math.floor((data.until - Date.now()) / 1000)}`;
const clearCookie = (name) => `${name}=; ${FLAGS}; Max-Age=0`;

// Lets the database count demos per address without storing the address.
const visitor = (address) => hmac('visitor.' + address).slice(0, 22);

module.exports = { WORKSPACE, officerCookie, secret, sign, read, setCookie, clearCookie, visitor };
