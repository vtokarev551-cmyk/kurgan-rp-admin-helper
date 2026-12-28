package ru.kurganai.overlay

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.widget.Button
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {
    private val gold = 0xFFFFB84D.toInt()
    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()
    private fun panelBg() = GradientDrawable(GradientDrawable.Orientation.TL_BR,
        intArrayOf(0xFF252D39.toInt(), 0xFF141922.toInt())).apply {
        cornerRadius = dp(20).toFloat()
        setStroke(dp(1), 0xFF66502B.toInt())
    }
    private fun makeButton(textValue: String, primary: Boolean, action: () -> Unit) =
        Button(this).apply {
            text = textValue
            isAllCaps = false
            textSize = 14f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(if (primary) 0xFF17191D.toInt() else 0xFFF2F4F7.toInt())
            background = GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                if (primary) intArrayOf(0xFFFFC86B.toInt(), 0xFFE89A32.toInt())
                else intArrayOf(0xFF343E4D.toInt(), 0xFF252D39.toInt())).apply {
                cornerRadius = dp(13).toFloat()
                if (!primary) setStroke(dp(1), 0xFF596272.toInt())
            }
            elevation = dp(4).toFloat()
            setOnClickListener { action() }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = 0xFF11151C.toInt()
        window.navigationBarColor = 0xFF11151C.toInt()
        window.decorView.setBackgroundColor(0xFF11151C.toInt())

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(dp(20), dp(28), dp(20), dp(24))
            background = GradientDrawable(GradientDrawable.Orientation.TL_BR,
                intArrayOf(0xFF171D27.toInt(), 0xFF0D1118.toInt()))
        }
        val hero = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            background = panelBg()
            setPadding(dp(18), dp(20), dp(18), dp(20))
            elevation = dp(10).toFloat()
        }
        val emblem = ImageView(this).apply {
            setImageResource(resources.getIdentifier("ic_kurgan_emblem", "drawable", packageName))
            scaleType = ImageView.ScaleType.FIT_CENTER
        }
        hero.addView(emblem, LinearLayout.LayoutParams(dp(112), dp(112)))
        hero.addView(TextView(this).apply {
            text = "KURGAN AI"
            textSize = 25f
            letterSpacing = 0.08f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(0xFFF5F6F8.toInt())
            gravity = Gravity.CENTER
            setPadding(0, dp(7), 0, 0)
        })
        hero.addView(TextView(this).apply {
            text = "RP  •  RULES ASSISTANT"
            textSize = 11f
            letterSpacing = 0.15f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(gold)
            gravity = Gravity.CENTER
            setPadding(0, dp(4), 0, dp(12))
        })
        hero.addView(TextView(this).apply {
            text = "Помощник по правилам сервера. Задай вопрос — найди совпадения, цитаты и исходные публикации форума."
            textSize = 14f
            setTextColor(0xFFC0C8D4.toInt())
            gravity = Gravity.CENTER
            setLineSpacing(dp(3).toFloat(), 1f)
        })
        root.addView(hero, LinearLayout.LayoutParams(-1, -2))

        root.addView(TextView(this).apply {
            text = "БЫСТРЫЙ СТАРТ"
            textSize = 11f
            letterSpacing = 0.12f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(gold)
            setPadding(dp(4), dp(22), dp(4), dp(9))
        })
        root.addView(makeButton("①  Разрешить показ поверх приложений", true) {
            if (!Settings.canDrawOverlays(this)) {
                startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
            } else Toast.makeText(this, "Разрешение уже выдано", Toast.LENGTH_SHORT).show()
        }, LinearLayout.LayoutParams(-1, dp(54)).apply { bottomMargin = dp(10) })
        root.addView(makeButton("②  Запустить плавающее окно", true) {
            startOverlay()
        }, LinearLayout.LayoutParams(-1, dp(54)).apply { bottomMargin = dp(10) })
        root.addView(makeButton("Остановить плавающее окно", false) {
            stopService(Intent(this@MainActivity, OverlayService::class.java))
            Toast.makeText(this, "Окно закрыто", Toast.LENGTH_SHORT).show()
        }, LinearLayout.LayoutParams(-1, dp(50)))

        root.addView(TextView(this).apply {
            text = "Подсказка: после запуска открой игру. Перетаскивай панель за верхнюю шапку, кнопка «—» сворачивает окно."
            textSize = 12f
            setTextColor(0xFF929EAF.toInt())
            gravity = Gravity.CENTER
            setPadding(dp(8), dp(18), dp(8), 0)
        })
        setContentView(root)
    }

    private fun startOverlay() {
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "Сначала разреши показ поверх других приложений", Toast.LENGTH_LONG).show()
            startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
            return
        }
        val intent = Intent(this, OverlayService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(intent) else startService(intent)
        Toast.makeText(this, "Kurgan AI запущен. Игру можно открыть отдельно.", Toast.LENGTH_SHORT).show()
        finish()
    }
}
