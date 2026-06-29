const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else {
      if (file.endsWith('page.tsx')) {
        results.push(file);
      }
    }
  });
  return results;
}

const files = walk(path.join(__dirname, 'app', '[locale]'));

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // Regex to match the standard download block variations.
  // We want to capture the URL variable name and the download filename assignment.
  // Pattern 1:
  // const a = document.createElement('a');
  // a.href = url;
  // a.download = ...;
  // document.body.appendChild(a);
  // a.click();
  // ...
  
  // We can just replace all a.click() with a custom event dispatch.
  // But we need to prevent revokeObjectURL from running immediately.
  // We can comment out a.click() and revokeObjectURL.
  // And insert the event dispatch right before a.click().
  
  // Replace a.click(); with window.dispatchEvent(...)
  // We can just use a.href and a.download since `a` is already created and populated!
  
  const clickRegex = /a\.click\(\);/g;
  if (clickRegex.test(content)) {
    content = content.replace(/a\.click\(\);/g, `window.dispatchEvent(new CustomEvent('showDownloadReady', { detail: { url: a.href, filename: a.download } }));`);
    
    // We must also remove or comment out revokeObjectURL so the link stays valid
    content = content.replace(/window\.URL\.revokeObjectURL\([^)]+\);/g, `// URL revocation handled by modal`);
    content = content.replace(/URL\.revokeObjectURL\([^)]+\);/g, `// URL revocation handled by modal`);
    
    // Remove document.body.appendChild and a.remove() to clean up DOM pollution
    content = content.replace(/document\.body\.appendChild\(a\);/g, `// document.body.appendChild(a);`);
    content = content.replace(/a\.remove\(\);/g, `// a.remove();`);
    
    if (content !== originalContent) {
      fs.writeFileSync(file, content, 'utf8');
      console.log(`Updated ${file}`);
    }
  }
});
