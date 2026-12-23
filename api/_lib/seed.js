/*
 * The rows a new visitor starts with. The people and notices are the synthetic ones in data.js.
 * Risk, verdict and findings are not written anywhere: the rules in engine.js work them out here.
 */
'use strict';
const data = require('../../data.js');
const Selo = require('../../engine.js');

const seed = JSON.stringify({
  officers: data.officers,
  parcels: data.watchlist.flatMap((owner) => owner.parcels.map((p) => ({ ...p, owner_name: owner.name }))),
  notices: data.notices.map((n) => ({ ...n, mutation_no: n.mutationNo, posted_on: n.postedOn, hearing_on: n.hearingOn })),
  cases: Selo.deskQueue(data).map((q) => ({
    mutation_no: q.mutationNo, deed_id: q.deedId, risk: q.risk, verdict: q.verdict,
    findings: q.result.findings.map((f) => ({ id: f.id, check: f.check, severity: f.severity, title: f.title }))
  }))
});

module.exports = seed;
