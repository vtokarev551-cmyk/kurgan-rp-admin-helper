package ru.kurganai.overlay

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(24, 28, 24, 24)
            setBackgroundColor(0xFF15181E.toInt())
        }
        root.addView(TextView(this).apply {
            text = "KURGAN AI"
            textSize = 24f
            setTextColor(0xFFF4F5F7.toInt())
        })
        root.addView(TextView(this).apply {
            text = "Помощник по правилам Kurgan RP. Открой плавающее окно, введи вопрос и получи совпавшие пункты с подсветкой и ссылкой на форум. База правил загружается из публичного индекса проекта."
            textSize = 14f
            setTextColor(0xFFB5BDCA.toInt())
            setPadding(0, 12, 0, 20)
        })
        root.addView(Button(this).apply {
            text = "Разрешить показ поверх других приложений"
            setOnClickListener {
                if (!Settings.canDrawOverlays(this@MainActivity)) {
                    startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
                } else Toast.makeText(this@MainActivity, "Разрешение уже выдано", Toast.LENGTH_SHORT).show()
            }
        }, LinearLayout.LayoutParams(-1, -2))
        root.addView(Button(this).apply {
            text = "Открыть плавающее окно"
            setOnClickListener { startOverlay() }
        }, LinearLayout.LayoutParams(-1, -2))
        root.addView(Button(this).apply {
            text = "Закрыть плавающее окно"
            setOnClickListener { stopService(Intent(this@MainActivity, OverlayService::class.java)) }
        }, LinearLayout.LayoutParams(-1, -2))
        setContentView(root)
    }

    private fun startOverlay() {
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "Сначала разреши показ поверх других приложений", Toast.LENGTH_LONG).show()
            return
        }
        val intent = Intent(this, OverlayService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(intent) else startService(intent)
        Toast.makeText(this, "Kurgan AI запущен. Игру можно открыть отдельно.", Toast.LENGTH_SHORT).show()
        finish()
    }
}
