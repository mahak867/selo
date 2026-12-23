/*
 * Prints the SQL that adds the synthetic archive pages to the log. It connects to nothing.
 *   node ledger/seed.js 2019-12-31    pages scanned up to that day
 *   node ledger/seed.js               every page; pages already stored are skipped
 * Seed in two steps on two days if you want the witness to see the log grow.
 */
'use strict';
const { archivePages } = require('./log.js');

function seedSql(data, untilDay) {
  const values = archivePages(data, untilDay).map((page, i) => '  (' + i + ", '" + page.replace(/'/g, "''") + "')");
  return 'insert into seal_pages (idx, page)\nselect idx, page from (values\n' + values.join(',\n') +
    '\n) as p(idx, page)\nwhere idx >= (select count(*) from seal_pages)\norder by idx;\n';
}

module.exports = { seedSql };
if (require.main === module) process.stdout.write(seedSql(require('../data.js'), process.argv[2]));
