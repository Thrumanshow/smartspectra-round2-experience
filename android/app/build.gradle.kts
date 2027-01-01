
// LUMEN_VERSION_OVERRIDE
val lumenVersionCode = (providers.gradleProperty("LUMEN_VERSION_CODE").orNull)?.toIntOrNull()
val lumenVersionName = providers.gradleProperty("LUMEN_VERSION_NAME").orNull
plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val webAssetsDir = layout.buildDirectory.dir("generated/webassets")

android {
    namespace = "app.lumenpause"
    compileSdk = 36
    compileSdkMinor = 1

    defaultConfig {
        applicationId = "app.lumenpause"
        minSdk = 28
        targetSdk = 36
        versionCode = lumenVersionCode ?: 4
        versionName = lumenVersionName ?: "0.1.2"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    sourceSets.getByName("main").assets.srcDir(webAssetsDir.get().asFile)
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}

// Empaqueta la experiencia web (sandbox + módulos de estado) dentro de la app.
val syncWebAssets by tasks.registering(Sync::class) {
    from(rootProject.file("../sandbox")) { into("sandbox") }
    from(rootProject.file("../src")) {
        include("*.mjs")
        exclude("*.test.mjs")
        into("src")
    }
    into(webAssetsDir)
}

tasks.named("preBuild") { dependsOn(syncWebAssets) }

dependencies {
    implementation("androidx.activity:activity-ktx:1.8.1")
    implementation("androidx.core:core-ktx:1.18.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.10.0")
    implementation("androidx.camera:camera-view:1.6.0")
    implementation("com.presagetech:smartspectra:3.4.0")
}
