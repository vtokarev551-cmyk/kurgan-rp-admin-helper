package ru.kurganai.overlay

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.IBinder
import android.text.SpannableString
import android.text.Spanned
import android.text.style.BackgroundColorSpan
import android.text.style.ForegroundColorSpan
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.inputmethod.InputMethodManager
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class OverlayService : Service() {
    private lateinit var wm: WindowManager
    private var panel: View? = null
    private var collapsed = false
    private val worker = Executors.newSingleThreadExecutor()
    private val gold = Color.rgb(217, 164, 65)
    private val bg = Color.rgb(21, 24, 30)
    private lateinit var messages: LinearLayout
    private lateinit var resultScroll: ScrollView

    override fun onCreate() {
        super.onCreate()
        wm = getSystemService(WINDOW_SERVICE) as WindowManager
        startAsForeground()
        showPanel()
    }

    private fun startAsForeground() {
        val channelId = "kurgan_overlay"
        val nm = getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(NotificationChannel(channelId, "Kurgan AI overlay", NotificationManager.IMPORTANCE_LOW))
        val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, channelId) else Notification.Builder(this)
        val notification = builder.setContentTitle("Kurgan AI работает")
            .setContentText("Плавающее окно помощника активно")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setOngoing(true).build()
        startForeground(701, notification)
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()
    private fun rounded(color: Int, radius: Int = 16) = GradientDrawable().apply { setColor(color); cornerRadius = dp(radius).toFloat() }
    private fun label(text: String, size: Float = 13f, color: Int = Color.WHITE) =
        TextView(this).apply { this.text = text; textSize = size; setTextColor(color) }

    private fun showPanel() {
        if (panel != null) return
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = rounded(bg, 17)
            setPadding(dp(10), dp(9), dp(10), dp(9))
            elevation = dp(12).toFloat()
        }
        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = rounded(Color.rgb(29, 33, 41), 12)
            setPadding(dp(10), dp(7), dp(5), dp(7))
        }
        header.addView(label("KURGAN AI", 13f, gold).apply { typeface = Typeface.DEFAULT_BOLD },
            LinearLayout.LayoutParams(0, dp(36), 1f))
        header.addView(Button(this).apply { text = "—"; setOnClickListener { toggleCollapsed() } }, LinearLayout.LayoutParams(dp(42), dp(38)))
        header.addView(Button(this).apply { text = "×"; setOnClickListener { stopSelf() } }, LinearLayout.LayoutParams(dp(42), dp(38)))
        header.setOnTouchListener(DragTouchListener())
        root.addView(header)

        val content = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; tag = "content" }
        messages = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(2), dp(4), dp(2), dp(4))
        }
        messages.addView(label("Спроси о наказании или правиле Kurgan RP.", 13f, Color.LTGRAY).apply { setPadding(dp(5), dp(12), dp(5), dp(12)) })
        resultScroll = ScrollView(this).apply { isFillViewport = true; addView(messages) }
        content.addView(resultScroll, LinearLayout.LayoutParams(-1, dp(280)))
        val composer = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        val input = EditText(this).apply {
            hint = "Что за нарушение?"
            textSize = 13f
            setTextColor(Color.WHITE)
            setHintTextColor(Color.LTGRAY)
            setSingleLine(true)
            background = rounded(Color.rgb(35, 40, 49), 10)
            setPadding(dp(10), dp(3), dp(10), dp(3))
        }
        composer.addView(input, LinearLayout.LayoutParams(0, dp(48), 1f))
        composer.addView(Button(this).apply {
            text = "➤"
            setOnClickListener {
                val q = input.text.toString().trim()
                if (q.isNotEmpty()) {
                    input.setText("")
                    (getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager).hideSoftInputFromWindow(input.windowToken, 0)
                    ask(q)
                }
            }
        }, LinearLayout.LayoutParams(dp(54), dp(48)))
        content.addView(composer)
        root.addView(content)
        panel = root
        val width = minOf(dp(370), resources.displayMetrics.widthPixels - dp(20))
        val params = WindowManager.LayoutParams(
            width, WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            android.graphics.PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.END
            x = dp(8); y = dp(80)
            softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
        }
        root.tag = params
        wm.addView(root, params)
    }

    private fun toggleCollapsed() {
        val root = panel ?: return
        val content = root.findViewWithTag<View>("content") ?: return
        collapsed = !collapsed
        content.visibility = if (collapsed) View.GONE else View.VISIBLE
        wm.updateViewLayout(root, root.tag as WindowManager.LayoutParams)
    }

    private fun ask(question: String) {
        messages.addView(label("Ты: $question", 13f, gold).apply { setPadding(dp(5), dp(7), dp(5), dp(7)) })
        val loading = label("Ищу в базе правил…", 12f, Color.LTGRAY).apply { setPadding(dp(5), dp(5), dp(5), dp(8)) }
        messages.addView(loading)
        resultScroll.post { resultScroll.fullScroll(View.FOCUS_DOWN) }
        val api = getSharedPreferences("kurgan-ai", MODE_PRIVATE).getString("api_url", "") ?: ""
        worker.execute {
            try {
                val conn = (URL(api.trimEnd('/') + "/chat").openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 12000
                    readTimeout = 20000
                    doOutput = true
                    setRequestProperty("Content-Type", "application/json; charset=utf-8")
                }
                conn.outputStream.use { it.write(JSONObject().put("message", question).toString().toByteArray(Charsets.UTF_8)) }
                val code = conn.responseCode
                val stream = if (code in 200..299) conn.inputStream else conn.errorStream
                val raw = stream.bufferedReader().use { it.readText() }
                conn.disconnect()
                if (code !in 200..299) throw IllegalStateException("HTTP $code")
                val result = JSONObject(raw)
                mainThread {
                    messages.removeView(loading)
                    messages.addView(label(result.optString("answer", "Ответ не получен."), 12f, Color.WHITE).apply {
                        background = rounded(Color.rgb(32, 37, 46), 11)
                        setPadding(dp(9), dp(9), dp(9), dp(9))
                    })
                    val citations = result.optJSONArray("citations")
                    if (citations == null || citations.length() == 0) {
                        messages.addView(label("Подтверждённое сообщение не найдено. Наказание не предполагаю.", 11f, Color.rgb(255, 190, 180)).apply { setPadding(dp(5), dp(7), dp(5), dp(7)) })
                    } else for (i in 0 until citations.length()) {
                        val item = citations.getJSONObject(i)
                        val text = item.optString("text", "Текст сообщения недоступен.")
                        val matched = item.optJSONArray("matched_terms")
                        val terms = (0 until (matched?.length() ?: 0)).map { matched!!.optString(it) }
                        val snippet = SpannableString(text)
                        terms.forEach { term ->
                            var from = 0
                            while (term.isNotBlank() && from < text.length) {
                                val at = text.indexOf(term, from, ignoreCase = true)
                                if (at < 0) break
                                snippet.setSpan(BackgroundColorSpan(0xFF72551F.toInt()), at, at + term.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
                                snippet.setSpan(ForegroundColorSpan(0xFFFFF0C7.toInt()), at, at + term.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
                                from = at + term.length
                            }
                        }
                        val resultCard = LinearLayout(this).apply {
                            orientation = LinearLayout.VERTICAL
                            background = rounded(Color.rgb(32, 37, 46), 10)
                            setPadding(dp(9), dp(8), dp(9), dp(8))
                        }
                        resultCard.addView(label(item.optString("title", "Пункт правил"), 12f, gold).apply { typeface = Typeface.DEFAULT_BOLD })
                        resultCard.addView(TextView(this).apply { this.text = snippet; textSize = 12f; setTextColor(Color.WHITE); setPadding(0, dp(6), 0, dp(7)) })
                        resultCard.addView(Button(this).apply {
                            text = "Открыть сообщение форума ↗"
                            setOnClickListener {
                                val link = item.optString("url", "")
                                if (link.startsWith("https://forum.kurgan-rp.ru/")) startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse(link)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                            }
                        })
                        messages.addView(resultCard, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(7) })
                    }
                    resultScroll.post { resultScroll.fullScroll(View.FOCUS_DOWN) }
                }
            } catch (e: Exception) {
                mainThread {
                    messages.removeView(loading)
                    messages.addView(label("Ошибка подключения к серверу: " + (e.message ?: "неизвестная ошибка"), 11f, Color.rgb(255, 180, 170)))
                }
            }
        }
    }

    private fun mainThread(action: () -> Unit) { android.os.Handler(mainLooper).post(action) }

    private inner class DragTouchListener : View.OnTouchListener {
        private var startX = 0
        private var startY = 0
        private var touchX = 0f
        private var touchY = 0f
        override fun onTouch(v: View, event: MotionEvent): Boolean {
            val root = panel ?: return false
            val params = root.tag as WindowManager.LayoutParams
            when (event.action) {
                MotionEvent.ACTION_DOWN -> { startX = params.x; startY = params.y; touchX = event.rawX; touchY = event.rawY; return true }
                MotionEvent.ACTION_MOVE -> {
                    params.x = startX - (event.rawX - touchX).toInt()
                    params.y = startY + (event.rawY - touchY).toInt()
                    wm.updateViewLayout(root, params)
                    return true
                }
            }
            return event.action == MotionEvent.ACTION_UP
        }
    }

    override fun onDestroy() {
        panel?.let { try { wm.removeView(it) } catch (_: Exception) {} }
        panel = null
        worker.shutdownNow()
        super.onDestroy()
    }
    override fun onBind(intent: Intent?): IBinder? = null
}
