package expo.modules.systemeandroid

import android.app.WallpaperManager
import android.os.Build
import android.provider.Settings
import androidx.activity.BackEventCompat
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject

// Deux services d'Android que React Native n'offre pas :
//  1. le retour prédictif (Android 13+) : transmet à l'app la progression du glissement depuis le bord de l'écran, pour
//     qu'elle anime ses propres écrans avant de valider ou d'annuler le retour. Tant que `definirActif(true)` n'a pas été
//     appelé, rien n'est intercepté : React Native garde son rappel habituel ;
//  2. la couleur de thème du téléphone (`couleurSysteme`), pour les « Couleurs du système » (voir couleursSysteme.ts).
class SystemeAndroidModule : Module() {
  private var rappel: OnBackPressedCallback? = null

  private fun corps(evenement: BackEventCompat) = mapOf(
    "progres" to evenement.progress.toDouble(),
    "bord" to evenement.swipeEdge,   // 0 : bord gauche, 1 : bord droit
  )

  private fun hex(argb: Int) = String.format("#%06X", argb and 0xFFFFFF)

  override fun definition() = ModuleDefinition {
    Name("SystemeAndroid")

    Events("onDebut", "onProgres", "onAnnule", "onValide")

    // true : le prochain retour est géré par l'app (avec sa progression) ; false : on rend la main au système.
    Function("definirActif") { actif: Boolean ->
      val activite = appContext.currentActivity as? ComponentActivity ?: return@Function false
      activite.runOnUiThread {
        if (actif && rappel == null) {
          val nouveau = object : OnBackPressedCallback(true) {
            override fun handleOnBackStarted(backEvent: BackEventCompat) { sendEvent("onDebut", corps(backEvent)) }
            override fun handleOnBackProgressed(backEvent: BackEventCompat) { sendEvent("onProgres", corps(backEvent)) }
            override fun handleOnBackCancelled() { sendEvent("onAnnule", emptyMap<String, Any>()) }
            override fun handleOnBackPressed() { sendEvent("onValide", emptyMap<String, Any>()) }
          }
          activite.onBackPressedDispatcher.addCallback(activite, nouveau)
          rappel = nouveau
        } else if (!actif) {
          rappel?.remove()
          rappel = null
        }
      }
      true
    }

    // Couleur de thème du téléphone, « #RRGGBB », ou null. D'abord celle choisie dans les réglages Android (palette de
    // couleurs : la couleur source de Material You), sinon la couleur principale du fond d'écran. Sur un Samsung, la palette
    // « dynamique » renvoyée à l'app est celle de One UI (bleu) et non celle choisie : d'où cette lecture directe.
    Function("couleurSysteme") {
      val contexte = appContext.reactContext ?: return@Function null
      try {
        val reglage = Settings.Secure.getString(contexte.contentResolver, "theme_customization_overlay_packages")
        val palette = if (reglage.isNullOrEmpty()) "" else JSONObject(reglage).optString("android.theme.customization.system_palette")
        if (palette.length >= 6) return@Function "#" + palette.takeLast(6).uppercase()
      } catch (e: Exception) { /* réglage illisible : on essaie le fond d'écran */ }
      try {
        if (Build.VERSION.SDK_INT >= 27) {
          val couleurs = WallpaperManager.getInstance(contexte).getWallpaperColors(WallpaperManager.FLAG_SYSTEM)
          if (couleurs != null) return@Function hex(couleurs.primaryColor.toArgb())
        }
      } catch (e: Exception) { /* pas de couleur disponible */ }
      null
    }

    OnDestroy {
      rappel?.remove()
      rappel = null
    }
  }
}
