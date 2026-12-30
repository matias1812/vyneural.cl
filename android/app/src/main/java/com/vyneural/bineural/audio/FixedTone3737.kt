package com.vyneural.bineural.audio

/** Exact low-level original stereo sine preset; ordinary frequencies keep their path. */
internal object FixedTone3737 {
    const val HZ = 3737.0
    const val DIFFERENCE_HZ = 4.0
    const val OUTPUT_SCALE = 0.10 // 0.60 PCM scale × 0.10 = max 0.06 FS
    fun isFixed(base: Double, beat: Double) = base == HZ && beat == DIFFERENCE_HZ
    fun isLegacy(base: Double, beat: Double) = base == HZ && beat == 0.0
    fun isProtected(base: Double, beat: Double) = isFixed(base, beat) || isLegacy(base, beat)
    fun gain(level: Double, fixed: Boolean) = if (fixed) level * OUTPUT_SCALE else level
    fun pcmSample(phase: Double, amplitude: Double): Short = (kotlin.math.sin(phase * 2.0 * Math.PI) * amplitude).toInt().toShort()
    fun wave(requested: String, fixed: Boolean) = if (fixed) "sine" else requested
    fun canStep(base: Double, beat: Double) = !isProtected(base, beat)
}
