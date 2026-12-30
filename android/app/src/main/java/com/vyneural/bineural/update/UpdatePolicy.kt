package com.vyneural.bineural.update

/** Pure policy shared by the real Play adapter and JVM tests. No timers or I/O. */
internal object UpdatePolicy {
    const val CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000L
    const val PENDING_CHECK_INTERVAL_MS = 30 * 1000L
    const val OFFER_COOLDOWN_MS = 24 * 60 * 60 * 1000L
    const val READY_COOLDOWN_MS = 60 * 60 * 1000L

    enum class Stage { AVAILABLE, READY }

    data class StoreState(
        val versionCode: Int,
        val available: Boolean,
        val flexibleAllowed: Boolean,
        val downloaded: Boolean,
        val inProgress: Boolean,
    )

    data class Offer(val stage: Stage, val versionCode: Int)

    fun mayCheck(
        playInstalled: Boolean, foreground: Boolean, idle: Boolean,
        now: Long, lastCheck: Long, pending: Boolean, downloadedSignal: Boolean = false,
    ): Boolean {
        if (!playInstalled || !foreground || !idle || now <= 0) return false
        if (downloadedSignal || lastCheck <= 0) return true
        val interval = if (pending) PENDING_CHECK_INTERVAL_MS else CHECK_INTERVAL_MS
        // Clock rollback is not grounds for repeated requests.
        return now >= lastCheck && now - lastCheck >= interval
    }

    fun offer(playInstalled: Boolean, installedVersion: Int, store: StoreState): Offer? {
        if (!playInstalled) return null
        // DOWNLOADED is authoritative, even if Play omits the available version.
        if (store.downloaded) return Offer(Stage.READY, maxOf(store.versionCode, installedVersion))
        if (store.available && store.flexibleAllowed && !store.inProgress && store.versionCode > installedVersion) {
            return Offer(Stage.AVAILABLE, store.versionCode)
        }
        return null
    }

    fun mayAct(userInitiated: Boolean, foreground: Boolean, idle: Boolean, selected: Offer, current: Offer?): Boolean =
        userInitiated && foreground && idle && selected == current

    fun mayShow(offer: Offer, now: Long, previousVersion: Int, previousTime: Long): Boolean {
        if (now <= 0) return false
        if (previousTime <= 0 || offer.versionCode > previousVersion) return true
        val cooldown = if (offer.stage == Stage.READY) READY_COOLDOWN_MS else OFFER_COOLDOWN_MS
        return now >= previousTime && now - previousTime >= cooldown
    }
}
