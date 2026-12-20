const fs = require('fs');
const path = require('path');

let indexHtml = fs.readFileSync('admin/index.html', 'utf8');

// Read all CSS files
const cssFiles = ['main.css', 'components.css', 'pos.css', 'print.css'];
let combinedCss = '';
for (const file of cssFiles) {
    const cssPath = path.join('admin/css', file);
    if (fs.existsSync(cssPath)) {
        combinedCss += '\n/* --- ' + file + ' --- */\n' + fs.readFileSync(cssPath, 'utf8');
    }
}

// Remove CSS link tags and replace with inline style tag
indexHtml = indexHtml.replace(/<link\s+rel="stylesheet"\s+href="css\/[^"]+">/g, '');
indexHtml = indexHtml.replace('</head>', '<style>\n' + combinedCss + '\n</style>\n</head>');

// Read all JS files in correct dependency order
const jsFiles = [
    'chart.umd.min.js',
    'utils.js',
    'store.js',
    'modules/products.js',
    'modules/sales.js',
    'modules/customers.js',
    'modules/suppliers.js',
    'modules/expenses.js',
    'modules/reports.js',
    'modules/settings.js',
    'modules/pos.js',
    'modules/dashboard.js',
    'app.js'
];

let combinedJs = '';
// Add print bridge override
combinedJs += '\nwindow.print = function() {\n  var pr = document.getElementById("printReceiptRoot") || document.getElementById("printableReceipt");\n  var html = pr ? pr.outerHTML : document.body.innerHTML;\n  if (window.ReactNativeWebView) {\n    window.ReactNativeWebView.postMessage(JSON.stringify({ type: "PRINT", html: html }));\n  } else if (window.AndroidPrint) {\n    window.AndroidPrint.print(html);\n  }\n};\n';

for (const file of jsFiles) {
    const jsPath = path.join('admin/js', file);
    if (fs.existsSync(jsPath)) {
        combinedJs += '\n/* --- ' + file + ' --- */\n' + fs.readFileSync(jsPath, 'utf8') + '\n';
    }
}

// Remove script tags with src
indexHtml = indexHtml.replace(/<script\b[^>]*\bsrc=[^>]*>[\s\S]*?<\/script>/gi, '');
indexHtml = indexHtml.replace('</body>', '<script>\n' + combinedJs + '\n</script>\n</body>');

// Ensure directories exist
if (!fs.existsSync('unversal-xarid-m-admin/src')) {
    fs.mkdirSync('unversal-xarid-m-admin/src', { recursive: true });
}
if (!fs.existsSync('unversal-xarid-m-admin/android/app/src/main/assets')) {
    fs.mkdirSync('unversal-xarid-m-admin/android/app/src/main/assets', { recursive: true });
}

// Export as both CommonJS and ES module compatible
const fileContent = 'const ADMIN_HTML = ' + JSON.stringify(indexHtml) + ';\nmodule.exports = { ADMIN_HTML };\nmodule.exports.default = ADMIN_HTML;\n';
fs.writeFileSync('unversal-xarid-m-admin/src/adminHtml.js', fileContent, 'utf8');

console.log('Successfully generated unversal-xarid-m-admin/src/adminHtml.js! Size:', (fileContent.length / 1024).toFixed(1), 'KB');
