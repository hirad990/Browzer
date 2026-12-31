package com.glide.browzer

import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.view.inputmethod.EditorInfo
import android.webkit.CookieManager
import android.webkit.DownloadListener
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.ProgressBar
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONArray
import org.json.JSONObject
import java.net.URLEncoder
import java.util.LinkedHashMap

class MainActivity : AppCompatActivity() {
    private data class Tab(val id: Int, val view: WebView)
    private val tabs = LinkedHashMap<Int, Tab>()
    private var nextTabId = 1
    private var activeTabId = 0
    private lateinit var container: FrameLayout
    private lateinit var address: EditText
    private lateinit var progress: ProgressBar
    private val prefs by lazy { getSharedPreferences("browzer-data", Context.MODE_PRIVATE) }
    private val active: WebView? get() = tabs[activeTabId]?.view

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        container = findViewById(R.id.browserContainer)
        address = findViewById(R.id.addressBar)
        progress = findViewById(R.id.progressBar)

        findViewById<ImageButton>(R.id.backButton).setOnClickListener { active?.let { if (it.canGoBack()) it.goBack() } }
        findViewById<ImageButton>(R.id.forwardButton).setOnClickListener { active?.let { if (it.canGoForward()) it.goForward() } }
        findViewById<ImageButton>(R.id.reloadButton).setOnClickListener { active?.reload() }
        findViewById<ImageButton>(R.id.goButton).setOnClickListener { navigate(address.text.toString()) }
        findViewById<ImageButton>(R.id.newTabButton).setOnClickListener { createTab() }
        findViewById<ImageButton>(R.id.tabsButton).setOnClickListener { showTabs() }
        findViewById<ImageButton>(R.id.bookmarkButton).setOnClickListener { saveBookmark() }
        findViewById<ImageButton>(R.id.libraryButton).setOnClickListener { showLibrary() }
        address.setOnEditorActionListener { _, action, _ ->
            if (action == EditorInfo.IME_ACTION_GO || action == EditorInfo.IME_ACTION_DONE) {
                navigate(address.text.toString()); true
            } else false
        }
        createTab("https://www.google.com")
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun createTab(initialUrl: String = "https://www.google.com") {
        val web = WebView(this)
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            javaScriptCanOpenWindowsAutomatically = false
            setSupportMultipleWindows(false)
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
            safeBrowsingEnabled = true
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val scheme = request?.url?.scheme ?: return true
                return scheme != "https" && scheme != "http"
            }
            override fun onPageFinished(view: WebView?, url: String?) {
                if (tabs[activeTabId]?.view === view) address.setText(url.orEmpty())
                url?.let { addHistory(view?.title ?: it, it) }
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, value: Int) {
                if (tabs[activeTabId]?.view === view) {
                    progress.progress = value
                    progress.visibility = if (value in 1..99) ProgressBar.VISIBLE else ProgressBar.GONE
                }
            }
        }
        web.setDownloadListener(DownloadListener { url, userAgent, contentDisposition, mimeType, _ ->
            try {
                val request = DownloadManager.Request(Uri.parse(url))
                    .setMimeType(mimeType)
                    .addRequestHeader("User-Agent", userAgent)
                    .addRequestHeader("Cookie", CookieManager.getInstance().getCookie(url) ?: "")
                    .setTitle(android.webkit.URLUtil.guessFileName(url, contentDisposition, mimeType))
                    .setDescription("Downloading with Browzer")
                    .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                    .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS,
                        android.webkit.URLUtil.guessFileName(url, contentDisposition, mimeType))
                (getSystemService(DOWNLOAD_SERVICE) as DownloadManager).enqueue(request)
                Toast.makeText(this, "Download started", Toast.LENGTH_SHORT).show()
            } catch (_: Exception) { Toast.makeText(this, "Download could not start", Toast.LENGTH_SHORT).show() }
        })
        val id = nextTabId++
        tabs[id] = Tab(id, web)
        container.addView(web, FrameLayout.LayoutParams(-1, -1))
        activateTab(id)
        web.loadUrl(initialUrl)
    }

    private fun activateTab(id: Int) {
        if (!tabs.containsKey(id)) return
        activeTabId = id
        tabs.forEach { (tabId, tab) -> tab.view.visibility = if (tabId == id) android.view.View.VISIBLE else android.view.View.GONE }
        address.setText(active?.url ?: "")
    }

    private fun closeTab(id: Int) {
        val tab = tabs.remove(id) ?: return
        container.removeView(tab.view)
        tab.view.stopLoading()
        tab.view.destroy()
        if (tabs.isEmpty()) createTab()
        else if (activeTabId == id) activateTab(tabs.keys.last())
    }

    private fun showTabs() {
        val items = tabs.values.map { tab -> "${tab.view.title ?: "New tab"}\n${tab.view.url ?: ""}" }.toMutableList()
        val ids = tabs.keys.toList()
        val options = items.toMutableList().apply { add("＋  New tab") }
        AlertDialog.Builder(this).setTitle("Open tabs")
            .setItems(options.toTypedArray()) { _, which ->
                if (which == ids.size) createTab()
                else AlertDialog.Builder(this).setTitle(items[which])
                    .setItems(arrayOf("Switch to tab", "Close tab")) { _, action ->
                        if (action == 0) activateTab(ids[which]) else closeTab(ids[which])
                    }.show()
            }.setNegativeButton("Close", null).show()
    }

    private fun navigate(raw: String) {
        val value = raw.trim()
        if (value.isEmpty()) return
        val target = when {
            value.startsWith("https://", true) || value.startsWith("http://", true) -> value
            value.matches(Regex("^[\\w.-]+\\.[a-zA-Z]{2,}([/:?#].*)?$")) -> "https://$value"
            else -> "https://www.google.com/search?q=" + URLEncoder.encode(value, "UTF-8")
        }
        active?.loadUrl(target)
    }

    private fun saveBookmark() {
        val url = active?.url ?: return
        val title = active?.title ?: url
        val data = JSONArray(prefs.getString("bookmarks", "[]"))
        if ((0 until data.length()).any { data.optJSONObject(it)?.optString("url") == url }) {
            Toast.makeText(this, "Already bookmarked", Toast.LENGTH_SHORT).show(); return
        }
        data.put(JSONObject().put("title", title).put("url", url))
        prefs.edit().putString("bookmarks", data.toString()).apply()
        Toast.makeText(this, "Bookmark saved", Toast.LENGTH_SHORT).show()
    }

    private fun addHistory(title: String, url: String) {
        if (!url.startsWith("http")) return
        val data = JSONArray(prefs.getString("history", "[]"))
        if (data.length() > 0 && data.optJSONObject(data.length() - 1)?.optString("url") == url) return
        data.put(JSONObject().put("title", title).put("url", url).put("time", System.currentTimeMillis()))
        while (data.length() > 500) data.remove(0)
        prefs.edit().putString("history", data.toString()).apply()
    }

    private fun showLibrary() {
        val bookmarks = JSONArray(prefs.getString("bookmarks", "[]"))
        val history = JSONArray(prefs.getString("history", "[]"))
        val labels = arrayOf("Bookmarks (${bookmarks.length()})", "History (${history.length()})", "Downloads")
        AlertDialog.Builder(this).setTitle("Library").setItems(labels) { _, choice ->
            when (choice) {
                0 -> showSavedItems(bookmarks, true)
                1 -> showSavedItems(history, false)
                2 -> showDownloads()
            }
        }.setNeutralButton("Clear history") { _, _ -> prefs.edit().putString("history", "[]").apply() }.show()
    }

    private fun showDownloads() {
        val manager = getSystemService(DOWNLOAD_SERVICE) as DownloadManager
        val cursor = manager.query(DownloadManager.Query().setFilterByStatus(
            DownloadManager.STATUS_PENDING or DownloadManager.STATUS_RUNNING or
                DownloadManager.STATUS_PAUSED or DownloadManager.STATUS_SUCCESSFUL or
                DownloadManager.STATUS_FAILED
        ))
        val entries = mutableListOf<Triple<Long, String, Int>>()
        cursor.use {
            val idColumn = it.getColumnIndexOrThrow(DownloadManager.COLUMN_ID)
            val titleColumn = it.getColumnIndexOrThrow(DownloadManager.COLUMN_TITLE)
            val statusColumn = it.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS)
            while (it.moveToNext()) {
                entries.add(Triple(it.getLong(idColumn), it.getString(titleColumn) ?: "Download", it.getInt(statusColumn)))
            }
        }
        if (entries.isEmpty()) {
            AlertDialog.Builder(this).setTitle("Downloads").setMessage("No downloads yet.")
                .setPositiveButton("OK", null).show()
            return
        }
        val labels = entries.map { (_, title, status) ->
            val state = when (status) {
                DownloadManager.STATUS_SUCCESSFUL -> "Completed"
                DownloadManager.STATUS_FAILED -> "Failed"
                DownloadManager.STATUS_PAUSED -> "Paused"
                DownloadManager.STATUS_RUNNING -> "Downloading"
                else -> "Waiting"
            }
            "$title  ·  $state"
        }
        AlertDialog.Builder(this).setTitle("Downloads").setItems(labels.toTypedArray()) { _, index ->
            val (downloadId, title, status) = entries[index]
            if (status == DownloadManager.STATUS_SUCCESSFUL) {
                val uri = manager.getUriForDownloadedFile(downloadId)
                if (uri == null) {
                    Toast.makeText(this, "Downloaded file is unavailable", Toast.LENGTH_SHORT).show()
                } else {
                    try {
                        val mime = manager.getMimeTypeForDownloadedFile(downloadId) ?: "*/*"
                        startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, mime)
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
                    } catch (_: Exception) {
                        Toast.makeText(this, "No app can open this file", Toast.LENGTH_SHORT).show()
                    }
                }
            } else {
                AlertDialog.Builder(this).setTitle(title)
                    .setMessage("Remove this download from the download manager?")
                    .setNegativeButton("Keep", null)
                    .setPositiveButton("Remove") { _, _ -> manager.remove(downloadId); showDownloads() }
                    .show()
            }
        }.setNegativeButton("Close", null).show()
    }

    private fun showSavedItems(data: JSONArray, isBookmark: Boolean) {
        val labels = (0 until data.length()).map { data.optJSONObject(it)?.optString("title") ?: "Saved page" }
        AlertDialog.Builder(this).setTitle(if (isBookmark) "Bookmarks" else "History")
            .setItems(labels.toTypedArray()) { _, index ->
                val url = data.optJSONObject(index)?.optString("url") ?: return@setItems
                createTab(url)
            }.setNegativeButton("Close", null).show()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        outState.putInt("activeTabId", activeTabId)
        outState.putInt("nextTabId", nextTabId)
        super.onSaveInstanceState(outState)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (active?.canGoBack() == true) active?.goBack() else if (tabs.size > 1) closeTab(activeTabId) else super.onBackPressed()
    }

    override fun onDestroy() {
        tabs.values.forEach { it.view.stopLoading(); it.view.destroy() }
        tabs.clear()
        super.onDestroy()
    }
}