package com.sawi

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import android.net.Uri
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.util.UUID
import java.util.concurrent.Executors

class SawiImageOrientationModule(
  reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  private val executor = Executors.newSingleThreadExecutor()

  override fun getName(): String = "SawiImageOrientation"

  private fun openUriStream(uriString: String): InputStream? {
    val uri = Uri.parse(uriString)
    val scheme = uri.scheme?.lowercase()
    return if (scheme == "content" || scheme == "file") {
      reactApplicationContext.contentResolver.openInputStream(uri)
    } else {
      File(uriString).takeIf { it.exists() }?.inputStream()
    }
  }

  private fun buildMatrixForExif(orientation: Int): Matrix? {
    val matrix = Matrix()
    when (orientation) {
      ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
      ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
      ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.postScale(-1f, 1f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.postScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> {
        matrix.postRotate(90f)
        matrix.postScale(-1f, 1f)
      }
      ExifInterface.ORIENTATION_TRANSVERSE -> {
        matrix.postRotate(270f)
        matrix.postScale(-1f, 1f)
      }
      else -> return null
    }
    return matrix
  }

  @ReactMethod
  fun normalizeOrientation(uriString: String?, promise: Promise) {
    if (uriString.isNullOrBlank()) {
      promise.resolve(uriString)
      return
    }
    executor.execute {
      try {
        val orientation = openUriStream(uriString)?.use { stream ->
          ExifInterface(stream).getAttributeInt(
            ExifInterface.TAG_ORIENTATION,
            ExifInterface.ORIENTATION_NORMAL,
          )
        } ?: ExifInterface.ORIENTATION_NORMAL

        val matrix = buildMatrixForExif(orientation)
        if (matrix == null) {
          promise.resolve(uriString)
          return@execute
        }

        val originalBitmap = openUriStream(uriString)?.use { stream ->
          BitmapFactory.decodeStream(stream)
        }
        if (originalBitmap == null) {
          promise.resolve(uriString)
          return@execute
        }

        val rotatedBitmap = Bitmap.createBitmap(
          originalBitmap,
          0,
          0,
          originalBitmap.width,
          originalBitmap.height,
          matrix,
          true,
        )
        if (rotatedBitmap !== originalBitmap) {
          originalBitmap.recycle()
        }

        val outFile = File(
          reactApplicationContext.cacheDir,
          "oriented-${UUID.randomUUID()}.jpg",
        )
        FileOutputStream(outFile).use { fos ->
          rotatedBitmap.compress(Bitmap.CompressFormat.JPEG, 92, fos)
        }
        rotatedBitmap.recycle()

        promise.resolve(Uri.fromFile(outFile).toString())
      } catch (_: Throwable) {
        promise.resolve(uriString)
      }
    }
  }
}

class SawiImageOrientationPackage : ReactPackage {
  override fun createNativeModules(
    reactContext: ReactApplicationContext,
  ): List<NativeModule> = listOf(SawiImageOrientationModule(reactContext))

  override fun createViewManagers(
    reactContext: ReactApplicationContext,
  ): List<ViewManager<*, *>> = emptyList()
}
