package com.organicreader

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import com.k2fsa.sherpa.onnx.GenerationConfig
import com.k2fsa.sherpa.onnx.OfflineTts
import com.k2fsa.sherpa.onnx.OfflineTtsConfig
import com.k2fsa.sherpa.onnx.OfflineTtsModelConfig
import com.k2fsa.sherpa.onnx.OfflineTtsSupertonicModelConfig
import com.k2fsa.sherpa.onnx.OfflineTtsVitsModelConfig
import java.util.concurrent.Executors

/** Turns text into WAV files with a sherpa-onnx voice model. */
class SpeechEngineModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    // One thread, so that a model is never released while it is speaking.
    private val executor = Executors.newSingleThreadExecutor()
    private var engine: OfflineTts? = null

    override fun getName() = "SpeechEngine"

    override fun invalidate() {
        executor.execute(::releaseEngine)
        executor.shutdown()
        super.invalidate()
    }

    /** Replaces the loaded model. A damaged file aborts the whole app. */
    @ReactMethod
    fun load(type: String, directory: String, espeakDirectory: String, promise: Promise) =
        run(promise, "LOAD_ERROR") {
            releaseEngine() // first, because two models may not fit in memory
            engine = OfflineTts(
                config = when (type) {
                    "supertonic" -> supertonic(directory)
                    "piper" -> piper(directory, espeakDirectory)
                    "melo" -> melo(directory)
                    else -> throw IllegalArgumentException("Unknown model type: $type")
                },
            )
            null
        }

    /** Writes `text`, spoken at normal speed, to `path` and returns the path. */
    @ReactMethod
    fun synthesize(text: String, path: String, voice: ReadableMap, promise: Promise) =
        run(promise, "SYNTHESIS_ERROR") {
            val loaded = checkNotNull(engine) { "No voice is loaded" }
            val audio = loaded.generateWithConfig(
                text,
                GenerationConfig(
                    sid = voice.getInt("speakerId"),
                    numSteps = SUPERTONIC_STEPS,
                    extra = mapOf("lang" to voice.getString("langCode")!!),
                ),
            )
            check(audio.samples.isNotEmpty()) { "The voice produced no sound" }
            check(audio.save(path)) { "Could not write $path" }
            path
        }

    private fun run(promise: Promise, errorCode: String, task: () -> Any?) {
        executor.execute {
            try {
                promise.resolve(task())
            } catch (e: Throwable) {
                promise.reject(errorCode, e.message, e)
            }
        }
    }

    private fun releaseEngine() {
        engine?.release()
        engine = null
    }

    private fun supertonic(directory: String) = OfflineTtsConfig(
        model = OfflineTtsModelConfig(
            supertonic = OfflineTtsSupertonicModelConfig(
                durationPredictor = "$directory/duration_predictor.int8.onnx",
                textEncoder = "$directory/text_encoder.int8.onnx",
                vectorEstimator = "$directory/vector_estimator.int8.onnx",
                vocoder = "$directory/vocoder.int8.onnx",
                ttsJson = "$directory/tts.json",
                unicodeIndexer = "$directory/unicode_indexer.bin",
                voiceStyle = "$directory/voice.bin",
            ),
            numThreads = THREADS,
        ),
    )

    private fun piper(directory: String, espeakDirectory: String) = OfflineTtsConfig(
        model = OfflineTtsModelConfig(
            vits = OfflineTtsVitsModelConfig(
                model = "$directory/model.onnx",
                tokens = "$directory/tokens.txt",
                dataDir = espeakDirectory,
            ),
            numThreads = THREADS,
        ),
    )

    private fun melo(directory: String) = OfflineTtsConfig(
        model = OfflineTtsModelConfig(
            vits = OfflineTtsVitsModelConfig(
                model = "$directory/model.onnx",
                tokens = "$directory/tokens.txt",
                lexicon = "$directory/lexicon.txt",
            ),
            numThreads = THREADS,
        ),
        // Without these it leaves numbers out.
        ruleFsts = listOf("phone", "date", "number", "new_heteronym")
            .joinToString(",") { "$directory/$it.fst" },
    )

    private companion object {
        /** More were slower on a phone: they spill onto its slow cores. */
        const val THREADS = 2

        /** Quality against speed. Other kinds of model ignore it. */
        const val SUPERTONIC_STEPS = 8
    }
}
