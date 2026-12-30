package com.vyneural.bineural.update

import android.app.Activity
import android.content.Context
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.google.android.play.core.appupdate.AppUpdateInfo
import com.google.android.play.core.appupdate.AppUpdateManager
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.InstallStateUpdatedListener
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.InstallStatus
import com.google.android.play.core.install.model.UpdateAvailability
import com.vyneural.bineural.BuildConfig

/**
 * Optional native banner, not a WebView modal. Only Google Play can determine
 * eligibility; a sideload/no Play services fails silently and plays normally.
 *
 * The activity registers its real Android result launcher before STARTED.
 * All UI callbacks revalidate foreground + idle state; the player/bridge
 * receives no play, stop, purchase, install or navigation commands from us.
 */
internal class PlayAppUpdateCoordinator(
    private val activity: ComponentActivity,
    private val safeLanguage: ((String?) -> Unit) -> Unit,
) {
    private val handler = Handler(Looper.getMainLooper())
    private val prefs = activity.getSharedPreferences("play_update_reminder_v1", Context.MODE_PRIVATE)
    private var manager: AppUpdateManager? = null
    private var foreground = false
    private var destroyed = false
    private var epoch = 0
    private var querying = false
    private var actionPending = false
    private var downloadedSignal = false
    private var lastInstallStatus: Int? = null
    private var banner: LinearLayout? = null
    private var cachedOffer: UpdatePolicy.Offer? = null
    private var cachedAt = 0L

    private val launcher = activity.registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { result ->
        if (destroyed) return@registerForActivityResult
        actionPending = false
        if (result.resultCode != Activity.RESULT_OK) {
            setPending(false)
            cachedOffer = null
        } else {
            setPending(true)
        }
        schedule()
    }

    private val installListener = InstallStateUpdatedListener { state ->
        handler.post {
            if (destroyed) return@post
            val status = state.installStatus()
            if (lastInstallStatus == status) return@post
            lastInstallStatus = status
            when (status) {
                InstallStatus.DOWNLOADED -> {
                    setPending(true)
                    cachedOffer = null
                    downloadedSignal = true
                    schedule()
                }
                InstallStatus.PENDING, InstallStatus.DOWNLOADING, InstallStatus.INSTALLING -> {
                    setPending(true)
                    cachedOffer = null
                    hide()
                }
                InstallStatus.FAILED, InstallStatus.CANCELED, InstallStatus.INSTALLED -> {
                    setPending(false)
                    cachedOffer = null
                    hide()
                }
                else -> Unit
            }
        }
    }

    private val checkRunnable = Runnable { check() }
    private val dismissRunnable = Runnable { hide() }
    private val idleMonitor = Runnable { monitorBanner() }

    fun onResume() {
        foreground = true
        epoch++
        schedule()
    }

    fun onPause() {
        foreground = false
        epoch++
        handler.removeCallbacks(checkRunnable)
        hide()
    }

    fun onWindowFocusChanged(focused: Boolean) {
        if (focused) schedule() else hide()
    }

    /** Also called after the local home has actually loaded. */
    fun onPageReady() {
        hide()
        schedule()
    }

    fun onDestroy() {
        destroyed = true
        onPause()
        handler.removeCallbacksAndMessages(null)
        try { manager?.unregisterListener(installListener) } catch (_: Exception) { }
        manager = null
    }

    private fun setPending(value: Boolean) = prefs.edit().putBoolean("download_pending", value).apply()
    private fun pending(): Boolean = prefs.getBoolean("download_pending", false)

    private fun fromPlay(): Boolean = try {
        @Suppress("DEPRECATION")
        val installer = if (Build.VERSION.SDK_INT >= 30) {
            activity.packageManager.getInstallSourceInfo(activity.packageName).installingPackageName
        } else activity.packageManager.getInstallerPackageName(activity.packageName)
        installer == "com.android.vending"
    } catch (_: Exception) {
        false
    }

    private fun active(): Boolean = foreground && !destroyed && !activity.isFinishing &&
        !activity.isDestroyed && activity.hasWindowFocus()

    private fun ensureManager(): AppUpdateManager? {
        if (!fromPlay()) return null
        manager?.let { return it }
        return try {
            AppUpdateManagerFactory.create(activity).also {
                it.registerListener(installListener)
                manager = it
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun schedule() {
        if (!foreground || destroyed) return
        handler.removeCallbacks(checkRunnable)
        // Wait for page startup, ordinary permissions and activity focus.
        handler.postDelayed(checkRunnable, 1800)
    }

    private fun storeState(info: AppUpdateInfo): UpdatePolicy.StoreState {
        val status = info.installStatus()
        return UpdatePolicy.StoreState(
            versionCode = info.availableVersionCode(),
            available = info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE,
            flexibleAllowed = info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE),
            downloaded = status == InstallStatus.DOWNLOADED,
            inProgress = status in listOf(InstallStatus.PENDING, InstallStatus.DOWNLOADING, InstallStatus.INSTALLING) ||
                info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS,
        )
    }

    private fun check() {
        if (!active() || querying || actionPending || banner != null || !fromPlay()) return
        val requestedEpoch = epoch
        safeLanguage { language ->
            if (language == null || !active() || requestedEpoch != epoch || querying || actionPending || banner != null) return@safeLanguage
            val now = System.currentTimeMillis()
            cachedOffer?.takeIf { now >= cachedAt && now - cachedAt < UpdatePolicy.CHECK_INTERVAL_MS }?.let {
                if (!downloadedSignal) {
                    showIfDue(it, language)
                    return@safeLanguage
                }
            }
            if (!UpdatePolicy.mayCheck(true, true, true, now, prefs.getLong("last_check", 0), pending(), downloadedSignal)) return@safeLanguage
            val play = ensureManager() ?: return@safeLanguage
            querying = true
            downloadedSignal = false
            prefs.edit().putLong("last_check", now).apply()
            try {
                play.appUpdateInfo.addOnSuccessListener { info ->
                    querying = false
                    if (destroyed) return@addOnSuccessListener
                    val state = storeState(info)
                    setPending(state.downloaded || state.inProgress)
                    cachedOffer = UpdatePolicy.offer(fromPlay(), BuildConfig.VERSION_CODE, state)
                    cachedAt = System.currentTimeMillis()
                    val offer = cachedOffer ?: return@addOnSuccessListener
                    if (!active() || requestedEpoch != epoch) return@addOnSuccessListener
                    safeLanguage { freshLanguage ->
                        if (freshLanguage != null && active() && requestedEpoch == epoch) showIfDue(offer, freshLanguage)
                    }
                }.addOnFailureListener {
                    querying = false
                    cachedOffer = null
                }
            } catch (_: Exception) {
                querying = false
                cachedOffer = null
            }
        }
    }

    private fun offerKey(offer: UpdatePolicy.Offer) = if (offer.stage == UpdatePolicy.Stage.READY) "ready" else "available"

    private fun showIfDue(offer: UpdatePolicy.Offer, language: String) {
        if (!active() || banner != null || actionPending || !fromPlay()) return
        val key = offerKey(offer)
        val now = System.currentTimeMillis()
        if (!UpdatePolicy.mayShow(offer, now, prefs.getInt(key + "_version", 0), prefs.getLong(key + "_at", 0))) return
        val root = activity.findViewById<View>(android.R.id.content) as? FrameLayout ?: return
        val copy = UpdateStrings.forLanguage(language)
        val ready = offer.stage == UpdatePolicy.Stage.READY
        val title = if (ready) copy.readyTitle else copy.availableTitle
        val description = if (ready) copy.readyBody else copy.availableBody

        val view = LinearLayout(activity).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(12), dp(14), dp(8))
            elevation = dp(8).toFloat()
            background = GradientDrawable().apply {
                setColor(Color.rgb(20, 22, 43))
                cornerRadius = dp(16).toFloat()
                setStroke(dp(1), Color.rgb(167, 139, 250))
            }
        }
        view.addView(TextView(activity).apply {
            text = title
            setTextColor(Color.rgb(238, 240, 255))
            textSize = 16f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
        })
        view.addView(TextView(activity).apply {
            text = description
            textSize = 13f
            setTextColor(Color.rgb(170, 180, 209))
            setPadding(0, dp(4), 0, dp(4))
        })
        val actions = LinearLayout(activity).apply { orientation = LinearLayout.HORIZONTAL }
        fun action(label: String, accent: Boolean, onClick: () -> Unit) = Button(activity).apply {
            text = label
            isAllCaps = false
            minHeight = dp(48)
            setTextColor(if (accent) Color.rgb(20, 22, 43) else Color.rgb(224, 211, 255))
            background = GradientDrawable().apply {
                setColor(if (accent) Color.rgb(196, 181, 253) else Color.TRANSPARENT)
                cornerRadius = dp(9).toFloat()
            }
            setOnClickListener { onClick() }
        }
        actions.addView(action(copy.later, false) { hide() },
            LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        actions.addView(action(if (ready) copy.restart else copy.update, true) { act(offer) },
            LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1.4f))
        view.addView(actions)
        val inset = ViewCompat.getRootWindowInsets(root)?.getInsets(WindowInsetsCompat.Type.systemBars())?.top ?: 0
        val layout = FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.TOP)
        layout.setMargins(dp(10), inset + dp(8), dp(10), 0)
        root.addView(view, layout)
        banner = view
        prefs.edit().putInt(key + "_version", offer.versionCode).putLong(key + "_at", now).apply()
        handler.postDelayed(dismissRunnable, 20_000)
        handler.postDelayed(idleMonitor, 1000)
    }

    private fun monitorBanner() {
        if (banner == null || !active()) { hide(); return }
        safeLanguage { language ->
            if (language == null || !active()) hide()
            else if (banner != null) handler.postDelayed(idleMonitor, 1000)
        }
    }

    private fun hide() {
        handler.removeCallbacks(dismissRunnable)
        handler.removeCallbacks(idleMonitor)
        banner?.let { (it.parent as? FrameLayout)?.removeView(it) }
        banner = null
    }

    /** Only a user's explicit button tap can download/restart. */
    private fun act(selected: UpdatePolicy.Offer) {
        hide()
        if (!active() || actionPending || !fromPlay()) return
        val requestEpoch = epoch
        val play = ensureManager() ?: return
        actionPending = true
        safeLanguage { language ->
            if (language == null || !active() || requestEpoch != epoch) {
                actionPending = false
                return@safeLanguage
            }
            try {
                // Play AppUpdateInfo is single-use. Re-read and revalidate on each tap.
                play.appUpdateInfo.addOnSuccessListener { info ->
                    val offer = UpdatePolicy.offer(fromPlay(), BuildConfig.VERSION_CODE, storeState(info))
                    if (offer != selected || !active() || requestEpoch != epoch) {
                        actionPending = false
                        return@addOnSuccessListener
                    }
                    safeLanguage { again ->
                        if (!UpdatePolicy.mayAct(userInitiated = true, foreground = active() && requestEpoch == epoch, idle = again != null, selected = selected, current = offer)) {
                            actionPending = false
                            return@safeLanguage
                        }
                        try {
                            if (selected.stage == UpdatePolicy.Stage.READY) {
                                // Never call from background or during a session;
                                // this CTA explicitly warns the user of restart.
                                play.completeUpdate().addOnFailureListener { actionPending = false }
                                    .addOnSuccessListener { actionPending = false }
                            } else {
                                val started = play.startUpdateFlowForResult(
                                    info, launcher, AppUpdateOptions.newBuilder(AppUpdateType.FLEXIBLE).build()
                                )
                                if (started) setPending(true) else actionPending = false
                            }
                            cachedOffer = null
                        } catch (_: Exception) { actionPending = false }
                    }
                }.addOnFailureListener { actionPending = false }
            } catch (_: Exception) { actionPending = false }
        }
    }

    private fun dp(value: Int) = (value * activity.resources.displayMetrics.density + .5f).toInt()
}
