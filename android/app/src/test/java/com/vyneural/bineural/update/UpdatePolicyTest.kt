package com.vyneural.bineural.update

import org.junit.Assert.*
import org.junit.Test

class UpdatePolicyTest {
    private val now = 1_800_000_000_000L
    private val installed = 107
    private val available = UpdatePolicy.StoreState(108, available = true, flexibleAllowed = true, downloaded = false, inProgress = false)
    private val ready = available.copy(downloaded = true, inProgress = false)

    @Test fun sideloadAndMissingStoreInformationCannotPrompt() {
        assertNull(UpdatePolicy.offer(false, installed, available))
        assertNull(UpdatePolicy.offer(false, installed, ready))
        assertNull(UpdatePolicy.offer(true, installed, available.copy(available = false)))
        assertNull(UpdatePolicy.offer(true, installed, available.copy(flexibleAllowed = false)))
        assertNull(UpdatePolicy.offer(true, installed, available.copy(versionCode = installed)))
        assertNull(UpdatePolicy.offer(true, installed, available.copy(versionCode = installed - 1)))
        assertNull(UpdatePolicy.offer(true, installed, available.copy(inProgress = true)))
        assertEquals(UpdatePolicy.Offer(UpdatePolicy.Stage.AVAILABLE, 108), UpdatePolicy.offer(true, installed, available))
    }

    @Test fun downloadedStateIsAuthoritativeAndNeverTriggersInstall() {
        assertEquals(UpdatePolicy.Offer(UpdatePolicy.Stage.READY, 108), UpdatePolicy.offer(true, installed, ready))
        assertEquals(UpdatePolicy.Offer(UpdatePolicy.Stage.READY, installed), UpdatePolicy.offer(true, installed, ready.copy(versionCode=0, available=false)))
        assertNull(UpdatePolicy.offer(true, installed, available.copy(available=false, inProgress=true)))
    }

    @Test fun foregroundIdleStoreChecksOnlyAndThrottledEvenAfterFailure() {
        val interval = UpdatePolicy.CHECK_INTERVAL_MS
        assertFalse(UpdatePolicy.mayCheck(false, true, true, now, 0, false))
        assertFalse(UpdatePolicy.mayCheck(true, false, true, now, 0, false))
        assertFalse(UpdatePolicy.mayCheck(true, true, false, now, 0, false))
        assertFalse(UpdatePolicy.mayCheck(true, true, false, now, 0, true, true))
        assertTrue(UpdatePolicy.mayCheck(true, true, true, now, 0, false))
        assertFalse(UpdatePolicy.mayCheck(true, true, true, now, now - interval + 1, false))
        assertTrue(UpdatePolicy.mayCheck(true, true, true, now, now - interval, false))
        assertFalse(UpdatePolicy.mayCheck(true, true, true, now, now + 1, false))
        assertFalse(UpdatePolicy.mayCheck(true, true, true, now, now - 1, true))
        assertTrue(UpdatePolicy.mayCheck(true, true, true, now, now - UpdatePolicy.PENDING_CHECK_INTERVAL_MS, true))
        assertTrue(UpdatePolicy.mayCheck(true, true, true, now, now - 1, true, true))
    }

    @Test fun installOrDownloadRequiresAnExplicitTapAndFreshMatchingIdleState() {
        for (stage in UpdatePolicy.Stage.entries) {
            val offer = UpdatePolicy.Offer(stage, 108)
            assertFalse(UpdatePolicy.mayAct(false, true, true, offer, offer))
            assertFalse(UpdatePolicy.mayAct(true, false, true, offer, offer))
            assertFalse(UpdatePolicy.mayAct(true, true, false, offer, offer))
            assertFalse(UpdatePolicy.mayAct(true, true, true, offer, null))
            assertFalse(UpdatePolicy.mayAct(true, true, true, offer, offer.copy(versionCode=109)))
            assertTrue(UpdatePolicy.mayAct(true, true, true, offer, offer))
        }
    }

    @Test fun laterAndAutoHideUseStageSpecificCooldown() {
        val offer = UpdatePolicy.Offer(UpdatePolicy.Stage.AVAILABLE, 108)
        val readyOffer = UpdatePolicy.Offer(UpdatePolicy.Stage.READY, 108)
        assertTrue(UpdatePolicy.mayShow(offer, now, 0, 0))
        assertFalse(UpdatePolicy.mayShow(offer, now + UpdatePolicy.OFFER_COOLDOWN_MS - 1, 108, now))
        assertTrue(UpdatePolicy.mayShow(offer, now + UpdatePolicy.OFFER_COOLDOWN_MS, 108, now))
        assertFalse(UpdatePolicy.mayShow(offer, now - 1, 108, now))
        assertTrue(UpdatePolicy.mayShow(offer.copy(versionCode=109), now, 108, now))
        assertFalse(UpdatePolicy.mayShow(readyOffer, now + UpdatePolicy.READY_COOLDOWN_MS - 1, 108, now))
        assertTrue(UpdatePolicy.mayShow(readyOffer, now + UpdatePolicy.READY_COOLDOWN_MS, 108, now))
    }
}
