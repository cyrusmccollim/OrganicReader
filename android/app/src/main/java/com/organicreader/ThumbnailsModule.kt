package com.organicreader

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.os.ParcelFileDescriptor
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil
import java.io.File
import java.util.concurrent.Executors

/** Draws the first page of a document, as it looks in its own format. */
class ThumbnailsModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val executor = Executors.newSingleThreadExecutor()

    override fun getName() = "Thumbnails"

    override fun invalidate() {
        executor.shutdown()
        super.invalidate()
    }

    /** Writes the first page of the document at `path` to `output`, as a JPEG. */
    @ReactMethod
    fun render(path: String, type: String, output: String, promise: Promise) {
        val document = File(path)
        if (type == "PDF") {
            save(output, promise) { drawPdf(document) }
        } else {
            UiThreadUtil.runOnUiThread {
                WebPageRenderer(reactApplicationContext, document, type, WIDTH) { page ->
                    save(output, promise) { page.getOrThrow() }
                }.start()
            }
        }
    }

    private fun save(output: String, promise: Promise, draw: () -> Bitmap) {
        if (executor.isShutdown) return
        executor.execute {
            try {
                val page = draw()
                File(output).outputStream().use {
                    page.compress(Bitmap.CompressFormat.JPEG, JPEG_QUALITY, it)
                }
                page.recycle()
                promise.resolve(null)
            } catch (e: Throwable) {
                promise.reject("THUMBNAIL_ERROR", e.message, e)
            }
        }
    }

    private fun drawPdf(document: File): Bitmap {
        val descriptor = ParcelFileDescriptor.open(document, ParcelFileDescriptor.MODE_READ_ONLY)
        return descriptor.use {
            PdfRenderer(it).use { pdf ->
                pdf.openPage(0).use { page ->
                    val height = WIDTH * page.height / page.width
                    val bitmap = Bitmap.createBitmap(
                        WIDTH,
                        height.coerceIn(1, WIDTH * 3),
                        Bitmap.Config.ARGB_8888,
                    )
                    bitmap.eraseColor(Color.WHITE) // PDF pages have no background
                    page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                    bitmap
                }
            }
        }
    }

    private companion object {
        const val WIDTH = 480
        const val JPEG_QUALITY = 90
    }
}
