const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

// Find the duplicated closing tags
content = content.replace(/                  \)\}\n                <\/div>\n              \)\}\n                  \)\}\n                <\/div>\n              \)\}/g, 
`                  )}
                </div>
              )}`);

fs.writeFileSync('src/App.tsx', content);
