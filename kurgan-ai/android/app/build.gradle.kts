plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "ru.kurganai.overlay"
    compileSdk = 35
    defaultConfig {
        applicationId = "ru.kurganai.overlay"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0"
    }
}
