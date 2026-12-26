const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, '..', 'nodes', 'TimeMoat', 'timemoat.svg');
const destDir = path.join(__dirname, '..', 'dist', 'nodes', 'TimeMoat');
const dest = path.join(destDir, 'timemoat.svg');

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);
console.log(`Copied icon to ${dest}`);
