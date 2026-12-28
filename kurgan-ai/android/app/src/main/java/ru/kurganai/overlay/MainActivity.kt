package ru.kurganai.overlay

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {
    private lateinit var apiInput: EditText

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val prefs = getSharedPreferences("kurgan-ai", MODE_PRIVATE)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(24, 28, 24, 24)
            setBackgroundColor(0xFF15181E.toInt())
        }
        root.addView(TextView(this).apply {
            text = "KURGAN AI"
            textSize = 23f
            setTextColor(0xFFF4F5F7.toInt())
        })
        root.addView(TextView(this).apply {
            text = "Отдельный помощник поверх игры. Введи адрес работающего сервера Kurgan AI."
            textSize = 14f
            setTextColor(0xFFB5BDCA.toInt())
            setPadding(0, 10, 0, 18)
        })
        apiInput = EditText(this).apply {
            hint = "https://адрес-твоего-api"
            setSingleLine(true)
            setText(prefs.getString("api_url", "") ?: "")
            setTextColor(0xFFFFFFFF.toInt())
            setHintTextColor(0xFF929AA8.toInt())
            setPadding(14, 12, 14, 12)
            setBackgroundColor(0xFF252B35.toInt())
        }
        root.addView(apiInput, LinearLayout.LayoutParams(-1, -2))
        root.addView(TextView(this).apply {
            text = "Для поиска нужен опубликованный API с загруженными правилами форума. Адрес не подставляется автоматически, пока сервер не развёрнут и не проверен."
            textSize = 12f
            setTextColor(0xFF929AA8.toInt())
            setPadding(0, 10, 0, 16)
        })
        root.addView(Button(this).apply {
            text = "Сохранить адрес"
            setOnClickListener {
                val value = apiInput.text.toString().trim().trimEnd('/')
                if (!value.startsWith("https://")) {
                    Toast.makeText(this@MainActivity, "Укажи HTTPS-адрес API", Toast.LENGTH_LONG).show()
                } else {
                    prefs.edit().putString("api_url", value).apply()
                    Toast.makeText(this@MainActivity, "Адрес сохранён", Toast.LENGTH_SHORT).show()
                }
            }
        }, LinearLayout.LayoutParams(-1, -2))
        root.addView(Button(this).apply {
            text = "Разрешить показ поверх других приложений"
            setOnClickListener {
                if (!Settings.canDrawOverlays(this@MainActivity)) {
                    val intent = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName"))
                    startActivity(intent)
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
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 22)
        }
    }

    private fun startOverlay() {
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "Сначала разреши показ поверх других приложений", Toast.LENGTH_LONG).show()
            return
        }
        val api = getSharedPreferences("kurgan-ai", MODE_PRIVATE).getString("api_url", "") ?: ""
        if (!api.startsWith("https://")) {
            Toast.makeText(this, "Сначала сохрани HTTPS-адрес API", Toast.LENGTH_LONG).show()
            return
        }
        val intent = Intent(this, OverlayService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(intent) else startService(intent)
        Toast.makeText(this, "Kurgan AI запущен. Игру можно открыть отдельно.", Toast.LENGTH_SHORT).show()
        finish()
    }
}
