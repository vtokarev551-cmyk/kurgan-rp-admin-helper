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
import android.widget.ImageView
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
    private val rulesUrl = "https://raw.githubusercontent.com/vtokarev551-cmyk/kurgan-rp-admin-helper/main/kurgan-ai/backend/data/rules.json"
    private val stopWords = setOf("что","это","как","для","при","или","если","так","там","тут","дают","будет","можно","нужно","какое","какая","какой","какие","за","по","на","в","и","а","но","не","из","к","с","от")
    private val restrictedQuery = Regex("drugs|наркотик|алкогол|стрельб|оруж|тайзер|пистолет|взрывчат|нож|казино|ставк|рулетк|\\\\bgun\\\\b", RegexOption.IGNORE_CASE)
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
            background = GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(Color.rgb(34, 39, 49), Color.rgb(13, 16, 22))).apply { cornerRadius = dp(20).toFloat(); setStroke(dp(1), 0xFF66502B.toInt()) }
            setPadding(dp(10), dp(9), dp(10), dp(9))
            elevation = dp(12).toFloat()
        }
        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, intArrayOf(0xFF343B49.toInt(), 0xFF202630.toInt())).apply { cornerRadius = dp(14).toFloat(); setStroke(dp(1), 0xFF78602F.toInt()) }
            setPadding(dp(10), dp(7), dp(5), dp(7))
        }
        header.addView(ImageView(this).apply { setImageResource(resources.getIdentifier("ic_kurgan_emblem", "drawable", packageName)); scaleType = ImageView.ScaleType.FIT_CENTER; setOnTouchListener(DragTouchListener()) }, LinearLayout.LayoutParams(dp(34), dp(34)).apply { rightMargin = dp(8) })
        header.addView(label("KURGAN AI  •  RP", 13f, gold).apply { typeface = Typeface.DEFAULT_BOLD; setOnTouchListener(DragTouchListener()) },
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
        content.addView(resultScroll, LinearLayout.LayoutParams(-1, dp(300)))
        val composer = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        val input = EditText(this).apply {
            hint = "Что за нарушение?"
            textSize = 14f
            setTextColor(Color.WHITE)
            setHintTextColor(0xFF9CA6B5.toInt())
            setSingleLine(false)
            minLines = 1
            maxLines = 3
            inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_FLAG_MULTI_LINE or android.text.InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
            imeOptions = android.view.inputmethod.EditorInfo.IME_ACTION_SEND
            background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(0xFF252D39.toInt(), 0xFF1B222C.toInt())).apply { cornerRadius = dp(12).toFloat(); setStroke(dp(1), 0xFF4A5361.toInt()) }
            setPadding(dp(12), dp(8), dp(12), dp(8))
        }
        input.setOnEditorActionListener { _, actionId, event ->
            val enterSend = event?.keyCode == android.view.KeyEvent.KEYCODE_ENTER && event.action == android.view.KeyEvent.ACTION_DOWN
            if (actionId == android.view.inputmethod.EditorInfo.IME_ACTION_SEND || actionId == android.view.inputmethod.EditorInfo.IME_ACTION_DONE || enterSend) {
                val q = input.text.toString().trim()
                if (q.isNotEmpty()) {
                    input.setText("")
                    (getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager).hideSoftInputFromWindow(input.windowToken, 0)
                    ask(q)
                }
                true
            } else false
        }
        composer.addView(input, LinearLayout.LayoutParams(0, dp(54), 1f))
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
        }, LinearLayout.LayoutParams(dp(56), dp(54)))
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
        root.alpha = 0f
        root.scaleX = 0.96f
        root.scaleY = 0.96f
        root.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(220).start()
    }

    private fun toggleCollapsed() {
        val root = panel ?: return
        val content = root.findViewWithTag<View>("content") ?: return
        collapsed = !collapsed
        if (collapsed) {
            content.animate().alpha(0f).setDuration(120).withEndAction { content.visibility = View.GONE }.start()
        } else {
            content.alpha = 0f
            content.visibility = View.VISIBLE
            content.animate().alpha(1f).setDuration(180).start()
        }
        wm.updateViewLayout(root, root.tag as WindowManager.LayoutParams)
    }

    private fun ask(question: String) {
        if (restrictedQuery.containsMatchIn(question)) {
            messages.addView(label("По этой теме поиск не выполняется. Я могу помочь с другими общими правилами сервера.", 12f, Color.rgb(255, 190, 180)).apply {
                background = rounded(Color.rgb(48, 34, 34), 10); setPadding(dp(9), dp(9), dp(9), dp(9))
            })
            resultScroll.post { resultScroll.fullScroll(View.FOCUS_DOWN) }
            return
        }
        messages.addView(label("Ты: $question", 13f, gold).apply { setPadding(dp(5), dp(7), dp(5), dp(7)) })
        val loading = label("Обновляю индекс и ищу совпадения…", 12f, Color.LTGRAY).apply { setPadding(dp(5), dp(5), dp(5), dp(8)) }
        messages.addView(loading)
        resultScroll.post { resultScroll.fullScroll(View.FOCUS_DOWN) }
        worker.execute {
            try {
                val prefs = getSharedPreferences("kurgan-ai", MODE_PRIVATE)
                var jsonText: String? = null
                try {
                    val conn = (URL(rulesUrl).openConnection() as HttpURLConnection).apply {
                        connectTimeout = 12000
                        readTimeout = 20000
                        setRequestProperty("Cache-Control", "no-cache")
                        setRequestProperty("User-Agent", "KurganAI-Android/0.1")
                    }
                    jsonText = conn.inputStream.bufferedReader().use { it.readText() }
                    conn.disconnect()
                    if (!jsonText.isNullOrBlank()) prefs.edit().putString("rules_cache", jsonText).apply()
                } catch (_: Exception) {
                    jsonText = prefs.getString("rules_cache", null)
                }
                if (jsonText.isNullOrBlank()) throw IllegalStateException("Не удалось загрузить базу правил. Проверь подключение к интернету.")
                val index = JSONObject(jsonText!!)
                val rules = index.optJSONArray("rules") ?: org.json.JSONArray()
                val queryTerms = tokenize(question)
                val found = mutableListOf<Pair<Double, JSONObject>>()
                for (i in 0 until rules.length()) {
                    val rule = rules.getJSONObject(i)
                    val title = rule.optString("title", "")
                    val text = rule.optString("text", "")
                    val allTerms = tokenize("$title $text")
                    val overlap = queryTerms.intersect(allTerms)
                    if (overlap.isEmpty()) continue
                    val titleHits = queryTerms.intersect(tokenize(title)).size
                    val score = overlap.size + titleHits * 1.5 + overlap.size.toDouble() / maxOf(1, queryTerms.size)
                    val item = JSONObject(rule.toString())
                    val matched = org.json.JSONArray()
                    overlap.sorted().forEach { matched.put(it) }
                    item.put("matched_terms", matched)
                    item.put("relevance", score)
                    found.add(score to item)
                }
                val sorted = found.sortedByDescending { it.first }.take(6)
                mainThread {
                    messages.removeView(loading)
                    val syncAt = index.optString("synced_at", "")
                    if (sorted.isEmpty()) {
                        val msg = if (rules.length() == 0) "Индекс правил пока пустой. Автоматическая загрузка с форума ещё не прошла." else "Подтверждённое совпадение не найдено. Не буду придумывать наказание."
                        messages.addView(label(msg, 12f, Color.rgb(255, 190, 180)).apply {
                            background = rounded(Color.rgb(48, 34, 34), 10); setPadding(dp(9), dp(9), dp(9), dp(9))
                        })
                    } else {
                        messages.addView(label("Найдено совпадений: ${sorted.size}. Сверь условия и контекст в исходной публикации.", 12f, Color.WHITE).apply {
                            background = rounded(Color.rgb(32, 37, 46), 11); setPadding(dp(9), dp(9), dp(9), dp(9))
                        })
                        for ((_, item) in sorted) {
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
                                this.text = "Открыть сообщение форума ↗"
                                setOnClickListener {
                                    val link = item.optString("url", "")
                                    if (link.startsWith("https://forum.kurgan-rp.ru/")) startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse(link)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                                }
                            })
                            messages.addView(resultCard, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(7) })
                        }
                    }
                    if (syncAt.isNotBlank()) messages.addView(label("Индекс: $syncAt", 10f, Color.LTGRAY).apply { setPadding(dp(5), dp(6), dp(5), dp(6)) })
                    resultScroll.post { resultScroll.fullScroll(View.FOCUS_DOWN) }
                }
            } catch (e: Exception) {
                mainThread {
                    messages.removeView(loading)
                    messages.addView(label("Ошибка поиска: " + (e.message ?: "неизвестная ошибка"), 11f, Color.rgb(255, 180, 170)))
                }
            }
        }
    }

    private fun tokenize(value: String): Set<String> {
        val regex = Regex("[a-zA-Zа-яА-ЯёЁ0-9_+-]{2,}")
        return regex.findAll(value.lowercase().replace('ё', 'е')).map { it.value }.filter { it !in stopWords }.toSet()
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
                    val maxX = maxOf(0, resources.displayMetrics.widthPixels - root.width)
                    val maxY = maxOf(0, resources.displayMetrics.heightPixels - root.height)
                    params.x = (startX - (event.rawX - touchX).toInt()).coerceIn(0, maxX)
                    params.y = (startY + (event.rawY - touchY).toInt()).coerceIn(0, maxY)
                    wm.updateViewLayout(root, params)
                    return true
                }
            }
            return event.action == MotionEvent.ACTION_UP
        }
    }

    override fun onDestroy() {
        panel?.animate()?.alpha(0f)?.setDuration(120)?.start()
        panel?.let { try { wm.removeView(it) } catch (_: Exception) {} }
        panel = null
        worker.shutdownNow()
        super.onDestroy()
    }
    override fun onBind(intent: Intent?): IBinder? = null
}
