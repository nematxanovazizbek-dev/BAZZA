const fs = require('fs');
const path = require('path');

let indexHtml = fs.readFileSync('admin/index.html', 'utf8');
const logoB64 = 'data:image/png;base64,' + fs.readFileSync('admin/icons/logo-shaffof.png').toString('base64');

const cssFiles = ['main.css', 'components.css', 'pos.css', 'print.css', 'auth.css', 'notifications.css', 'redesign-v22.css'];
let combinedCss = '';
for (const file of cssFiles) {
    const cssPath = path.join('admin/css', file);
    if (fs.existsSync(cssPath)) {
        combinedCss += '\n/* --- ' + file + ' --- */\n' + fs.readFileSync(cssPath, 'utf8');
    }
}

indexHtml = indexHtml.replace(/<link\s+rel="stylesheet"\s+href="css\/[^"]+">/g, '');
indexHtml = indexHtml.replace('</head>', '<style>\n' + combinedCss + '\n</style>\n</head>');

const jsFiles = [
    'chart.umd.min.js',
    'supabase.min.js',
    'i18n.js',
    'supabase.js',
    'utils.js',
    'store.js',
    'cloud-sync.js',
    'auth.js',
    'notifications.js',
    'modules/dashboard.js',
    'modules/products.js',
    'modules/pos.js',
    'modules/sales.js',
    'modules/customers.js',
    'modules/debts.js',
    'modules/returns.js',
    'modules/suppliers.js',
    'modules/expenses.js',
    'modules/reports.js',
    'modules/settings.js',
    'app.js'
];

let combinedJs = '\nwindow.print = function() {\n  var pr = document.body.classList.contains("printing-report") ? document.getElementById("reportsView") : (document.getElementById("printReceiptRoot") || document.getElementById("printableReceipt"));\n  var html = pr ? pr.outerHTML : document.body.innerHTML;\n  if (window.ReactNativeWebView) {\n    window.ReactNativeWebView.postMessage(JSON.stringify({ type: "PRINT", html: html }));\n  } else if (window.AndroidPrint) {\n    window.AndroidPrint.printPage();\n  }\n};\n';

for (const file of jsFiles) {
    const jsPath = path.join('admin/js', file);
    if (fs.existsSync(jsPath)) {
        combinedJs += '\n/* --- ' + file + ' --- */\n' + fs.readFileSync(jsPath, 'utf8') + '\n';
    }
}

indexHtml = indexHtml.replace(/<script\s+src="[^"]+"><\/script>/gi, '');
indexHtml = indexHtml.replace('</body>', () => '<script>\n' + combinedJs + '\n</script>\n</body>');
indexHtml = indexHtml.replace(/\.\/icons\/logo-shaffof\.png(\?v=[0-9.]+)?/g, logoB64);

if (!fs.existsSync('unversal-xarid-m-admin/src')) {
    fs.mkdirSync('unversal-xarid-m-admin/src', { recursive: true });
}

const fileContent = 'const ADMIN_HTML = ' + JSON.stringify(indexHtml) + ';\nmodule.exports = { ADMIN_HTML };\nmodule.exports.default = ADMIN_HTML;\n';
fs.writeFileSync('unversal-xarid-m-admin/src/adminHtml.js', fileContent, 'utf8');
console.log('Successfully generated unversal-xarid-m-admin/src/adminHtml.js! Size:', (fileContent.length / 1024).toFixed(1), 'KB');