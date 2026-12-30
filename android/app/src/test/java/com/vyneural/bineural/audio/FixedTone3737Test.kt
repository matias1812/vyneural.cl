package com.vyneural.bineural.audio

import org.junit.Assert.*
import org.junit.Test

class FixedTone3737Test {
    @Test fun exactTupleOnly() {
        assertTrue(FixedTone3737.isFixed(3737.0, 0.0))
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
        assertFalse(FixedTone3737.canStep(3737.0, 0.0))
        assertTrue(FixedTone3737.canStep(220.0, 6.0))
    }
}
