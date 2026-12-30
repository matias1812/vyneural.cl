package com.vyneural.bineural.audio

import org.junit.Assert.*
import org.junit.Test

class FixedTone3737Test {
    @Test fun exactTupleOnly() {
        assertTrue(FixedTone3737.isFixed(3737.0, 4.0))
        assertFalse(FixedTone3737.isFixed(3737.0, 0.0))
        assertTrue(FixedTone3737.isLegacy(3737.0, 0.0))
        assertTrue(FixedTone3737.isProtected(3737.0, 0.0))
        assertFalse(FixedTone3737.isFixed(3737.0, 1.0))
        assertFalse(FixedTone3737.isFixed(3736.9, 0.0))
    }
    @Test fun cappedAndOrdinaryGain() {
        assertEquals(0.1, FixedTone3737.gain(1.0, true), 0.00001)
        assertEquals(0.0, FixedTone3737.gain(0.0, true), 0.0)
        assertEquals(0.6, FixedTone3737.gain(0.6, false), 0.0)
    }
    @Test fun fixedSineAndLockScreenSkip() {
        assertEquals("sine", FixedTone3737.wave("square", true))
        assertEquals("square", FixedTone3737.wave("square", false))
        assertFalse(FixedTone3737.canStep(3737.0, 4.0))
        assertFalse(FixedTone3737.canStep(3737.0, 0.0))
        assertTrue(FixedTone3737.canStep(220.0, 6.0))
    }
    @Test fun actualStereoPcmAtMaximumGain() {
        val sr = 48000
        val amplitude = FixedTone3737.gain(1.0, true) * 32767 * 0.6
        val left = DoubleArray(sr) { FixedTone3737.pcmSample(it * 3737.0 / sr % 1.0, amplitude).toDouble() / 32767 }
        val right = DoubleArray(sr) { FixedTone3737.pcmSample(it * 3741.0 / sr % 1.0, amplitude).toDouble() / 32767 }
        fun energy(samples: DoubleArray, hz: Int): Double {
            var re = 0.0; var im = 0.0
            for (i in samples.indices) {
                val phase = 2 * Math.PI * hz * i / sr
                re += samples[i] * kotlin.math.cos(phase)
                im += samples[i] * kotlin.math.sin(phase)
            }
            return kotlin.math.sqrt(re * re + im * im) * 2 / sr
        }
        assertTrue(left.maxOf { kotlin.math.abs(it) } <= .06)
        assertTrue(right.maxOf { kotlin.math.abs(it) } <= .06)
        assertTrue(energy(left,3737) > .05 && energy(right,3741) > .05)
        assertTrue(energy(left,3741) < .0001 && energy(right,3737) < .0001)
        assertEquals(0.toShort(), FixedTone3737.pcmSample(.25,0.0))
    }
}
