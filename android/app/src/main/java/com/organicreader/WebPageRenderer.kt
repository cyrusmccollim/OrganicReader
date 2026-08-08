package com.organicreader

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import java.io.File
import java.io.InputStream
import java.util.zip.ZipFile

/**
 * Lays out a document in an offscreen browser and draws its first page.
 * assets/thumbnail/index.html decides what that page is. It sees:
 *
 *   /thumbnail/…  the app's own assets
 *   /document     the document
 *   /entry/…      a file inside the document, when it is a zip (EPUB, DOCX)
 *
 * and nothing else: a document can't reach the network.
 */
class WebPageRenderer(
    private val context: Context,
    private val document: File,
    private val type: String,
    private val width: Int,
    private val onDone: (Result<Bitmap>) -> Unit,
) {
    private val main = Handler(Looper.getMainLooper())
    private val zip = lazy { ZipFile(document) }
    private var webView: WebView? = null

    /** Call on the main thread. */
    @SuppressLint("SetJavaScriptEnabled")
    fun start() {
        try {
            val density = context.resources.displayMetrics.density
            webView = WebView(context).apply {
                // Drawing to a bitmap isn't possible from a hardware layer.
                setLayerType(View.LAYER_TYPE_SOFTWARE, null)
                setBackgroundColor(Color.WHITE)
                settings.javaScriptEnabled = true
                settings.allowFileAccess = false
                settings.allowContentAccess = false
                settings.textZoom = 100 // whatever the system font size
                // For text whose font is unspecified or missing from Android, like Calibri.
                settings.standardFontFamily = if (type == "EPUB") "serif" else "sans-serif"
                webViewClient = Client()
                addJavascriptInterface(Host(), "Host")
                val viewWidth = (PAGE_WIDTH * density).toInt()
                val viewHeight = (PAGE_MAX_HEIGHT * density).toInt()
                measure(
                    View.MeasureSpec.makeMeasureSpec(viewWidth, View.MeasureSpec.EXACTLY),
                    View.MeasureSpec.makeMeasureSpec(viewHeight, View.MeasureSpec.EXACTLY),
                )
                layout(0, 0, viewWidth, viewHeight)
                loadUrl("$ORIGIN/thumbnail/index.html?$type")
            }
            main.postDelayed({ fail("Timed out") }, TIMEOUT_MS)
        } catch (e: Exception) { // e.g. WebView is being updated
            finish(Result.failure(e))
        }
    }

    private fun fail(reason: String) = finish(Result.failure(Exception(reason)))

    private fun finish(result: Result<Bitmap>) {
        main.removeCallbacksAndMessages(null)
        webView?.destroy()
        webView = null
        synchronized(zip) { if (zip.isInitialized()) zip.value.close() }
        onDone(result)
    }

    private fun draw(pageHeight: Double) {
        val view = webView ?: return
        val height = pageHeight.coerceIn(1.0, PAGE_MAX_HEIGHT.toDouble())
        val bitmap = Bitmap.createBitmap(
            width,
            (width * height / PAGE_WIDTH).toInt().coerceAtLeast(1),
            Bitmap.Config.ARGB_8888,
        )
        val canvas = Canvas(bitmap)
        val scale = width.toFloat() / view.width
        canvas.scale(scale, scale)
        view.draw(canvas)
        finish(Result.success(bitmap))
    }

    /** What index.html can call. Documents can't: their scripts never run. */
    private inner class Host {
        @JavascriptInterface
        fun ready(pageHeight: Double) {
            main.post {
                webView?.postVisualStateCallback(0, object : WebView.VisualStateCallback() {
                    override fun onComplete(requestId: Long) = draw(pageHeight)
                })
            }
        }

        @JavascriptInterface
        fun fail(reason: String) {
            main.post { if (webView != null) this@WebPageRenderer.fail(reason) }
        }
    }

    private inner class Client : WebViewClient() {
        override fun shouldInterceptRequest(
            view: WebView,
            request: WebResourceRequest,
        ): WebResourceResponse? {
            if (request.url.scheme == "blob" || request.url.scheme == "data") return null
            return try {
                open(request.url)?.let { WebResourceResponse(mimeType(request.url), null, it) }
            } catch (_: Exception) {
                null
            } ?: WebResourceResponse("text/plain", null, 404, "Not Found", emptyMap(), null)
        }

        // Without this, a renderer that runs out of memory takes the app with it.
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            if (webView != null) fail("The page could not be drawn")
            return true
        }
    }

    private fun open(url: Uri): InputStream? {
        val path = url.path ?: return null
        return when {
            url.host != Uri.parse(ORIGIN).host -> null
            path.startsWith("/thumbnail/") -> context.assets.open(path.drop(1))
            path == "/document" -> document.inputStream()
            path.startsWith("/entry/") -> openEntry(path.removePrefix("/entry/"))
                ?: openEntry(url.encodedPath!!.removePrefix("/entry/"))
            else -> null
        }
    }

    /** Read in full, because the zip may be closed while the browser still loads. */
    private fun openEntry(name: String): InputStream? = synchronized(zip) {
        val entry = zip.value.getEntry(name) ?: return null
        zip.value.getInputStream(entry).use { it.readBytes().inputStream() }
    }

    private fun mimeType(url: Uri) =
        when (url.lastPathSegment?.substringAfterLast('.')?.lowercase()) {
            "html", "htm" -> "text/html"
            "xhtml", "xml" -> "application/xhtml+xml"
            "js" -> "text/javascript"
            "css" -> "text/css"
            "svg" -> "image/svg+xml"
            "jpg", "jpeg" -> "image/jpeg"
            "png" -> "image/png"
            "gif" -> "image/gif"
            "webp" -> "image/webp"
            "ttf" -> "font/ttf"
            "otf" -> "font/otf"
            "woff" -> "font/woff"
            "woff2" -> "font/woff2"
            else -> "application/octet-stream"
        }

    private companion object {
        /** Never requested: every load is intercepted. */
        const val ORIGIN = "https://thumbnail.invalid"

        /** In CSS pixels: US Letter at 96 dpi. Matches index.html. */
        const val PAGE_WIDTH = 816

        /** Tall enough for a book cover. */
        const val PAGE_MAX_HEIGHT = 1400
        const val TIMEOUT_MS = 20_000L
    }
}
