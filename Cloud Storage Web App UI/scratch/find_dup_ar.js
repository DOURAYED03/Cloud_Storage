// find_dup_ar.js
const fs = require('fs');
const path = 'c:/xampp/htdocs/drive/Cloud Storage Web App UI/src/app/context/LanguageContext.tsx';
const content = fs.readFileSync(path, 'utf8');
// Extract Arabic block between 'ar: {' and the matching closing '}';
const arStart = content.indexOf('ar: {');
if (arStart === -1) { console.error('Arabic block not found'); process.exit(1); }
let braceCount = 0;
let i = arStart;
while (i < content.length) {
  const ch = content[i];
  if (ch === '{') braceCount++;
  else if (ch === '}') {
    braceCount--;
    if (braceCount === 0) { break; }
  }
  i++;
}
const arBlock = content.substring(arStart, i+1);
const lines = arBlock.split(/\r?\n/);
const keyCounts = {};
lines.forEach(line => {
  const match = line.match(/^[ \t]*('?"?[a-zA-Z0-9_.]+'?"?)\s*:/);
  if (match) {
    const key = match[1].replace(/^['"]|['"]$/g, '');
    keyCounts[key] = (keyCounts[key] || 0) + 1;
  }
});
const duplicates = Object.entries(keyCounts).filter(([k, c]) => c > 1);
if (duplicates.length === 0) {
  console.log('No duplicate keys found in Arabic block');
} else {
  console.log('Duplicate keys:');
  duplicates.forEach(([k,c]) => console.log(k, c));
}
