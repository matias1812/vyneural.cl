package com.vyneural.bineural.update

import org.junit.Assert.*
import org.junit.Test

class UpdateStringsTest {
    @Test fun sixResolvedLanguagesHaveDistinctCompleteLabels() {
        val locales = listOf("es","en","pt","fr","de","it")
        val copies = locales.map { UpdateStrings.forLanguage(it) }
        assertEquals(locales.size, copies.map { it.availableTitle }.toSet().size)
        assertEquals(locales.size, copies.map { it.restart }.toSet().size)
        locales.forEach { assertTrue(UpdateStrings.supports(it)) }
        copies.forEach {
            assertTrue(listOf(it.availableTitle,it.availableBody,it.readyTitle,it.readyBody,it.later,it.update,it.restart).all { text -> text.isNotBlank() })
        }
        assertFalse(UpdateStrings.supports("xx"))
        assertFalse(UpdateStrings.supports(null))
        assertEquals(UpdateStrings.forLanguage("es"), UpdateStrings.forLanguage("xx"))
        assertEquals("Mais tarde", UpdateStrings.forLanguage("pt").later)
        assertEquals("Plus tard", UpdateStrings.forLanguage("fr").later)
        assertEquals("Später", UpdateStrings.forLanguage("de").later)
        assertEquals("Più tardi", UpdateStrings.forLanguage("it").later)
    }
}
