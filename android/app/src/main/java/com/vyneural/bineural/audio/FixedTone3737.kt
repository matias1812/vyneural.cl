package com.vyneural.bineural.audio

/** Exact original diotic sine preset; ordinary frequencies keep their path. */
internal object FixedTone3737 {
    const val HZ = 3737.0
    const val OUTPUT_SCALE = 0.10 // 0.60 PCM scale × 0.10 = max 0.06 FS
    fun isFixed(base: Double, beat: Double) = base == HZ && beat == 0.0
    fun gain(level: Double, fixed: Boolean) = if (fixed) level * OUTPUT_SCALE else level
    fun wave(requested: String, fixed: Boolean) = if (fixed) "sine" else requested
    fun canStep(base: Double, beat: Double) = !isFixed(base, beat)
}
