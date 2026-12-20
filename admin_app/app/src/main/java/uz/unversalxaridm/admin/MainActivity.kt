package uz.unversalxaridm.admin

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.DownloadManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.graphics.Color
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.print.PrintAttributes
import android.print.PrintManager
import android.view.Gravity
import android.view.View
import android.webkit.*
import android.widget.FrameLayout
import android.widget.ProgressBar
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var progressBar: ProgressBar
    private var filePathCallback: ValueCallback<Array<Uri>>? = null

    private val fileChooserLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            val data = result.data
            val results = if (data == null || data.data == null) {
                if (data?.clipData != null) {
                    val count = data.clipData!!.itemCount
                    Array(count) { i -> data.clipData!!.getItemAt(i).uri }
                } else null
            } else {
                arrayOf(data.data!!)
            }
            filePathCallback?.onReceiveValue(results)
        } else {
            filePathCallback?.onReceiveValue(null)
        }
        filePathCallback = null
    }

    private val permissionLauncher = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        // Permissions handled
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        // 1. Enable edge-to-edge layout with full system bar insets dispatch
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = Color.WHITE
        window.navigationBarColor = Color.WHITE

        val insetsController = WindowCompat.getInsetsController(window, window.decorView)
        insetsController.isAppearanceLightStatusBars = true
        insetsController.isAppearanceLightNavigationBars = true

        val frameLayout = FrameLayout(this)
        frameLayout.setBackgroundColor(Color.WHITE)

        // Handle System Insets (Status Bar & Navigation Bar) so content never clashes with status bar clock/wifi/battery
        ViewCompat.setOnApplyWindowInsetsListener(frameLayout) { view, windowInsets ->
            val insets = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars())
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
            WindowInsetsCompat.CONSUMED
        }

        webView = WebView(this)
        webView.setBackgroundColor(Color.WHITE)
        frameLayout.addView(webView, FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT)
        
        progressBar = ProgressBar(this)
        val pbParams = FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT)
        pbParams.gravity = Gravity.CENTER
        frameLayout.addView(progressBar, pbParams)

        setContentView(frameLayout)
        
        requestPermissionsIfNeeded()
        setupWebView()
        
        // Handle Back button
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })

        // Load 100% locally from bundled APK assets (Works 100% offline!)
        webView.loadUrl("file:///android_asset/index.html")
    }

    private fun requestPermissionsIfNeeded() {
        val permissions = mutableListOf(
            Manifest.permission.INTERNET,
            Manifest.permission.ACCESS_NETWORK_STATE
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            permissions.add(Manifest.permission.READ_MEDIA_IMAGES)
        } else {
            permissions.add(Manifest.permission.READ_EXTERNAL_STORAGE)
            permissions.add(Manifest.permission.WRITE_EXTERNAL_STORAGE)
        }

        val needed = permissions.filter {
            ContextCompat.checkSelfPermission(this, it) != PackageManager.PERMISSION_GRANTED
        }
        if (needed.isNotEmpty()) {
            permissionLauncher.launch(needed.toTypedArray())
        }
    }

    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    private fun setupWebView() {
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            useWideViewPort = true
            loadWithOverviewMode = true
            setSupportZoom(true)
            builtInZoomControls = true
            displayZoomControls = false
            allowFileAccess = true
            allowContentAccess = true
            cacheMode = WebSettings.LOAD_DEFAULT
        }

        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    if (url.contains("t.me") || url.contains("telegram.me")) {
                        try {
                            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                            return true
                        } catch (e: Exception) {}
                    }
                    return false
                }
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                    return true
                } catch (e: Exception) {
                    return true
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                progressBar.visibility = View.GONE
                // Enable native printing hook
                val js = "javascript:(function() { " +
                        "window.print = function() { AndroidPrint.printPage(); };" +
                        "})()"
                view?.evaluateJavascript(js, null)
            }

            override fun onReceivedError(view: WebView?, request: WebResourceRequest?, error: WebResourceError?) {
                super.onReceivedError(view, request, error)
                // In offline mode, asset resources load locally. If external optional assets fail, do not block app.
                progressBar.visibility = View.GONE
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback

                val intent = fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                }
                
                try {
                    fileChooserLauncher.launch(intent)
                } catch (e: Exception) {
                    this@MainActivity.filePathCallback = null
                    return false
                }
                return true
            }
        }

        // Register Native JavaScript Bridges
        webView.addJavascriptInterface(AndroidStorageBridge(this), "AndroidBridge")
        webView.addJavascriptInterface(PrintInterface(this, webView), "AndroidPrint")

        webView.setDownloadListener { url, userAgent, contentDisposition, mimetype, contentLength ->
            try {
                val request = DownloadManager.Request(Uri.parse(url))
                request.setMimeType(mimetype)
                val cookies = CookieManager.getInstance().getCookie(url)
                request.addRequestHeader("cookie", cookies)
                request.addRequestHeader("User-Agent", userAgent)
                request.setDescription("Fayl yuklab olinmoqda...")
                request.setTitle(URLUtil.guessFileName(url, contentDisposition, mimetype))
                request.allowScanningByMediaScanner()
                request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                request.setDestinationInExternalPublicDir(
                    Environment.DIRECTORY_DOWNLOADS,
                    URLUtil.guessFileName(url, contentDisposition, mimetype)
                )
                val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
                dm.enqueue(request)
                Toast.makeText(applicationContext, "Fayl yuklab olinmoqda...", Toast.LENGTH_SHORT).show()
            } catch (e: Exception) {
                Toast.makeText(applicationContext, "Yuklab olishda xatolik: ${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    class BazzaDbHelper(context: Context) : SQLiteOpenHelper(context, "bazza_admin_local.db", null, 1) {
        override fun onCreate(db: SQLiteDatabase) {
            db.execSQL("CREATE TABLE IF NOT EXISTS store_kv (key TEXT PRIMARY KEY, val TEXT, updated_at INTEGER)")
            db.execSQL("CREATE TABLE IF NOT EXISTS sequence_counters (name TEXT PRIMARY KEY, val INTEGER)")
            db.execSQL("INSERT OR IGNORE INTO sequence_counters (name, val) VALUES ('receipt_sequence', 0)")
        }

        override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {}

        fun put(key: String, value: String) {
            try {
                val cv = ContentValues().apply {
                    put("key", key)
                    put("val", value)
                    put("updated_at", System.currentTimeMillis())
                }
                writableDatabase.insertWithOnConflict("store_kv", null, cv, SQLiteDatabase.CONFLICT_REPLACE)
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }

        fun get(key: String): String? {
            return try {
                val cursor = readableDatabase.rawQuery("SELECT val FROM store_kv WHERE key = ?", arrayOf(key))
                cursor.use {
                    if (it.moveToFirst()) it.getString(0) else null
                }
            } catch (e: Exception) {
                null
            }
        }

        fun getReceiptCounter(): Long {
            return try {
                val cursor = readableDatabase.rawQuery("SELECT val FROM sequence_counters WHERE name = 'receipt_sequence'", null)
                cursor.use {
                    if (it.moveToFirst()) it.getLong(0) else 0L
                }
            } catch (e: Exception) {
                0L
            }
        }

        fun setReceiptCounterIfHigher(value: Long): Long {
            return try {
                val db = writableDatabase
                db.beginTransaction()
                try {
                    val current = getReceiptCounter()
                    val target = if (value > current) value else current
                    val cv = ContentValues().apply {
                        put("name", "receipt_sequence")
                        put("val", target)
                    }
                    db.insertWithOnConflict("sequence_counters", null, cv, SQLiteDatabase.CONFLICT_REPLACE)
                    db.setTransactionSuccessful()
                    target
                } finally {
                    db.endTransaction()
                }
            } catch (e: Exception) {
                value
            }
        }

        fun getNextReceiptSequence(): Long {
            return try {
                val db = writableDatabase
                db.beginTransaction()
                var nextVal = 1L
                try {
                    val cursor = db.rawQuery("SELECT val FROM sequence_counters WHERE name = 'receipt_sequence'", null)
                    cursor.use {
                        if (it.moveToFirst()) {
                            nextVal = it.getLong(0) + 1
                        }
                    }
                    val cv = ContentValues().apply {
                        put("name", "receipt_sequence")
                        put("val", nextVal)
                    }
                    db.insertWithOnConflict("sequence_counters", null, cv, SQLiteDatabase.CONFLICT_REPLACE)
                    db.setTransactionSuccessful()
                } finally {
                    db.endTransaction()
                }
                nextVal
            } catch (e: Exception) {
                System.currentTimeMillis()
            }
        }
    }

    inner class AndroidStorageBridge(private val context: Context) {
        private val prefs = context.getSharedPreferences("bazza_offline_store", Context.MODE_PRIVATE)
        private val dbHelper = BazzaDbHelper(context)

        @JavascriptInterface
        fun saveData(key: String, data: String) {
            prefs.edit().putString(key, data).apply()
            dbHelper.put(key, data)
        }

        @JavascriptInterface
        fun getData(key: String): String? {
            val dbVal = dbHelper.get(key)
            if (dbVal != null) return dbVal
            val prefVal = prefs.getString(key, null)
            if (prefVal != null) {
                dbHelper.put(key, prefVal)
            }
            return prefVal
        }

        @JavascriptInterface
        fun getReceiptCounter(): Long {
            val dbCount = dbHelper.getReceiptCounter()
            val prefCount = prefs.getLong("receipt_counter", 0L)
            return maxOf(dbCount, prefCount)
        }

        @JavascriptInterface
        fun setReceiptCounter(counter: Long) {
            prefs.edit().putLong("receipt_counter", counter).apply()
            dbHelper.setReceiptCounterIfHigher(counter)
        }

        @JavascriptInterface
        fun getNextReceiptSequence(): Long {
            val next = dbHelper.getNextReceiptSequence()
            prefs.edit().putLong("receipt_counter", next).apply()
            return next
        }

        @JavascriptInterface
        fun isOnline(): Boolean {
            val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return false
            val network = cm.activeNetwork ?: return false
            val caps = cm.getNetworkCapabilities(network) ?: return false
            return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
        }
    }

    inner class PrintInterface(private val context: Context, private val webView: WebView) {
        @JavascriptInterface
        fun printPage() {
            runOnUiThread {
                val printManager = context.getSystemService(Context.PRINT_SERVICE) as PrintManager
                val printAdapter = webView.createPrintDocumentAdapter("BAZZA_Document")
                val jobName = "BAZZA_Print_Job_${System.currentTimeMillis()}"
                printManager.print(jobName, printAdapter, PrintAttributes.Builder().build())
            }
        }
    }
}
