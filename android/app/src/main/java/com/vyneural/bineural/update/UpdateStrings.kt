package com.vyneural.bineural.update

/** Native presentation only. Locale comes from the existing resolved web setting. */
internal object UpdateStrings {
    data class Copy(
        val availableTitle: String, val availableBody: String,
        val readyTitle: String, val readyBody: String,
        val later: String, val update: String, val restart: String,
    )

    private val translations = mapOf(
        "es" to Copy(
            "Hay una nueva actualización de Vyneural",
            "Descarga en segundo plano. Tú decides cuándo reiniciar.",
            "Actualización lista para instalar",
            "Reinicia cuando te acomode.",
            "Después", "Actualizar", "Reiniciar y actualizar",
        ),
        "en" to Copy(
            "A new Vyneural update is available",
            "Download it in the background. You decide when to restart.",
            "Update ready to install",
            "Restart when you are ready.",
            "Later", "Update", "Restart & update",
        ),
        "pt" to Copy(
            "Há uma nova atualização do Vyneural",
            "Baixe em segundo plano. Você decide quando reiniciar.",
            "Atualização pronta para instalar",
            "Reinicie quando preferir.",
            "Mais tarde", "Atualizar", "Reiniciar e atualizar",
        ),
        "fr" to Copy(
            "Une nouvelle mise à jour de Vyneural est disponible",
            "Téléchargez-la en arrière-plan. Vous décidez quand redémarrer.",
            "Mise à jour prête à être installée",
            "Redémarrez quand vous le souhaitez.",
            "Plus tard", "Mettre à jour", "Redémarrer et mettre à jour",
        ),
        "de" to Copy(
            "Ein neues Vyneural-Update ist verfügbar",
            "Lade es im Hintergrund herunter. Du entscheidest, wann du neu startest.",
            "Update zur Installation bereit",
            "Starte neu, wenn es dir passt.",
            "Später", "Aktualisieren", "Neu starten und aktualisieren",
        ),
        "it" to Copy(
            "È disponibile un nuovo aggiornamento di Vyneural",
            "Scaricalo in background. Sei tu a decidere quando riavviare.",
            "Aggiornamento pronto per l'installazione",
            "Riavvia quando preferisci.",
            "Più tardi", "Aggiorna", "Riavvia e aggiorna",
        ),
    )

    fun supports(language: String?) = language != null && language in translations
    fun forLanguage(language: String) = translations[language] ?: translations.getValue("es")
}
